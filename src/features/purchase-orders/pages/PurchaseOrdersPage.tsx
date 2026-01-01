'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/features/dashboard/components/Sidebar';
import { mockMenuItems } from '@/features/dashboard/data/mockData';
import { PurchaseOrderTable } from '../components/PurchaseOrderTable';
import { purchaseOrderApi } from '../api';
import type { PurchaseOrder, PurchaseOrderStatus } from '../types';

export function PurchaseOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<PurchaseOrderStatus | 'all'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'partial' | 'paid'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadOrders();
  }, [statusFilter, page, itemsPerPage]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await purchaseOrderApi.getAll({
        status: statusFilter === 'all' ? undefined : statusFilter,
        page,
        limit: itemsPerPage,
      });
      setOrders(response.data);
      setTotalPages(response.pagination?.totalPages || 1);
      setTotal(response.pagination?.total || response.data.length);
    } catch (error) {
      console.error('Error loading purchase orders:', error);
      alert('Không thể tải danh sách đơn nhập kho');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (order: PurchaseOrder) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa đơn nhập #${order.purchaseOrderID}?`)) {
      return;
    }

    try {
      await purchaseOrderApi.delete(order.purchaseOrderID);
      alert('Xóa đơn nhập thành công!');
      loadOrders();
    } catch (error: any) {
      alert(error.message || 'Không thể xóa đơn nhập');
    }
  };

  const handleCreateNew = () => {
    router.push('/purchase-orders/create');
  };

  const filteredOrders = orders.filter((order) => {
    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const matchesSearch = (
        order.purchaseOrderID.toString().includes(search) ||
        order.supplier?.supplierName?.toLowerCase().includes(search) ||
        order.importedFileName?.toLowerCase().includes(search)
      );
      if (!matchesSearch) return false;
    }

    // Payment filter
    if (paymentFilter !== 'all') {
      const totalPaid = order.paidAmount || 0;
      const totalAmount = order.totalAmount || 0;
      
      if (paymentFilter === 'pending' && totalPaid > 0) return false;
      if (paymentFilter === 'partial' && (totalPaid === 0 || totalPaid >= totalAmount)) return false;
      if (paymentFilter === 'paid' && totalPaid < totalAmount) return false;
    }

    return true;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  // Calculate stats
  const stats = {
    total: orders.length,
    draft: orders.filter(o => o.status === 'draft').length,
    pending: orders.filter(o => o.status === 'pending').length,
    approved: orders.filter(o => o.status === 'approved').length,
    received: orders.filter(o => o.status === 'received').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
    totalAmount: orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    totalPaid: orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0),
    totalRemaining: orders.reduce((sum, o) => sum + ((o.totalAmount || 0) - (o.paidAmount || 0)), 0),
    unpaidOrders: orders.filter(o => (o.paidAmount || 0) === 0 && (o.totalAmount || 0) > 0).length,
    partiallyPaid: orders.filter(o => {
      const paid = o.paidAmount || 0;
      const total = o.totalAmount || 0;
      return paid > 0 && paid < total;
    }).length,
  };

  const statusOptions: Array<{ value: PurchaseOrderStatus | 'all'; label: string }> = [
    { value: 'all', label: 'Tất cả trạng thái' },
    { value: 'draft', label: 'Nháp' },
    { value: 'pending', label: 'Chờ duyệt' },
    { value: 'approved', label: 'Đã duyệt' },
    { value: 'received', label: 'Đã nhận' },
    { value: 'cancelled', label: 'Đã hủy' },
  ];

  return (
    <div className="p-6">
      <div className="max-w-full">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold">Quản lý nhập kho</h1>
              <p className="text-gray-600 mt-1">Quản lý và theo dõi tất cả đơn nhập hàng từ nhà cung cấp</p>
            </div>
            <button
              onClick={handleCreateNew}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <span>+</span>
              Tạo đơn nhập mới
            </button>
          </div>

          {/* Search and Filters */}
          <div className="mb-4 flex gap-3">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Tìm kiếm theo mã đơn, nhà cung cấp..."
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
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} {option.value === 'all' ? `(${stats.total})` : `(${stats[option.value as keyof typeof stats] || 0})`}
                </option>
              ))}
            </select>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="all">Tất cả thanh toán</option>
              <option value="pending">Chưa thanh toán ({stats.unpaidOrders})</option>
              <option value="partial">Thanh toán 1 phần ({stats.partiallyPaid})</option>
              <option value="paid">Đã thanh toán</option>
            </select>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-12">
              <div className="text-gray-600 text-lg">Đang tải...</div>
            </div>
          )}

          {/* Table */}
          {!loading && filteredOrders.length > 0 && (
            <>
              <PurchaseOrderTable
                orders={filteredOrders}
                onDelete={handleDelete}
              />

              {/* Pagination */}
              <div className="mt-4 flex justify-between items-center px-4 py-3 bg-white rounded-lg border">
                <div className="flex items-center gap-4">
                  <div className="font-medium text-gray-700">
                    Tổng giá trị: <span className="text-lg font-bold text-blue-600 ml-1">
                      {formatCurrency(filteredOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0))}
                    </span>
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
                    Hiển thị {Math.min((page - 1) * itemsPerPage + 1, filteredOrders.length)} - {Math.min(page * itemsPerPage, filteredOrders.length)} của {filteredOrders.length}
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
                    Trang {page} / {Math.ceil(filteredOrders.length / itemsPerPage)}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(Math.ceil(filteredOrders.length / itemsPerPage), p + 1))}
                    disabled={page >= Math.ceil(filteredOrders.length / itemsPerPage)}
                    className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                  >
                    Sau
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Empty State */}
          {!loading && filteredOrders.length === 0 && (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <div className="text-gray-600 mb-4 text-lg">
                {searchTerm || statusFilter !== 'all'
                  ? 'Không tìm thấy đơn nhập kho nào'
                  : 'Chưa có đơn nhập kho nào'}
              </div>
              {!searchTerm && statusFilter === 'all' && (
                <button
                  onClick={handleCreateNew}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
                >
                  Tạo đơn nhập đầu tiên
                </button>
              )}
            </div>
          )}
        </div>
    </div>
  );
}
