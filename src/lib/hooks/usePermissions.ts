import { useAuth } from '@/lib/contexts/AuthContext';
import { hasPermission as checkPermission, ROLES, PERMISSIONS } from '@/lib/constants/permissions';

/**
 * Hook để kiểm tra quyền hạn của user
 */
export function usePermissions() {
  const { user } = useAuth();
  const userRoleID = user?.roleID || 0;

  /**
   * Kiểm tra user có quyền cụ thể không
   */
  const hasPermission = (permission: string): boolean => {
    return checkPermission(userRoleID, permission);
  };

  /**
   * Kiểm tra user có ít nhất một trong các quyền không
   */
  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(permission => checkPermission(userRoleID, permission));
  };

  /**
   * Kiểm tra user có tất cả các quyền không
   */
  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(permission => checkPermission(userRoleID, permission));
  };

  /**
   * Kiểm tra user có phải Admin không
   */
  const isAdmin = (): boolean => {
    return userRoleID === ROLES.ADMIN;
  };

  /**
   * Kiểm tra user có phải Manager không
   */
  const isManager = (): boolean => {
    return userRoleID === ROLES.MANAGER;
  };

  /**
   * Kiểm tra user có phải Staff không
   */
  const isStaff = (): boolean => {
    return userRoleID === ROLES.STAFF;
  };

  /**
   * Kiểm tra user có quyền xem
   */
  const canView = (resource: string): boolean => {
    const permission = `view_${resource}`;
    return hasPermission(permission);
  };

  /**
   * Kiểm tra user có quyền tạo
   */
  const canCreate = (resource: string): boolean => {
    const permission = `create_${resource}`;
    return hasPermission(permission);
  };

  /**
   * Kiểm tra user có quyền sửa
   */
  const canEdit = (resource: string): boolean => {
    const permission = `edit_${resource}`;
    return hasPermission(permission);
  };

  /**
   * Kiểm tra user có quyền xóa
   */
  const canDelete = (resource: string): boolean => {
    const permission = `delete_${resource}`;
    return hasPermission(permission);
  };

  /**
   * Kiểm tra user có quyền duyệt
   */
  const canApprove = (resource: string): boolean => {
    const permission = `approve_${resource}`;
    return hasPermission(permission);
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
    isManager,
    isStaff,
    canView,
    canCreate,
    canEdit,
    canDelete,
    canApprove,
    PERMISSIONS,
  };
}
