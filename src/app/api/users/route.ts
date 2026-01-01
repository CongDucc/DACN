import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { authenticate, requireRole, AuthenticatedRequest } from '@/server/middlewares/auth.middleware';
import { userService } from '@/server/services/user/user.service';
import { ROLES } from '@/server/types/auth.types';

/**
 * GET /api/users
 * Get all users (Admin only)
 */
export const GET = authenticate(async (req: AuthenticatedRequest) => {
  try {
    await connectDB();

    const user = req.user!;

    // Only Admin can view all users
    if (user.roleID !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Chỉ Admin mới có quyền xem danh sách users' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const filters = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      search: searchParams.get('search') || undefined,
      roleID: searchParams.get('roleID') ? parseInt(searchParams.get('roleID')!) : undefined,
      isActive: searchParams.get('isActive') === 'true' ? true : searchParams.get('isActive') === 'false' ? false : undefined,
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc',
    };

    const result = await userService.getUsers(filters);

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: error.message || 'Lỗi lấy danh sách users' },
      { status: 500 }
    );
  }
});

/**
 * POST /api/users
 * Create new user (Admin only)
 */
export const POST = authenticate(async (req: AuthenticatedRequest) => {
  try {
    await connectDB();

    const user = req.user!;

    // Only Admin can create users
    if (user.roleID !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Chỉ Admin mới có quyền tạo tài khoản' },
        { status: 403 }
      );
    }

    const body = await req.json();

    const newUser = await userService.createUser(body, user.roleID);

    return NextResponse.json(newUser, { status: 201 });
  } catch (error: any) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { error: error.message || 'Lỗi tạo user' },
      { status: 400 }
    );
  }
});
