'use client';

import type { Supplier } from '../types';

interface SupplierCardProps {
  supplier: Supplier;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
}

export default function SupplierCard({
  supplier,
  onEdit,
  onDelete,
}: SupplierCardProps) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow bg-white">
      <div className="space-y-3">
        {/* Header with ID and Name */}
        <div>
          <div className="text-sm text-gray-500 mb-1 font-medium">ID: {supplier.supplierID}</div>
          <h3 className="font-bold text-lg text-gray-900">{supplier.supplierName}</h3>
        </div>

        {/* Address */}
        <div>
          <div className="text-xs text-gray-600 font-semibold mb-1">Địa chỉ</div>
          <div className="text-sm text-gray-800">{supplier.address}</div>
        </div>

        {/* Phone */}
        <div>
          <div className="text-xs text-gray-600 font-semibold mb-1">
            Số điện thoại
          </div>
          <div className="text-sm text-gray-800 font-medium">
            {supplier.supplierMobilePhone}
          </div>
        </div>

        {/* Tax Info */}
        <div>
          <div className="text-xs text-gray-600 font-semibold mb-1">
            Mã số thuế
          </div>
          <div className="text-sm text-gray-800 font-medium">{supplier.taxInfo}</div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2 border-t border-gray-200">
          <button
            onClick={() => onEdit(supplier)}
            className="flex-1 px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
          >
            Sửa
          </button>
          <button
            onClick={() => onDelete(supplier)}
            className="flex-1 px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm font-medium"
          >
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}
