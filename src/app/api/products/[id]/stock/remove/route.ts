import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';
import { RemoveStockRequest } from '@/types/api';

/**
 * POST /api/products/[id]/stock/remove - Remove stock (decrement)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid product ID'),
        { status: 400 }
      );
    }

    const body: RemoveStockRequest = await request.json();

    const product = await productService.removeStock(id, body.amount);

    return NextResponse.json(
      successResponse(product, 'Stock removed successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`POST /api/products/${params.id}/stock/remove error:`, error);

    if (error.message === 'Product not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    if (error.message.includes('must be greater than') || error.message.includes('Insufficient stock')) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to remove stock'),
      { status: 500 }
    );
  }
}
