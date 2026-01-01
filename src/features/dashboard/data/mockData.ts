import { DashboardStats, Product, Order, RevenueData, TodayStats, MenuItem } from '../types';

// Dashboard Statistics
export const mockDashboardStats: DashboardStats = {
  totalCustomers: 120,
  totalProducts: 100,
  totalRevenue: 2000000,
  outOfStock: 55,
};

// Products (Danh sách khác hệ)
export const mockProducts: Product[] = [
  {
    id: '1',
    name: 'áo',
    creator: '12/11/2015',
    quantity: 40,
    category: '38',
    createdAt: new Date('2015-11-12'),
  },
  {
    id: '2',
    name: 'quần',
    creator: '12/11/2015',
    quantity: 40,
    category: '38',
    createdAt: new Date('2015-11-12'),
  },
  {
    id: '3',
    name: 'quần',
    creator: '12/11/2015',
    quantity: 40,
    category: '38',
    createdAt: new Date('2015-11-12'),
  },
  {
    id: '4',
    name: 'áo',
    creator: '12/11/2015',
    quantity: 40,
    category: '38',
    createdAt: new Date('2015-11-12'),
  },
  {
    id: '5',
    name: 'dép',
    creator: '12/11/2015',
    quantity: 40,
    category: '38',
    createdAt: new Date('2015-11-12'),
  },
];

// Orders (Đơn hàng gần đây)
export const mockOrders: Order[] = [
  {
    id: '1',
    productName: 'áo',
    batchCode: '123',
    quantity: 1,
    status: 'processing',
    price: 200000,
    createdAt: new Date(),
  },
  {
    id: '2',
    productName: 'quần',
    batchCode: '123',
    quantity: 1,
    status: 'pending',
    price: 200000,
    createdAt: new Date(),
  },
  {
    id: '3',
    productName: 'giày',
    batchCode: '123',
    quantity: 2,
    status: 'pending',
    price: 200000,
    createdAt: new Date(),
  },
  {
    id: '4',
    productName: 'dép',
    batchCode: '123',
    quantity: 1,
    status: 'processing',
    price: 200000,
    createdAt: new Date(),
  },
  {
    id: '5',
    productName: 'áo',
    batchCode: '123',
    quantity: 1,
    status: 'pending',
    price: 200000,
    createdAt: new Date(),
  },
];

// Revenue Data (Doanh thu)
export const mockRevenueData: RevenueData[] = [
  { month: '1', revenue: 1200000 },
  { month: '2', revenue: 800000 },
  { month: '3', revenue: 1500000 },
  { month: '4', revenue: 600000 },
  { month: '5', revenue: 2800000 },
  { month: '6', revenue: 900000 },
  { month: '7', revenue: 1100000 },
  { month: '8', revenue: 1300000 },
  { month: '9', revenue: 700000 },
  { month: '10', revenue: 1000000 },
  { month: '11', revenue: 1400000 },
  { month: '12', revenue: 900000 },
];

// Today Stats (Hôm nay - Donut Chart)
export const mockTodayStats: TodayStats[] = [
  {
    name: 'Tổng doanh thu',
    value: 2000000,
    color: '#3B82F6',
    percentage: 40,
  },
  {
    name: 'Tiền mặt',
    value: 800000,
    color: '#EF4444',
    percentage: 30,
  },
  {
    name: 'Đã chuyển khoản',
    value: 1200000,
    color: '#F59E0B',
    percentage: 30,
  },
];

// Menu Items (Sidebar)
export const mockMenuItems: MenuItem[] = [
  {
    id: '1',
    label: 'Dashboard',
    icon: '',
    path: '/dashboard',
  },
  {
    id: '2',
    label: 'Sản phẩm',
    icon: '',
    path: '/products',
    hasSubmenu: true,
  },
  {
    id: '3',
    label: 'Nhà cung cấp',
    icon: '',
    path: '/suppliers',
  },
  {
    id: '4',
    label: 'Nhập kho',
    icon: '',
    path: '/purchase-orders',
  },
  {
    id: '5',
    label: 'Khách hàng',
    icon: '',
    path: '/customers',
  },
  {
    id: '6',
    label: 'Xuất kho',
    icon: '',
    path: '/sales-orders',
  },
  {
    id: '7',
    label: 'Kiểm kê',
    icon: '',
    path: '/stock-checks',
  },
];
