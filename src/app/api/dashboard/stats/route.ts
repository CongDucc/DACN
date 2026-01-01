import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/server/middlewares/auth.middleware';
import connectDB from '@/server/db/mongodb';
import SalesOrder from '@/server/models/sales-order.model';
import SalesOrderDetail from '@/server/models/sales-order-detail.model';
import { PurchaseOrder } from '@/server/models/purchase-order.model';
import { Product } from '@/server/models/product.model';
import { ProductVariant } from '@/server/models/product-variant.model';
import Customer from '@/server/models/customer.model';
import { Supplier } from '@/server/models/supplier.model';

export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());

      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

      // Parallel queries for better performance
      const [
        // Sales stats
        salesToday,
        salesThisWeek,
        salesThisMonth,
        totalSalesRevenue,
        
        // Purchase stats
        purchasesToday,
        purchasesThisWeek,
        purchasesThisMonth,
        totalPurchaseCost,
        
        // Inventory stats
        totalProducts,
        totalVariants,
        outOfStockVariants,
        lowStockVariants,
        
        // Customer & Supplier stats
        totalCustomers,
        totalSuppliers,
        
        // Receivables & Payables
        totalReceivables,
        totalPayables,
        
        // Pending orders
        pendingSalesOrders,
        pendingPurchaseOrders,
      ] = await Promise.all([
        // Sales stats
        SalesOrder.countDocuments({ 
          salesDate: { $gte: today, $lt: tomorrow },
          status: { $ne: 'cancelled' }
        }),
        SalesOrder.countDocuments({ 
          salesDate: { $gte: weekStart },
          status: { $ne: 'cancelled' }
        }),
        SalesOrder.countDocuments({ 
          salesDate: { $gte: monthStart },
          status: { $ne: 'cancelled' }
        }),
        SalesOrder.aggregate([
          { $match: { status: { $ne: 'cancelled' } } },
          { $group: { _id: null, total: { $sum: '$total' } } }
        ]),

        // Purchase stats
        PurchaseOrder.countDocuments({ 
          purchaseDate: { $gte: today, $lt: tomorrow },
          status: { $ne: 'cancelled' }
        }),
        PurchaseOrder.countDocuments({ 
          purchaseDate: { $gte: weekStart },
          status: { $ne: 'cancelled' }
        }),
        PurchaseOrder.countDocuments({ 
          purchaseDate: { $gte: monthStart },
          status: { $ne: 'cancelled' }
        }),
        PurchaseOrder.aggregate([
          { $match: { status: { $ne: 'cancelled' } } },
          { $group: { _id: null, total: { $sum: '$total' } } }
        ]),

        // Inventory stats
        Product.countDocuments(),
        ProductVariant.countDocuments(),
        ProductVariant.countDocuments({ quantity_in_stock: 0 }),
        ProductVariant.countDocuments({ quantity_in_stock: { $gt: 0, $lte: 10 } }),

        // Customer & Supplier
        Customer.countDocuments(),
        Supplier.countDocuments(),

        // Receivables & Payables
        SalesOrder.aggregate([
          { $match: { status: { $ne: 'cancelled' }, remainingAmount: { $gt: 0 } } },
          { $group: { _id: null, total: { $sum: '$remainingAmount' } } }
        ]),
        PurchaseOrder.aggregate([
          { $match: { status: { $ne: 'cancelled' }, remainingAmount: { $gt: 0 } } },
          { $group: { _id: null, total: { $sum: '$remainingAmount' } } }
        ]),

        // Pending orders
        SalesOrder.countDocuments({ status: 'pending' }),
        PurchaseOrder.countDocuments({ status: 'pending' }),
      ]);

      // Calculate inventory value
      const inventoryValue = await ProductVariant.aggregate([
        {
          $lookup: {
            from: 'products',
            localField: 'product_id',
            foreignField: 'product_id',
            as: 'product'
          }
        },
        { $unwind: '$product' },
        {
          $group: {
            _id: null,
            totalValue: {
              $sum: {
                $multiply: ['$quantity_in_stock', '$product.price']
              }
            }
          }
        }
      ]);

      // Top selling products (this month)
      // Get sales orders from this month
      const salesOrdersThisMonth = await SalesOrder.find({
        salesDate: { $gte: monthStart },
        status: { $ne: 'cancelled' }
      }).select('salesId').lean();

      const salesIds = salesOrdersThisMonth.map(o => o.salesId);

      // Aggregate from details
      const topProducts = salesIds.length > 0 ? await SalesOrderDetail.aggregate([
        {
          $match: {
            salesId: { $in: salesIds }
          }
        },
        {
          $group: {
            _id: '$productId',
            totalQuantity: { $sum: '$quantity' },
            totalRevenue: { $sum: '$subtotal' }
          }
        },
        {
          $lookup: {
            from: 'products',
            localField: '_id',
            foreignField: 'product_id',
            as: 'product'
          }
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: false } },
        {
          $project: {
            _id: 0,
            productId: '$_id',
            productName: '$product.name',
            totalQuantity: 1,
            totalRevenue: 1
          }
        },
        { $sort: { totalQuantity: -1 } },
        { $limit: 5 }
      ]) : [];

      // Top customers (by revenue this month)
      const topCustomers = await SalesOrder.aggregate([
        {
          $match: {
            salesDate: { $gte: monthStart },
            status: { $ne: 'cancelled' }
          }
        },
        {
          $group: {
            _id: '$customerId',
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$total' }
          }
        },
        {
          $lookup: {
            from: 'customers',
            localField: '_id',
            foreignField: 'customerID',
            as: 'customer'
          }
        },
        { $unwind: { path: '$customer', preserveNullAndEmptyArrays: false } },
        {
          $project: {
            _id: 0,
            customerId: '$_id',
            customerName: '$customer.customerName',
            totalOrders: 1,
            totalRevenue: 1
          }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 5 }
      ]);

      const stats = {
        // Sales
        sales: {
          today: salesToday,
          thisWeek: salesThisWeek,
          thisMonth: salesThisMonth,
          totalRevenue: totalSalesRevenue[0]?.total || 0,
        },
        
        // Purchases
        purchases: {
          today: purchasesToday,
          thisWeek: purchasesThisWeek,
          thisMonth: purchasesThisMonth,
          totalCost: totalPurchaseCost[0]?.total || 0,
        },

        // Inventory
        inventory: {
          totalProducts,
          totalVariants,
          totalValue: inventoryValue[0]?.totalValue || 0,
          outOfStock: outOfStockVariants,
          lowStock: lowStockVariants,
        },

        // Partners
        partners: {
          totalCustomers,
          totalSuppliers,
        },

        // Financial
        financial: {
          receivables: totalReceivables[0]?.total || 0,
          payables: totalPayables[0]?.total || 0,
          netBalance: (totalReceivables[0]?.total || 0) - (totalPayables[0]?.total || 0),
        },

        // Alerts
        alerts: {
          pendingSalesOrders,
          pendingPurchaseOrders,
          outOfStockItems: outOfStockVariants,
          lowStockItems: lowStockVariants,
        },

        // Top performers
        topProducts,
        topCustomers,
      };

      return NextResponse.json(stats);
    } catch (error: any) {
      console.error('Error fetching dashboard stats:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to fetch dashboard stats' },
        { status: 500 }
      );
    }
  })(request);
}
