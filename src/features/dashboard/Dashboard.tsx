'use client';

import React, { useState, useEffect } from 'react';
import {
  Sidebar,
  Header,
  StatsCard,
  ProductTable,
  OrderTable,
  RevenueChart,
  TodayChart,
} from './components';
import {
  mockMenuItems,
} from './data/mockData';
import { api } from '@/lib/api';
import Link from 'next/link';

interface DashboardStats {
  sales: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    totalRevenue: number;
  };
  purchases: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    totalCost: number;
  };
  inventory: {
    totalProducts: number;
    totalVariants: number;
    totalValue: number;
    outOfStock: number;
    lowStock: number;
    averageStockDays: number;
    turnoverRate: number;
  };
  partners: {
    totalCustomers: number;
    totalSuppliers: number;
  };
  financial: {
    receivables: number;
    payables: number;
    netBalance: number;
  };
  alerts: {
    pendingSalesOrders: number;
    pendingPurchaseOrders: number;
    outOfStockItems: number;
    lowStockItems: number;
    activeStockAlerts: number;
  };
  topProducts: Array<{
    productId: number;
    productName: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
  topCustomers: Array<{
    customerId: number;
    customerName: string;
    totalOrders: number;
    totalRevenue: number;
  }>;
  salesTrend: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  inventoryByCategory: Array<{
    category: string;
    value: number;
    quantity: number;
  }>;
  stockAlertsSummary: {
    outOfStock: number;
    lowStock: number;
    overstock: number;
    needReorder: number;
  };
}

type TimeFilter = 'today' | 'week' | 'month' | 'quarter' | 'year';

export const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('month');

  useEffect(() => {
    loadDashboardData();
  }, [timeFilter]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/dashboard/stats?period=${timeFilter}`) as any;
      setStats(response);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-gray-500">Đang tải dữ liệu...</div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-red-500">Không thể tải dữ liệu dashboard</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Quản lý Kho</h1>
        <p className="text-sm text-gray-500 mt-1">Tổng quan hoạt động kinh doanh và kho hàng</p>
      </div>

      {/* Critical Alerts Banner */}
      {stats && ((stats.alerts.activeStockAlerts || 0) > 0 || stats.alerts.pendingSalesOrders > 0) && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-500 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-semibold text-gray-900">Cần xử lý ngay</p>
                <p className="text-sm text-gray-600">
                  {(stats.alerts.activeStockAlerts || 0) > 0 && `${stats.alerts.activeStockAlerts} cảnh báo tồn kho`}
                  {(stats.alerts.activeStockAlerts || 0) > 0 && stats.alerts.pendingSalesOrders > 0 && ' • '}
                  {stats.alerts.pendingSalesOrders > 0 && `${stats.alerts.pendingSalesOrders} đơn bán chờ xử lý`}
                </p>
              </div>
            </div>
            <div className="flex space-x-2">
              {(stats.alerts.activeStockAlerts || 0) > 0 && (
                <Link href="/stock-alerts" className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium">
                  Xem cảnh báo
                </Link>
              )}
              {stats.alerts.pendingSalesOrders > 0 && (
                <Link href="/sales-orders?status=pending" className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm font-medium">
                  Xem đơn hàng
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Stats - Row 1: Financial KPIs */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Chỉ số Tài chính
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Doanh thu tháng này"
          value={formatPrice(stats.sales.totalRevenue)}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-green-50"
          iconColor="text-green-600"
        />
        <StatsCard
          title="Giá trị tồn kho"
          value={formatPrice(stats.inventory.totalValue)}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          }
          iconBgColor="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatsCard
          title="Công nợ phải thu"
          value={formatPrice(stats.financial.receivables)}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 8h6m-5 0a3 3 0 110 6H9l3 3m-3-6h6m6 1a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-yellow-50"
          iconColor="text-yellow-600"
        />
        <StatsCard
          title="Công nợ phải trả"
          value={formatPrice(stats.financial.payables)}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
          iconBgColor="bg-red-50"
          iconColor="text-red-600"
        />
        </div>
      </div>

      {/* Inventory Management KPIs - Row 2 */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          Quản lý Tồn kho
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatsCard
          title="Đơn bán hôm nay"
          value={stats.sales.today}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          }
          iconBgColor="bg-purple-50"
          iconColor="text-purple-600"
        />
        <StatsCard
          title="Đơn mua hôm nay"
          value={stats.purchases.today}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
          iconBgColor="bg-indigo-50"
          iconColor="text-indigo-600"
        />
        <StatsCard
          title="Sản phẩm hết hàng"
          value={stats.inventory.outOfStock}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
          iconBgColor="bg-red-50"
          iconColor="text-red-600"
        />
        <StatsCard
          title="Sắp hết hàng"
          value={stats.inventory.lowStock}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
            </svg>
          }
          iconBgColor="bg-orange-50"
          iconColor="text-orange-600"
        />
        </div>
      </div>

      {/* Operational Alerts - Row 3 */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <svg className="w-5 h-5 mr-2 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          Cảnh báo Vận hành
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Tổng khách hàng"
          value={stats.partners.totalCustomers}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
          iconBgColor="bg-cyan-50"
          iconColor="text-cyan-600"
        />
        <StatsCard
          title="Tổng nhà cung cấp"
          value={stats.partners.totalSuppliers}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
          iconBgColor="bg-teal-50"
          iconColor="text-teal-600"
        />
        <StatsCard
          title="Đơn bán chờ xử lý"
          value={stats.alerts.pendingSalesOrders}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-amber-50"
          iconColor="text-amber-600"
        />
        <StatsCard
          title="Đơn mua chờ xử lý"
          value={stats.alerts.pendingPurchaseOrders}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
          iconBgColor="bg-pink-50"
          iconColor="text-pink-600"
        />
        </div>
      </div>

      {/* Stock Alerts Summary */}
      {stats?.stockAlertsSummary && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Cảnh báo Tồn kho Chi tiết
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-red-50 rounded-xl p-4 border border-red-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-red-900">Hết hàng</span>
                <span className="text-2xl font-bold text-red-600">{stats.stockAlertsSummary?.outOfStock || 0}</span>
              </div>
              <div className="text-xs text-red-700">Cần nhập ngay</div>
            </div>
            <div className="bg-orange-50 rounded-xl p-4 border border-orange-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-orange-900">Sắp hết</span>
                <span className="text-2xl font-bold text-orange-600">{stats.stockAlertsSummary?.lowStock || 0}</span>
              </div>
              <div className="text-xs text-orange-700">Dưới mức tối thiểu</div>
            </div>
            <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-yellow-900">Cần đặt hàng</span>
                <span className="text-2xl font-bold text-yellow-600">{stats.stockAlertsSummary?.needReorder || 0}</span>
              </div>
              <div className="text-xs text-yellow-700">Đạt điểm đặt hàng</div>
            </div>
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-900">Dư thừa</span>
                <span className="text-2xl font-bold text-blue-600">{stats.stockAlertsSummary?.overstock || 0}</span>
              </div>
              <div className="text-xs text-blue-700">Vượt mức tối đa</div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Link href="/stock-alerts" className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center">
              Xem chi tiết
              <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      )}

      {/* Charts Row: Sales Trend & Inventory by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend Chart */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Xu hướng Doanh thu</h3>
            <div className="flex space-x-1">
              {(['week', 'month', 'quarter'] as const).map((period) => (
                <button
                  key={period}
                  className="px-3 py-1 text-xs font-medium rounded-lg bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600"
                >
                  {period === 'week' && '7 ngày'}
                  {period === 'month' && '30 ngày'}
                  {period === 'quarter' && '90 ngày'}
                </button>
              ))}
            </div>
          </div>
          {stats?.salesTrend && stats.salesTrend.length > 0 ? (
            <div className="space-y-2">
              {stats.salesTrend.slice(0, 10).map((item, index) => (
                <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600 w-24">
                      {new Date(item.date).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' })}
                    </span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2" style={{ minWidth: '200px' }}>
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min((item.revenue / Math.max(...stats.salesTrend.map(t => t.revenue))) * 100, 100)}%`
                        }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">{formatPrice(item.revenue)}</div>
                    <div className="text-xs text-gray-500">{item.orders} đơn</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">Chưa có dữ liệu</div>
          )}
        </div>

        {/* Inventory by Category */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Tồn kho theo Danh mục</h3>
            <div className="flex space-x-1">
              {(['value', 'quantity'] as const).map((type) => (
                <button
                  key={type}
                  className="px-3 py-1 text-xs font-medium rounded-lg bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600"
                >
                  {type === 'value' && 'Giá trị'}
                  {type === 'quantity' && 'Số lượng'}
                </button>
              ))}
            </div>
          </div>
          {stats?.inventoryByCategory && stats.inventoryByCategory.length > 0 ? (
            <div className="space-y-3">
              {stats.inventoryByCategory.map((item, index) => (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-900">{item.category}</span>
                    <span className="text-sm font-semibold text-blue-600">{formatPrice(item.value)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full"
                        style={{
                          width: `${Math.min((item.value / Math.max(...stats.inventoryByCategory.map(c => c.value))) * 100, 100)}%`
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-16 text-right">{item.quantity} sp</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">Chưa có dữ liệu</div>
          )}
        </div>
      </div>

      {/* Top Products & Customers Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Top sản phẩm bán chạy</h3>
            <div className="flex space-x-1">
              {(['week', 'month', 'quarter'] as const).map((period) => (
                <button
                  key={period}
                  className="px-3 py-1 text-xs font-medium rounded-lg bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600"
                >
                  {period === 'week' && 'Tuần'}
                  {period === 'month' && 'Tháng'}
                  {period === 'quarter' && 'Quý'}
                </button>
              ))}
            </div>
          </div>
          {stats.topProducts.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p>Chưa có dữ liệu</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">Sản phẩm</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">SL bán</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {stats.topProducts.map((product, index) => (
                    <tr key={product.productId} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold mr-3">
                            {index + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-900">{product.productName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-900">{product.totalQuantity}</td>
                      <td className="px-4 py-3 text-right text-sm font-semibold text-green-600">
                        {formatPrice(product.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Customers */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Top khách hàng VIP</h3>
            <div className="flex space-x-1">
              {(['week', 'month', 'quarter'] as const).map((period) => (
                <button
                  key={period}
                  className="px-3 py-1 text-xs font-medium rounded-lg bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600"
                >
                  {period === 'week' && 'Tuần'}
                  {period === 'month' && 'Tháng'}
                  {period === 'quarter' && 'Quý'}
                </button>
              ))}
            </div>
          </div>
          {stats.topCustomers.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p>Chưa có dữ liệu</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">Khách hàng</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">Đơn hàng</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {stats.topCustomers.map((customer, index) => (
                    <tr key={customer.customerId} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold mr-3">
                            {index + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-900">{customer.customerName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-900">{customer.totalOrders}</td>
                      <td className="px-4 py-3 text-right text-sm font-semibold text-green-600">
                        {formatPrice(customer.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Executive Summary Section */}
      <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 rounded-2xl p-6 border border-blue-100">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-900 flex items-center">
            <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Tổng quan Chiến lược
          </h3>
          <div className="flex space-x-1">
            {(['today', 'week', 'month', 'quarter', 'year'] as TimeFilter[]).map((filter) => (
              <button
                key={filter}
                onClick={() => setTimeFilter(filter)}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                  timeFilter === filter
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-blue-100'
                }`}
              >
                {filter === 'today' && 'Hôm nay'}
                {filter === 'week' && 'Tuần'}
                {filter === 'month' && 'Tháng'}
                {filter === 'quarter' && 'Quý'}
                {filter === 'year' && 'Năm'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Hoạt động Bán hàng</span>
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">
              {timeFilter === 'today' ? stats.sales.today : timeFilter === 'week' ? stats.sales.thisWeek : stats.sales.thisMonth} đơn
            </div>
            <div className="text-sm text-green-600 font-medium">{formatPrice(stats.sales.totalRevenue)}</div>
            <div className="mt-2 text-xs text-gray-500">
              Trung bình: {formatPrice(
                timeFilter === 'today' ? stats.sales.totalRevenue : 
                timeFilter === 'week' ? stats.sales.totalRevenue / 7 :
                stats.sales.totalRevenue / 30
              )}/ngày
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Hoạt động Nhập hàng</span>
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">
              {timeFilter === 'today' ? stats.purchases.today : timeFilter === 'week' ? stats.purchases.thisWeek : stats.purchases.thisMonth} đơn
            </div>
            <div className="text-sm text-blue-600 font-medium">{formatPrice(stats.purchases.totalCost)}</div>
            <div className="mt-2 text-xs text-gray-500">
              Trung bình: {formatPrice(
                timeFilter === 'today' ? stats.purchases.totalCost :
                timeFilter === 'week' ? stats.purchases.totalCost / 7 :
                stats.purchases.totalCost / 30
              )}/ngày
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Tình trạng Tài chính</span>
              <svg className={`w-5 h-5 ${stats.financial.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className={`text-2xl font-bold mb-1 ${stats.financial.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatPrice(stats.financial.netBalance)}
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              <div className="flex justify-between">
                <span>Phải thu:</span>
                <span className="font-medium">{formatPrice(stats.financial.receivables)}</span>
              </div>
              <div className="flex justify-between">
                <span>Phải trả:</span>
                <span className="font-medium">{formatPrice(stats.financial.payables)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Giá trị Tồn kho</span>
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">
              {formatPrice(stats.inventory.totalValue)}
            </div>
            <div className="text-sm text-purple-600 font-medium">{stats.inventory.totalVariants} variants</div>
            <div className="mt-2 space-y-1 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Sản phẩm:</span>
                <span className="font-medium">{stats.inventory.totalProducts}</span>
              </div>
              <div className="flex justify-between">
                <span>Hết hàng:</span>
                <span className="font-medium text-red-600">{stats.inventory.outOfStock}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Đối tác: <span className="font-semibold text-gray-900">{stats.partners.totalCustomers} khách hàng</span> • 
              <span className="font-semibold text-gray-900 ml-1">{stats.partners.totalSuppliers} nhà cung cấp</span>
            </div>
            <div className="flex space-x-2">
              <Link href="/sales-orders" className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium">
                Tạo đơn bán
              </Link>
              <Link href="/purchase-orders" className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium">
                Tạo đơn nhập
              </Link>
              <Link href="/inventory-checks" className="px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-xs font-medium">
                Kiểm kê
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
