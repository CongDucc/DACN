import { userRepository, UserFilters } from '@/server/repositories/user/user.repository';
import { IUser } from '@/server/models/user.model';
import { ROLES, ROLE_NAMES } from '@/server/types/auth.types';

export interface CreateUserDto {
  username: string;
  password: string;
  fullName: string;
  email?: string;
  roleID: number;
  mobilePhone?: string;
  isActive?: boolean;
}

export interface UpdateUserDto {
  fullName?: string;
  email?: string;
  roleID?: number;
  mobilePhone?: string;
  isActive?: boolean;
}

class UserService {
  /**
   * Get all users with filters
   */
  async getUsers(filters: UserFilters) {
    return userRepository.findAll(filters);
  }

  /**
   * Get user by ID
   */
  async getUserById(userID: number) {
    const user = await userRepository.findById(userID);
    if (!user) {
      throw new Error('User không tồn tại');
    }

    return {
      ...user,
      roleName: ROLE_NAMES[user.roleID as keyof typeof ROLE_NAMES],
    };
  }

  /**
   * Create new user
   */
  async createUser(data: CreateUserDto, creatorRoleID: number) {
    // Only Admin can create users
    if (creatorRoleID !== ROLES.ADMIN) {
      throw new Error('Chỉ Admin mới có quyền tạo tài khoản');
    }

    // Validate username
    if (!data.username || data.username.length < 3) {
      throw new Error('Username phải có ít nhất 3 ký tự');
    }

    // Check username exists
    const existingUser = await userRepository.findByUsername(data.username);
    if (existingUser) {
      throw new Error('Username đã tồn tại');
    }

    // Check email exists (if provided)
    if (data.email) {
      const existingEmail = await userRepository.findByEmail(data.email);
      if (existingEmail) {
        throw new Error('Email đã được sử dụng');
      }
    }

    // Validate password
    if (!data.password || data.password.length < 6) {
      throw new Error('Password phải có ít nhất 6 ký tự');
    }

    // Validate roleID
    if (![ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.WAREHOUSE_STAFF].includes(data.roleID as 1 | 2 | 3)) {
      throw new Error('Role không hợp lệ');
    }

    // Create user
    const user = await userRepository.create({
      ...data,
      isActive: data.isActive ?? true,
    });

    return {
      ...user,
      roleName: ROLE_NAMES[user.roleID as keyof typeof ROLE_NAMES],
    };
  }

  /**
   * Update user
   */
  async updateUser(userID: number, data: UpdateUserDto, updaterRoleID: number) {
    // Only Admin can update users
    if (updaterRoleID !== ROLES.ADMIN) {
      throw new Error('Chỉ Admin mới có quyền cập nhật tài khoản');
    }

    // Check user exists
    const existingUser = await userRepository.findById(userID);
    if (!existingUser) {
      throw new Error('User không tồn tại');
    }

    // Check email if changed
    if (data.email && data.email !== existingUser.email) {
      const duplicateEmail = await userRepository.findByEmail(data.email);
      if (duplicateEmail) {
        throw new Error('Email đã được sử dụng');
      }
    }

    // Validate roleID if changed
    if (data.roleID && ![ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.WAREHOUSE_STAFF].includes(data.roleID as 1 | 2 | 3)) {
      throw new Error('Role không hợp lệ');
    }

    // Update
    const updated = await userRepository.update(userID, data);
    if (!updated) {
      throw new Error('Cập nhật thất bại');
    }

    return {
      ...updated,
      roleName: ROLE_NAMES[updated.roleID as keyof typeof ROLE_NAMES],
    };
  }

  /**
   * Change password
   */
  async changePassword(userID: number, newPassword: string, requesterUserID: number) {
    // User can change their own password, or Admin can change anyone's password
    const requester = await userRepository.findById(requesterUserID);
    if (!requester) {
      throw new Error('Requester không tồn tại');
    }

    if (requester.roleID !== ROLES.ADMIN && requesterUserID !== userID) {
      throw new Error('Bạn chỉ có thể đổi mật khẩu của chính mình');
    }

    // Validate password
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password phải có ít nhất 6 ký tự');
    }

    const success = await userRepository.updatePassword(userID, newPassword);
    if (!success) {
      throw new Error('Đổi mật khẩu thất bại');
    }

    return { message: 'Đổi mật khẩu thành công' };
  }

  /**
   * Delete user
   */
  async deleteUser(userID: number, deleterRoleID: number) {
    // Only Admin can delete users
    if (deleterRoleID !== ROLES.ADMIN) {
      throw new Error('Chỉ Admin mới có quyền xóa tài khoản');
    }

    // Check user exists
    const user = await userRepository.findById(userID);
    if (!user) {
      throw new Error('User không tồn tại');
    }

    // Cannot delete yourself
    // (This check should be done in the API route with actual logged-in user ID)

    // Soft delete
    const success = await userRepository.softDelete(userID);
    if (!success) {
      throw new Error('Xóa user thất bại');
    }

    return { message: 'Xóa user thành công' };
  }

  /**
   * Get stats
   */
  async getStats() {
    const stats = await userRepository.getStatsByRole();
    const total = await userRepository.findAll({ limit: 1 });

    return {
      total: total.pagination.total,
      byRole: stats.map((s: any) => ({
        roleID: s.roleID,
        roleName: ROLE_NAMES[s.roleID as keyof typeof ROLE_NAMES],
        count: s.count,
        active: s.active,
      })),
    };
  }
}

export const userService = new UserService();
