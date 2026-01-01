import { NextRequest, NextResponse } from 'next/server';
import { authenticate, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';
import connectDB from '@/server/db/mongodb';
import PurchasePayment from '@/server/models/purchase-payment.model';
import Payment from '@/server/models/payment.model';
import { PurchaseOrder } from '@/server/models/purchase-order.model';
import { supplierRepository } from '@/server/repositories/supplier/supplier.repository';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * GET /api/purchase-orders/[id]/payments
 * Get all payments for a purchase order
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return authenticate(async (authReq: AuthenticatedRequest) => {
    try {
      const { id } = await params;
      const purchaseOrderID = parseInt(id);

      await connectDB();

      const payments = await PurchasePayment.find({ purchaseOrderID })
        .sort({ paymentDate: -1 })
        .lean();

      return NextResponse.json(successResponse(payments));
    } catch (error: any) {
      console.error('Error fetching purchase payments:', error);
      return NextResponse.json(
        errorResponse(error.message || 'Failed to fetch payments'),
        { status: 500 }
      );
    }
  })(request);
}

/**
 * POST /api/purchase-orders/[id]/payments
 * Create a new payment for a purchase order
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return authenticate(async (authReq: AuthenticatedRequest) => {
    try {
      const { id } = await params;
      const purchaseOrderID = parseInt(id);
      const user = authReq.user!;
      const body = await request.json();

      const { amount, paymentMethod, notes, paymentDate } = body;

      if (!amount || amount <= 0) {
        return NextResponse.json(
          errorResponse('Amount must be greater than 0'),
          { status: 400 }
        );
      }

      if (!paymentMethod) {
        return NextResponse.json(
          errorResponse('Payment method is required'),
          { status: 400 }
        );
      }

      await connectDB();

      // Get purchase order
      const order = await PurchaseOrder.findOne({ purchaseOrderID });
      if (!order) {
        return NextResponse.json(
          errorResponse('Purchase order not found'),
          { status: 404 }
        );
      }

      // Check if supplier is active
      const supplier = await supplierRepository.findById(order.supplierID);
      if (!supplier) {
        return NextResponse.json(
          errorResponse('Nhà cung cấp không tồn tại'),
          { status: 404 }
        );
      }
      if (!supplier.isActive) {
        return NextResponse.json(
          errorResponse(`Nhà cung cấp "${supplier.supplierName}" đang không hoạt động. Không thể thêm thanh toán.`),
          { status: 400 }
        );
      }

      // Check if order is cancelled
      if (order.status === 'cancelled') {
        return NextResponse.json(
          errorResponse('Cannot add payment to cancelled order'),
          { status: 400 }
        );
      }

      // Calculate current paid amount
      const currentPaid = order.paidAmount || 0;
      const newTotalPaid = currentPaid + amount;

      // Check if exceeds total
      if (newTotalPaid > order.totalAmount) {
        return NextResponse.json(
          errorResponse('Payment amount exceeds remaining balance'),
          { status: 400 }
        );
      }

      // Create payment record in PurchasePayment (for detail view)
      const payment = new PurchasePayment({
        purchaseOrderID,
        amount,
        paymentMethod,
        notes: notes || '',
        paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        createdByUserID: user.userID,
      });
      await payment.save();

      // Also create in unified Payment model (for payables tracking)
      await Payment.create({
        paymentType: 'purchase',
        orderId: purchaseOrderID,
        amount,
        paymentMethod,
        notes: notes || '',
        paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        createdByUserID: user.userID,
      });

      // Tính toán lại tổng thanh toán từ tất cả các giao dịch
      const allPayments = await PurchasePayment.find({ purchaseOrderID }).lean();
      const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
      const remainingAmount = order.totalAmount - totalPaid;
      const paymentStatus = totalPaid >= order.totalAmount ? 'paid' : totalPaid > 0 ? 'partial' : 'pending';

      // Update purchase order payment status
      await PurchaseOrder.findOneAndUpdate(
        { purchaseOrderID },
        {
          $set: {
            paidAmount: totalPaid,
            remainingAmount: remainingAmount,
            paymentStatus: paymentStatus,
          },
        }
      );

      return NextResponse.json(successResponse(payment.toObject()), { status: 201 });
    } catch (error: any) {
      console.error('Error creating purchase payment:', error);
      return NextResponse.json(
        errorResponse(error.message || 'Failed to create payment'),
        { status: 400 }
      );
    }
  })(request);
}
