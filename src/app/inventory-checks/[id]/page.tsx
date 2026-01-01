'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api/client';

interface InventoryCheckDetail {
  checkDetailId: number;
  productId: number;
  variantSize?: string;
  systemQuantity: number;
  actualQuantity: number;
  difference: number;
  notes?: string;
}

interface InventoryCheck {
  checkId: number;
  checkDate: Date;
  status: 'pending' | 'approved' | 'rejected';
  createdByUserID: number;
  approvedByUserID?: number;
  approvedDate?: Date;
  notes?: string;
  details: InventoryCheckDetail[];
}

interface RouteParams {
  params: Promise<{ id: string }>;
}

export default function InventoryCheckDetailPage({ params }: RouteParams) {
  const router = useRouter();
  const [check, setCheck] = useState<InventoryCheck | null>(null);
  const [products, setProducts] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [rejectNotes, setRejectNotes] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    loadCheck();
  }, []);

  const loadCheck = async () => {
    try {
      setLoading(true);
      const { id } = await params;
      const response: any = await api.get(`/inventory-checks/${id}`);
      setCheck(response.data);

      // Load product details
      const productIds = [...new Set(response.data.details.map((d: any) => d.productId))];
      const productData: Record<number, any> = {};
      await Promise.all(
        productIds.map(async (productId) => {
          try {
            const prod: any = await api.get(`/products/${productId}`);
            productData[productId] = prod.data;
          } catch (err) {
            console.error(`Failed to load product ${productId}:`, err);
          }
        })
      );
      setProducts(productData);
    } catch (error: any) {
      console.error('Failed to load inventory check:', error);
      alert('Không thể tải phiếu kiểm kê');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!check) return;

    const confirm = window.confirm(
      'Bạn có chắc chắn muốn duyệt phiếu kiểm kê này? Tồn kho sẽ được cập nhật theo số liệu thực tế.'
    );
    if (!confirm) return;

    try {
      setProcessing(true);
      await api.put(`/inventory-checks/${check.checkId}/approve`, {});
      alert('Phiếu kiểm kê đã được duyệt thành công');
      loadCheck();
    } catch (error: any) {
      console.error('Failed to approve:', error);
      alert(error.message || 'Không thể duyệt phiếu kiểm kê');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!check) return;

    try {
      setProcessing(true);
      await api.put(`/inventory-checks/${check.checkId}/reject`, {
        notes: rejectNotes,
      });
      alert('Phiếu kiểm kê đã bị từ chối');
      setShowRejectModal(false);
      loadCheck();
    } catch (error: any) {
      console.error('Failed to reject:', error);
      alert(error.message || 'Không thể từ chối phiếu kiểm kê');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('vi-VN');
  };

  const statusLabels = {
    pending: 'Chờ duyệt',
    approved: 'Đã duyệt',
    rejected: 'Từ chối',
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="p-6">
            <div className="text-center py-8">Đang tải...</div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (!check) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="p-6">
            <div className="text-center py-8 text-red-600">Không tìm thấy phiếu kiểm kê</div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  const totalDifference = check.details.reduce((sum, d) => sum + Math.abs(d.difference), 0);

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6 max-w-7xl">
          {/* Header */}
          <div className="mb-6 flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold">Phiếu kiểm kê PK-{String(check.checkId).padStart(5, '0')}</h1>
              <p className="text-gray-600 mt-1">Ngày kiểm kê: {formatDate(check.checkDate)}</p>
            </div>
            <span className={`px-3 py-1 text-sm rounded ${statusColors[check.status]}`}>
              {statusLabels[check.status]}
            </span>
          </div>

          {/* Info cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="text-sm text-gray-600 mb-1">Tổng số sản phẩm</div>
              <div className="text-2xl font-bold">{check.details.length}</div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="text-sm text-gray-600 mb-1">Tổng chênh lệch</div>
              <div className="text-2xl font-bold text-orange-600">{totalDifference}</div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="text-sm text-gray-600 mb-1">Ghi chú</div>
              <div className="text-sm">{check.notes || '-'}</div>
            </div>
          </div>

          {/* Details table - Bảng cân đối */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <h2 className="font-semibold">Bảng cân đối tồn kho</h2>
            </div>
            <table className="min-w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    STT
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Sản phẩm
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    Size
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Tồn đầu kỳ (HT)
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Tồn thực tế
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Chênh lệch
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ghi chú
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {check.details.map((detail, index) => (
                  <tr key={detail.checkDetailId} className={Math.abs(detail.difference) > 100 ? 'bg-yellow-50' : ''}>
                    <td className="px-4 py-3 text-sm text-gray-600">{index + 1}</td>
                    <td className="px-4 py-3 text-sm">
                      {products[detail.productId]?.name || `Product #${detail.productId}`}
                    </td>
                    <td className="px-4 py-3 text-sm text-center">{detail.variantSize || '-'}</td>
                    <td className="px-4 py-3 text-sm text-right">{detail.systemQuantity}</td>
                    <td className="px-4 py-3 text-sm text-right font-medium">{detail.actualQuantity}</td>
                    <td className={`px-4 py-3 text-sm text-right font-bold ${
                      detail.difference > 0 ? 'text-green-600' :
                      detail.difference < 0 ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      {detail.difference > 0 ? '+' : ''}{detail.difference}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{detail.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center">
            <button
              onClick={() => router.push('/inventory-checks')}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Quay lại
            </button>

            {check.status === 'pending' && (
              <div className="flex gap-3">
                <button
                  onClick={() => setShowRejectModal(true)}
                  disabled={processing}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  Từ chối
                </button>
                <button
                  onClick={handleApprove}
                  disabled={processing}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {processing ? 'Đang xử lý...' : 'Duyệt phiếu'}
                </button>
              </div>
            )}
          </div>

          {/* Reject Modal */}
          {showRejectModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold mb-4">Từ chối phiếu kiểm kê</h3>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Lý do từ chối
                  </label>
                  <textarea
                    value={rejectNotes}
                    onChange={(e) => setRejectNotes(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Nhập lý do từ chối..."
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowRejectModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={processing}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                  >
                    {processing ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
