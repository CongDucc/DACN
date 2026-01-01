import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { authenticate, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';
import { userService } from '@/server/services/user/user.service';

/**
 * POST /api/users/[id]/change-password
 * Change user password
 */
export const POST = authenticate(async (
  req: AuthenticatedRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    await connectDB();

    const user = req.user!;
    const { id } = await params;
    const body = await req.json();

    if (!body.newPassword) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp mật khẩu mới' },
        { status: 400 }
      );
    }

    const result = await userService.changePassword(
      parseInt(id),
      body.newPassword,
      user.userID
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error('Change password error:', error);
    return NextResponse.json(
      { error: error.message || 'Lỗi đổi mật khẩu' },
      { status: 400 }
    );
  }
});
