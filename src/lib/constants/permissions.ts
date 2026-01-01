/**
 * Permission Constants
 * Định nghĩa các quyền trong hệ thống WMS
 */

// Role IDs
export const ROLES = {
  ADMIN: 1,
  MANAGER: 2,
  STAFF: 3,
} as const;

// Role Names
export const ROLE_NAMES = {
  [ROLES.ADMIN]: 'Admin',
  [ROLES.MANAGER]: 'Manager',
  [ROLES.STAFF]: 'Staff',
} as const;

/**
 * STAFF (roleID: 3):
 * - Tạo đơn (cần duyệt từ Manager/Admin)
 * - Không được xem: Dashboard, Công nợ khách hàng, Công nợ nhà cung cấp
 * - Xem được: Báo cáo tồn kho, Sản phẩm
 * - Quản lý bán hàng: Xem, Thêm, Sửa (không được xóa, không được duyệt)
 * - Đơn mua hàng: Xem, Thêm, Sửa (không được duyệt)
 * - Kiểm kê định kỳ: Xem, Thêm (không được duyệt, không được xóa)
 * - Khách hàng: Xem, Thêm (không được sửa, không được xóa)
 * - Không truy cập: Quản lý tài khoản
 */

/**
 * MANAGER (roleID: 2):
 * - Mọi thứ ngoại trừ Quản lý tài khoản
 * - Có thể duyệt đơn, xóa dữ liệu
 */

/**
 * ADMIN (roleID: 1):
 * - Toàn quyền truy cập tất cả tính năng
 */

export const PERMISSIONS = {
  // Dashboard
  VIEW_DASHBOARD: 'view_dashboard',

  // Sales Orders
  VIEW_SALES_ORDERS: 'view_sales_orders',
  CREATE_SALES_ORDER: 'create_sales_order',
  EDIT_SALES_ORDER: 'edit_sales_order',
  DELETE_SALES_ORDER: 'delete_sales_order',
  APPROVE_SALES_ORDER: 'approve_sales_order',

  // Purchase Orders
  VIEW_PURCHASE_ORDERS: 'view_purchase_orders',
  CREATE_PURCHASE_ORDER: 'create_purchase_order',
  EDIT_PURCHASE_ORDER: 'edit_purchase_order',
  DELETE_PURCHASE_ORDER: 'delete_purchase_order',
  APPROVE_PURCHASE_ORDER: 'approve_purchase_order',

  // Inventory Checks
  VIEW_INVENTORY_CHECKS: 'view_inventory_checks',
  CREATE_INVENTORY_CHECK: 'create_inventory_check',
  EDIT_INVENTORY_CHECK: 'edit_inventory_check',
  DELETE_INVENTORY_CHECK: 'delete_inventory_check',
  APPROVE_INVENTORY_CHECK: 'approve_inventory_check',

  // Products
  VIEW_PRODUCTS: 'view_products',
  CREATE_PRODUCT: 'create_product',
  EDIT_PRODUCT: 'edit_product',
  DELETE_PRODUCT: 'delete_product',

  // Categories
  VIEW_CATEGORIES: 'view_categories',
  CREATE_CATEGORY: 'create_category',
  EDIT_CATEGORY: 'edit_category',
  DELETE_CATEGORY: 'delete_category',

  // Customers
  VIEW_CUSTOMERS: 'view_customers',
  CREATE_CUSTOMER: 'create_customer',
  EDIT_CUSTOMER: 'edit_customer',
  DELETE_CUSTOMER: 'delete_customer',

  // Suppliers
  VIEW_SUPPLIERS: 'view_suppliers',
  CREATE_SUPPLIER: 'create_supplier',
  EDIT_SUPPLIER: 'edit_supplier',
  DELETE_SUPPLIER: 'delete_supplier',

  // Reports
  VIEW_INVENTORY_REPORT: 'view_inventory_report',
  VIEW_SALES_REPORT: 'view_sales_report',
  VIEW_CUSTOMER_REPORT: 'view_customer_report',

  // Receivables & Payables
  VIEW_RECEIVABLES: 'view_receivables',
  MANAGE_RECEIVABLES: 'manage_receivables',
  VIEW_PAYABLES: 'view_payables',
  MANAGE_PAYABLES: 'manage_payables',

  // User Management
  VIEW_USERS: 'view_users',
  CREATE_USER: 'create_user',
  EDIT_USER: 'edit_user',
  DELETE_USER: 'delete_user',
  VIEW_ROLES: 'view_roles',
} as const;

// Permission mapping by role
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    // Admin có toàn bộ quyền
    ...Object.values(PERMISSIONS),
  ],

  [ROLES.MANAGER]: [
    // Manager có mọi quyền trừ quản lý tài khoản
    PERMISSIONS.VIEW_DASHBOARD,
    
    // Sales Orders - Full access
    PERMISSIONS.VIEW_SALES_ORDERS,
    PERMISSIONS.CREATE_SALES_ORDER,
    PERMISSIONS.EDIT_SALES_ORDER,
    PERMISSIONS.DELETE_SALES_ORDER,
    PERMISSIONS.APPROVE_SALES_ORDER,

    // Purchase Orders - Full access
    PERMISSIONS.VIEW_PURCHASE_ORDERS,
    PERMISSIONS.CREATE_PURCHASE_ORDER,
    PERMISSIONS.EDIT_PURCHASE_ORDER,
    PERMISSIONS.DELETE_PURCHASE_ORDER,
    PERMISSIONS.APPROVE_PURCHASE_ORDER,

    // Inventory Checks - Full access
    PERMISSIONS.VIEW_INVENTORY_CHECKS,
    PERMISSIONS.CREATE_INVENTORY_CHECK,
    PERMISSIONS.EDIT_INVENTORY_CHECK,
    PERMISSIONS.DELETE_INVENTORY_CHECK,
    PERMISSIONS.APPROVE_INVENTORY_CHECK,

    // Products - Full access
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.EDIT_PRODUCT,
    PERMISSIONS.DELETE_PRODUCT,

    // Categories - Full access
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.CREATE_CATEGORY,
    PERMISSIONS.EDIT_CATEGORY,
    PERMISSIONS.DELETE_CATEGORY,

    // Customers - Full access
    PERMISSIONS.VIEW_CUSTOMERS,
    PERMISSIONS.CREATE_CUSTOMER,
    PERMISSIONS.EDIT_CUSTOMER,
    PERMISSIONS.DELETE_CUSTOMER,

    // Suppliers - Full access
    PERMISSIONS.VIEW_SUPPLIERS,
    PERMISSIONS.CREATE_SUPPLIER,
    PERMISSIONS.EDIT_SUPPLIER,
    PERMISSIONS.DELETE_SUPPLIER,

    // Reports - Full access
    PERMISSIONS.VIEW_INVENTORY_REPORT,
    PERMISSIONS.VIEW_SALES_REPORT,
    PERMISSIONS.VIEW_CUSTOMER_REPORT,

    // Receivables & Payables - Full access
    PERMISSIONS.VIEW_RECEIVABLES,
    PERMISSIONS.MANAGE_RECEIVABLES,
    PERMISSIONS.VIEW_PAYABLES,
    PERMISSIONS.MANAGE_PAYABLES,
  ],

  [ROLES.STAFF]: [
    // Staff - Quyền hạn chế
    // NO Dashboard access
    // NO Receivables/Payables access
    // NO User Management access

    // Sales Orders - View, Create, Edit only (no delete, no approve)
    PERMISSIONS.VIEW_SALES_ORDERS,
    PERMISSIONS.CREATE_SALES_ORDER,
    PERMISSIONS.EDIT_SALES_ORDER,

    // Purchase Orders - View, Create, Edit only (no approve)
    PERMISSIONS.VIEW_PURCHASE_ORDERS,
    PERMISSIONS.CREATE_PURCHASE_ORDER,
    PERMISSIONS.EDIT_PURCHASE_ORDER,

    // Inventory Checks - View, Create only (no edit, no delete, no approve)
    PERMISSIONS.VIEW_INVENTORY_CHECKS,
    PERMISSIONS.CREATE_INVENTORY_CHECK,

    // Products - View only
    PERMISSIONS.VIEW_PRODUCTS,

    // Categories - View only
    PERMISSIONS.VIEW_CATEGORIES,

    // Customers - View, Create only (no edit, no delete)
    PERMISSIONS.VIEW_CUSTOMERS,
    PERMISSIONS.CREATE_CUSTOMER,

    // Suppliers - View only
    PERMISSIONS.VIEW_SUPPLIERS,

    // Reports - Inventory only
    PERMISSIONS.VIEW_INVENTORY_REPORT,
  ],
} as const;

// Helper function to check if a role has a permission
export function hasPermission(roleID: number, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[roleID as keyof typeof ROLE_PERMISSIONS];
  return permissions ? permissions.includes(permission as any) : false;
}

// Helper function to check if user can access a route
export function canAccessRoute(roleID: number, route: string): boolean {
  // Admin can access everything
  if (roleID === ROLES.ADMIN) return true;

  // Manager cannot access user management
  if (roleID === ROLES.MANAGER) {
    const restrictedRoutes = ['/users', '/roles'];
    return !restrictedRoutes.some(r => route.startsWith(r));
  }

  // Staff restrictions
  if (roleID === ROLES.STAFF) {
    const allowedRoutes = [
      '/sales-orders',
      '/purchase-orders',
      '/inventory-checks',
      '/products',
      '/categories',
      '/customers',
      '/suppliers',
      '/reports/inventory',
    ];
    return allowedRoutes.some(r => route.startsWith(r));
  }

  return false;
}
