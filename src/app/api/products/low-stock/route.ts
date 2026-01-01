import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';

/**
 * GET /api/products/low-stock - Get low stock products
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const threshold = parseInt(searchParams.get('threshold') || '10');

    const products = await productService.getLowStockProducts(threshold);

    return NextResponse.json(
      successResponse(products, 'Low stock products retrieved successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/products/low-stock error:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to retrieve low stock products'),
      { status: 500 }
    );
  }
}
