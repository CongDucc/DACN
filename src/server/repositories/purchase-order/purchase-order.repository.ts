import connectDB from '../../db/mongodb';
import { PurchaseOrder, IPurchaseOrder, PurchaseOrderStatus } from '../../models/purchase-order.model';

export interface FindPurchaseOrdersOptions {
  skip?: number;
  limit?: number;
  supplierID?: number;
  status?: PurchaseOrderStatus;
  startDate?: Date;
  endDate?: Date;
}

class PurchaseOrderRepository {
  /**
   * Find all purchase orders with filters
   */
  async findAll(options: FindPurchaseOrdersOptions = {}): Promise<IPurchaseOrder[]> {
    await connectDB();

    const {
      skip = 0,
      limit = 50,
      supplierID,
      status,
      startDate,
      endDate,
    } = options;

    const filter: any = {};

    if (supplierID) {
      filter.supplierID = supplierID;
    }

    if (status) {
      filter.status = status;
    }

    if (startDate || endDate) {
      filter.orderDate = {};
      if (startDate) filter.orderDate.$gte = startDate;
      if (endDate) filter.orderDate.$lte = endDate;
    }

    return PurchaseOrder.find(filter)
      .sort({ orderDate: -1, purchaseOrderID: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec() as unknown as IPurchaseOrder[];
  }

  /**
   * Find purchase order by ID
   */
  async findById(id: number): Promise<any> {
    await connectDB();
    const { default: User } = await import('@/server/models/user.model');
    const order = await PurchaseOrder.findOne({ purchaseOrderID: id }).lean().exec();
    
    if (order && order.createdByUserID) {
      const user = await User.findOne({ userID: order.createdByUserID }, 'fullName').lean();
      return {
        ...order,
        createdBy: user?.fullName || 'Unknown User'
      };
    }
    
    return order;
  }

  /**
   * Create new purchase order
   */
  async create(data: Partial<IPurchaseOrder>): Promise<IPurchaseOrder> {
    await connectDB();
    const purchaseOrder = new PurchaseOrder(data);
    await purchaseOrder.save();
    return purchaseOrder.toObject();
  }

  /**
   * Update purchase order
   */
  async update(
    id: number,
    data: Partial<IPurchaseOrder>
  ): Promise<IPurchaseOrder | null> {
    await connectDB();
    return PurchaseOrder.findOneAndUpdate(
      { purchaseOrderID: id },
      { $set: data },
      { new: true, runValidators: true }
    )
      .lean()
      .exec() as unknown as IPurchaseOrder | null;
  }

  /**
   * Update status
   */
  async updateStatus(
    id: number,
    status: PurchaseOrderStatus
  ): Promise<IPurchaseOrder | null> {
    await connectDB();
    return PurchaseOrder.findOneAndUpdate(
      { purchaseOrderID: id },
      { $set: { status } },
      { new: true }
    )
      .lean()
      .exec() as unknown as IPurchaseOrder | null;
  }

  /**
   * Delete purchase order
   */
  async delete(id: number): Promise<boolean> {
    await connectDB();
    const result = await PurchaseOrder.deleteOne({ purchaseOrderID: id }).exec();
    return result.deletedCount > 0;
  }

  /**
   * Count purchase orders
   */
  async count(filter: any = {}): Promise<number> {
    await connectDB();
    return PurchaseOrder.countDocuments(filter).exec();
  }

  /**
   * Check if purchase order exists
   */
  async exists(id: number): Promise<boolean> {
    await connectDB();
    const count = await PurchaseOrder.countDocuments({ purchaseOrderID: id }).exec();
    return count > 0;
  }

  /**
   * Get total amount by supplier
   */
  async getTotalAmountBySupplier(supplierID: number): Promise<number> {
    await connectDB();
    const result = await PurchaseOrder.aggregate([
      { $match: { supplierID, status: { $in: ['approved', 'received'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]).exec();

    return result.length > 0 ? result[0].total : 0;
  }
}

export const purchaseOrderRepository = new PurchaseOrderRepository();
