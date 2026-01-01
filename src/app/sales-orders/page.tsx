'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { salesOrderApi } from '@/features/sales/api';
import { SalesOrder, SalesOrderStatus } from '@/types/sales';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api/client';

const statusLabels: Record<SalesOrderStatus, string> = {
  pending: 'Chờ xử lý',
  confirmed: 'Đã xác nhận',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
};

const statusColors: Record<SalesOrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

const paymentStatusLabels = {
  pending: 'Chưa thanh toán',
  partial: 'TT một phần',
  paid: 'Đã TT',
};

const paymentStatusColors = {
  pending: 'bg-red-100 text-red-800',
  partial: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
};

export default function SalesOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [customers, setCustomers] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<SalesOrderStatus | ''>('');
  const [paymentFilter, setPaymentFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadOrders();
  }, [page, statusFilter, paymentFilter, itemsPerPage]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await salesOrderApi.getAll({
        page,
        limit: itemsPerPage,
        status: statusFilter || undefined,
      });
      setTotal(response.pagination.total);
      setOrders(response.data);
      setTotalPages(response.pagination.totalPages);
      
      // Fetch customer details
      const customerIds = [...new Set(response.data.map((o: any) => o.customerId).filter(Boolean))];
      console.log('Customer IDs to fetch:', customerIds);
      if (customerIds.length > 0) {
        const customerData: Record<string, any> = {};
        await Promise.all(
          customerIds.map(async (id) => {
            try {
              const custResponse: any = await api.get(`/customers/${id}`);
              console.log(`Customer ${id} response:`, custResponse);
              customerData[id] = custResponse;
            } catch (err) {
              console.error(`Failed to load customer ${id}:`, err);
            }
          })
        );
        console.log('Final customer data:', customerData);
        setCustomers(customerData);
      }
    } catch (error: any) {
      console.error('Failed to load orders:', error);
      setOrders([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const getStatusCounts = () => {
    return {
      all: orders.length,
      pending: orders.filter(o => o.status === 'pending').length,
      confirmed: orders.filter(o => o.status === 'confirmed').length,
      delivered: orders.filter(o => o.status === 'delivered').length,
      unpaid: orders.filter(o => o.paymentStatus === 'pending').length,
      partial: orders.filter(o => o.paymentStatus === 'partial').length,
    };
  };

  const filteredOrders = orders.filter(order => {
    const matchesPayment = !paymentFilter || order.paymentStatus === paymentFilter;
    const matchesSearch = !searchTerm || 
      order.salesId?.toString().includes(searchTerm) ||
      order.customerId?.toString().includes(searchTerm);
    return matchesPayment && matchesSearch;
  });

  const totalAmount = filteredOrders
    .filter(order => order.status !== 'cancelled')
    .reduce((sum, order) => sum + (order.paidAmount || 0), 0);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('vi-VN');
  };

  const counts = getStatusCounts();

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold">Quản lý đơn bán hàng</h1>
              <p className="text-gray-600 mt-1">Quản lý và theo dõi tất cả đơn bán hàng</p>
            </div>
            <button
              onClick={() => router.push('/sales-orders/create')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <span>+</span>
              Tạo đơn bán hàng
            </button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Tổng đơn hàng</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-gray-900 mb-2">
                    {total}
                  </div>
                  <div className="text-xs text-gray-500">
                    Tất cả đơn hàng
                  </div>
                </>
              )}
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Tổng doanh thu</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-green-600 mb-2">
                    {formatCurrency(orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + (o.total || 0), 0))}
                  </div>
                  <div className="text-xs text-gray-500">
                    Tổng giá trị đơn hàng
                  </div>
                </>
              )}
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Đã thanh toán</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-blue-600 mb-2">
                    {formatCurrency(orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0))}
                  </div>
                  <div className="text-xs text-gray-500">
                    Số tiền đã thu
                  </div>
                </>
              )}
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Còn nợ</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-red-600 mb-2">
                    {formatCurrency(orders.reduce((sum, o) => sum + ((o.total || 0) - (o.paidAmount || 0)), 0))}
                  </div>
                  <div className="text-xs text-gray-500">
                    Số tiền chưa thu
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Search and Filters */}
          <div className="mb-4 flex gap-3">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Tìm kiếm theo mã đơn hàng, khách hàng..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1); }}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Tất cả trạng thái ({total})</option>
              <option value="pending">Chờ xử lý ({counts.pending})</option>
              <option value="confirmed">Đang xử lý ({counts.confirmed})</option>
              <option value="delivered">Hoàn thành ({counts.delivered})</option>
            </select>
            <select
              value={paymentFilter}
              onChange={(e) => { setPaymentFilter(e.target.value); setPage(1); }}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Tất cả thanh toán</option>
              <option value="pending">Chưa thanh toán ({counts.unpaid})</option>
              <option value="partial">Thanh toán 1 phần ({counts.partial})</option>
              <option value="paid">Đã thanh toán</option>
            </select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-8">Đang tải...</div>
          ) : (
            <>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="min-w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Mã đơn hàng
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Khách hàng
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ngày bán
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tổng tiền
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Đã thanh toán
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Còn nợ
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        TT Thanh toán
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        TT Đơn hàng
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredOrders.map((order) => (
                      <tr key={order.salesId} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-sm font-medium text-blue-600">
                            ORD-{String(order.salesId).padStart(10, '0')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900">
                            {customers[order.customerId]?.customerName || '-'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {customers[order.customerId]?.phone || ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                          {formatDate(order.salesDate)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-medium">
                          {formatCurrency(order.total || 0)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-green-600 font-medium">
                          {formatCurrency(order.paidAmount || 0)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-red-600 font-medium">
                          {formatCurrency((order.total || 0) - (order.paidAmount || 0))}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-center">
                          <span className={`inline-block px-2 py-1 text-xs rounded ${paymentStatusColors[order.paymentStatus || 'pending']}`}>
                            {paymentStatusLabels[order.paymentStatus || 'pending']}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-center">
                          <span className={`inline-block px-2 py-1 text-xs rounded ${statusColors[order.status]}`}>
                            {statusLabels[order.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                          <button
                            onClick={() => router.push(`/sales-orders/${order.salesId}`)}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-4 flex justify-between items-center px-4 py-3 bg-white rounded-lg border">
                <div className="flex items-center gap-4">
                  <div className="text-sm font-medium text-gray-700">
                    Tổng tất: <span className="text-lg font-bold text-blue-600">{formatCurrency(totalAmount)}</span>
                  </div>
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
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span>/ trang</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    Hiển thị {Math.min((page - 1) * itemsPerPage + 1, total)} - {Math.min(page * itemsPerPage, total)} của {total} đơn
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
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                  >
                    Sau
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
