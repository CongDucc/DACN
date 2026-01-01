'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { SalesPaymentModal } from '@/features/sales/components/SalesPaymentModal';

interface Customer {
  customerID: number;
  customerName: string;
  phone?: string;
  email?: string;
  address?: string;
}

interface SalesOrder {
  salesId: number;
  salesDate: string;
  status: string;
  total: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: string;
}

interface Payment {
  paymentId: number;
  salesId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  notes?: string;
}

interface Props {
  customerId: number;
}

export function CustomerReceivableDetailPage({ customerId }: Props) {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [showPaymentsModal, setShowPaymentsModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<SalesOrder | null>(null);

  useEffect(() => {
    if (customerId && !isNaN(customerId)) {
      loadData();
    } else {
      setIsLoading(false);
    }
  }, [customerId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load customer info
      const customerResponse = await api.get(`/customers/${customerId}`) as any;
      setCustomer(customerResponse.data || customerResponse);

      // Load sales orders
      const ordersResponse = await api.get(`/sales-orders?customerId=${customerId}`) as any;
      let ordersList = ordersResponse?.data?.data || ordersResponse?.data || ordersResponse?.orders || [];
      
      setOrders(ordersList.filter((o: SalesOrder) => o.status !== 'cancelled'));
    } catch (error: any) {
      console.error('Error loading data:', error);
      alert(`Không thể tải thông tin công nợ: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPayments = async (orderId: number) => {
    try {
      const response = await api.get(`/sales-orders/${orderId}/payments`) as any;
      setPayments(response.data || response.payments || []);
      setSelectedOrderId(orderId);
      setShowPaymentsModal(true);
    } catch (error) {
      console.error('Error loading payments:', error);
      alert('Không thể tải lịch sử thanh toán');
    }
  };

  const handlePayment = (order: SalesOrder) => {
    setSelectedOrderForPayment(order);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false);
    setSelectedOrderForPayment(null);
    loadData(); // Reload data to refresh payment status
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, { label: string; className: string }> = {
      pending: { label: 'Chờ xử lý', className: 'bg-yellow-100 text-yellow-700' },
      confirmed: { label: 'Đã xác nhận', className: 'bg-blue-100 text-blue-700' },
      delivered: { label: 'Đã giao', className: 'bg-green-100 text-green-700' },
      cancelled: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
    };
    const config = configs[status] || { label: status, className: 'bg-gray-100 text-gray-700' };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const getPaymentStatusBadge = (status: string) => {
    const configs: Record<string, { label: string; className: string }> = {
      pending: { label: 'Chưa thanh toán', className: 'bg-red-100 text-red-700' },
      partial: { label: 'Thanh toán 1 phần', className: 'bg-yellow-100 text-yellow-700' },
      paid: { label: 'Đã thanh toán', className: 'bg-green-100 text-green-700' },
    };
    const config = configs[status] || { label: status, className: 'bg-gray-100 text-gray-700' };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const getPaymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      cash: 'Tiền mặt',
      bank_transfer: 'Chuyển khoản',
      credit_card: 'Thẻ tín dụng',
      e_wallet: 'Ví điện tử',
    };
    return labels[method] || method;
  };

  const totalDebt = orders.reduce((sum, order) => sum + (order.remainingAmount || 0), 0);
  const totalPaid = orders.reduce((sum, order) => sum + (order.paidAmount || 0), 0);
  const totalAmount = orders.reduce((sum, order) => sum + order.total, 0);

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="text-gray-500">Đang tải...</div>
      </div>
    );
  }

  const customerName = customer?.customerName || `Khách hàng #${customerId}`;
  const customerPhone = customer?.phone || 'N/A';
  const customerEmail = customer?.email || 'N/A';
  const customerAddress = customer?.address || 'N/A';

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/receivables')}
            className="text-blue-600 hover:text-blue-700 font-medium mb-4"
          >
            ← Quay lại danh sách công nợ
          </button>
          <h1 className="text-3xl font-bold mb-2 text-gray-900">
            Chi tiết công nợ - {customerName}
          </h1>
          <div className="text-gray-600">
            <p>SĐT: {customerPhone}</p>
            {customer?.email && <p>Email: {customerEmail}</p>}
            <p>Địa chỉ: {customerAddress}</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-2">Tổng đơn hàng</div>
            <div className="text-3xl font-bold text-gray-900">{orders.length}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-2">Tổng giá trị</div>
            <div className="text-3xl font-bold text-blue-600">{formatPrice(totalAmount)}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-2">Đã thanh toán</div>
            <div className="text-3xl font-bold text-green-600">{formatPrice(totalPaid)}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-2">Còn nợ</div>
            <div className="text-3xl font-bold text-red-600">{formatPrice(totalDebt)}</div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">Danh sách đơn bán hàng</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    Mã đơn
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    Ngày bán
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                    Tổng tiền
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                    Đã thu
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                    Còn lại
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    TT Thanh toán
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                      Không có đơn bán hàng nào
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.salesId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => router.push(`/sales-orders/${order.salesId}`)}
                          className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          #{order.salesId}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(order.salesDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900">
                        {formatPrice(order.total)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-green-600 font-medium">
                        {formatPrice(order.paidAmount || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-red-600 font-medium">
                        {formatPrice(order.remainingAmount || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getPaymentStatusBadge(order.paymentStatus || 'pending')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex gap-2 justify-center">
                          {(order.remainingAmount || order.total) > 0 && order.status !== 'cancelled' && (
                            <button
                              onClick={() => handlePayment(order)}
                              className="text-green-600 hover:text-green-700 text-sm font-medium"
                            >
                              Thu tiền
                            </button>
                          )}
                          <button
                            onClick={() => loadPayments(order.salesId)}
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            Lịch sử
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment History Modal */}
        {showPaymentsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
              <div className="p-6 border-b border-gray-200 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">
                  Lịch sử thanh toán - Đơn #{selectedOrderId}
                </h2>
                <button
                  onClick={() => setShowPaymentsModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
                {payments.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Chưa có lịch sử thanh toán
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                          Ngày
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                          Số tiền
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                          Phương thức
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                          Ghi chú
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {payments.map((payment) => (
                        <tr key={payment.paymentId}>
                          <td className="px-4 py-4 text-sm text-gray-900">
                            {formatDate(payment.paymentDate)}
                          </td>
                          <td className="px-4 py-4 text-sm text-right font-semibold text-green-600">
                            {formatPrice(payment.amount)}
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-900">
                            {getPaymentMethodLabel(payment.paymentMethod)}
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-600">
                            {payment.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Payment Modal */}
        {showPaymentModal && selectedOrderForPayment && (
          <SalesPaymentModal
            salesId={selectedOrderForPayment.salesId}
            remainingAmount={selectedOrderForPayment.remainingAmount || selectedOrderForPayment.total}
            onClose={() => {
              setShowPaymentModal(false);
              setSelectedOrderForPayment(null);
            }}
            onSuccess={handlePaymentSuccess}
          />
        )}
      </div>
    </div>
  );
}
