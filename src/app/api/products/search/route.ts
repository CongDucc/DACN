import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';

/**
 * GET /api/products/search - Search products
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get('q') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const result = await productService.searchProducts(q, page, limit);

    return NextResponse.json(
      successResponse(result.data, 'Search completed successfully', result.pagination),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/products/search error:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to search products'),
      { status: 500 }
    );
  }
}
