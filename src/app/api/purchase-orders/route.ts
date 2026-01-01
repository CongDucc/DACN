import { NextRequest, NextResponse } from 'next/server';
import { purchaseOrderService } from '@/server/services/purchase-order/purchase-order.service';
import { successResponse, errorResponse } from '@/lib/api';
import { authenticate, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';

/**
 * GET /api/purchase-orders
 * Get all purchase orders with filters
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const supplierID = searchParams.get('supplierID') 
      ? parseInt(searchParams.get('supplierID')!) 
      : undefined;
    const status = searchParams.get('status') as any;
    const startDate = searchParams.get('startDate') 
      ? new Date(searchParams.get('startDate')!) 
      : undefined;
    const endDate = searchParams.get('endDate') 
      ? new Date(searchParams.get('endDate')!) 
      : undefined;

    const result = await purchaseOrderService.getAllPurchaseOrders(page, limit, {
      supplierID,
      status,
      startDate,
      endDate,
    });

    return NextResponse.json(successResponse(result));
  } catch (error: any) {
    console.error('Error fetching purchase orders:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to fetch purchase orders'),
      { status: 500 }
    );
  }
}

/**
 * POST /api/purchase-orders
 * Create new purchase order from parsed Excel data
 */
export async function POST(request: NextRequest) {
  return authenticate(async (authReq: AuthenticatedRequest) => {
    try {
      const body = await request.json();
      const user = authReq.user!;
      
      const { 
        supplierID, 
        items, 
        notes, 
        importedFileName, 
        status,
        depositAmount,
        paidAmount,
        remainingAmount,
        paymentStatus
      } = body;

      if (!supplierID) {
        return NextResponse.json(
          errorResponse('SupplierID is required'),
          { status: 400 }
        );
      }

      if (!items || !Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          errorResponse('Items array is required and must not be empty'),
          { status: 400 }
        );
      }

      const purchaseOrder = await purchaseOrderService.createPurchaseOrder({
        supplierID,
        items,
        notes,
        importedFileName,
        createdByUserID: user.userID,
        status,
        depositAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
      });

      return NextResponse.json(successResponse(purchaseOrder), { status: 201 });
    } catch (error: any) {
      console.error('Error creating purchase order:', error);
      return NextResponse.json(
        errorResponse(error.message || 'Failed to create purchase order'),
        { status: 400 }
      );
    }
  })(request);
}
