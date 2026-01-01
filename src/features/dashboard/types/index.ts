// Dashboard Types & Interfaces

export interface DashboardStats {
  totalCustomers: number;
  totalProducts: number;
  totalRevenue: number;
  outOfStock: number;
}

export interface Product {
  id: string;
  name: string;
  creator: string;
  quantity: number;
  category: string;
  createdAt: Date;
}

export interface Order {
  id: string;
  productName: string;
  batchCode: string;
  quantity: number;
  status: 'processing' | 'pending' | 'completed' | 'cancelled';
  price: number;
  createdAt: Date;
}

export interface RevenueData {
  month: string;
  revenue: number;
}

export interface TodayStats {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  hasSubmenu?: boolean;
}
