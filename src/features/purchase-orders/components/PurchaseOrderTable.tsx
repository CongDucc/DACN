'use client';

import { useRouter } from 'next/navigation';
import type { PurchaseOrder } from '../types';

interface PurchaseOrderTableProps {
  orders: PurchaseOrder[];
  onDelete?: (order: PurchaseOrder) => void;
}

export function PurchaseOrderTable({
  orders,
  onDelete,
}: PurchaseOrderTableProps) {
  const router = useRouter();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, { label: string; className: string }> = {
      draft: { label: 'Nháp', className: 'bg-gray-100 text-gray-700' },
      pending: { label: 'Chờ duyệt', className: 'bg-yellow-100 text-yellow-700' },
      approved: { label: 'Đã duyệt', className: 'bg-green-100 text-green-700' },
      received: { label: 'Đã nhận', className: 'bg-blue-100 text-blue-700' },
      cancelled: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
    };

    const config = configs[status] || configs.draft;

    return (
      <span
        className={`px-3 py-1 text-xs font-semibold rounded-full ${config.className}`}
      >
        {config.label}
      </span>
    );
  };

  const handleViewDetail = (order: PurchaseOrder) => {
    router.push(`/purchase-orders/${order.purchaseOrderID}`);
  };

  const handleDelete = (e: React.MouseEvent, order: PurchaseOrder) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(order);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Mã đơn
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Nhà cung cấp
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Ngày tạo
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Tổng tiền
              </th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Trạng thái
              </th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {orders.map((order) => (
              <tr
                key={order.purchaseOrderID}
                onClick={() => handleViewDetail(order)}
                className="hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-semibold text-gray-900">
                    #{order.purchaseOrderID}
                  </div>
                  {order.importedFileName && (
                    <div className="text-xs text-gray-500 truncate max-w-xs">
                      {order.importedFileName}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">
                    {order.supplier?.supplierName || `Supplier #${order.supplierID}`}
                  </div>
                  {order.supplier?.supplierMobilePhone && (
                    <div className="text-xs text-gray-500">
                      {order.supplier.supplierMobilePhone}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {formatDate(order.orderDate)}
                  </div>
                  {order.createdBy && (
                    <div className="text-xs text-gray-500">
                      bởi {order.createdBy}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <div className="text-sm font-bold text-gray-900">
                    {formatPrice(order.totalAmount)} ₫
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  {getStatusBadge(order.status)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => handleViewDetail(order)}
                      className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 font-medium"
                    >
                      Xem
                    </button>
                    {(order.status === 'draft' || order.status === 'cancelled') && onDelete && (
                      <button
                        onClick={(e) => handleDelete(e, order)}
                        className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700 font-medium"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          Không có đơn nhập kho nào
        </div>
      )}
    </div>
  );
}
