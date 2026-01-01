import connectDB from '@/server/db/mongodb';
import SalesOrder, { ISalesOrder, SalesOrderStatus } from '@/server/models/sales-order.model';
import SalesOrderDetail, { ISalesOrderDetail } from '@/server/models/sales-order-detail.model';
import User from '@/server/models/user.model';
import Customer from '@/server/models/customer.model';
import { Product } from '@/server/models/product.model';

export interface SalesOrderFilters {
  page?: number;
  limit?: number;
  customerId?: number;
  status?: SalesOrderStatus;
  startDate?: Date;
  endDate?: Date;
}

class SalesOrderRepository {
  /**
   * Find all sales orders with pagination and filters
   */
  async findAll(filters: SalesOrderFilters = {}) {
    await connectDB();
    
    const {
      page = 1,
      limit = 50,
      customerId,
      status,
      startDate,
      endDate,
    } = filters;

    const query: any = {};

    if (customerId) {
      query.customerId = customerId;
    }

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.salesDate = {};
      if (startDate) query.salesDate.$gte = startDate;
      if (endDate) query.salesDate.$lte = endDate;
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      SalesOrder.find(query)
        .sort({ salesId: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      SalesOrder.countDocuments(query),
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

  /**
   * Find sales order by ID
   */
  async findById(salesId: number): Promise<any> {
    await connectDB();
    
    const order = await SalesOrder.findOne({ salesId }).lean().exec() as any;
    
    if (!order) return null;

    // Get customer info
    let customerInfo = null;
    if (order.customerId) {
      customerInfo = await Customer.findOne({ customerID: order.customerId }, 'customerID customerName phone address').lean();
    }

    // Get user info
    let createdBy = null;
    if (order.createdByUserID) {
      const user = await User.findOne({ userID: order.createdByUserID }, 'fullName').lean();
      createdBy = user?.fullName || 'Unknown User';
    }

    // Get order details with product names
    const details = await SalesOrderDetail.find({ salesId }).lean().exec();
    
    // Enrich details with product information
    const enrichedDetails = await Promise.all(
      details.map(async (detail: any) => {
        const product = await Product.findOne({ product_id: detail.productId }, 'name').lean();
        return {
          ...detail,
          productName: product?.name || `Sản phẩm #${detail.productId}`,
        };
      })
    );

    return {
      ...order,
      customer: customerInfo,
      createdBy,
      details: enrichedDetails,
    };
  }

  /**
   * Create new sales order
   */
  async create(data: Partial<ISalesOrder>): Promise<ISalesOrder> {
    await connectDB();
    const salesOrder = new SalesOrder(data);
    await salesOrder.save();
    return salesOrder.toObject();
  }

  /**
   * Update sales order
   */
  async update(salesId: number, data: Partial<ISalesOrder>): Promise<ISalesOrder | null> {
    await connectDB();
    return SalesOrder.findOneAndUpdate(
      { salesId },
      { $set: data },
      { new: true, runValidators: true }
    ).lean().exec() as unknown as ISalesOrder | null;
  }

  /**
   * Delete sales order
   */
  async delete(salesId: number): Promise<boolean> {
    await connectDB();
    // Delete order and its details
    await SalesOrderDetail.deleteMany({ salesId });
    const result = await SalesOrder.deleteOne({ salesId });
    return result.deletedCount > 0;
  }

  /**
   * Create sales order detail
   */
  async createDetail(data: Partial<ISalesOrderDetail>): Promise<ISalesOrderDetail> {
    await connectDB();
    const detail = new SalesOrderDetail(data);
    await detail.save();
    return detail.toObject();
  }

  /**
   * Get details by sales order ID
   */
  async getDetailsByOrderId(salesId: number): Promise<ISalesOrderDetail[]> {
    await connectDB();
    return SalesOrderDetail.find({ salesId }).lean().exec() as unknown as ISalesOrderDetail[];
  }

  /**
   * Delete detail
   */
  async deleteDetail(salesDetail_Id: number): Promise<boolean> {
    await connectDB();
    const result = await SalesOrderDetail.deleteOne({ salesDetail_Id });
    return result.deletedCount > 0;
  }
}

export const salesOrderRepository = new SalesOrderRepository();
