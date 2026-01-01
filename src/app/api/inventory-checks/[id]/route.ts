import { NextRequest, NextResponse } from 'next/server';
import { inventoryCheckService } from '@/server/services/inventory/inventory-check.service';
import { authenticate } from '@/server/middlewares/auth.middleware';
import { connectDB } from '@/server/db';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      const { id } = await params;
      const checkId = parseInt(id);

      if (isNaN(checkId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid check ID' },
          { status: 400 }
        );
      }

      const inventoryCheck = await inventoryCheckService.getById(checkId);

      return NextResponse.json({
        success: true,
        data: inventoryCheck,
      });
    } catch (error: any) {
      console.error('Error in GET /api/inventory-checks/[id]:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch inventory check' },
        { status: error.message === 'Không tìm thấy phiếu kiểm kê' ? 404 : 500 }
      );
    }
  })(request);
}
