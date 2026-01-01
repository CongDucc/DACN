import connectDB from '../../db/mongodb';
import { PurchaseOrderDetail, IPurchaseOrderDetail } from '../../models/purchase-order-detail.model';

export interface CreateDetailData {
  purchaseOrderID: number;
  productID: number;
  variantSize: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number; // Optional, default 10%
  rowIndex?: number;
}

class PurchaseOrderDetailRepository {
  /**
   * Find all details by purchase order ID
   */
  async findByPurchaseOrderId(purchaseOrderID: number): Promise<IPurchaseOrderDetail[]> {
    await connectDB();
    return PurchaseOrderDetail.find({ purchaseOrderID })
      .sort({ detailID: 1 })
      .lean()
      .exec() as unknown as IPurchaseOrderDetail[];
  }

  /**
   * Find detail by ID
   */
  async findById(id: number): Promise<IPurchaseOrderDetail | null> {
    await connectDB();
    return PurchaseOrderDetail.findOne({ detailID: id }).lean().exec() as unknown as IPurchaseOrderDetail | null;
  }

  /**
   * Create single detail
   */
  async create(data: CreateDetailData): Promise<IPurchaseOrderDetail> {
    await connectDB();
    const detail = new PurchaseOrderDetail(data);
    await detail.save();
    return detail.toObject();
  }

  /**
   * Create multiple details at once
   * Note: Using save() instead of insertMany() to trigger pre-save hooks
   */
  async createMany(details: CreateDetailData[]): Promise<IPurchaseOrderDetail[]> {
    await connectDB();
    
    // Use Promise.all with save() to trigger pre-save hooks
    const savePromises = details.map(async (data) => {
      const detail = new PurchaseOrderDetail(data);
      await detail.save();
      return detail.toObject();
    });
    
    return Promise.all(savePromises);
  }

  /**
   * Update detail
   */
  async update(
    id: number,
    data: Partial<IPurchaseOrderDetail>
  ): Promise<IPurchaseOrderDetail | null> {
    await connectDB();
    return PurchaseOrderDetail.findOneAndUpdate(
      { detailID: id },
      { $set: data },
      { new: true, runValidators: true }
    )
      .lean()
      .exec() as unknown as IPurchaseOrderDetail | null;
  }

  /**
   * Delete detail
   */
  async delete(id: number): Promise<boolean> {
    await connectDB();
    const result = await PurchaseOrderDetail.deleteOne({ detailID: id }).exec();
    return result.deletedCount > 0;
  }

  /**
   * Delete all details by purchase order ID
   */
  async deleteByPurchaseOrderId(purchaseOrderID: number): Promise<number> {
    await connectDB();
    const result = await PurchaseOrderDetail.deleteMany({ purchaseOrderID }).exec();
    return result.deletedCount;
  }

  /**
   * Count details by purchase order ID
   */
  async countByPurchaseOrderId(purchaseOrderID: number): Promise<number> {
    await connectDB();
    return PurchaseOrderDetail.countDocuments({ purchaseOrderID }).exec();
  }

  /**
   * Get total quantity by purchase order ID
   */
  async getTotalQuantityByPurchaseOrderId(purchaseOrderID: number): Promise<number> {
    await connectDB();
    const result = await PurchaseOrderDetail.aggregate([
      { $match: { purchaseOrderID } },
      { $group: { _id: null, total: { $sum: '$quantity' } } },
    ]).exec();

    return result.length > 0 ? result[0].total : 0;
  }

  /**
   * Get details grouped by product
   */
  async getDetailsSummaryByProduct(
    purchaseOrderID: number
  ): Promise<Array<{ productID: number; totalQuantity: number; totalAmount: number }>> {
    await connectDB();
    return PurchaseOrderDetail.aggregate([
      { $match: { purchaseOrderID } },
      {
        $group: {
          _id: '$productID',
          totalQuantity: { $sum: '$quantity' },
          totalAmount: { $sum: '$subtotal' },
        },
      },
      {
        $project: {
          _id: 0,
          productID: '$_id',
          totalQuantity: 1,
          totalAmount: 1,
        },
      },
    ]).exec();
  }
}

export const purchaseOrderDetailRepository = new PurchaseOrderDetailRepository();
