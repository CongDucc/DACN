import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { authenticate, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';
import { userService } from '@/server/services/user/user.service';
import { ROLES } from '@/server/types/auth.types';

/**
 * GET /api/users/stats
 * Get user statistics (Admin only)
 */
export const GET = authenticate(async (req: AuthenticatedRequest) => {
  try {
    await connectDB();

    const user = req.user!;

    // Only Admin can view stats
    if (user.roleID !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Chỉ Admin mới có quyền xem thống kê' },
        { status: 403 }
      );
    }

    const stats = await userService.getStats();

    return NextResponse.json(stats, { status: 200 });
  } catch (error: any) {
    console.error('Get user stats error:', error);
    return NextResponse.json(
      { error: error.message || 'Lỗi lấy thống kê users' },
      { status: 500 }
    );
  }
});
