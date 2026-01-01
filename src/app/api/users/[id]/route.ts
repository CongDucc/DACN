import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { authenticate, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';
import { userService } from '@/server/services/user/user.service';
import { ROLES } from '@/server/types/auth.types';

/**
 * GET /api/users/[id]
 * Get user by ID (Admin only)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return authenticate(async (authReq: AuthenticatedRequest) => {
    try {
      await connectDB();

      const user = authReq.user!;
      const { id } = await params;

    // Only Admin can view user details
    if (user.roleID !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Chỉ Admin mới có quyền xem thông tin user' },
        { status: 403 }
      );
    }

    const userDetail = await userService.getUserById(parseInt(id));

      return NextResponse.json(userDetail, { status: 200 });
    } catch (error: any) {
      console.error('Get user error:', error);
      return NextResponse.json(
        { error: error.message || 'Lỗi lấy thông tin user' },
        { status: 404 }
      );
    }
  })(req);
}

/**
 * PUT /api/users/[id]
 * Update user (Admin only)
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return authenticate(async (authReq: AuthenticatedRequest) => {
    try {
      await connectDB();

      const user = authReq.user!;
      const { id } = await params;

    // Only Admin can update users
    if (user.roleID !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Chỉ Admin mới có quyền cập nhật user' },
        { status: 403 }
      );
    }

    const body = await req.json();

    const updated = await userService.updateUser(parseInt(id), body, user.roleID);

      return NextResponse.json(updated, { status: 200 });
    } catch (error: any) {
      console.error('Update user error:', error);
      return NextResponse.json(
        { error: error.message || 'Lỗi cập nhật user' },
        { status: 400 }
      );
    }
  })(req);
}

/**
 * DELETE /api/users/[id]
 * Delete user (Admin only)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return authenticate(async (authReq: AuthenticatedRequest) => {
    try {
      await connectDB();

      const user = authReq.user!;
      const { id } = await params;

    // Only Admin can delete users
    if (user.roleID !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Chỉ Admin mới có quyền xóa user' },
        { status: 403 }
      );
    }

    // Cannot delete yourself
    if (user.userID === parseInt(id)) {
      return NextResponse.json(
        { error: 'Không thể xóa chính mình' },
        { status: 400 }
      );
    }

    const result = await userService.deleteUser(parseInt(id), user.roleID);

      return NextResponse.json(result, { status: 200 });
    } catch (error: any) {
      console.error('Delete user error:', error);
      return NextResponse.json(
        { error: error.message || 'Lỗi xóa user' },
        { status: 400 }
      );
    }
  })(req);
}
