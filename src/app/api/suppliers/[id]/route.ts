import { NextRequest, NextResponse } from 'next/server';
import { supplierService } from '@/server/services/supplier/supplier.service';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * GET /api/suppliers/[id]
 * Get single supplier by ID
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
        errorResponse('Invalid supplier ID'),
        { status: 400 }
      );
    }

    const supplier = await supplierService.getSupplierById(id);

    return NextResponse.json(successResponse(supplier));
  } catch (error: any) {
    console.error('Error fetching supplier:', error);
    
    if (error.message === 'Supplier not found') {
      return NextResponse.json(errorResponse(error.message), { status: 404 });
    }
    
    return NextResponse.json(
      errorResponse(error.message || 'Failed to fetch supplier'),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/suppliers/[id]
 * Update supplier
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam);
    
    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid supplier ID'),
        { status: 400 }
      );
    }

    const body = await request.json();

    const supplier = await supplierService.updateSupplier(id, body);

    return NextResponse.json(successResponse(supplier));
  } catch (error: any) {
    console.error('Error updating supplier:', error);
    
    if (error.message === 'Supplier not found') {
      return NextResponse.json(errorResponse(error.message), { status: 404 });
    }
    
    return NextResponse.json(
      errorResponse(error.message || 'Failed to update supplier'),
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/suppliers/[id]
 * Delete supplier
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
        errorResponse('Invalid supplier ID'),
        { status: 400 }
      );
    }

    await supplierService.deleteSupplier(id);

    return NextResponse.json(successResponse({ message: 'Supplier deleted successfully' }));
  } catch (error: any) {
    console.error('Error deleting supplier:', error);
    
    if (error.message === 'Supplier not found') {
      return NextResponse.json(errorResponse(error.message), { status: 404 });
    }
    
    return NextResponse.json(
      errorResponse(error.message || 'Failed to delete supplier'),
      { status: 500 }
    );
  }
}
