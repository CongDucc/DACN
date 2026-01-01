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

      const user = (authReq as any).user;

      const inventoryCheck = await inventoryCheckService.approve(checkId, user.userID);

      return NextResponse.json({
        success: true,
        data: inventoryCheck,
        message: 'Phiếu kiểm kê đã được duyệt và tồn kho đã được cập nhật',
      });
    } catch (error: any) {
      console.error('Error in PUT /api/inventory-checks/[id]/approve:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to approve inventory check' },
        { status: 400 }
      );
    }
  })(request);
}
