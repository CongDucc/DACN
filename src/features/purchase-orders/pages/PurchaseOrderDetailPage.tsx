'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/features/dashboard/components/Sidebar';
import { mockMenuItems } from '@/features/dashboard/data/mockData';
import { purchaseOrderApi } from '../api';
import type { PurchaseOrderWithDetails } from '../types';
import { useAuth } from '@/lib/contexts/AuthContext';
import { PERMISSIONS } from '@/server/types/auth.types';
import { PurchasePaymentModal } from '../components/PurchasePaymentModal';
import { api } from '@/lib/api';

interface Payment {
  paymentId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  notes?: string;
}

interface Props {
  id: number;
}

export function PurchaseOrderDetailPage({ id }: Props) {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [order, setOrder] = useState<PurchaseOrderWithDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    loadOrder();
  }, [id]);

  const loadOrder = async () => {
    try {
      setIsLoading(true);
      const data = await purchaseOrderApi.getById(id);
      setOrder(data);
      loadPayments();
    } catch (error) {
      alert('Không thể tải thông tin đơn nhập');
      router.push('/purchase-orders');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPayments = async () => {
    try {
      const response = await api.get(`/purchase-orders/${id}/payments`) as any;
      setPayments(response.data || []);
    } catch (error) {
      console.error('Error loading payments:', error);
    }
  };

  const handleApprove = async () => {
    if (!order) return;
    
    if (!confirm('Xác nhận duyệt đơn nhập này? Hệ thống sẽ cập nhật số lượng tồn kho.')) {
      return;
    }

    try {
      setIsProcessing(true);
      await purchaseOrderApi.approve(id);
      alert('Đã duyệt đơn nhập thành công!');
      loadOrder();
    } catch (error: any) {
      alert(error.message || 'Không thể duyệt đơn nhập');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    
    if (!confirm('Xác nhận hủy đơn nhập này?')) {
      return;
    }

    try {
      setIsProcessing(true);
      await purchaseOrderApi.cancel(id);
      alert('Đã hủy đơn nhập');
      loadOrder();
    } catch (error: any) {
      alert(error.message || 'Không thể hủy đơn nhập');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!order) return;
    
    if (!confirm('Xác nhận xóa đơn nhập này? Hành động này không thể hoàn tác.')) {
      return;
    }

    try {
      setIsProcessing(true);
      await purchaseOrderApi.delete(id);
      alert('Đã xóa đơn nhập');
      router.push('/purchase-orders');
    } catch (error: any) {
      alert(error.message || 'Không thể xóa đơn nhập');
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, { label: string; className: string }> = {
      draft: { label: 'Nháp', className: 'bg-gray-100 text-gray-700' },
      pending: { label: 'Chờ duyệt', className: 'bg-yellow-100 text-yellow-700' },
      approved: { label: 'Đã duyệt', className: 'bg-green-100 text-green-700' },
      received: { label: 'Đã nhận', className: 'bg-blue-100 text-blue-700' },
      cancelled: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
    };
    const config = configs[status] || { label: status, className: 'bg-gray-100 text-gray-700' };
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.className}`}>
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
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.className}`}>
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar menuItems={mockMenuItems} activeItem="4" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-500">Đang tải...</div>
        </div>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  // Check permissions
  const canApprove = order.status === 'pending' && hasPermission(PERMISSIONS.APPROVE_PURCHASE_ORDER);
  const canCancel = !['approved', 'received', 'cancelled'].includes(order.status) && hasPermission(PERMISSIONS.CANCEL_PURCHASE_ORDER);
  const canDelete = ['draft', 'cancelled'].includes(order.status) && hasPermission(PERMISSIONS.DELETE_PURCHASE_ORDER);

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.push('/purchase-orders')}
              className="text-blue-600 hover:text-blue-700 font-medium mb-4"
            >
              ← Quay lại danh sách
            </button>
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold mb-2 text-gray-900">
                  Đơn nhập #{order.purchaseOrderID}
                </h1>
                <p className="text-gray-600">
                  {order.importedFileName && `File: ${order.importedFileName}`}
                </p>
              </div>
              {getStatusBadge(order.status)}
            </div>
          </div>

          {/* Order Info */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Thông tin đơn nhập</h2>
            </div>
            <div className="p-6 grid grid-cols-2 gap-6">
              <div>
                <div className="text-sm text-gray-500 mb-1">Nhà cung cấp</div>
                <div className="font-semibold text-gray-900">
                  {order.supplier?.supplierName || `Supplier #${order.supplierID}`}
                </div>
                {order.supplier && (
                  <div className="text-sm text-gray-600 mt-1">
                    SĐT: {order.supplier.supplierMobilePhone}
                  </div>
                )}
              </div>
              <div>
                <div className="text-sm text-gray-500 mb-1">Ngày tạo đơn</div>
                <div className="font-semibold text-gray-900">
                  {formatDate(order.orderDate)}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500 mb-1">Tổng tiền</div>
                <div className="font-bold text-2xl text-blue-600">
                  {formatPrice(order.totalAmount)}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500 mb-1">Người tạo</div>
                <div className="font-semibold text-gray-900">
                  {order.createdBy || 'N/A'}
                </div>
              </div>
              {order.notes && (
                <div className="col-span-2">
                  <div className="text-sm text-gray-500 mb-1">Ghi chú</div>
                  <div className="text-gray-900">{order.notes}</div>
                </div>
              )}
            </div>
          </div>

          {/* Payment Status */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">Thông tin thanh toán</h2>
              {order.status !== 'cancelled' && (order.remainingAmount || 0) > 0 && (
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium text-sm"
                >
                  + Thêm thanh toán
                </button>
              )}
            </div>
            <div className="p-6">
              <div className="grid grid-cols-4 gap-6 mb-6">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Trạng thái</div>
                  {getPaymentStatusBadge(order.paymentStatus || 'pending')}
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Đã thanh toán</div>
                  <div className="font-bold text-xl text-green-600">
                    {formatPrice(order.paidAmount || 0)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Còn lại</div>
                  <div className="font-bold text-xl text-red-600">
                    {formatPrice(order.remainingAmount || order.totalAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Tổng cộng</div>
                  <div className="font-bold text-xl text-blue-600">
                    {formatPrice(order.totalAmount)}
                  </div>
                </div>
              </div>

              {/* Payment History */}
              {payments.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Lịch sử thanh toán</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                            Ngày thanh toán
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
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {formatDate(payment.paymentDate)}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-semibold text-green-600">
                              {formatPrice(payment.amount)}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {getPaymentMethodLabel(payment.paymentMethod)}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {payment.notes || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Details Table */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Chi tiết sản phẩm</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      STT
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Mã SP
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Tên sản phẩm
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Size
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Số lượng
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Đơn giá
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Thành tiền
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                      VAT
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Tổng
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {order.details.map((detail, index) => (
                    <tr key={detail.detailID}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {detail.product ? `SP${String(detail.product.product_id).padStart(4, '0')}` : `#${detail.productID}`}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {detail.product?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {detail.variantSize}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {detail.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {formatPrice(detail.unitPrice)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900">
                        {formatPrice(detail.subtotal)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-700">
                        {detail.vatRate}% ({formatPrice(detail.vatAmount)})
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-blue-600">
                        {formatPrice(detail.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 border-t-2 border-gray-300">
                  <tr>
                    <td colSpan={8} className="px-6 py-4 text-right font-bold text-gray-900">
                      Tổng cộng (bao gồm VAT):
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-blue-600 text-lg">
                      {formatPrice(order.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-end">
            {canDelete && (
              <button
                onClick={handleDelete}
                disabled={isProcessing}
                className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Xóa đơn
              </button>
            )}
            {canCancel && (
              <button
                onClick={handleCancel}
                disabled={isProcessing}
                className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-100 text-gray-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Hủy đơn
              </button>
            )}
            {canApprove && (
              <button
                onClick={handleApprove}
                disabled={isProcessing}
                className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Đang xử lý...' : 'Duyệt đơn'}
              </button>
            )}
          </div>
        </div>

        {/* Payment Modal */}
        {showPaymentModal && (
          <PurchasePaymentModal
            purchaseOrderID={order.purchaseOrderID}
            remainingAmount={order.remainingAmount || order.totalAmount}
            onClose={() => setShowPaymentModal(false)}
            onSuccess={() => {
              loadOrder();
            }}
          />
        )}
    </div>
  );
}
