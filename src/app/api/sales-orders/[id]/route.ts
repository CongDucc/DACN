import { NextRequest, NextResponse } from 'next/server';
import { salesOrderService } from '@/server/services/sales-order/sales-order.service';
import { authenticate } from '@/server/middlewares/auth.middleware';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return authenticate(async (authReq) => {
    try {
      const { id } = await params;
      const salesId = parseInt(id);

      if (isNaN(salesId)) {
        return NextResponse.json(
          { error: 'Invalid sales order ID' },
          { status: 400 }
        );
      }

      const salesOrder = await salesOrderService.getSalesOrderById(salesId);
      return NextResponse.json(salesOrder);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to fetch sales order' },
        { status: error.message === 'Không tìm thấy đơn hàng' ? 404 : 500 }
      );
    }
  })(request);
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  return authenticate(async (authReq) => {
    try {
      const { id } = await params;
      const salesId = parseInt(id);

      if (isNaN(salesId)) {
        return NextResponse.json(
          { error: 'Invalid sales order ID' },
          { status: 400 }
        );
      }

      await salesOrderService.deleteSalesOrder(salesId);
      return NextResponse.json({ success: true });
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to delete sales order' },
        { status: 400 }
      );
    }
  })(request);
}
