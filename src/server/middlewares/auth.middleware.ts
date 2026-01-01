import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/server/services/auth/auth.service';
import { JWTPayload } from '@/server/types/auth.types';

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

/**
 * Middleware: Verify JWT token from Authorization header
 */
export function authenticate(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return async (req: AuthenticatedRequest): Promise<NextResponse> => {
    try {
      // Get token from Authorization header
      const authHeader = req.headers.get('authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json(
          { error: 'Unauthorized: Token không được cung cấp' },
          { status: 401 }
        );
      }

      const token = authHeader.substring(7); // Remove "Bearer " prefix

      // Verify token
      const decoded = authService.verifyToken(token);

      // Attach user info to request
      req.user = decoded;

      // Call next handler
      return handler(req);
    } catch (error: any) {
      return NextResponse.json(
        { error: `Unauthorized: ${error.message}` },
        { status: 401 }
      );
    }
  };
}

/**
 * Middleware: Check if user has required permission
 */
export function requirePermission(permission: string) {
  return (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return authenticate(async (req: AuthenticatedRequest): Promise<NextResponse> => {
      const user = req.user;
      if (!user) {
        return NextResponse.json(
          { error: 'Unauthorized: User không xác định' },
          { status: 401 }
        );
      }

      // Check permission
      if (!authService.hasPermission(user.permissions, permission)) {
        return NextResponse.json(
          { error: `Forbidden: Bạn không có quyền "${permission}"` },
          { status: 403 }
        );
      }

      // Call next handler
      return handler(req);
    });
  };
}

/**
 * Middleware: Check if user has ANY of the required permissions
 */
export function requireAnyPermission(permissions: string[]) {
  return (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return authenticate(async (req: AuthenticatedRequest): Promise<NextResponse> => {
      const user = req.user;
      if (!user) {
        return NextResponse.json(
          { error: 'Unauthorized: User không xác định' },
          { status: 401 }
        );
      }

      // Check any permission
      if (!authService.hasAnyPermission(user.permissions, permissions)) {
        return NextResponse.json(
          { error: `Forbidden: Bạn không có các quyền yêu cầu` },
          { status: 403 }
        );
      }

      // Call next handler
      return handler(req);
    });
  };
}

/**
 * Middleware: Check if user has ALL required permissions
 */
export function requireAllPermissions(permissions: string[]) {
  return (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return authenticate(async (req: AuthenticatedRequest): Promise<NextResponse> => {
      const user = req.user;
      if (!user) {
        return NextResponse.json(
          { error: 'Unauthorized: User không xác định' },
          { status: 401 }
        );
      }

      // Check all permissions
      if (!authService.hasAllPermissions(user.permissions, permissions)) {
        return NextResponse.json(
          { error: `Forbidden: Bạn không có đủ quyền yêu cầu` },
          { status: 403 }
        );
      }

      // Call next handler
      return handler(req);
    });
  };
}

/**
 * Middleware: Check if user has specific role
 */
export function requireRole(roleID: number) {
  return (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return authenticate(async (req: AuthenticatedRequest): Promise<NextResponse> => {
      const user = req.user;
      if (!user) {
        return NextResponse.json(
          { error: 'Unauthorized: User không xác định' },
          { status: 401 }
        );
      }

      // Check role
      if (user.roleID !== roleID) {
        return NextResponse.json(
          { error: `Forbidden: Bạn không có quyền truy cập chức năng này` },
          { status: 403 }
        );
      }

      // Call next handler
      return handler(req);
    });
  };
}
