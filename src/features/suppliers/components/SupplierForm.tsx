'use client';

import { useState, useEffect } from 'react';
import type { Supplier, CreateSupplierFormData } from '../types';

interface SupplierFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateSupplierFormData) => Promise<void>;
  initialData?: Supplier;
  mode: 'create' | 'edit';
}

export default function SupplierForm({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  mode,
}: SupplierFormProps) {
  const [formData, setFormData] = useState<CreateSupplierFormData>({
    supplierCode: '',
    supplierName: '',
    address: '',
    supplierMobilePhone: '',
    email: '',
    contactPerson: '',
    taxInfo: '',
    bankAccount: '',
    bankName: '',
    notes: '',
    totalDebt: 0,
    isActive: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        supplierCode: initialData.supplierCode || '',
        supplierName: initialData.supplierName || '',
        address: initialData.address || '',
        supplierMobilePhone: initialData.supplierMobilePhone || '',
        email: initialData.email || '',
        contactPerson: initialData.contactPerson || '',
        taxInfo: initialData.taxInfo || '',
        bankAccount: initialData.bankAccount || '',
        bankName: initialData.bankName || '',
        notes: initialData.notes || '',
        totalDebt: initialData.totalDebt || 0,
        isActive: initialData.isActive ?? true,
      });
    } else {
      setFormData({
        supplierCode: '',
        supplierName: '',
        address: '',
        supplierMobilePhone: '',
        email: '',
        contactPerson: '',
        taxInfo: '',
        bankAccount: '',
        bankName: '',
        notes: '',
        totalDebt: 0,
        isActive: true,
      });
    }
    setError(null);
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.supplierName.trim()) {
      setError('Tên nhà cung cấp không được để trống');
      return;
    }

    if (!formData.address.trim()) {
      setError('Địa chỉ không được để trống');
      return;
    }

    if (!formData.supplierMobilePhone.trim()) {
      setError('Số điện thoại không được để trống');
      return;
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Email không hợp lệ');
      return;
    }

    setIsSubmitting(true);

    try {
      // Khi edit, không gửi supplierCode vì field này bị disabled
      const dataToSubmit = mode === 'edit' 
        ? {
            supplierName: formData.supplierName,
            address: formData.address,
            supplierMobilePhone: formData.supplierMobilePhone,
            email: formData.email,
            contactPerson: formData.contactPerson,
            taxInfo: formData.taxInfo,
            bankAccount: formData.bankAccount,
            bankName: formData.bankName,
            notes: formData.notes,
            totalDebt: formData.totalDebt,
            isActive: formData.isActive,
          }
        : {
            ...formData,
            // Chỉ gửi supplierCode nếu người dùng đã nhập
            supplierCode: formData.supplierCode?.trim() || undefined,
          };

      await onSubmit(dataToSubmit as CreateSupplierFormData);
      onClose();
    } catch (err: any) {
      // Hiển thị lỗi từ backend (bao gồm lỗi trùng mã NCC)
      setError(err.message || 'Đã có lỗi xảy ra');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6 pb-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {mode === 'create' ? 'Thêm nhà cung cấp mới' : 'Chỉnh sửa Nhà Cung Cấp'}
            </h2>
            {mode === 'edit' && initialData && (
              <p className="text-sm text-gray-500 mt-1">Mã: {initialData.supplierCode}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
            disabled={isSubmitting}
          >
            X
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Thông tin cơ bản */}
          <div className="mb-6">
            <h3 className="text-base font-bold text-gray-900 mb-4">Thông tin cơ bản</h3>
            <div className="grid grid-cols-2 gap-4">
              {/* Mã NCC */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Mã NCC {mode === 'create' && <span className="text-gray-500 text-xs">(Tùy chọn - tự động tạo nếu để trống)</span>}
                </label>
                <input
                  type="text"
                  value={formData.supplierCode}
                  onChange={(e) =>
                    setFormData({ ...formData, supplierCode: e.target.value.toUpperCase() })
                  }
                  className={`w-full px-3 py-2.5 border border-gray-300 rounded text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                    mode === 'edit' ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                  }`}
                  placeholder={mode === 'create' ? "Để trống để tự động tạo mã" : "NCC001"}
                  disabled={mode === 'edit' || isSubmitting}
                  readOnly={mode === 'edit'}
                />
                {mode === 'edit' && (
                  <p className="mt-1 text-xs text-gray-500">Mã NCC không thể thay đổi sau khi tạo</p>
                )}
              </div>

              {/* Tên nhà cung cấp */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Tên nhà cung cấp <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.supplierName}
                  onChange={(e) =>
                    setFormData({ ...formData, supplierName: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Công ty TNHH Thực phẩm An Phát"
                  disabled={isSubmitting}
                  maxLength={200}
                />
              </div>

              {/* Số điện thoại */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.supplierMobilePhone}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      supplierMobilePhone: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0901234567"
                  disabled={isSubmitting}
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="contact@anphat.com.vn"
                  disabled={isSubmitting}
                />
              </div>

              {/* Người liên hệ */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Người liên hệ
                </label>
                <input
                  type="text"
                  value={formData.contactPerson}
                  onChange={(e) =>
                    setFormData({ ...formData, contactPerson: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Nguyễn Văn An"
                  disabled={isSubmitting}
                />
              </div>

              {/* Mã số thuế */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Mã số thuế <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.taxInfo}
                  onChange={(e) =>
                    setFormData({ ...formData, taxInfo: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0123456789"
                  disabled={isSubmitting}
                />
              </div>

              {/* Đang hoạt động */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Đang hoạt động
                </label>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                    className="sr-only peer"
                    disabled={isSubmitting}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Thông tin ngân hàng */}
          <div className="mb-6">
            <h3 className="text-base font-bold text-gray-900 mb-4">Thông tin ngân hàng</h3>
            <div className="grid grid-cols-2 gap-4">
              {/* Số tài khoản */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  value={formData.bankAccount}
                  onChange={(e) =>
                    setFormData({ ...formData, bankAccount: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0123456789"
                  disabled={isSubmitting}
                />
              </div>

              {/* Tên ngân hàng */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Tên ngân hàng
                </label>
                <input
                  type="text"
                  value={formData.bankName}
                  onChange={(e) =>
                    setFormData({ ...formData, bankName: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Vietcombank - Chi nhánh TP.HCM"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          {/* Thông tin chi tiết */}
          <div className="mb-6">
            <h3 className="text-base font-bold text-gray-900 mb-4">Thông tin chi tiết</h3>
            <div className="space-y-4">
              {/* Địa chỉ */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Địa chỉ <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="123 Nguyễn Văn Linh, Quận 7, TP.HCM"
                  disabled={isSubmitting}
                  rows={2}
                />
              </div>

              {/* Ghi chú */}
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700">
                  Ghi chú
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Nhà cung cấp thực phẩm hàng đầu tại TP.HCM"
                  disabled={isSubmitting}
                  rows={2}
                />
              </div>
            </div>
          </div>

          {/* Thông tin công nợ */}
          <div className="mb-6">
            <h3 className="text-base font-bold text-gray-900 mb-4">Thông tin công nợ</h3>
            <div>
              <label className="block text-sm font-medium mb-1.5 text-gray-700">
                Tổng công nợ (VND)
              </label>
              <input
                type="number"
                value={formData.totalDebt}
                onChange={(e) =>
                  setFormData({ ...formData, totalDebt: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="50000000"
                disabled={isSubmitting}
              />
              <p className="mt-1 text-xs text-gray-500">Tổng công nợ hiện tại của nhà cung cấp</p>
            </div>
          </div>

          <div className="flex justify-start gap-3 pt-4 border-t">
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-blue-300 font-medium"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Đang xử lý...'
                : mode === 'create'
                ? 'Lưu thay đổi'
                : 'Lưu thay đổi'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 rounded hover:bg-gray-100 text-gray-700 font-medium"
              disabled={isSubmitting}
            >
              Quay lại
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
