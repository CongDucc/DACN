'use client';

import type { ParsedExcelItem, ValidationError } from '../types';

interface PreviewTableProps {
  items: ParsedExcelItem[];
  errors: ValidationError[];
  totalAmount: number;
}

export function PreviewTable({
  items,
  errors,
  totalAmount,
}: PreviewTableProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price);
  };

  const getRowError = (rowIndex: number): ValidationError | undefined => {
    return errors.find((e) => e.rowIndex === rowIndex && e.severity === 'error');
  };

  const errorRowIndexes = new Set(
    errors.filter((e) => e.severity === 'error').map((e) => e.rowIndex)
  );

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-600">Tổng số dòng</p>
            <p className="text-2xl font-bold text-gray-900">{items.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Tổng tiền</p>
            <p className="text-2xl font-bold text-blue-600">
              {formatPrice(totalAmount)} ₫
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Lỗi</p>
            <p className={`text-2xl font-bold ${errorRowIndexes.size > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {errorRowIndexes.size}
            </p>
          </div>
        </div>
      </div>

      {/* Errors List */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="font-semibold text-red-800 mb-2">
            ⚠️ Phát hiện {errors.length} lỗi trong file
          </h3>
          <ul className="space-y-1 text-sm text-red-700">
            {errors.slice(0, 5).map((error, idx) => (
              <li key={idx}>
                • Dòng {error.rowIndex}: {error.message}
              </li>
            ))}
            {errors.length > 5 && (
              <li className="text-red-600 font-medium">
                ... và {errors.length - 5} lỗi khác
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto max-h-96">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Dòng
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Mã SP
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Tên sản phẩm
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Size
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                  SL
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                  Đơn giá
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                  Thành tiền
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                  VAT (%)
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                  Tổng
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {items.map((item, idx) => {
                const hasError = errorRowIndexes.has(item.rowIndex);
                const error = getRowError(item.rowIndex);

                return (
                  <tr
                    key={idx}
                    className={`
                      ${hasError ? 'bg-red-50' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                      hover:bg-gray-100
                    `}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-900">{item.rowIndex}</span>
                        {hasError && (
                          <span className="text-red-500" title={error?.message}>
                            ⚠️
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`text-sm ${hasError ? 'text-red-700 font-medium' : 'text-gray-900'}`}>
                        {item.productCode}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700">{item.productName}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-900">{item.size}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900">
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-sm text-gray-700">
                        {formatPrice(item.unitPrice)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-sm font-semibold text-gray-900">
                        {formatPrice(item.subtotal)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-sm text-gray-700">
                        {item.vatRate}% ({formatPrice(item.vatAmount)})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-sm font-bold text-blue-600">
                        {formatPrice(item.totalAmount)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-gray-100">
              <tr>
                <td colSpan={8} className="px-4 py-3 text-right font-semibold text-gray-900">
                  Tổng cộng (bao gồm VAT):
                </td>
                <td className="px-4 py-3 text-right font-bold text-lg text-blue-600">
                  {formatPrice(totalAmount)} ₫
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
