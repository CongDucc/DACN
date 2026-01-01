import { NextRequest, NextResponse } from 'next/server';
import { salesOrderService } from '@/server/services/sales-order/sales-order.service';
import { authenticate } from '@/server/middlewares/auth.middleware';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(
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

      const salesOrder = await salesOrderService.deliverSalesOrder(salesId);
      return NextResponse.json(salesOrder);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to deliver sales order' },
        { status: 400 }
      );
    }
  })(request);
}
