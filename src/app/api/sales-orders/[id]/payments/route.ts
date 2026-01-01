import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import Payment from '@/server/models/payment.model';
import SalesOrder from '@/server/models/sales-order.model';
import { authenticate } from '@/server/middlewares/auth.middleware';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/sales-orders/[id]/payments - Get all payments for a sales order
export async function GET(request: NextRequest, context: RouteContext) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();
      const { id } = await context.params;
      const salesId = parseInt(id);

      const payments = await Payment.find({ 
        paymentType: 'sales',
        orderId: salesId 
      })
        .sort({ paymentDate: -1 })
        .lean();

      return NextResponse.json({
        success: true,
        data: payments,
      });
    } catch (error: any) {
      console.error('Error fetching payments:', error);
      return NextResponse.json(
        { message: error.message || 'Failed to fetch payments' },
        { status: 500 }
      );
    }
  })(request);
}

// POST /api/sales-orders/[id]/payments - Create a new payment
export async function POST(request: NextRequest, context: RouteContext) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();
      const { id } = await context.params;
      const salesId = parseInt(id);

      // Check if sales order exists
      const salesOrder = await SalesOrder.findOne({ salesId });
      if (!salesOrder) {
        return NextResponse.json(
          { message: 'Sales order not found' },
          { status: 404 }
        );
      }

      // Check if order can accept payments
      if (salesOrder.status === 'cancelled') {
        return NextResponse.json(
          { message: 'Cannot add payment to cancelled order' },
          { status: 400 }
        );
      }

      if (salesOrder.paymentStatus === 'paid') {
        return NextResponse.json(
          { message: 'Order is already fully paid' },
          { status: 400 }
        );
      }

      const body = await request.json();
      const { paymentDate, amount, paymentMethod, notes } = body;

      // Validate amount
      if (!amount || amount <= 0) {
        return NextResponse.json(
          { message: 'Amount must be greater than 0' },
          { status: 400 }
        );
      }

      if (amount > salesOrder.remainingAmount) {
        return NextResponse.json(
          { message: `Amount exceeds remaining balance (${salesOrder.remainingAmount})` },
          { status: 400 }
        );
      }

      // Create payment (không update paidAmount trực tiếp)
      const payment = await Payment.create({
        paymentType: 'sales',
        orderId: salesId,
        paymentDate: paymentDate || new Date(),
        amount,
        paymentMethod,
        notes,
        createdByUserID: authReq.user?.userID,
      });

      // Tính toán lại tổng thanh toán từ tất cả các giao dịch
      const allPayments = await Payment.find({ 
        paymentType: 'sales',
        orderId: salesId 
      }).lean();
      const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
      const newRemainingAmount = Math.max(0, salesOrder.total - totalPaid); // Ensure non-negative
      
      // Use threshold for floating point comparison
      const newPaymentStatus = newRemainingAmount <= 0.01 ? 'paid' : totalPaid > 0 ? 'partial' : 'pending';
      
      console.log('Payment update:', {
        orderId: salesId,
        orderTotal: salesOrder.total,
        totalPaid,
        newRemainingAmount,
        newPaymentStatus
      });

      // Update sales order payment info
      await SalesOrder.updateOne(
        { salesId },
        {
          $set: {
            paidAmount: totalPaid,
            remainingAmount: newRemainingAmount,
            paymentStatus: newPaymentStatus,
          },
        }
      );

      return NextResponse.json({
        success: true,
        message: 'Payment created successfully',
        data: payment,
      }, { status: 201 });
    } catch (error: any) {
      console.error('Error creating payment:', error);
      return NextResponse.json(
        { message: error.message || 'Failed to create payment' },
        { status: 500 }
      );
    }
  })(request);
}
