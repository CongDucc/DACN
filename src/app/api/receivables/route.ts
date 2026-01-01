import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/server/middlewares/auth.middleware';
import connectDB from '@/server/db/mongodb';
import Payment from '@/server/models/payment.model';
import SalesOrder from '@/server/models/sales-order.model';
import Customer, { ICustomer } from '@/server/models/customer.model';

// GET /api/receivables - Get all sales payments (each payment as a record)
export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      // Get all payments for sales orders
      const payments = await Payment.find({ paymentType: 'sales' })
        .sort({ paymentDate: -1 })
        .lean();

      // Enrich with order and customer details
      const enrichedData = await Promise.all(
        payments.map(async (payment) => {
          const order = await SalesOrder.findOne(
            { salesId: payment.orderId },
            'salesId salesDate customerId total remainingAmount'
          ).lean() as any;

          let customerInfo = null;
          if (order) {
            customerInfo = await Customer.findOne(
              { customerID: order.customerId },
              'customerID customerName phone'
            ).lean() as ICustomer | null;
          }

          return {
            paymentId: payment.paymentId,
            paymentDate: payment.paymentDate,
            amount: payment.amount,
            paymentMethod: payment.paymentMethod,
            notes: payment.notes,
            orderId: payment.orderId,
            orderCode: order ? `ORD-${String(order.salesId).padStart(10, '0')}` : '-',
            orderDate: order?.salesDate,
            orderTotal: order?.total || 0,
            orderRemaining: order?.remainingAmount || 0,
            customerId: order?.customerId,
            customerName: customerInfo?.customerName || 'Unknown',
            customerPhone: customerInfo?.phone,
            createdAt: payment.createdAt,
          };
        })
      );

      return NextResponse.json({
        success: true,
        data: enrichedData,
      });
    } catch (error: any) {
      console.error('Error fetching receivables:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to fetch receivables' },
        { status: 500 }
      );
    }
  })(request);
}
