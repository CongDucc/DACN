// Role constants
export const ROLES = {
  ADMIN: 1,
  WAREHOUSE_MANAGER: 2,
  WAREHOUSE_STAFF: 3,
} as const;

export const ROLE_NAMES = {
  1: 'Admin',
  2: 'Warehouse Manager',
  3: 'Warehouse Staff',
} as const;

// Permission codes
export const PERMISSIONS = {
  // Dashboard
  VIEW_DASHBOARD: 'view_dashboard',

  // Products
  VIEW_PRODUCTS: 'view_products',
  CREATE_PRODUCT: 'create_product',
  UPDATE_PRODUCT: 'update_product',
  DELETE_PRODUCT: 'delete_product',

  // Categories
  VIEW_CATEGORIES: 'view_categories',
  CREATE_CATEGORY: 'create_category',
  UPDATE_CATEGORY: 'update_category',
  DELETE_CATEGORY: 'delete_category',

  // Suppliers
  VIEW_SUPPLIERS: 'view_suppliers',
  CREATE_SUPPLIER: 'create_supplier',
  UPDATE_SUPPLIER: 'update_supplier',
  DELETE_SUPPLIER: 'delete_supplier',

  // Purchase Orders
  VIEW_PURCHASE_ORDERS: 'view_purchase_orders',
  CREATE_PURCHASE_ORDER: 'create_purchase_order',
  APPROVE_PURCHASE_ORDER: 'approve_purchase_order',
  CANCEL_PURCHASE_ORDER: 'cancel_purchase_order',
  DELETE_PURCHASE_ORDER: 'delete_purchase_order',

  // Customers
  VIEW_CUSTOMERS: 'view_customers',
  CREATE_CUSTOMER: 'create_customer',
  UPDATE_CUSTOMER: 'update_customer',
  DELETE_CUSTOMER: 'delete_customer',

  // Users
  VIEW_USERS: 'view_users',
  CREATE_USER: 'create_user',
  UPDATE_USER: 'update_user',
  DELETE_USER: 'delete_user',
} as const;

// Role permissions map - Dựa vào roleID để lấy permissions
export const ROLE_PERMISSIONS: Record<number, string[]> = {
  // Admin (roleID = 1) - Full access
  1: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.UPDATE_PRODUCT,
    PERMISSIONS.DELETE_PRODUCT,
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.CREATE_CATEGORY,
    PERMISSIONS.UPDATE_CATEGORY,
    PERMISSIONS.DELETE_CATEGORY,
    PERMISSIONS.VIEW_SUPPLIERS,
    PERMISSIONS.CREATE_SUPPLIER,
    PERMISSIONS.UPDATE_SUPPLIER,
    PERMISSIONS.DELETE_SUPPLIER,
    PERMISSIONS.VIEW_PURCHASE_ORDERS,
    PERMISSIONS.CREATE_PURCHASE_ORDER,
    PERMISSIONS.APPROVE_PURCHASE_ORDER,
    PERMISSIONS.CANCEL_PURCHASE_ORDER,
    PERMISSIONS.DELETE_PURCHASE_ORDER,
    PERMISSIONS.VIEW_CUSTOMERS,
    PERMISSIONS.CREATE_CUSTOMER,
    PERMISSIONS.UPDATE_CUSTOMER,
    PERMISSIONS.DELETE_CUSTOMER,
    PERMISSIONS.VIEW_USERS,
    PERMISSIONS.CREATE_USER,
    PERMISSIONS.UPDATE_USER,
    PERMISSIONS.DELETE_USER,
  ],

  // Warehouse Manager (roleID = 2) - Approve orders + Dashboard
  2: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.UPDATE_PRODUCT,
    PERMISSIONS.DELETE_PRODUCT,
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.CREATE_CATEGORY,
    PERMISSIONS.UPDATE_CATEGORY,
    PERMISSIONS.DELETE_CATEGORY,
    PERMISSIONS.VIEW_SUPPLIERS,
    PERMISSIONS.CREATE_SUPPLIER,
    PERMISSIONS.UPDATE_SUPPLIER,
    PERMISSIONS.DELETE_SUPPLIER,
    PERMISSIONS.VIEW_PURCHASE_ORDERS,
    PERMISSIONS.CREATE_PURCHASE_ORDER,
    PERMISSIONS.APPROVE_PURCHASE_ORDER, // Key permission
    PERMISSIONS.CANCEL_PURCHASE_ORDER,
    PERMISSIONS.DELETE_PURCHASE_ORDER,
  ],

  // Warehouse Staff (roleID = 3) - Limited access
  3: [
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.VIEW_SUPPLIERS,
    PERMISSIONS.VIEW_PURCHASE_ORDERS,
    PERMISSIONS.CREATE_PURCHASE_ORDER, // Can create but NOT approve
  ],
};

// User payload in JWT
export interface JWTPayload {
  userID: number;
  username: string;
  roleID: number;
  roleName: string;
  permissions: string[];
}

// Login credentials
export interface LoginCredentials {
  username: string;
  password: string;
}

// Auth response
export interface AuthResponse {
  user: {
    userID: number;
    username: string;
    fullName: string;
    email?: string;
    roleID: number;
    roleName: string;
    permissions: string[];
  };
  token: string;
}
