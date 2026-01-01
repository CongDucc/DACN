import { salesOrderRepository, SalesOrderFilters } from '@/server/repositories/sales-order/sales-order.repository';
import { customerRepository } from '@/server/repositories/customer/customer.repository';
import { ISalesOrder, SalesOrderStatus } from '@/server/models/sales-order.model';
import { ISalesOrderDetail } from '@/server/models/sales-order-detail.model';
import { productRepository } from '@/server/repositories/product/product.repository';

interface CreateSalesOrderData {
  customerId: number;
  salesDate: Date;
  vat?: number;
  discount?: number;
  notes?: string;
  depositAmount?: number;
  paymentMethod?: 'cash' | 'bank_transfer';
  createdByUserID?: number;
  details: Array<{
    productId: number;
    variantSize?: string;
    quantity: number;
    unitPrice: number;
    discount?: number;
  }>;
}

class SalesOrderService {
  /**
   * Get all sales orders with filters
   */
  async getAllSalesOrders(filters: SalesOrderFilters) {
    return await salesOrderRepository.findAll(filters);
  }

  /**
   * Get sales order by ID with details
   */
  async getSalesOrderById(salesId: number) {
    const order = await salesOrderRepository.findById(salesId);
    if (!order) {
      throw new Error('Không tìm thấy đơn hàng');
    }
    return order;
  }

  /**
   * Create new sales order with details
   */
  async createSalesOrder(data: CreateSalesOrderData) {
    // Validate customer exists
    const customer = await customerRepository.findById(data.customerId);
    if (!customer) {
      throw new Error('Không tìm thấy khách hàng');
    }

    // Validate details
    if (!data.details || data.details.length === 0) {
      throw new Error('Đơn hàng phải có ít nhất một sản phẩm');
    }

    // Validate products and check stock
    const { ProductVariant } = await import('@/server/models/product-variant.model');
    
    for (const detail of data.details) {
      const product = await productRepository.findById(detail.productId);
      if (!product) {
        throw new Error(`Không tìm thấy sản phẩm ${detail.productId}`);
      }

      // Check stock availability
      if (detail.variantSize) {
        const variant = await ProductVariant.findOne({ 
          product_id: detail.productId, 
          size: detail.variantSize 
        }).lean() as any;
        
        if (!variant) {
          throw new Error(`Không tìm thấy size ${detail.variantSize} cho sản phẩm ${product.name}`);
        }
        if (variant.quantity_in_stock < detail.quantity) {
          throw new Error(`Sản phẩm ${product.name} size ${detail.variantSize} không đủ hàng (còn ${variant.quantity_in_stock})`);
        }
      }
    }

    // Calculate total
    let subtotal = 0;
    for (const detail of data.details) {
      const itemSubtotal = detail.quantity * detail.unitPrice * (1 - (detail.discount || 0) / 100);
      subtotal += itemSubtotal;
    }

    const orderDiscount = data.discount || 0;
    const vat = data.vat || 0;
    const total = subtotal * (1 - orderDiscount / 100) * (1 + vat / 100);

    // Calculate payment info
    const depositAmount = data.depositAmount || 0;
    const paidAmount = depositAmount;
    const remainingAmount = total - paidAmount;
    const paymentStatus = paidAmount === 0 ? 'pending' : paidAmount >= total ? 'paid' : 'partial';

    // Create sales order
    const salesOrder = await salesOrderRepository.create({
      customerId: data.customerId,
      salesDate: data.salesDate,
      status: 'pending',
      total,
      vat: data.vat,
      discount: data.discount,
      notes: data.notes,
      depositAmount,
      paidAmount,
      remainingAmount,
      paymentStatus,
      createdByUserID: data.createdByUserID,
    });

    // Create order details
    for (const detail of data.details) {
      const itemSubtotal = detail.quantity * detail.unitPrice * (1 - (detail.discount || 0) / 100);
      await salesOrderRepository.createDetail({
        salesId: salesOrder.salesId,
        productId: detail.productId,
        variantSize: detail.variantSize,
        quantity: detail.quantity,
        unitPrice: detail.unitPrice,
        discount: detail.discount || 0,
        subtotal: itemSubtotal,
      });
    }

    // Create payment record if there's a deposit amount
    if (depositAmount > 0) {
      const Payment = (await import('@/server/models/payment.model')).default;
      await Payment.create({
        paymentType: 'sales',
        orderId: salesOrder.salesId,
        amount: depositAmount,
        paymentMethod: data.paymentMethod || 'cash',
        paymentDate: new Date(),
        notes: `Thanh toán đặt cọc - Đơn bán ${salesOrder.salesId}`,
        createdByUserID: data.createdByUserID,
      });
    }

    return await salesOrderRepository.findById(salesOrder.salesId!);
  }

  /**
   * Confirm sales order and reduce stock
   */
  async confirmSalesOrder(salesId: number) {
    const order = await salesOrderRepository.findById(salesId);
    if (!order) {
      throw new Error('Không tìm thấy đơn hàng');
    }

    if (order.status !== 'pending') {
      throw new Error('Chỉ có thể xác nhận đơn hàng ở trạng thái chờ xử lý');
    }

    // Import models
    const { ProductVariant } = await import('@/server/models/product-variant.model');
    const { inventoryTransactionService } = await import('@/server/services/inventory/inventory-transaction.service');

    // Reduce stock for each product
    for (const detail of order.details) {
      const product = await productRepository.findById(detail.productId);
      if (!product) {
        throw new Error(`Không tìm thấy sản phẩm ${detail.productId}`);
      }

      if (detail.variantSize) {
        // Update variant stock
        const variant = await ProductVariant.findOne({
          product_id: detail.productId,
          size: detail.variantSize
        });
        
        if (!variant) {
          throw new Error(`Không tìm thấy size ${detail.variantSize} cho sản phẩm ${product.name}`);
        }
        
        if (variant.quantity_in_stock < detail.quantity) {
          throw new Error(`Sản phẩm ${product.name} size ${detail.variantSize} không đủ hàng (còn ${variant.quantity_in_stock})`);
        }
        
        // Create inventory transaction before reducing stock
        await inventoryTransactionService.createTransaction({
          variant_id: variant.variant_id,
          product_id: detail.productId,
          size: detail.variantSize,
          type: 'SALE_OUT',
          quantity_change: -detail.quantity,
          reference_type: 'SALES_ORDER',
          reference_id: salesId,
          reference_code: order.orderCode,
          notes: `Bán hàng cho khách hàng`,
        });
        
        // Reduce stock
        variant.quantity_in_stock -= detail.quantity;
        await variant.save();
      }
    }

    // Update order status to delivered (completed)
    await salesOrderRepository.update(salesId, { status: 'delivered' });

    return await salesOrderRepository.findById(salesId);
  }

  /**
   * Mark order as delivered
   */
  async deliverSalesOrder(salesId: number) {
    const order = await salesOrderRepository.findById(salesId);
    if (!order) {
      throw new Error('Không tìm thấy đơn hàng');
    }

    if (order.status !== 'confirmed') {
      throw new Error('Chỉ có thể giao đơn hàng đã xác nhận');
    }

    await salesOrderRepository.update(salesId, { status: 'delivered' });

    return await salesOrderRepository.findById(salesId);
  }

  /**
   * Cancel sales order
   */
  async cancelSalesOrder(salesId: number) {
    const order = await salesOrderRepository.findById(salesId);
    if (!order) {
      throw new Error('Không tìm thấy đơn hàng');
    }

    if (order.status === 'delivered') {
      throw new Error('Không thể hủy đơn hàng đã giao');
    }

    if (order.status === 'cancelled') {
      throw new Error('Đơn hàng đã bị hủy');
    }

    // If order was confirmed, restore stock
    if (order.status === 'confirmed') {
      for (const detail of order.details) {
        const product = await productRepository.findById(detail.productId);
        if (product) {
          if (detail.variantSize) {
            const variant = (product as any).variants?.find((v: any) => v.size === detail.variantSize);
            if (variant) {
              variant.stock += detail.quantity;
              await productRepository.update(product.product_id, (product as any).variants);
            }
          } else {
            await productRepository.update(product.product_id, {
              stock: (product as any).stock + detail.quantity,
            } as any);
          }
        }
      }
    }

    await salesOrderRepository.update(salesId, { status: 'cancelled' });

    return await salesOrderRepository.findById(salesId);
  }

  /**
   * Delete sales order (only if pending)
   */
  async deleteSalesOrder(salesId: number) {
    const order = await salesOrderRepository.findById(salesId);
    if (!order) {
      throw new Error('Không tìm thấy đơn hàng');
    }

    if (order.status !== 'pending') {
      throw new Error('Chỉ có thể xóa đơn hàng ở trạng thái chờ xử lý');
    }

    const deleted = await salesOrderRepository.delete(salesId);
    if (!deleted) {
      throw new Error('Không thể xóa đơn hàng');
    }

    return { success: true };
  }
}

export const salesOrderService = new SalesOrderService();
