'use client';

import { useState, useEffect, FormEvent } from 'react';
import { PaymentMethod, CreatePaymentRequest } from '@/types/sales';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePaymentRequest) => Promise<void>;
  remainingAmount: number;
}

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: 'Tiền mặt',
  bank_transfer: 'Chuyển khoản',
  credit_card: 'Thẻ tín dụng',
  e_wallet: 'Ví điện tử',
};

const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('vi-VN').format(num);
};

const parseNumber = (str: string): number => {
  return parseFloat(str.replace(/\./g, '')) || 0;
};

export function PaymentModal({ isOpen, onClose, onSubmit, remainingAmount }: PaymentModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreatePaymentRequest>({
    paymentDate: new Date().toISOString().slice(0, 16),
    amount: remainingAmount,
    paymentMethod: 'cash',
    notes: '',
  });
  const [displayAmount, setDisplayAmount] = useState(formatNumber(remainingAmount));

  // Update display amount when remainingAmount changes
  useEffect(() => {
    setFormData(prev => ({ ...prev, amount: remainingAmount }));
    setDisplayAmount(formatNumber(remainingAmount));
  }, [remainingAmount, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (formData.amount <= 0) {
      alert('Số tiền phải lớn hơn 0');
      return;
    }

    if (formData.amount > remainingAmount) {
      alert(`Số tiền không được vượt quá số tiền còn nợ (${formatCurrency(remainingAmount)})`);
      return;
    }

    try {
      setLoading(true);
      await onSubmit(formData);
      onClose();
      // Reset form
      setFormData({
        paymentDate: new Date().toISOString().slice(0, 16),
        amount: remainingAmount,
        paymentMethod: 'cash',
        notes: '',
      });
    } catch (error: any) {
      alert(error.message || 'Không thể tạo thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Tạo thanh toán</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Ngày thanh toán */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Ngày thanh toán <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={formData.paymentDate}
              onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Số tiền thanh toán */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Số tiền thanh toán <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={displayAmount}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^\d]/g, '');
                  const numericValue = parseNumber(value);
                  setDisplayAmount(formatNumber(numericValue));
                  setFormData({ ...formData, amount: numericValue });
                }}
                className="w-full px-3 py-2 pr-12 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
                required
              />
              <span className="absolute right-3 top-2 text-gray-500">đ</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Còn nợ: {formatCurrency(remainingAmount)}
            </p>
          </div>

          {/* Phương thức thanh toán */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Phương thức thanh toán <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.paymentMethod}
              onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as PaymentMethod })}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              {Object.entries(paymentMethodLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block text-sm font-medium mb-1">Ghi chú</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang xử lý...' : 'Tạo'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-md hover:bg-gray-50"
            >
              Hủy bỏ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
