import { NextRequest, NextResponse } from 'next/server';
import { inventoryCheckService } from '@/server/services/inventory/inventory-check.service';
import { authenticate } from '@/server/middlewares/auth.middleware';
import { connectDB } from '@/server/db';

export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      const searchParams = request.nextUrl.searchParams;
      const page = parseInt(searchParams.get('page') || '1');
      const limit = parseInt(searchParams.get('limit') || '20');
      const status = searchParams.get('status') || undefined;
      const fromDate = searchParams.get('fromDate') 
        ? new Date(searchParams.get('fromDate')!) 
        : undefined;
      const toDate = searchParams.get('toDate') 
        ? new Date(searchParams.get('toDate')!) 
        : undefined;

      const result = await inventoryCheckService.getAll({
        page,
        limit,
        status,
        fromDate,
        toDate,
      });

      return NextResponse.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error: any) {
      console.error('Error in GET /api/inventory-checks:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch inventory checks' },
        { status: 500 }
      );
    }
  })(request);
}

export async function POST(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      const body = await authReq.json();
      const user = (authReq as any).user;

      // Validation
      if (!body.details || !Array.isArray(body.details) || body.details.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Chi tiết kiểm kê không được để trống' },
          { status: 400 }
        );
      }

      for (const detail of body.details) {
        if (!detail.productId || detail.actualQuantity === undefined) {
          return NextResponse.json(
            { success: false, error: 'Thiếu thông tin sản phẩm hoặc số lượng thực tế' },
            { status: 400 }
          );
        }
      }

      const inventoryCheck = await inventoryCheckService.create({
        checkDate: body.checkDate ? new Date(body.checkDate) : undefined,
        notes: body.notes,
        createdByUserID: user.userID,
        details: body.details,
      });

      return NextResponse.json({
        success: true,
        data: inventoryCheck,
      });
    } catch (error: any) {
      console.error('Error in POST /api/inventory-checks:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to create inventory check' },
        { status: 500 }
      );
    }
  })(request);
}
