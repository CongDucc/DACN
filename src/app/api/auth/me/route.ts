import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { authenticate, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';

/**
 * GET /api/auth/me
 * Get current logged-in user info
 */
export const GET = authenticate(async (req: AuthenticatedRequest) => {
  try {
    await connectDB();

    const user = req.user;
    if (!user) {
      return NextResponse.json({ error: 'User không xác định' }, { status: 401 });
    }

    return NextResponse.json(
      {
        user: {
          userID: user.userID,
          username: user.username,
          roleID: user.roleID,
          roleName: user.roleName,
          permissions: user.permissions,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Get current user error:', error);
    return NextResponse.json(
      { error: error.message || 'Lỗi lấy thông tin user' },
      { status: 500 }
    );
  }
});
