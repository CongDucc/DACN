import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { authService } from '@/server/services/auth/auth.service';
import { LoginCredentials } from '@/server/types/auth.types';

/**
 * POST /api/auth/login
 * Login user và trả về JWT token
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    // Parse request body
    const body: LoginCredentials = await request.json();

    // Validate input
    if (!body.username || !body.password) {
      return NextResponse.json(
        { error: 'Username và password không được để trống' },
        { status: 400 }
      );
    }

    // Login
    const authResponse = await authService.login(body);

    return NextResponse.json(authResponse, { status: 200 });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: error.message || 'Đăng nhập thất bại' },
      { status: 401 }
    );
  }
}
