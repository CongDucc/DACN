import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';

/**
 * GET /api/products/out-of-stock - Get out of stock products
 */
export async function GET(request: NextRequest) {
  try {
    const products = await productService.getOutOfStockProducts();

    return NextResponse.json(
      successResponse(products, 'Out of stock products retrieved successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/products/out-of-stock error:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to retrieve out of stock products'),
      { status: 500 }
    );
  }
}
