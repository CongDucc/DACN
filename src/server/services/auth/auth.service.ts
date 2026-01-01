import jwt from 'jsonwebtoken';
import User, { IUser } from '@/server/models/user.model';
import {
  LoginCredentials,
  AuthResponse,
  JWTPayload,
  ROLE_PERMISSIONS,
  ROLE_NAMES,
} from '@/server/types/auth.types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

class AuthService {
  /**
   * Login user
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { username, password } = credentials;

    // Validate input
    if (!username || !password) {
      throw new Error('Username và password không được để trống');
    }

    // Find user by username
    const user = await User.findOne({ username }).lean();
    if (!user) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên');
    }

    // Get User document to use comparePassword method
    const userDoc = await User.findOne({ username });
    if (!userDoc) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    // Compare password
    const isPasswordValid = await userDoc.comparePassword(password);
    if (!isPasswordValid) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    // Get role name and permissions from constants
    const roleName = ROLE_NAMES[user.roleID as keyof typeof ROLE_NAMES] || 'Unknown';
    const permissions = ROLE_PERMISSIONS[user.roleID] || [];

    // Update last login
    await User.updateOne({ userID: user.userID }, { lastLogin: new Date() });

    // Generate JWT token
    const payload: JWTPayload = {
      userID: user.userID,
      username: user.username,
      roleID: user.roleID,
      roleName,
      permissions,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);

    // Return auth response
    return {
      user: {
        userID: user.userID,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        roleID: user.roleID,
        roleName,
        permissions,
      },
      token,
    };
  }

  /**
   * Verify JWT token
   */
  verifyToken(token: string): JWTPayload {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
      return decoded;
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token đã hết hạn. Vui lòng đăng nhập lại');
      }
      throw new Error('Token không hợp lệ');
    }
  }

  /**
   * Check if user has permission
   */
  hasPermission(userPermissions: string[], requiredPermission: string): boolean {
    return userPermissions.includes(requiredPermission);
  }

  /**
   * Check if user has any of the permissions
   */
  hasAnyPermission(userPermissions: string[], requiredPermissions: string[]): boolean {
    return requiredPermissions.some((perm) => userPermissions.includes(perm));
  }

  /**
   * Check if user has all permissions
   */
  hasAllPermissions(userPermissions: string[], requiredPermissions: string[]): boolean {
    return requiredPermissions.every((perm) => userPermissions.includes(perm));
  }
}

export const authService = new AuthService();
