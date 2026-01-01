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

interface VariantInventory {
  variant_id: number;
  product_id: number;
  product_name: string;
  category_name?: string;
  size: string;
  sku?: string;
  quantity_in_stock: number;
  price: number;
  image?: string;
  lastChecked?: Date;
  lastCheckStatus?: string;
}

interface InventoryStats {
  totalProducts: number;
  totalVariants: number;
  totalStock: number;
  totalValue: number;
  lowStock: number;
  outOfStock: number;
  checkedToday: number;
  checkedThisWeek: number;
  checkedThisMonth: number;
}

export default function InventoryReportPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductInventory[]>([]);
  const [variants, setVariants] = useState<VariantInventory[]>([]);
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
    totalVariants: 0,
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
        
        // Flatten variants from all products
        const allVariants: VariantInventory[] = [];
        response.data.forEach((product: ProductInventory) => {
          product.variants?.forEach(variant => {
            allVariants.push({
              variant_id: variant.variant_id,
              product_id: product.product_id,
              product_name: product.name,
              category_name: product.category_name,
              size: variant.size,
              sku: variant.sku,
              quantity_in_stock: variant.quantity_in_stock,
              price: product.price,
              image: product.image,
              lastChecked: product.lastChecked,
              lastCheckStatus: product.lastCheckStatus,
            });
          });
        });
        
        setVariants(allVariants);
        calculateStats(response.data, allVariants);
      }
    } catch (error: any) {
      console.error('Failed to load inventory:', error);
      setProducts([]);
      setVariants([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (productList: ProductInventory[], variantList: VariantInventory[]) => {
    const newStats: InventoryStats = {
      totalProducts: productList.length,
      totalVariants: variantList.length,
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

    variantList.forEach(variant => {
      const stock = variant.quantity_in_stock || 0;
      newStats.totalStock += stock;
      newStats.totalValue += stock * variant.price;

      if (stock === 0) {
        newStats.outOfStock++;
      } else if (stock <= 5) {
        newStats.lowStock++;
      }

      if (variant.lastChecked) {
        const checkDate = new Date(variant.lastChecked);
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

  const getFilteredVariants = () => {
    let filtered = [...variants];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(v =>
        v.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.size.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Stock filter
    if (stockFilter !== 'all') {
      filtered = filtered.filter(v => {
        const stock = v.quantity_in_stock || 0;
        if (stockFilter === 'in-stock') return stock > 5;
        if (stockFilter === 'low-stock') return stock > 0 && stock <= 5;
        if (stockFilter === 'out-of-stock') return stock === 0;
        return true;
      });
    }

    // Date filter (last checked)
    const dateRange = getDateRange();
    if (dateRange) {
      filtered = filtered.filter(v => {
        if (!v.lastChecked) return false;
        const checkDate = new Date(v.lastChecked);
        return checkDate >= dateRange.start && checkDate < dateRange.end;
      });
    }

    return filtered;
  };

  const filteredVariants = getFilteredVariants();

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
                <h1 className="text-2xl font-bold text-gray-900">Báo cáo tồn kho</h1>
                <p className="text-gray-600 mt-1">Theo dõi tồn kho và quản lý sản phẩm</p>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Tổng variants</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalVariants}</p>
                    <p className="text-xs text-gray-500 mt-1">SP: {stats.totalProducts}</p>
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
                  <option value="in-stock">Còn hàng</option>
                  <option value="low-stock">Sắp hết hàng</option>
                  <option value="out-of-stock">Hết hàng</option>
                </select>

                {(stockFilter !== 'all' || searchQuery) && (
                  <button
                    onClick={() => {
                      setStockFilter('all');
                      setSearchQuery('');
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
                        Size
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        SKU
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tồn kho
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Trạng thái
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Đơn giá
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Giá trị
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredVariants.slice((page - 1) * itemsPerPage, page * itemsPerPage).map((variant) => {
                      const stock = variant.quantity_in_stock || 0;
                      const status = getStockStatus(stock);
                      return (
                        <tr key={variant.variant_id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              {variant.image ? (
                                <img src={variant.image} alt={variant.product_name} className="w-12 h-12 rounded object-cover" />
                              ) : (
                                <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                  </svg>
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-gray-900">{variant.product_name}</p>
                                <p className="text-xs text-gray-500">#{String(variant.product_id).padStart(6, '0')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-center">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {variant.size}
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-center">
                            <span className="text-sm text-gray-600 font-mono">{variant.sku || '-'}</span>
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
                            <span className="text-sm text-gray-900">{formatCurrency(variant.price)}</span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-right">
                            <p className="font-semibold text-gray-900">{formatCurrency(stock * variant.price)}</p>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => router.push(`/products/${variant.product_id}`)}
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                              >
                                Chi tiết
                              </button>
                              <button
                                onClick={() => router.push(`/purchase-orders/create?productId=${variant.product_id}`)}
                                className="text-green-600 hover:text-green-800 text-sm font-medium"
                              >
                                Đặt hàng
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredVariants.length === 0 && (
                  <div className="text-center py-12">
                    <svg className="mx-auto w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p className="mt-4 text-gray-500 font-medium">
                      {searchQuery || dateFilter !== 'all' || stockFilter !== 'all'
                        ? 'Không tìm thấy variant nào phù hợp với bộ lọc'
                        : 'Chưa có variant nào trong kho'}
                    </p>
                  </div>
                )}
              </div>

              {/* Pagination */}
              {filteredVariants.length > 0 && (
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
                        <>Tìm thấy {filteredVariants.length} / {variants.length} variants</>
                      ) : (
                        <>Tổng {variants.length} variants</>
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
                      Trang {page} / {Math.ceil(filteredVariants.length / itemsPerPage)}
                    </span>
                    <button
                      onClick={() => setPage(p => Math.min(Math.ceil(filteredVariants.length / itemsPerPage), p + 1))}
                      disabled={page >= Math.ceil(filteredVariants.length / itemsPerPage)}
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
