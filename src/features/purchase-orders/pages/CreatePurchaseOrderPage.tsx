'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/features/dashboard/components/Sidebar';
import { mockMenuItems } from '@/features/dashboard/data/mockData';
import { ExcelUpload } from '../components/ExcelUpload';
import { ManualEntryForm } from '../components/ManualEntryForm';
import { PreviewTable } from '../components/PreviewTable';
import { purchaseOrderApi } from '../api';
import { supplierApi } from '@/features/suppliers/api';
import type { ParsedExcelResult, PurchaseOrderStatus, ProductItem } from '../types';
import type { Supplier } from '@/features/suppliers/types';

type Step = 'select-supplier' | 'upload' | 'preview' | 'success';
type EntryMode = 'excel' | 'manual';

export function CreatePurchaseOrderPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('select-supplier');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<number>(0);
  const [entryMode, setEntryMode] = useState<EntryMode>('excel');
  const [isUploading, setIsUploading] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedExcelResult | null>(null);
  const [manualItems, setManualItems] = useState<ProductItem[]>([]);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<PurchaseOrderStatus>('pending');
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [isCreating, setIsCreating] = useState(false);
  const [createdOrderID, setCreatedOrderID] = useState<number | null>(null);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      const response = await supplierApi.getAll({ limit: 100, activeOnly: true });
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  };

  const handleFileSelect = async (file: File) => {
    if (selectedSupplier === 0) {
      alert('Vui lòng chọn nhà cung cấp trước');
      return;
    }

    try {
      setIsUploading(true);
      const result = await purchaseOrderApi.uploadExcel(file);
      setParsedData(result);
      setStep('preview');
    } catch (error: any) {
      alert(error.message || 'Lỗi khi xử lý file Excel');
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualProceed = () => {
    // Validate manual items
    const incompleteItems = manualItems.filter(
      item => item.productID === 0 || !item.size || item.quantity === 0
    );

    if (incompleteItems.length > 0) {
      alert('Vui lòng điền đầy đủ thông tin cho tất cả các dòng');
      return;
    }

    if (manualItems.length === 0) {
      alert('Vui lòng thêm ít nhất một sản phẩm');
      return;
    }

    setStep('preview');
  };

  const handleConfirmCreate = async () => {
    if (entryMode === 'excel' && !parsedData) return;
    if (entryMode === 'manual' && manualItems.length === 0) return;

    // Check errors for Excel mode
    if (entryMode === 'excel' && parsedData && parsedData.hasErrors) {
      if (!confirm('File có lỗi. Bạn có muốn tiếp tục tạo đơn với các dòng hợp lệ?')) {
        return;
      }
    }

    try {
      setIsCreating(true);
      
      let itemsToCreate: any[] = [];
      let totalAmount = 0;

      if (entryMode === 'excel' && parsedData) {
        // Filter out items with errors
        itemsToCreate = parsedData.items.filter(item => {
          return !parsedData.errors.some(
            err => err.rowIndex === item.rowIndex && err.severity === 'error'
          );
        });
        totalAmount = parsedData.totalAmount;
      } else if (entryMode === 'manual') {
        // Convert manual items to API format
        itemsToCreate = manualItems.map(item => ({
          productCode: String(item.productID),
          productName: item.productName,
          size: item.size,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
          vatRate: item.vatRate,
          vatAmount: item.vatAmount,
          totalAmount: item.totalAmount,
        }));
        totalAmount = manualItems.reduce((sum, item) => sum + item.totalAmount, 0);
      }

      // Calculate payment details
      const paidAmount = depositAmount;
      const remainingAmount = totalAmount - depositAmount;
      const paymentStatus = depositAmount >= totalAmount ? 'paid' : depositAmount > 0 ? 'partial' : 'pending';

      const order = await purchaseOrderApi.create({
        supplierID: selectedSupplier,
        items: itemsToCreate,
        notes,
        importedFileName: entryMode === 'excel' && parsedData ? parsedData.fileName : undefined,
        status,
        depositAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
      });

      setCreatedOrderID(order.purchaseOrderID);
      setStep('success');
    } catch (error: any) {
      alert(error.message || 'Không thể tạo đơn nhập kho');
    } finally {
      setIsCreating(false);
    }
  };

  const handleViewOrder = () => {
    if (createdOrderID) {
      router.push(`/purchase-orders/${createdOrderID}`);
    }
  };

  const handleCreateAnother = () => {
    setStep('select-supplier');
    setSelectedSupplier(0);
    setEntryMode('excel');
    setParsedData(null);
    setManualItems([]);
    setNotes('');
    setStatus('pending');
    setDepositAmount(0);
    setCreatedOrderID(null);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar menuItems={mockMenuItems} activeItem="4" />

      <div className="flex-1 p-8">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.back()}
              className="text-blue-600 hover:text-blue-700 font-medium mb-4"
            >
              ← Quay lại
            </button>
            <h1 className="text-3xl font-bold mb-2 text-gray-900">
              Tạo đơn nhập kho mới
            </h1>
            <p className="text-gray-600 text-base">
              Upload file Excel để tạo đơn nhập hàng từ nhà cung cấp
            </p>
          </div>

          {/* Progress Steps */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {['Chọn NCC', 'Nhập liệu', 'Kiểm tra', 'Hoàn thành'].map(
                (label, idx) => {
                  const stepIdx = ['select-supplier', 'upload', 'preview', 'success'].indexOf(step);
                  const isActive = idx === stepIdx;
                  const isCompleted = idx < stepIdx;

                  return (
                    <div key={idx} className="flex items-center flex-1">
                      <div className="flex flex-col items-center flex-1">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                            isCompleted
                              ? 'bg-green-500 text-white'
                              : isActive
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-200 text-gray-500'
                          }`}
                        >
                          {isCompleted ? '✓' : idx + 1}
                        </div>
                        <div className={`mt-2 text-sm font-medium ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                          {label}
                        </div>
                      </div>
                      {idx < 3 && (
                        <div className={`h-1 flex-1 ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* Step: Select Supplier */}
          {step === 'select-supplier' && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4 text-gray-900">
                Chọn nhà cung cấp
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700">
                    Nhà cung cấp <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedSupplier}
                    onChange={(e) => setSelectedSupplier(parseInt(e.target.value))}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={0}>-- Chọn nhà cung cấp --</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.supplierID} value={supplier.supplierID}>
                        {supplier.supplierName} - {supplier.supplierMobilePhone}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => selectedSupplier > 0 && setStep('upload')}
                  disabled={selectedSupplier === 0}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Tiếp tục
                </button>
              </div>
            </div>
          )}

          {/* Step: Upload/Manual Entry */}
          {step === 'upload' && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4 text-gray-900">
                Nhập thông tin hàng hóa
              </h2>

              {/* Entry Mode Tabs */}
              <div className="flex gap-4 border-b mb-6">
                <button
                  onClick={() => setEntryMode('excel')}
                  className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                    entryMode === 'excel'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  📄 Upload Excel
                </button>
                <button
                  onClick={() => setEntryMode('manual')}
                  className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                    entryMode === 'manual'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  ✍️ Nhập thủ công
                </button>
              </div>

              {/* Entry Mode Content */}
              {entryMode === 'excel' ? (
                <ExcelUpload
                  onFileSelect={handleFileSelect}
                  isUploading={isUploading}
                />
              ) : (
                <div className="space-y-4">
                  <ManualEntryForm onItemsChange={setManualItems} />
                  <button
                    onClick={handleManualProceed}
                    disabled={manualItems.length === 0}
                    className="w-full px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Tiếp tục kiểm tra
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Step: Preview */}
          {step === 'preview' && (entryMode === 'excel' ? parsedData : manualItems.length > 0) && (
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-bold mb-4 text-gray-900">
                  Kiểm tra dữ liệu
                  <span className="ml-3 text-sm font-normal text-gray-500">
                    ({entryMode === 'excel' ? '📄 Từ Excel' : '✍️ Nhập thủ công'})
                  </span>
                </h2>
                
                {entryMode === 'excel' && parsedData ? (
                  <PreviewTable
                    items={parsedData.items}
                    errors={parsedData.errors}
                    totalAmount={parsedData.totalAmount}
                  />
                ) : (
                  <PreviewTable
                    items={manualItems.map((item, idx) => ({
                      rowIndex: idx + 1,
                      productCode: `SP${String(item.productID).padStart(4, '0')}`,
                      productName: item.productName,
                      size: item.size,
                      quantity: item.quantity,
                      unitPrice: item.unitPrice,
                      subtotal: item.subtotal,
                      vatRate: item.vatRate,
                      vatAmount: item.vatAmount,
                      totalAmount: item.totalAmount,
                    }))}
                    errors={[]}
                    totalAmount={manualItems.reduce((sum, item) => sum + item.totalAmount, 0)}
                  />
                )}

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-700">
                      Ghi chú
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Nhập ghi chú cho đơn nhập..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-700">
                      Trạng thái
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as PurchaseOrderStatus)}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="draft">Lưu nháp</option>
                      <option value="pending">Chờ duyệt</option>
                    </select>
                  </div>

                  {/* Payment Section */}
                  <div className="border-t pt-4">
                    <h3 className="text-lg font-semibold mb-3 text-gray-900">
                      Thông tin thanh toán
                    </h3>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-700">
                            Tổng tiền đơn hàng
                          </label>
                          <div className="px-4 py-2.5 border border-gray-200 rounded bg-gray-50 text-gray-900 font-semibold">
                            {(entryMode === 'excel' && parsedData ? parsedData.totalAmount : manualItems.reduce((sum, item) => sum + item.totalAmount, 0)).toLocaleString('vi-VN')} ₫
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-700">
                            Tiền đã thanh toán
                          </label>
                          <input
                            type="text"
                            value={depositAmount > 0 ? depositAmount.toLocaleString('vi-VN') : ''}
                            onChange={(e) => {
                              const value = e.target.value.replace(/[^\d]/g, '');
                              setDepositAmount(value ? parseInt(value) : 0);
                            }}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="0"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-700">
                            Còn lại
                          </label>
                          <div className="px-4 py-2.5 border border-gray-200 rounded bg-gray-50 text-gray-900 font-semibold">
                            {Math.max(0, (entryMode === 'excel' && parsedData ? parsedData.totalAmount : manualItems.reduce((sum, item) => sum + item.totalAmount, 0)) - depositAmount).toLocaleString('vi-VN')} ₫
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-700">
                            Trạng thái thanh toán
                          </label>
                          <div className="px-4 py-2.5 border border-gray-200 rounded bg-gray-50">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                                depositAmount >= (entryMode === 'excel' && parsedData ? parsedData.totalAmount : manualItems.reduce((sum, item) => sum + item.totalAmount, 0))
                                  ? 'bg-green-100 text-green-800'
                                  : depositAmount > 0
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {depositAmount >= (entryMode === 'excel' && parsedData ? parsedData.totalAmount : manualItems.reduce((sum, item) => sum + item.totalAmount, 0))
                                ? '✓ Đã thanh toán'
                                : depositAmount > 0
                                ? '⏳ Thanh toán một phần'
                                : '⏱ Chưa thanh toán'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep('upload')}
                  className="flex-1 px-6 py-3 border border-gray-300 rounded hover:bg-gray-100 text-gray-700 font-medium"
                  disabled={isCreating}
                >
                  {entryMode === 'excel' ? 'Tải lại file' : 'Chỉnh sửa'}
                </button>
                <button
                  onClick={handleConfirmCreate}
                  disabled={
                    isCreating || 
                    (entryMode === 'excel' && parsedData ? (parsedData.hasErrors && parsedData.errors.filter(e => e.severity === 'error').length === parsedData.items.length) : false)
                  }
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  {isCreating ? 'Đang tạo đơn...' : 'Xác nhận tạo đơn'}
                </button>
              </div>
            </div>
          )}

          {/* Step: Success */}
          {step === 'success' && createdOrderID && (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-10 h-10 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Tạo đơn nhập thành công!
              </h2>
              <p className="text-gray-600 mb-6">
                Đơn nhập #{createdOrderID} đã được tạo
              </p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={handleViewOrder}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
                >
                  Xem chi tiết đơn
                </button>
                <button
                  onClick={handleCreateAnother}
                  className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-100 text-gray-700 font-medium"
                >
                  Tạo đơn mới
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
