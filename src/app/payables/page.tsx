'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';

interface PurchasePaymentRecord {
  paymentId: number;
  paymentDate: Date;
  amount: number;
  paymentMethod: string;
  notes?: string;
  purchaseOrderID: number;
  orderCode: string;
  orderDate?: Date;
  orderTotal: number;
  orderPaid: number;
  supplierID?: number;
  supplierName: string;
  supplierPhone?: string;
  supplierEmail?: string;
  createdAt: Date;
}

export default function PayablesPage() {
  const [payments, setPayments] = useState<PurchasePaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'partial' | 'paid' | 'overdue'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/payables', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });
      const data = await response.json();
      setPayments(data.data || []);
    } catch (error: any) {
      console.error('Error loading payables:', error);
      alert('Không thể tải dữ liệu thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatDate = (date?: Date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('vi-VN');
  };

  const getPaymentMethodLabel = (method: string) => {
    const methods: Record<string, string> = {
      'cash': 'Tiền mặt',
      'bank_transfer': 'Chuyển khoản',
      'credit_card': 'Thẻ tín dụng',
      'e_wallet': 'Ví điện tử',
    };
    return methods[method] || method;
  };

  const isOverdue = (orderDate?: Date) => {
    if (!orderDate) return false;
    const daysSince = Math.floor((Date.now() - new Date(orderDate).getTime()) / (1000 * 60 * 60 * 24));
    return daysSince > 30;
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         payment.orderCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         payment.supplierPhone?.includes(searchTerm) ||
                         payment.paymentId.toString().includes(searchTerm);
    
    // Filter by date range
    let matchesDate = true;
    if (startDate && endDate) {
      const paymentDate = new Date(payment.paymentDate);
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // Include end date
      matchesDate = paymentDate >= start && paymentDate <= end;
    }
    
    const orderRemaining = payment.orderTotal - payment.orderPaid;
    let matchesStatus = true;
    if (filterStatus === 'partial') {
      matchesStatus = orderRemaining > 0;
    } else if (filterStatus === 'paid') {
      matchesStatus = orderRemaining === 0;
    } else if (filterStatus === 'overdue') {
      matchesStatus = orderRemaining > 0 && isOverdue(payment.orderDate);
    }
    
    return matchesSearch && matchesDate && matchesStatus;
  });

  const stats = {
    totalPayments: payments.length,
    totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
    cashPayments: payments.filter(p => p.paymentMethod === 'cash').length,
    bankTransferPayments: payments.filter(p => p.paymentMethod === 'bank_transfer').length,
    uniqueSuppliers: new Set(payments.map(p => p.supplierID)).size,
    avgPayment: payments.length > 0 ? payments.reduce((sum, p) => sum + p.amount, 0) / payments.length : 0,
    partialPayments: payments.filter(p => (p.orderTotal - p.orderPaid) > 0).length,
    paidPayments: payments.filter(p => (p.orderTotal - p.orderPaid) === 0).length,
    overduePayments: payments.filter(p => (p.orderTotal - p.orderPaid) > 0 && isOverdue(p.orderDate)).length,
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold">Lịch sử chi trả nhà cung cấp</h1>
              <p className="text-gray-600 mt-1">Danh sách các lần thanh toán cho nhà cung cấp</p>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Tổng số thanh toán</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-gray-900 mb-2">
                    {stats.totalPayments}
                  </div>
                  <div className="text-xs text-gray-500">
                    Cho {stats.uniqueSuppliers} nhà cung cấp
                  </div>
                </>
              )}
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Tổng tiền đã trả</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-red-600 mb-2">
                    {formatCurrency(stats.totalAmount)}
                  </div>
                  <div className="text-xs text-gray-500">
                    Tổng tiền các lần trả
                  </div>
                </>
              )}
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Thanh toán tiền mặt</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-blue-600 mb-2">
                    {stats.cashPayments}
                  </div>
                  <div className="text-xs text-gray-500">
                    Chuyển khoản: {stats.bankTransferPayments}
                  </div>
                </>
              )}
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-xs text-gray-500 mb-2">Trung bình mỗi lần</div>
              {loading ? (
                <div className="text-xl font-bold text-gray-400 mb-2">Đang tải...</div>
              ) : (
                <>
                  <div className="text-xl font-bold text-purple-600 mb-2">
                    {formatCurrency(stats.avgPayment)}
                  </div>
                  <div className="text-xs text-gray-500">
                    Giá trị trung bình
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Search and Filter */}
          <div className="mb-4 flex gap-3">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Tìm kiếm theo mã thanh toán, đơn nhập, nhà cung cấp..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="all">Tất cả trạng thái ({stats.totalPayments})</option>
              <option value="paid">Đã thanh toán đủ ({stats.paidPayments})</option>
              <option value="partial">Thanh toán 1 phần ({stats.partialPayments})</option>
              <option value="overdue">Quá hạn &gt;30 ngày ({stats.overduePayments})</option>
            </select>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="Từ ngày"
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <span className="text-gray-500">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                placeholder="Đến ngày"
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {loading ? (
              <div className="text-center py-8 text-gray-500">Đang tải...</div>
            ) : filteredPayments.length === 0 ? (
              <div className="text-center py-12 text-gray-500">Không có dữ liệu thanh toán</div>
            ) : (
              <table className="min-w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mã thanh toán
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mã đơn nhập
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ngày thanh toán
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nhà cung cấp
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Số tiền
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Trạng thái TT
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ghi chú
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPayments.slice((page - 1) * itemsPerPage, page * itemsPerPage).map((payment) => (
                    <tr key={payment.paymentId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm font-medium text-blue-600">
                          PPAY-{String(payment.paymentId).padStart(6, '0')}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link
                          href={`/purchase-orders/${payment.purchaseOrderID}`}
                          className="text-sm text-blue-600 hover:underline"
                        >
                          {payment.orderCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(payment.paymentDate)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900">{payment.supplierName}</div>
                        <div className="text-xs text-gray-500">{payment.supplierPhone || payment.supplierEmail || '-'}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-red-600 font-medium">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        {(() => {
                          const remaining = payment.orderTotal - payment.orderPaid;
                          if (remaining === 0) {
                            return <span className="inline-block px-2 py-1 text-xs rounded bg-green-100 text-green-700 font-medium">Đã thanh toán</span>;
                          } else if (payment.orderPaid > 0) {
                            return <span className="inline-block px-2 py-1 text-xs rounded bg-yellow-100 text-yellow-700 font-medium">Thanh toán 1 phần</span>;
                          } else {
                            return <span className="inline-block px-2 py-1 text-xs rounded bg-red-100 text-red-700 font-medium">Chưa thanh toán</span>;
                          }
                        })()}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {payment.notes || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {!loading && filteredPayments.length > 0 && (
            <div className="mt-4 flex justify-between items-center px-4 py-3 bg-white rounded-lg border">
              <div className="flex items-center gap-4">
                <div className="font-medium text-gray-700">
                  Tổng đã trả: <span className="text-lg font-bold text-red-600 ml-1">
                    {formatCurrency(filteredPayments.reduce((sum, p) => sum + p.amount, 0))}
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
                  Hiển thị {Math.min((page - 1) * itemsPerPage + 1, filteredPayments.length)} - {Math.min(page * itemsPerPage, filteredPayments.length)} của {filteredPayments.length}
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
                  Trang {page} / {Math.ceil(filteredPayments.length / itemsPerPage)}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(Math.ceil(filteredPayments.length / itemsPerPage), p + 1))}
                  disabled={page >= Math.ceil(filteredPayments.length / itemsPerPage)}
                  className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
