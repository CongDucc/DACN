'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Product, ProductVariant } from '../types';
import { productApi } from '../api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';

interface ProductDetailPageProps {
  productId: number;
}

interface InventoryTransaction {
  transaction_id: number;
  variant_id: number;
  size: string;
  type: string;
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  reference_type?: string;
  reference_code?: string;
  notes?: string;
  createdAt: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<number | null>(null);
  const [transactionsLoading, setTransactionsLoading] = useState(false);

  useEffect(() => {
    loadProduct();
  }, [productId]);

  useEffect(() => {
    if (product) {
      loadTransactions();
    }
  }, [product, selectedVariant]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setError(null);
      const response: any = await productApi.getById(productId);
      if (response.success) {
        setProduct(response.data);
      } else {
        setError(response.error || 'Không tìm thấy sản phẩm');
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tải thông tin sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const getTotalStock = () => {
    if (!product?.variants) return 0;
    return product.variants.reduce((sum, v) => sum + v.quantity_in_stock, 0);
  };

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { text: 'Hết hàng', class: 'bg-red-100 text-red-600' };
    if (quantity <= 5) return { text: 'Sắp hết', class: 'bg-yellow-100 text-yellow-600' };
    return { text: 'Còn hàng', class: 'bg-green-100 text-green-600' };
  };

  const loadTransactions = async () => {
    try {
      setTransactionsLoading(true);
      const url = selectedVariant
        ? `/api/inventory-transactions?variant_id=${selectedVariant}`
        : `/api/inventory-transactions?product_id=${productId}`;
      
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setTransactions(data.data);
      }
    } catch (error) {
      console.error('Failed to load transactions:', error);
    } finally {
      setTransactionsLoading(false);
    }
  };

  const getTransactionTypeLabel = (type: string) => {
    const labels: Record<string, { text: string; color: string; icon: string }> = {
      PURCHASE_IN: { text: 'Nhập hàng', color: 'bg-green-100 text-green-800 border-green-200', icon: '📦' },
      SALE_OUT: { text: 'Bán hàng', color: 'bg-red-100 text-red-800 border-red-200', icon: '🛒' },
      ADJUSTMENT: { text: 'Điều chỉnh', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: '⚙️' },
      RETURN_IN: { text: 'Trả hàng', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: '↩️' },
      DAMAGE_OUT: { text: 'Hư hỏng', color: 'bg-gray-100 text-gray-800 border-gray-200', icon: '⚠️' },
      CHECK_ADJUST: { text: 'Kiểm kê', color: 'bg-purple-100 text-purple-800 border-purple-200', icon: '📋' },
    };
    return labels[type] || { text: type, color: 'bg-gray-100 text-gray-800 border-gray-200', icon: '📄' };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
              <p className="mt-4 text-gray-600">Đang tải...</p>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (error || !product) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
              <svg className="mx-auto w-16 h-16 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="mt-4 text-gray-600">{error || 'Không tìm thấy sản phẩm'}</p>
              <button
                onClick={() => router.push('/products')}
                className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Quay lại danh sách
              </button>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="min-h-screen bg-gray-50">
          {/* Header */}
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => router.back()}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Chi tiết sản phẩm</h1>
                  <p className="text-sm text-gray-600 mt-1">Mã: #{product.product_id}</p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    // Navigate to sales order create with this product pre-selected
                    router.push(`/sales-orders/create?productId=${product.product_id}`);
                  }}
                  className="px-4 py-2 text-white bg-green-600 rounded-lg hover:bg-green-700 font-medium flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Bán hàng
                </button>
                <button
                  onClick={() => router.push(`/products/edit/${product.product_id}`)}
                  className="px-4 py-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 font-medium"
                >
                  Chỉnh sửa
                </button>
                <button
                  onClick={() => {
                    if (confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
                      // Handle delete
                    }
                  }}
                  className="px-4 py-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 font-medium"
                >
                  Xóa sản phẩm
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Product Info */}
              <div className="lg:col-span-2 space-y-6">
                {/* Product Image & Basic Info */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Image */}
                    <div className="relative h-80 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl overflow-hidden">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <svg className="w-24 h-24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Basic Info */}
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">{product.name}</h2>
                        <div className="flex items-center gap-2">
                          {getTotalStock() > 0 ? (
                            <span className="px-3 py-1 bg-green-100 text-green-600 text-sm font-medium rounded-full">
                              Còn hàng
                            </span>
                          ) : (
                            <span className="px-3 py-1 bg-red-100 text-red-600 text-sm font-medium rounded-full">
                              Hết hàng
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="text-sm text-gray-500 block mb-1">Giá bán</label>
                          <p className="text-3xl font-bold text-blue-600">{formatPrice(product.price)}</p>
                        </div>

                        <div>
                          <label className="text-sm text-gray-500 block mb-1">Tổng số lượng</label>
                          <p className="text-2xl font-bold text-gray-900">{getTotalStock()} sản phẩm</p>
                        </div>

                        <div>
                          <label className="text-sm text-gray-500 block mb-1">Danh mục</label>
                          <p className="text-base text-gray-900">Danh mục #{product.category_id}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  {product.description && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <label className="text-sm font-semibold text-gray-700 block mb-2">Mô tả sản phẩm</label>
                      <p className="text-gray-600 leading-relaxed">{product.description}</p>
                    </div>
                  )}
                </div>

                {/* Size Variants */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Thông tin size</h3>
                    <span className="text-sm text-gray-500">
                      {product.variants?.length || 0} size
                    </span>
                  </div>

                  {product.variants && product.variants.length > 0 ? (
                    <div className="space-y-2">
                      {/* Header */}
                      <div className="grid grid-cols-5 gap-4 pb-3 border-b border-gray-200">
                        <div className="text-sm font-semibold text-gray-700">Size</div>
                        <div className="text-sm font-semibold text-gray-700">Số lượng</div>
                        <div className="text-sm font-semibold text-gray-700">Trạng thái</div>
                        <div className="text-sm font-semibold text-gray-700">SKU</div>
                        <div className="text-sm font-semibold text-gray-700">Lịch sử</div>
                      </div>

                      {/* Variants List */}
                      {product.variants.map((variant) => {
                        const status = getStockStatus(variant.quantity_in_stock);
                        return (
                          <div
                            key={variant.variant_id}
                            className={`grid grid-cols-5 gap-4 py-3 border-b border-gray-100 transition-colors ${
                              selectedVariant === variant.variant_id ? 'bg-blue-50' : 'hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center">
                              <span className="text-base font-bold text-gray-900">{variant.size}</span>
                            </div>
                            <div className="flex items-center">
                              <span className="text-base font-semibold text-gray-900">
                                {variant.quantity_in_stock}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.class}`}>
                                {status.text}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <span className="text-sm text-gray-500">
                                {variant.sku || '-'}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <button
                                onClick={() => setSelectedVariant(
                                  selectedVariant === variant.variant_id ? null : variant.variant_id
                                )}
                                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                                  selectedVariant === variant.variant_id
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                              >
                                {selectedVariant === variant.variant_id ? '✓ Đang xem' : 'Xem lịch sử'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <svg className="mx-auto w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                      <p>Chưa có thông tin size</p>
                    </div>
                  )}
                </div>

                {/* Inventory Transaction History */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        📊 Lịch sử thay đổi tồn kho
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {selectedVariant 
                          ? `Hiển thị lịch sử của Size ${product.variants?.find(v => v.variant_id === selectedVariant)?.size}`
                          : 'Hiển thị tất cả các size - Nhấn "Xem lịch sử" ở bảng trên để lọc theo size'}
                      </p>
                    </div>
                    {selectedVariant && (
                      <button
                        onClick={() => setSelectedVariant(null)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                      >
                        Xem tất cả
                      </button>
                    )}
                  </div>

                  {transactionsLoading ? (
                    <div className="text-center py-12">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
                      <p className="mt-2 text-sm text-gray-600">Đang tải lịch sử...</p>
                    </div>
                  ) : transactions.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b-2 border-gray-200">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                              Thời gian
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                              Size
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                              Loại giao dịch
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                              Thay đổi
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                              SL trước
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                              SL sau
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                          {transactions.map((transaction) => {
                            const typeInfo = getTransactionTypeLabel(transaction.type);
                            return (
                              <tr key={transaction.transaction_id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-900 font-medium">
                                    {formatDate(transaction.createdAt).split(' ')[0]}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {formatDate(transaction.createdAt).split(' ')[1]}
                                  </div>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-center">
                                  <span className="px-3 py-1 text-sm font-bold bg-gray-100 text-gray-800 rounded-lg">
                                    {transaction.size}
                                  </span>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg border ${typeInfo.color}`}>
                                    <span>{typeInfo.icon}</span>
                                    <span>{typeInfo.text}</span>
                                  </span>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-center">
                                  <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold ${
                                    transaction.quantity_change > 0 
                                      ? 'bg-green-100 text-green-700' 
                                      : 'bg-red-100 text-red-700'
                                  }`}>
                                    {transaction.quantity_change > 0 ? (
                                      <span>↑</span>
                                    ) : (
                                      <span>↓</span>
                                    )}
                                    <span>{Math.abs(transaction.quantity_change)}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-center">
                                  <span className="text-sm font-medium text-gray-600">
                                    {transaction.quantity_before}
                                  </span>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-center">
                                  <span className="text-sm font-bold text-gray-900">
                                    {transaction.quantity_after}
                                  </span>
                                </td>
                                <td className="px-4 py-4">
                                  {transaction.reference_code ? (
                                    <div>
                                      <p className="text-sm font-medium text-blue-600">
                                        {transaction.reference_code}
                                      </p>
                                      {transaction.notes && (
                                        <p className="text-xs text-gray-500 mt-1">{transaction.notes}</p>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-sm text-gray-400">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <svg className="mx-auto w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="mt-4 text-gray-500 font-medium">Chưa có lịch sử thay đổi nào</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Lịch sử sẽ được ghi lại khi có nhập hàng, bán hàng, hoặc điều chỉnh tồn kho
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column - Statistics */}
              <div className="space-y-6">
                {/* Stock Summary */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Tồn kho</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <div>
                        <p className="text-sm text-blue-600 font-medium">Tổng tồn kho</p>
                        <p className="text-2xl font-bold text-blue-900 mt-1">{getTotalStock()}</p>
                      </div>
                      <svg className="w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                      <div>
                        <p className="text-sm text-green-600 font-medium">Còn hàng</p>
                        <p className="text-2xl font-bold text-green-900 mt-1">
                          {product.variants?.filter(v => v.quantity_in_stock > 5).length || 0}
                        </p>
                        <p className="text-xs text-green-600 mt-1">sizes</p>
                      </div>
                      <svg className="w-12 h-12 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
                      <div>
                        <p className="text-sm text-yellow-600 font-medium">Sắp hết</p>
                        <p className="text-2xl font-bold text-yellow-900 mt-1">
                          {product.variants?.filter(v => v.quantity_in_stock > 0 && v.quantity_in_stock <= 5).length || 0}
                        </p>
                        <p className="text-xs text-yellow-600 mt-1">sizes</p>
                      </div>
                      <svg className="w-12 h-12 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                      <div>
                        <p className="text-sm text-red-600 font-medium">Hết hàng</p>
                        <p className="text-2xl font-bold text-red-900 mt-1">
                          {product.variants?.filter(v => v.quantity_in_stock === 0).length || 0}
                        </p>
                        <p className="text-xs text-red-600 mt-1">sizes</p>
                      </div>
                      <svg className="w-12 h-12 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Product Info */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Thông tin chi tiết</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Mã sản phẩm</span>
                      <span className="text-sm font-semibold text-gray-900">#{product.product_id}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Số lượng size</span>
                      <span className="text-sm font-semibold text-gray-900">{product.variants?.length || 0}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Ngày tạo</span>
                      <span className="text-sm font-semibold text-gray-900">
                        {new Date(product.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-sm text-gray-600">Cập nhật lần cuối</span>
                      <span className="text-sm font-semibold text-gray-900">
                        {new Date(product.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};
