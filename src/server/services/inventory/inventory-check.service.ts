import { InventoryCheck, IInventoryCheck } from '../../models/inventory-check.model';
import { InventoryCheckDetail, IInventoryCheckDetail } from '../../models/inventory-check-detail.model';
import { Counter } from '../../models/counter.model';
import { ProductVariant } from '../../models/product-variant.model';

interface CreateInventoryCheckDTO {
  checkDate?: Date;
  notes?: string;
  createdByUserID: number;
  details: Array<{
    productId: number;
    variantSize?: string;
    actualQuantity: number;
    notes?: string;
  }>;
}

interface InventoryCheckWithDetails extends IInventoryCheck {
  details: IInventoryCheckDetail[];
}

class InventoryCheckService {
  async create(data: CreateInventoryCheckDTO): Promise<InventoryCheckWithDetails> {
    try {
      // Generate checkId
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'InventoryCheck', fieldName: 'checkId' },
        { $inc: { count: 1 } },
        { new: true, upsert: true }
      );

      const checkId = counter!.count;

      // Get system quantities from inventory
      const detailsWithSystem = await Promise.all(
        data.details.map(async (detail) => {
          const inventory = await ProductVariant.findOne({
            product_id: detail.productId,
            size: detail.variantSize,
          });

          const systemQuantity = inventory?.quantity_in_stock || 0;
          const difference = detail.actualQuantity - systemQuantity;

          // Generate checkDetailId
          const detailCounter = await Counter.findOneAndUpdate(
            { modelName: 'InventoryCheckDetail', fieldName: 'checkDetailId' },
            { $inc: { count: 1 } },
            { new: true, upsert: true }
          );

          return {
            checkDetailId: detailCounter!.count,
            checkId,
            productId: detail.productId,
            variantSize: detail.variantSize,
            systemQuantity,
            actualQuantity: detail.actualQuantity,
            difference,
            notes: detail.notes,
          };
        })
      );

      // Create inventory check
      const inventoryCheck = new InventoryCheck({
        checkId,
        checkDate: data.checkDate || new Date(),
        status: 'pending',
        createdByUserID: data.createdByUserID,
        notes: data.notes,
      });

      await inventoryCheck.save();

      // Create check details
      const checkDetails = await InventoryCheckDetail.insertMany(detailsWithSystem);

      return {
        ...inventoryCheck.toObject(),
        details: checkDetails,
      } as InventoryCheckWithDetails;
    } catch (error) {
      throw error;
    }
  }

  async getAll(filters: {
    page?: number;
    limit?: number;
    status?: string;
    fromDate?: Date;
    toDate?: Date;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = {};

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.fromDate || filters.toDate) {
      query.checkDate = {};
      if (filters.fromDate) query.checkDate.$gte = filters.fromDate;
      if (filters.toDate) query.checkDate.$lte = filters.toDate;
    }

    const [data, total] = await Promise.all([
      InventoryCheck.find(query)
        .sort({ checkDate: -1, checkId: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      InventoryCheck.countDocuments(query),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getById(checkId: number): Promise<InventoryCheckWithDetails> {
    const inventoryCheck = await InventoryCheck.findOne({ checkId }).lean();

    if (!inventoryCheck) {
      throw new Error('Không tìm thấy phiếu kiểm kê');
    }

    const details = await InventoryCheckDetail.find({ checkId }).lean();

    return {
      ...inventoryCheck,
      details,
    } as unknown as InventoryCheckWithDetails;
  }

  async approve(checkId: number, approvedByUserID: number): Promise<IInventoryCheck> {
    try {
      const inventoryCheck = await InventoryCheck.findOne({ checkId });

      if (!inventoryCheck) {
        throw new Error('Không tìm thấy phiếu kiểm kê');
      }

      if (inventoryCheck.status !== 'pending') {
        throw new Error('Phiếu kiểm kê đã được xử lý');
      }

      // Get all details with differences
      const details = await InventoryCheckDetail.find({ checkId });

      // Update inventory for items with differences
      for (const detail of details) {
        if (detail.difference !== 0) {
          await ProductVariant.findOneAndUpdate(
            {
              product_id: detail.productId,
              size: detail.variantSize,
            },
            {
              $inc: { quantity_in_stock: detail.difference },
            },
            { upsert: false }
          );
        }
      }

      // Update check status
      inventoryCheck.status = 'approved';
      inventoryCheck.approvedByUserID = approvedByUserID;
      inventoryCheck.approvedDate = new Date();
      await inventoryCheck.save();

      return inventoryCheck;
    } catch (error) {
      throw error;
    }
  }

  async reject(checkId: number, approvedByUserID: number, notes?: string): Promise<IInventoryCheck> {
    const inventoryCheck = await InventoryCheck.findOne({ checkId });

    if (!inventoryCheck) {
      throw new Error('Không tìm thấy phiếu kiểm kê');
    }

    if (inventoryCheck.status !== 'pending') {
      throw new Error('Phiếu kiểm kê đã được xử lý');
    }

    inventoryCheck.status = 'rejected';
    inventoryCheck.approvedByUserID = approvedByUserID;
    inventoryCheck.approvedDate = new Date();
    if (notes) {
      inventoryCheck.notes = (inventoryCheck.notes || '') + '\nLý do từ chối: ' + notes;
    }

    await inventoryCheck.save();
    return inventoryCheck;
  }
}

export const inventoryCheckService = new InventoryCheckService();
