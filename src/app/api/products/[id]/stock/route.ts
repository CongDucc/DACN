import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';
import { UpdateStockRequest, AddStockRequest, RemoveStockRequest } from '@/types/api';

/**
 * PUT /api/products/[id]/stock - Update product stock (set absolute value)
 */
export async function PUT(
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

    const body: UpdateStockRequest = await request.json();

    const product = await productService.updateStock(id, body.quantity);

    return NextResponse.json(
      successResponse(product, 'Stock updated successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`PUT /api/products/${params.id}/stock error:`, error);

    if (error.message === 'Product not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    if (error.message.includes('cannot be negative')) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to update stock'),
      { status: 500 }
    );
  }
}

/**
 * POST /api/products/[id]/stock/add - Add stock (increment)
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

    const body: AddStockRequest = await request.json();

    const product = await productService.addStock(id, body.amount);

    return NextResponse.json(
      successResponse(product, 'Stock added successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`POST /api/products/${params.id}/stock/add error:`, error);

    if (error.message === 'Product not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    if (error.message.includes('must be greater than')) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to add stock'),
      { status: 500 }
    );
  }
}
