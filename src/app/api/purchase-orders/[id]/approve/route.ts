import { NextRequest, NextResponse } from 'next/server';
import { purchaseOrderService } from '@/server/services/purchase-order/purchase-order.service';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * POST /api/purchase-orders/[id]/approve
 * Approve purchase order and update stock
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

    await purchaseOrderService.approvePurchaseOrder(id);

    return NextResponse.json(
      successResponse({ message: 'Purchase order approved successfully' })
    );
  } catch (error: any) {
    console.error('Error approving purchase order:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to approve purchase order'),
      { status: 400 }
    );
  }
}
