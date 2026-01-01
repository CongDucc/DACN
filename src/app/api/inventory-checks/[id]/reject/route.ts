import { NextRequest, NextResponse } from 'next/server';
import { inventoryCheckService } from '@/server/services/inventory/inventory-check.service';
import { authenticate } from '@/server/middlewares/auth.middleware';
import { connectDB } from '@/server/db';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function PUT(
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

      const body = await authReq.json();
      const user = (authReq as any).user;

      const inventoryCheck = await inventoryCheckService.reject(
        checkId,
        user.userID,
        body.notes
      );

      return NextResponse.json({
        success: true,
        data: inventoryCheck,
        message: 'Phiếu kiểm kê đã bị từ chối',
      });
    } catch (error: any) {
      console.error('Error in PUT /api/inventory-checks/[id]/reject:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to reject inventory check' },
        { status: 400 }
      );
    }
  })(request);
}
