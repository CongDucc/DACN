import { NextRequest, NextResponse } from 'next/server';
import { purchaseOrderService } from '@/server/services/purchase-order/purchase-order.service';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * GET /api/purchase-orders/[id]
 * Get single purchase order with details
 */
export async function GET(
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

    const purchaseOrder = await purchaseOrderService.getPurchaseOrderById(id);

    return NextResponse.json(successResponse(purchaseOrder));
  } catch (error: any) {
    console.error('Error fetching purchase order:', error);
    
    if (error.message.includes('không tồn tại')) {
      return NextResponse.json(errorResponse(error.message), { status: 404 });
    }
    
    return NextResponse.json(
      errorResponse(error.message || 'Failed to fetch purchase order'),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/purchase-orders/[id]
 * Delete purchase order
 */
export async function DELETE(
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

    await purchaseOrderService.deletePurchaseOrder(id);

    return NextResponse.json(
      successResponse({ message: 'Purchase order deleted successfully' })
    );
  } catch (error: any) {
    console.error('Error deleting purchase order:', error);
    
    if (error.message.includes('không tồn tại')) {
      return NextResponse.json(errorResponse(error.message), { status: 404 });
    }
    
    return NextResponse.json(
      errorResponse(error.message || 'Failed to delete purchase order'),
      { status: 400 }
    );
  }
}
