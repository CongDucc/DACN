'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { salesOrderApi } from '@/features/sales/api';
import { SalesOrderWithDetails, SalesOrderStatus, PaymentStatus, Payment } from '@/types/sales';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { PaymentModal } from '@/features/sales/components/PaymentModal';
import { generateInvoicePDF, downloadPDF } from '@/lib/utils/pdfGenerator';
import { PDFPreviewModal } from '@/components/PDFPreviewModal';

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

const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: 'Chưa thanh toán',
  partial: 'Thanh toán một phần',
  paid: 'Đã thanh toán',
};

const paymentStatusColors: Record<PaymentStatus, string> = {
  pending: 'bg-red-100 text-red-800',
  partial: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-green-100 text-green-800',
};

export default function SalesOrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const salesId = parseInt(params.id as string);

  const [order, setOrder] = useState<SalesOrderWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPDFPreview, setShowPDFPreview] = useState(false);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfFileName, setPdfFileName] = useState('');

  useEffect(() => {
    loadOrder();
    loadPayments();
  }, [salesId]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      const data = await salesOrderApi.getById(salesId);
      setOrder(data);
    } catch (error: any) {
      alert(error.message || 'Không thể tải thông tin đơn hàng');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const loadPayments = async () => {
    try {
      const data = await salesOrderApi.getPayments(salesId);
      setPayments(data);
    } catch (error: any) {
      console.error('Không thể tải lịch sử thanh toán:', error);
    }
  };

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false);
    loadOrder();
    loadPayments();
  };

  const handleConfirm = async () => {
    if (!confirm('Xác nhận và hoàn thành đơn hàng sẽ trừ tồn kho. Bạn có chắc chắn?')) return;
    try {
      setActionLoading(true);
      await salesOrderApi.confirm(salesId);
      alert('Đã xác nhận và hoàn thành đơn hàng thành công');
      loadOrder();
    } catch (error: any) {
      alert(error.message || 'Không thể xác nhận đơn hàng');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeliver = async () => {
    if (!confirm('Đánh dấu đơn hàng đã giao?')) return;
    try {
      setActionLoading(true);
      await salesOrderApi.deliver(salesId);
      alert('Cập nhật trạng thái thành công');
      loadOrder();
    } catch (error: any) {
      alert(error.message || 'Không thể cập nhật trạng thái');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Hủy đơn hàng này?')) return;
    try {
      setActionLoading(true);
      await salesOrderApi.cancel(salesId);
      alert('Đã hủy đơn hàng');
      loadOrder();
    } catch (error: any) {
      alert(error.message || 'Không thể hủy đơn hàng');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Xóa đơn hàng này? Hành động không thể hoàn tác.')) return;
    try {
      setActionLoading(true);
      await salesOrderApi.delete(salesId);
      alert('Đã xóa đơn hàng');
      router.push('/sales-orders');
    } catch (error: any) {
      alert(error.message || 'Không thể xóa đơn hàng');
      setActionLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (!order) return;

    try {
      const invoiceData = {
        orderCode: `ORD-${String(order.salesId).padStart(10, '0')}`,
        orderDate: formatDate(order.salesDate),
        customerName: order.customer?.customerName || 'Khách hàng vãng lai',
        customerPhone: order.customer?.phone || 'N/A',
        customerAddress: order.customer?.address || 'N/A',
        status: paymentStatusLabels[order.paymentStatus || 'pending'],
        seller: order.createdBy || 'Administrator',
        items: order.details.map((detail: any) => ({
          name: detail.productName || `Sản phẩm #${detail.productId}`,
          unit: detail.variantSize || 'Cái',
          quantity: detail.quantity,
          price: detail.unitPrice,
          total: detail.subtotal
        })),
        subtotal: order.details.reduce((sum, d) => sum + d.subtotal, 0),
        vat: order.total - order.details.reduce((sum, d) => sum + d.subtotal, 0),
        totalPaid: order.paidAmount || 0,
        totalAmount: order.total,
        remaining: order.remainingAmount || order.total
      };

      const result = await generateInvoicePDF(invoiceData);
      setPdfBlob(result.blob);
      setPdfFileName(result.fileName);
      setShowPDFPreview(true);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Không thể tạo PDF. Vui lòng thử lại.');
    }
  };

  const handleDownloadPDF = () => {
    if (pdfBlob && pdfFileName) {
      downloadPDF(pdfBlob, pdfFileName);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('vi-VN');
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="p-6 text-center">Đang tải...</div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (!order) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="p-6 text-center">Không tìm thấy đơn hàng</div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6 max-w-6xl mx-auto">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold">Chi tiết đơn bán hàng #{order.salesId}</h1>
              <p className="text-gray-600 mt-1">Ngày tạo: {formatDate(order.salesDate)}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportPDF}
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 text-sm font-medium flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Xem hóa đơn
              </button>
              <span className={`px-3 py-1 rounded-full text-sm ${statusColors[order.status]}`}>
                {statusLabels[order.status]}
              </span>
            </div>
          </div>

          {/* Order Info */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Thông tin khách hàng</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Mã khách hàng:</span>
                  <span className="font-medium">{order.customer?.customerID}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tên khách hàng:</span>
                  <span className="font-medium">{order.customer?.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Số điện thoại:</span>
                  <span className="font-medium">{order.customer?.phone || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Địa chỉ:</span>
                  <span className="font-medium">{order.customer?.address || '-'}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Thông tin đơn hàng</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Người tạo:</span>
                  <span className="font-medium">{order.createdBy || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">VAT:</span>
                  <span className="font-medium">{order.vat || 0}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Giảm giá:</span>
                  <span className="font-medium">{order.discount || 0}%</span>
                </div>
                {order.notes && (
                  <div className="pt-2 border-t">
                    <span className="text-gray-600">Ghi chú:</span>
                    <p className="mt-1">{order.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Payment Status */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Tình trạng thanh toán</h2>
              {order.status !== 'cancelled' && order.paymentStatus !== 'paid' && (
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                >
                  + Thêm thanh toán
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Tổng tiền:</span>
                  <span className="font-semibold">{formatCurrency(order.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tiền đặt cọc:</span>
                  <span className="font-medium">{formatCurrency(order.depositAmount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Đã thanh toán:</span>
                  <span className="font-medium text-green-600">{formatCurrency(order.paidAmount || 0)}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Còn nợ:</span>
                  <span className="font-semibold text-red-600">{formatCurrency(order.remainingAmount || order.total)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Trạng thái thanh toán:</span>
                  <span className={`px-3 py-1 rounded-full text-sm ${paymentStatusColors[order.paymentStatus || 'pending']}`}>
                    {paymentStatusLabels[order.paymentStatus || 'pending']}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment History */}
            {payments.length > 0 && (
              <div className="border-t pt-4">
                <h3 className="text-md font-semibold mb-3">Lịch sử thanh toán</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Ngày thanh toán</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Số tiền</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Phương thức</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {payments.map((payment) => (
                        <tr key={payment.paymentId}>
                          <td className="px-4 py-3 text-sm">
                            {new Date(payment.paymentDate).toLocaleString('vi-VN')}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-green-600">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {payment.paymentMethod === 'cash' && 'Tiền mặt'}
                            {payment.paymentMethod === 'bank_transfer' && 'Chuyển khoản'}
                            {payment.paymentMethod === 'credit_card' && 'Thẻ tín dụng'}
                            {payment.paymentMethod === 'e_wallet' && 'Ví điện tử'}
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

          {/* Order Details */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Chi tiết sản phẩm</h2>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Mã SP</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Size</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Số lượng</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Đơn giá</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Giảm giá</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {order.details.map((detail: any, index) => (
                  <tr key={detail.salesDetail_Id}>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                          <span className="text-xs text-gray-500">{index + 1}</span>
                        </div>
                        <div>
                          <p className="font-medium">{detail.productName || `Sản phẩm #${detail.productId}`}</p>
                          <p className="text-xs text-gray-500">Mã SP: {detail.productId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-center">{detail.variantSize || '-'}</td>
                    <td className="px-4 py-3 text-sm text-right">{detail.quantity}</td>
                    <td className="px-4 py-3 text-sm text-right">
                      {formatCurrency(detail.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right">{detail.discount}%</td>
                    <td className="px-4 py-3 text-sm text-right font-medium">
                      {formatCurrency(detail.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Total */}
            <div className="mt-6 flex justify-end">
              <div className="w-80 space-y-2">
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <span>
                    {formatCurrency(order.details.reduce((sum, d) => sum + d.subtotal, 0))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Giảm giá ({order.discount || 0}%):</span>
                  <span>
                    -{formatCurrency(
                      order.details.reduce((sum, d) => sum + d.subtotal, 0) * (order.discount || 0) / 100
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>VAT ({order.vat || 0}%):</span>
                  <span>
                    {formatCurrency(
                      order.details.reduce((sum, d) => sum + d.subtotal, 0) *
                      (1 - (order.discount || 0) / 100) *
                      (order.vat || 0) / 100
                    )}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Tổng cộng:</span>
                  <span className="text-blue-600">{formatCurrency(order.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between">
            <button
              onClick={() => router.back()}
              className="px-6 py-2 border rounded hover:bg-gray-50"
            >
              Quay lại
            </button>
            <div className="flex gap-3">
              {order.status === 'pending' && (
                <>
                  <button
                    onClick={handleConfirm}
                    disabled={actionLoading}
                    className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                  >
                    Xác nhận và hoàn thành đơn
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={actionLoading}
                    className="px-6 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50"
                  >
                    Hủy đơn
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                  >
                    Xóa
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Payment Modal */}
        {showPaymentModal && order && (
          <PaymentModal
            isOpen={showPaymentModal}
            remainingAmount={order.remainingAmount || order.total}
            onClose={() => setShowPaymentModal(false)}
            onSubmit={async (data) => {
              try {
                await salesOrderApi.createPayment(order.salesId, data);
                alert('Tạo thanh toán thành công');
                handlePaymentSuccess();
              } catch (error: any) {
                throw new Error(error.message || 'Không thể tạo thanh toán');
              }
            }}
          />
        )}

        {/* PDF Preview Modal */}
        <PDFPreviewModal
          isOpen={showPDFPreview}
          pdfBlob={pdfBlob}
          fileName={pdfFileName}
          onClose={() => setShowPDFPreview(false)}
          onDownload={handleDownloadPDF}
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
