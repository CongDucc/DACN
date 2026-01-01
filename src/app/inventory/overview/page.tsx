'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api/client';

interface ProductInventory {
  product_id: number;
  name: string;
  category_name?: string;
  variants: Array<{
    variant_id: number;
    size: string;
    quantity_in_stock: number;
    sku?: string;
  }>;
  totalStock: number;
  lastChecked?: Date;
  lastCheckStatus?: string;
  price: number;
  image?: string;
}

interface InventoryStats {
  totalProducts: number;
  totalStock: number;
  totalValue: number;
  lowStock: number;
  outOfStock: number;
  checkedToday: number;
  checkedThisWeek: number;
  checkedThisMonth: number;
}

export default function InventoryOverviewPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in-stock' | 'low-stock' | 'out-of-stock'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month' | 'quarter' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [stats, setStats] = useState<InventoryStats>({
    totalProducts: 0,
    totalStock: 0,
    totalValue: 0,
    lowStock: 0,
    outOfStock: 0,
    checkedToday: 0,
    checkedThisWeek: 0,
    checkedThisMonth: 0,
  });

  useEffect(() => {
    loadInventoryData();
  }, []);

  const loadInventoryData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setLoading(false);
        return;
      }

      // Load products with variants
      const response: any = await api.get('/products', {
        params: { limit: 1000 },
      });

      if (response.success) {
        setProducts(response.data);
        calculateStats(response.data);
      }
    } catch (error: any) {
      console.error('Failed to load inventory:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (productList: ProductInventory[]) => {
    const newStats: InventoryStats = {
      totalProducts: productList.length,
      totalStock: 0,
      totalValue: 0,
      lowStock: 0,
      outOfStock: 0,
      checkedToday: 0,
      checkedThisWeek: 0,
      checkedThisMonth: 0,
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    productList.forEach(product => {
      const stock = product.totalStock || 0;
      newStats.totalStock += stock;
      newStats.totalValue += stock * product.price;

      if (stock === 0) {
        newStats.outOfStock++;
      } else if (stock <= 10) {
        newStats.lowStock++;
      }

      if (product.lastChecked) {
        const checkDate = new Date(product.lastChecked);
        if (checkDate >= today) newStats.checkedToday++;
        if (checkDate >= weekStart) newStats.checkedThisWeek++;
        if (checkDate >= monthStart) newStats.checkedThisMonth++;
      }
    });

    setStats(newStats);
  };

  const getDateRange = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (dateFilter) {
      case 'today':
        return { start: today, end: new Date(today.getTime() + 86400000) };
      case 'week': {
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 7);
        return { start: weekStart, end: weekEnd };
      }
      case 'month': {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return { start: monthStart, end: monthEnd };
      }
      case 'quarter': {
        const quarter = Math.floor(now.getMonth() / 3);
        const quarterStart = new Date(now.getFullYear(), quarter * 3, 1);
        const quarterEnd = new Date(now.getFullYear(), quarter * 3 + 3, 0);
        return { start: quarterStart, end: quarterEnd };
      }
      case 'custom':
        if (startDate && endDate) {
          return { 
            start: new Date(startDate), 
            end: new Date(new Date(endDate).getTime() + 86400000)
          };
        }
        return null;
      default:
        return null;
    }
  };

  const getFilteredProducts = () => {
    let filtered = [...products];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.variants?.some(v => v.sku?.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Stock filter
    if (stockFilter !== 'all') {
      filtered = filtered.filter(p => {
        const stock = p.totalStock || 0;
        if (stockFilter === 'in-stock') return stock > 10;
        if (stockFilter === 'low-stock') return stock > 0 && stock <= 10;
        if (stockFilter === 'out-of-stock') return stock === 0;
        return true;
      });
    }

    // Date filter (last checked)
    const dateRange = getDateRange();
    if (dateRange) {
      filtered = filtered.filter(p => {
        if (!p.lastChecked) return false;
        const checkDate = new Date(p.lastChecked);
        return checkDate >= dateRange.start && checkDate < dateRange.end;
      });
    }

    return filtered;
  };

  const filteredProducts = getFilteredProducts();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: 'Hết hàng', color: 'bg-red-100 text-red-800' };
    if (stock <= 10) return { text: 'Sắp hết', color: 'bg-yellow-100 text-yellow-800' };
    return { text: 'Còn hàng', color: 'bg-green-100 text-green-800' };
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">📊 Tổng quan tồn kho</h1>
                <p className="text-gray-600 mt-1">Theo dõi tồn kho và lịch sử kiểm kê tất cả sản phẩm</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => router.push('/inventory-checks/create')}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Tạo phiếu kiểm kê
                </button>
                <button
                  onClick={() => router.push('/inventory-checks')}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                >
                  Xem phiếu kiểm kê
                </button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Tổng sản phẩm</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalProducts}</p>
                    <p className="text-xs text-gray-500 mt-1">Tồn: {stats.totalStock.toLocaleString()}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Giá trị tồn kho</p>
                    <p className="text-xl font-bold text-green-600 mt-1">
                      {(stats.totalValue / 1000000).toFixed(1)}M
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{formatCurrency(stats.totalValue)}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Cảnh báo tồn kho</p>
                    <p className="text-2xl font-bold text-yellow-600 mt-1">{stats.lowStock}</p>
                    <p className="text-xs text-gray-500 mt-1">Hết: {stats.outOfStock}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Đã kiểm kê</p>
                    <p className="text-2xl font-bold text-purple-600 mt-1">{stats.checkedThisMonth}</p>
                    <p className="text-xs text-gray-500 mt-1">Tháng này</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Row 1: Search and Stock Filter */}
              <div className="flex items-center gap-4 md:col-span-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="Tìm kiếm sản phẩm theo tên, SKU..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>

                <select
                  value={stockFilter}
                  onChange={(e) => { setStockFilter(e.target.value as any); setPage(1); }}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white min-w-[180px]"
                >
                  <option value="all">Tất cả tồn kho</option>
                  <option value="in-stock">Còn hàng (&gt;10)</option>
                  <option value="low-stock">Sắp hết (1-10)</option>
                  <option value="out-of-stock">Hết hàng</option>
                </select>
              </div>

              {/* Row 2: Date Filter */}
              <div className="flex items-center gap-4 md:col-span-2">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-700">Lọc kiểm kê:</span>
                </div>
                
                <select
                  value={dateFilter}
                  onChange={(e) => { setDateFilter(e.target.value as any); setPage(1); }}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <option value="all">Tất cả thời gian</option>
                  <option value="today">Kiểm kê hôm nay</option>
                  <option value="week">Kiểm kê tuần này</option>
                  <option value="month">Kiểm kê tháng này</option>
                  <option value="quarter">Kiểm kê quý này</option>
                  <option value="custom">Tùy chọn</option>
                </select>

                {dateFilter === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    />
                    <span className="text-gray-500">-</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    />
                  </>
                )}

                {(dateFilter !== 'all' || stockFilter !== 'all' || searchQuery) && (
                  <button
                    onClick={() => {
                      setDateFilter('all');
                      setStockFilter('all');
                      setSearchQuery('');
                      setStartDate('');
                      setEndDate('');
                    }}
                    className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
              <p className="mt-4 text-gray-600">Đang tải dữ liệu...</p>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="min-w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sản phẩm
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tồn kho
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Trạng thái
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Giá trị
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Size/Variants
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Kiểm kê lần cuối
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredProducts.slice((page - 1) * itemsPerPage, page * itemsPerPage).map((product) => {
                      const stock = product.totalStock || 0;
                      const status = getStockStatus(stock);
                      return (
                        <tr key={product.product_id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              {product.image ? (
                                <img src={product.image} alt={product.name} className="w-12 h-12 rounded object-cover" />
                              ) : (
                                <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                  </svg>
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-gray-900">{product.name}</p>
                                <p className="text-xs text-gray-500">#{String(product.product_id).padStart(6, '0')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-center">
                            <span className="text-lg font-bold text-gray-900">{stock}</span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-center">
                            <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${status.color}`}>
                              {status.text}
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-right">
                            <p className="font-semibold text-gray-900">{formatCurrency(stock * product.price)}</p>
                            <p className="text-xs text-gray-500">{formatCurrency(product.price)}/sp</p>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className="text-sm font-medium text-blue-600">
                              {product.variants?.length || 0} size
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-center">
                            {product.lastChecked ? (
                              <div>
                                <p className="text-sm text-gray-900">{formatDate(product.lastChecked)}</p>
                                {product.lastCheckStatus && (
                                  <span className={`inline-block mt-1 px-2 py-0.5 text-xs rounded ${
                                    product.lastCheckStatus === 'approved' ? 'bg-green-100 text-green-800' :
                                    product.lastCheckStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {product.lastCheckStatus === 'approved' ? 'Đã duyệt' :
                                     product.lastCheckStatus === 'pending' ? 'Chờ duyệt' : 'Từ chối'}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-gray-400">Chưa kiểm kê</span>
                            )}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-right">
                            <button
                              onClick={() => router.push(`/products/${product.product_id}`)}
                              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                            >
                              Chi tiết
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredProducts.length === 0 && (
                  <div className="text-center py-12">
                    <svg className="mx-auto w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p className="mt-4 text-gray-500 font-medium">
                      {searchQuery || dateFilter !== 'all' || stockFilter !== 'all'
                        ? 'Không tìm thấy sản phẩm nào phù hợp với bộ lọc'
                        : 'Chưa có sản phẩm nào trong kho'}
                    </p>
                  </div>
                )}
              </div>

              {/* Pagination */}
              {filteredProducts.length > 0 && (
                <div className="mt-6 flex justify-between items-center px-4 py-3 bg-white rounded-lg border border-gray-200">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <span>Hiển thị</span>
                      <select
                        value={itemsPerPage}
                        onChange={(e) => {
                          setItemsPerPage(Number(e.target.value));
                          setPage(1);
                        }}
                        className="border rounded px-2 py-1 bg-white"
                      >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                      <span>/ trang</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {dateFilter !== 'all' || stockFilter !== 'all' || searchQuery ? (
                        <>Tìm thấy {filteredProducts.length} / {products.length} sản phẩm</>
                      ) : (
                        <>Tổng {products.length} sản phẩm</>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                    >
                      Trước
                    </button>
                    <span className="px-4 py-2 text-sm flex items-center">
                      Trang {page} / {Math.ceil(filteredProducts.length / itemsPerPage)}
                    </span>
                    <button
                      onClick={() => setPage(p => Math.min(Math.ceil(filteredProducts.length / itemsPerPage), p + 1))}
                      disabled={page >= Math.ceil(filteredProducts.length / itemsPerPage)}
                      className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
