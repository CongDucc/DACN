import { NextRequest, NextResponse } from 'next/server';
import { salesOrderService } from '@/server/services/sales-order/sales-order.service';
import { authenticate } from '@/server/middlewares/auth.middleware';
import { SalesOrderStatus } from '@/server/models/sales-order.model';

export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      const searchParams = authReq.nextUrl.searchParams;
      const page = parseInt(searchParams.get('page') || '1');
      const limit = parseInt(searchParams.get('limit') || '50');
      const customerId = searchParams.get('customerId') ? parseInt(searchParams.get('customerId')!) : undefined;
      const status = searchParams.get('status') as SalesOrderStatus | undefined;
      const startDate = searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined;
      const endDate = searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined;

      const result = await salesOrderService.getAllSalesOrders({
        page,
        limit,
        customerId,
        status,
        startDate,
        endDate,
      });

      return NextResponse.json(result);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to fetch sales orders' },
        { status: 500 }
      );
    }
  })(request);
}

export async function POST(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      const body = await authReq.json();
      const user = (authReq as any).user;

      const salesOrder = await salesOrderService.createSalesOrder({
        customerId: body.customerId,
        salesDate: new Date(body.salesDate || Date.now()),
        vat: body.vat,
        discount: body.discount,
        notes: body.notes,
        depositAmount: body.depositAmount,
        paymentMethod: body.paymentMethod,
        createdByUserID: user.userID,
        details: body.details,
      });

      return NextResponse.json(salesOrder, { status: 201 });
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to create sales order' },
        { status: 400 }
      );
    }
  })(request);
}
