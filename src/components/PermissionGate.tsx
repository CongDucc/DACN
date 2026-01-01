import { ReactNode } from 'react';
import { usePermissions } from '@/lib/hooks/usePermissions';

interface PermissionGateProps {
  permission: string | string[];
  children: ReactNode;
  fallback?: ReactNode;
  requireAll?: boolean; // true = require all permissions, false = require any permission
}

/**
 * Component để ẩn/hiện nội dung dựa trên quyền
 * 
 * @example
 * <PermissionGate permission="create_product">
 *   <button>Thêm sản phẩm</button>
 * </PermissionGate>
 * 
 * @example
 * <PermissionGate permission={["edit_product", "delete_product"]} requireAll={false}>
 *   <button>Chỉnh sửa</button>
 * </PermissionGate>
 */
export function PermissionGate({
  permission,
  children,
  fallback = null,
  requireAll = false,
}: PermissionGateProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();

  let hasAccess = false;

  if (Array.isArray(permission)) {
    hasAccess = requireAll
      ? hasAllPermissions(permission)
      : hasAnyPermission(permission);
  } else {
    hasAccess = hasPermission(permission);
  }

  return hasAccess ? <>{children}</> : <>{fallback}</>;
}

/**
 * Component để disable button dựa trên quyền
 */
interface PermissionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  permission: string;
  children: ReactNode;
}

export function PermissionButton({
  permission,
  children,
  disabled,
  ...props
}: PermissionButtonProps) {
  const { hasPermission } = usePermissions();
  const canAccess = hasPermission(permission);

  return (
    <button {...props} disabled={disabled || !canAccess}>
      {children}
    </button>
  );
}
