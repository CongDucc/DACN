import { NextRequest, NextResponse } from 'next/server';
import { supplierService } from '@/server/services/supplier/supplier.service';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * GET /api/suppliers
 * Get all suppliers with pagination
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search') || undefined;
    const activeOnly = searchParams.get('activeOnly') === 'true';

    const result = await supplierService.getAllSuppliers(page, limit, { search, activeOnly });

    return NextResponse.json(successResponse(result));
  } catch (error: any) {
    console.error('Error fetching suppliers:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to fetch suppliers'),
      { status: 500 }
    );
  }
}

/**
 * POST /api/suppliers
 * Create new supplier
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const supplier = await supplierService.createSupplier(body);

    return NextResponse.json(successResponse(supplier), { status: 201 });
  } catch (error: any) {
    console.error('Error creating supplier:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to create supplier'),
      { status: 400 }
    );
  }
}
