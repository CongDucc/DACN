import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/server/middlewares/auth.middleware';
import connectDB from '@/server/db/mongodb';
import PurchasePayment from '@/server/models/purchase-payment.model';
import { PurchaseOrder } from '@/server/models/purchase-order.model';
import { Supplier, ISupplier } from '@/server/models/supplier.model';

// GET /api/payables - Get all purchase payments (each payment as a record)
export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      // Get all purchase payments
      const payments = await PurchasePayment.find()
        .sort({ paymentDate: -1 })
        .lean();

      // Enrich with order and supplier details
      const enrichedData = await Promise.all(
        payments.map(async (payment) => {
          const order = await PurchaseOrder.findOne(
            { purchaseOrderID: payment.purchaseOrderID },
            'purchaseOrderID orderDate supplierID totalAmount paidAmount'
          ).lean();

          let supplierInfo = null;
          if (order) {
            supplierInfo = await Supplier.findOne(
              { supplierID: order.supplierID },
              'supplierID supplierName supplierMobilePhone email'
            ).lean() as ISupplier | null;
          }

          return {
            paymentId: payment.paymentId,
            paymentDate: payment.paymentDate,
            amount: payment.amount,
            paymentMethod: payment.paymentMethod,
            notes: payment.notes,
            purchaseOrderID: payment.purchaseOrderID,
            orderCode: order ? `PO-${String(order.purchaseOrderID).padStart(10, '0')}` : '-',
            orderDate: order?.orderDate,
            orderTotal: order?.totalAmount || 0,
            orderPaid: order?.paidAmount || 0,
            supplierID: order?.supplierID,
            supplierName: supplierInfo?.supplierName || 'Unknown',
            supplierPhone: supplierInfo?.supplierMobilePhone,
            supplierEmail: supplierInfo?.email,
            createdAt: payment.createdAt,
          };
        })
      );

      return NextResponse.json({
        success: true,
        data: enrichedData,
      });
    } catch (error: any) {
      console.error('Error fetching payables:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to fetch payables' },
        { status: 500 }
      );
    }
  })(request);
}
