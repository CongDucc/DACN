'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { salesOrderApi, customerApi } from '@/features/sales/api';
import { productApi } from '@/features/products/api';
import { Customer } from '@/types/sales';
import { Product } from '@/features/products/types';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';

interface ProductVariant {
  variant_id: number;
  product_id: number;
  size: string;
  quantity_in_stock: number;
  sku?: string;
}

interface OrderDetail {
  productId: number;
  productName: string;
  variantSize?: string;
  availableSizes?: ProductVariant[];
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
}

export default function CreateSalesOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [customerId, setCustomerId] = useState<number>(0);
  const [salesDate, setSalesDate] = useState(new Date().toISOString().split('T')[0]);
  const [vat, setVat] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [depositAmount, setDepositAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [notes, setNotes] = useState('');
  const [details, setDetails] = useState<OrderDetail[]>([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [customersRes, productsRes] = await Promise.all([
        customerApi.getAll({ limit: 100 }),
        productApi.getAll({ limit: 100 }),
      ]);
      setCustomers(customersRes.data);
      setProducts((productsRes as any).data || productsRes);
      
      // Check if productId is in URL query params
      const productIdParam = searchParams.get('productId');
      if (productIdParam) {
        const productId = parseInt(productIdParam);
        const product = ((productsRes as any).data || productsRes).find((p: Product) => p.product_id === productId);
        if (product) {
          // Auto-add product to order
          const newDetail: OrderDetail = {
            productId: product.product_id,
            productName: product.name,
            variantSize: product.variants?.[0]?.size,
            availableSizes: product.variants,
            quantity: 0,
            unitPrice: product.price,
            discount: 0,
            subtotal: 0,
          };
          setDetails([newDetail]);
        }
      }
    } catch (error: any) {
      alert(error.message || 'Không thể tải dữ liệu');
    }
  };

  const addProductToOrder = () => {
    const newDetail: OrderDetail = {
      productId: 0,
      productName: '',
      variantSize: undefined,
      quantity: 0,
      unitPrice: 0,
      discount: 0,
      subtotal: 0,
    };

    setDetails([...details, newDetail]);
  };

  const removeDetail = (index: number) => {
    setDetails(details.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    const subtotal = details.reduce((sum, detail) => sum + detail.subtotal, 0);
    const afterDiscount = subtotal * (1 - discount / 100);
    const total = afterDiscount * (1 + vat / 100);
    return total;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customerId) {
      alert('Vui lòng chọn khách hàng');
      return;
    }

    if (details.length === 0) {
      alert('Vui lòng thêm ít nhất một sản phẩm');
      return;
    }

    try {
      setLoading(true);
      const result = await salesOrderApi.create({
        customerId,
        salesDate,
        vat,
        discount,
        depositAmount,
        paymentMethod,
        notes,
        details: details.map(d => ({
          productId: d.productId,
          variantSize: d.variantSize,
          quantity: d.quantity,
          unitPrice: d.unitPrice,
          discount: d.discount,
        })),
      });
      
      alert('Tạo đơn hàng thành công');
      router.push(`/sales-orders/${result.salesId}`);
    } catch (error: any) {
      alert(error.message || 'Không thể tạo đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6 max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold mb-6">Tạo đơn bán hàng</h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Order Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Thông tin đơn hàng</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Khách hàng <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={customerId}
                    onChange={(e) => setCustomerId(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border rounded"
                  >
                    <option value={0}>Chọn khách hàng</option>
                    {customers.map(customer => (
                      <option key={customer.customerID} value={customer.customerID}>
                        {customer.customerName} - {customer.phone}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Ngày tạo</label>
                  <input
                    type="date"
                    value={salesDate}
                    onChange={(e) => setSalesDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Giảm giá đơn (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={discount}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      if (isNaN(value) || e.target.value === '') {
                        setDiscount(0);
                      } else {
                        setDiscount(Math.max(0, Math.min(100, value)));
                      }
                    }}
                    className="w-full px-3 py-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">VAT (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={vat}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      if (isNaN(value) || e.target.value === '') {
                        setVat(0);
                      } else {
                        setVat(Math.max(0, Math.min(100, value)));
                      }
                    }}
                    className="w-full px-3 py-2 border rounded"
                  />
                </div>
              </div>
            </div>

            {/* Order Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Danh sách sản phẩm</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {/* Thu gọn tất cả */}}
                    className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                  >
                    Thu gọn tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => {/* Mở rộng tất cả */}}
                    className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                  >
                    Mở rộng tất cả
                  </button>
                </div>
              </div>

              {details.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  Chưa có sản phẩm nào. Nhấn "Thêm sản phẩm" để bắt đầu.
                </div>
              ) : (
                <div className="space-y-3">
                  {details.map((detail, index) => (
                    <div key={index} className="border rounded-lg">
                      {/* Header */}
                      <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            className="text-gray-500 hover:text-gray-700"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          <h3 className="font-medium">{detail.productName}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeDetail(index)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>

                      {/* Content */}
                      <div className="p-4">
                        <div className="grid grid-cols-7 gap-4">
                          {/* Sản phẩm */}
                          <div className="col-span-2">
                            <label className="block text-sm mb-1">
                              Sản phẩm<span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <select
                                value={detail.productId || ''}
                                onChange={async (e) => {
                                  const newDetails = [...details];
                                  const product = products.find(p => p.product_id === parseInt(e.target.value));
                                  if (product) {
                                    // Fetch variants for this product
                                    try {
                                      const result = await productApi.getVariants(product.product_id);
                                      const variants = result.data || [];
                                      
                                      newDetails[index] = {
                                        ...newDetails[index],
                                        productId: product.product_id,
                                        productName: product.name,
                                        unitPrice: product.price,
                                        availableSizes: variants,
                                        variantSize: '', // Reset size when changing product
                                        subtotal: newDetails[index].quantity * product.price * (1 - newDetails[index].discount / 100)
                                      };
                                      setDetails(newDetails);
                                    } catch (error) {
                                      console.error('Failed to fetch variants:', error);
                                      alert('Không thể tải danh sách size');
                                    }
                                  }
                                }}
                                className="w-full px-3 py-2 pr-8 border rounded"
                                required
                              >
                                <option value="">Chọn sản phẩm</option>
                                {products.map(product => (
                                  <option key={product.product_id} value={product.product_id}>
                                    {product.name} - {formatCurrency(product.price)}
                                  </option>
                                ))}
                              </select>
                              {detail.productId > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newDetails = [...details];
                                    newDetails[index] = {
                                      ...newDetails[index],
                                      productId: 0,
                                      productName: '',
                                      unitPrice: 0,
                                      subtotal: 0
                                    };
                                    setDetails(newDetails);
                                  }}
                                  className="absolute right-8 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              )}
                              <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </div>
                          </div>

                          {/* Size giày */}
                          <div>
                            <label className="block text-sm mb-1">
                              Size<span className="text-red-500">*</span>
                            </label>
                            <select
                              value={detail.variantSize || ''}
                              onChange={(e) => {
                                const newDetails = [...details];
                                newDetails[index] = {
                                  ...newDetails[index],
                                  variantSize: e.target.value
                                };
                                setDetails(newDetails);
                              }}
                              className="w-full px-3 py-2 border rounded"
                              required
                              disabled={!detail.productId || !detail.availableSizes?.length}
                            >
                              <option value="">
                                {!detail.productId ? 'Chọn sản phẩm trước' : 
                                 !detail.availableSizes?.length ? 'Không có size' : 
                                 'Chọn size'}
                              </option>
                              {detail.availableSizes?.map((variant) => (
                                <option key={variant.variant_id} value={variant.size}>
                                  Size {variant.size} (Còn: {variant.quantity_in_stock})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Số lượng */}
                          <div>
                            <label className="block text-sm mb-1">
                              Số lượng<span className="text-red-500">*</span>
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={detail.quantity || ''}
                              onChange={(e) => {
                                const newDetails = [...details];
                                const qty = parseInt(e.target.value);
                                
                                // Allow empty or 0 for easier input
                                if (isNaN(qty) || e.target.value === '') {
                                  newDetails[index] = {
                                    ...newDetails[index],
                                    quantity: 0,
                                    subtotal: 0
                                  };
                                  setDetails(newDetails);
                                  return;
                                }
                                
                                // Get available stock for selected size
                                const selectedSize = detail.availableSizes?.find(
                                  v => v.size === detail.variantSize
                                );
                                const maxStock = selectedSize?.quantity_in_stock || 0;
                                
                                // Clamp quantity to available stock (minimum 1 when entering)
                                const validQty = Math.max(1, Math.min(qty, maxStock));
                                
                                if (qty > maxStock && maxStock > 0) {
                                  alert(`Số lượng không được vượt quá tồn kho (${maxStock})`);
                                }
                                
                                newDetails[index] = {
                                  ...newDetails[index],
                                  quantity: validQty,
                                  subtotal: validQty * newDetails[index].unitPrice * (1 - newDetails[index].discount / 100)
                                };
                                setDetails(newDetails);
                              }}
                              className="w-full px-3 py-2 border rounded"
                            />
                          </div>

                          {/* Đơn giá */}
                          <div>
                            <label className="block text-sm mb-1">
                              Đơn giá<span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">đ</span>
                              <input
                                type="number"
                                min="0"
                                value={detail.unitPrice}
                                onChange={(e) => {
                                  const newDetails = [...details];
                                  const price = parseFloat(e.target.value) || 0;
                                  newDetails[index] = {
                                    ...newDetails[index],
                                    unitPrice: price,
                                    subtotal: newDetails[index].quantity * price * (1 - newDetails[index].discount / 100)
                                  };
                                  setDetails(newDetails);
                                }}
                                className="w-full pl-8 pr-3 py-2 border rounded"
                              />
                            </div>
                          </div>

                          {/* Giảm giá */}
                          <div>
                            <label className="block text-sm mb-1">Giảm giá</label>
                            <div className="relative">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.1"
                                value={detail.discount}
                                onChange={(e) => {
                                  const newDetails = [...details];
                                  const disc = parseFloat(e.target.value);
                                  const validDisc = isNaN(disc) || e.target.value === '' ? 0 : Math.max(0, Math.min(100, disc));
                                  newDetails[index] = {
                                    ...newDetails[index],
                                    discount: validDisc,
                                    subtotal: newDetails[index].quantity * newDetails[index].unitPrice * (1 - validDisc / 100)
                                  };
                                  setDetails(newDetails);
                                }}
                                className="w-full px-3 pr-8 py-2 border rounded"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                            </div>
                          </div>

                          {/* Thành tiền */}
                          <div>
                            <label className="block text-sm mb-1">Thành tiền</label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">đ</span>
                              <input
                                type="text"
                                value={detail.subtotal.toLocaleString('vi-VN')}
                                disabled
                                className="w-full pl-8 pr-3 py-2 border rounded bg-gray-50"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Thêm sản phẩm button */}
              <button
                type="button"
                onClick={addProductToOrder}
                className="w-full mt-4 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
              >
                Thêm sản phẩm
              </button>
            </div>

            {/* Thanh toán */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Thanh toán</h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Tổng tiền</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">đ</span>
                    <input
                      type="text"
                      value={calculateTotal().toLocaleString('vi-VN')}
                      disabled
                      className="w-full pl-8 pr-3 py-2 border rounded bg-gray-50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Giảm giá</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">đ</span>
                    <input
                      type="text"
                      value={(details.reduce((sum, d) => sum + d.subtotal, 0) * discount / 100).toLocaleString('vi-VN')}
                      disabled
                      className="w-full pl-8 pr-3 py-2 border rounded bg-gray-50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tổng thanh toán</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">đ</span>
                    <input
                      type="text"
                      value={calculateTotal().toLocaleString('vi-VN')}
                      disabled
                      className="w-full pl-8 pr-3 py-2 border rounded bg-gray-50 font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tiền đặt cọc</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">đ</span>
                    <input
                      type="text"
                      value={depositAmount > 0 ? depositAmount.toLocaleString('vi-VN') : ''}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^\d]/g, '');
                        const numValue = parseInt(value) || 0;
                        if (numValue <= calculateTotal()) {
                          setDepositAmount(numValue);
                        }
                      }}
                      placeholder="0"
                      className="w-full pl-8 pr-3 py-2 border rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Trạng thái thanh toán<span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={
                      depositAmount >= calculateTotal() 
                        ? 'Đã thanh toán' 
                        : depositAmount > 0 
                          ? 'Thanh toán một phần' 
                          : 'Chưa thanh toán'
                    }
                    disabled
                    className="w-full px-3 py-2 border rounded bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Phương thức thanh toán<span className="text-red-500">*</span></label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'bank_transfer')}
                    className="w-full px-3 py-2 border rounded bg-white"
                    required
                  >
                    <option value="cash">Tiền mặt</option>
                    <option value="bank_transfer">Chuyển khoản</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Ghi chú</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded"
                  rows={3}
                  placeholder="Nhập ghi chú cho đơn hàng..."
                />
              </div>

              {/* Total Summary */}
              <div className="mt-6 pt-6 border-t">
                <div className="flex justify-end">
                  <div className="w-96 space-y-2">
                    <div className="flex justify-between">
                      <span>Tạm tính:</span>
                      <span>{formatCurrency(details.reduce((sum, d) => sum + d.subtotal, 0))}</span>
                    </div>
                    <div className="flex justify-between text-red-600">
                      <span>Giảm giá ({discount}%):</span>
                      <span>-{formatCurrency(details.reduce((sum, d) => sum + d.subtotal, 0) * discount / 100)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sau giảm giá:</span>
                      <span>{formatCurrency(details.reduce((sum, d) => sum + d.subtotal, 0) * (1 - discount / 100))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>VAT ({vat}%):</span>
                      <span>{formatCurrency(details.reduce((sum, d) => sum + d.subtotal, 0) * (1 - discount / 100) * vat / 100)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg border-t pt-2">
                      <span>Tổng cộng:</span>
                      <span className="text-blue-600">{formatCurrency(calculateTotal())}</span>
                    </div>
                    {depositAmount > 0 && (
                      <>
                        <div className="flex justify-between text-green-600">
                          <span>Đã đặt cọc:</span>
                          <span>-{formatCurrency(depositAmount)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-lg text-red-600 border-t pt-2">
                          <span>Còn lại:</span>
                          <span>{formatCurrency(calculateTotal() - depositAmount)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-2 border rounded hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Đang tạo...' : 'Tạo đơn hàng'}
              </button>
            </div>
          </form>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
