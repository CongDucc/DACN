import { NextRequest, NextResponse } from 'next/server';
import { purchaseOrderService } from '@/server/services/purchase-order/purchase-order.service';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * POST /api/purchase-orders/[id]/cancel
 * Cancel purchase order
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam);
    
    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid purchase order ID'),
        { status: 400 }
      );
    }

    await purchaseOrderService.cancelPurchaseOrder(id);

    return NextResponse.json(
      successResponse({ message: 'Purchase order cancelled successfully' })
    );
  } catch (error: any) {
    console.error('Error cancelling purchase order:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to cancel purchase order'),
      { status: 400 }
    );
  }
}
