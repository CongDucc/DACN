'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { PurchasePaymentModal } from '@/features/purchase-orders/components/PurchasePaymentModal';

interface Supplier {
  supplierID: number;
  supplierName: string;
  supplierMobilePhone: string;
  email?: string;
  address: string;
}

interface PurchaseOrder {
  purchaseOrderID: number;
  orderDate: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: string;
  depositAmount: number;
}

interface Payment {
  paymentId: number;
  purchaseOrderID: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  notes?: string;
}

interface Props {
  supplierId: number;
}

export function SupplierPayableDetailPage({ supplierId }: Props) {
  console.log('SupplierPayableDetailPage mounted with supplierId:', supplierId);
  
  const router = useRouter();
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [showPaymentsModal, setShowPaymentsModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<PurchaseOrder | null>(null);

  useEffect(() => {
    console.log('useEffect triggered, supplierId:', supplierId);
    if (supplierId && !isNaN(supplierId)) {
      loadData();
    } else {
      console.error('Invalid supplierId:', supplierId);
      setIsLoading(false);
    }
  }, [supplierId]);

  const loadData = async () => {
    console.log('loadData called for supplierId:', supplierId);
    try {
      setIsLoading(true);
      
      // Load supplier info
      console.log('Fetching supplier:', supplierId);
      const supplierResponse = await api.get(`/suppliers/${supplierId}`) as any;
      console.log('Supplier response:', supplierResponse);
      setSupplier(supplierResponse.data || supplierResponse);

      // Load purchase orders
      console.log('Fetching purchase orders for supplier:', supplierId);
      const ordersResponse = await api.get(`/purchase-orders?supplierID=${supplierId}`) as any;
      console.log('Orders response:', ordersResponse);
      
      // Extract orders array from nested structure
      // API returns: { success: true, data: { data: [...], pagination: {...} } }
      let ordersList = ordersResponse?.data?.data || ordersResponse?.data?.orders || [];
      console.log('Orders list:', ordersList);
      console.log('Orders count:', ordersList.length);
      
      setOrders(ordersList.filter((o: PurchaseOrder) => o.status !== 'cancelled'));
    } catch (error: any) {
      console.error('Error loading data:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      alert(`Không thể tải thông tin công nợ: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPayments = async (orderId: number) => {
    try {
      const response = await api.get(`/purchase-orders/${orderId}/payments`) as any;
      setPayments(response.data || []);
      setSelectedOrderId(orderId);
      setShowPaymentsModal(true);
    } catch (error) {
      console.error('Error loading payments:', error);
      alert('Không thể tải lịch sử thanh toán');
    }
  };

  const handlePayment = (order: PurchaseOrder) => {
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
      draft: { label: 'Nháp', className: 'bg-gray-100 text-gray-700' },
      pending: { label: 'Chờ duyệt', className: 'bg-yellow-100 text-yellow-700' },
      approved: { label: 'Đã duyệt', className: 'bg-green-100 text-green-700' },
      received: { label: 'Đã nhận', className: 'bg-blue-100 text-blue-700' },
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
  const totalAmount = orders.reduce((sum, order) => sum + order.totalAmount, 0);

  console.log('Render state:', { isLoading, supplier, ordersCount: orders.length });

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="text-gray-500">Đang tải... (Supplier ID: {supplierId})</div>
      </div>
    );
  }

  // Allow rendering even if supplier info fails to load
  const supplierName = supplier?.supplierName || `Nhà cung cấp #${supplierId}`;
  const supplierPhone = supplier?.supplierMobilePhone || 'N/A';
  const supplierEmail = supplier?.email || 'N/A';
  const supplierAddress = supplier?.address || 'N/A';

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/payables')}
            className="text-blue-600 hover:text-blue-700 font-medium mb-4"
          >
            ← Quay lại danh sách công nợ
          </button>
          <h1 className="text-3xl font-bold mb-2 text-gray-900">
            Chi tiết công nợ - {supplierName}
          </h1>
          <div className="text-gray-600">
            <p>SĐT: {supplierPhone}</p>
            {supplier?.email && <p>Email: {supplierEmail}</p>}
            <p>Địa chỉ: {supplierAddress}</p>
          </div>
          {!supplier && (
            <div className="mt-2">
              <button 
                onClick={() => loadData()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
              >
                Tải lại thông tin nhà cung cấp
              </button>
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
            <h2 className="text-xl font-bold text-gray-900">Danh sách đơn nhập hàng</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    Mã đơn
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    Ngày đặt
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                    Tổng tiền
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                    Đã trả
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
                      Không có đơn nhập hàng nào
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.purchaseOrderID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => router.push(`/purchase-orders/${order.purchaseOrderID}`)}
                          className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          #{order.purchaseOrderID}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(order.orderDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900">
                        {formatPrice(order.totalAmount)}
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
                          {(order.remainingAmount || order.totalAmount) > 0 && order.status !== 'cancelled' && (
                            <button
                              onClick={() => handlePayment(order)}
                              className="text-green-600 hover:text-green-700 text-sm font-medium"
                            >
                              Thanh toán
                            </button>
                          )}
                          <button
                            onClick={() => loadPayments(order.purchaseOrderID)}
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
          <PurchasePaymentModal
            purchaseOrderID={selectedOrderForPayment.purchaseOrderID}
            remainingAmount={selectedOrderForPayment.remainingAmount || selectedOrderForPayment.totalAmount}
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
