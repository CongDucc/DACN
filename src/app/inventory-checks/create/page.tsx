'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api/client';

interface ProductVariant {
  variant_id: number;
  product_id: number;
  size: string;
  quantity_in_stock: number;
}

interface Product {
  product_id: number;
  name: string;
  category_id?: number;
  variants?: ProductVariant[];
}

interface CheckDetail {
  productId: number;
  productName?: string;
  variantSize?: string;
  systemQuantity: number;
  actualQuantity: number;
  difference: number;
  notes?: string;
}

export default function CreateInventoryCheckPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [checkDate, setCheckDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [details, setDetails] = useState<CheckDetail[]>([]);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const response: any = await api.get('/products', {
        params: { limit: 1000 },
      });
      const productsData = response.data || [];
      setProducts(productsData);
      
      // Initialize details with all product variants
      const allDetails: CheckDetail[] = [];
      for (const product of productsData) {
        if (product.variants && product.variants.length > 0) {
          for (const variant of product.variants) {
            allDetails.push({
              productId: product.product_id,
              productName: product.name,
              variantSize: variant.size,
              systemQuantity: variant.quantity_in_stock,
              actualQuantity: 0,
              difference: 0,
              notes: '',
            });
          }
        } else {
          // Product without variants
          allDetails.push({
            productId: product.product_id,
            productName: product.name,
            variantSize: undefined,
            systemQuantity: 0,
            actualQuantity: 0,
            difference: 0,
            notes: '',
          });
        }
      }
      setDetails(allDetails);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleActualQuantityChange = (index: number, value: string) => {
    const actualQty = parseInt(value) || 0;
    const updatedDetails = [...details];
    updatedDetails[index].actualQuantity = actualQty;
    updatedDetails[index].difference = actualQty - updatedDetails[index].systemQuantity;
    setDetails(updatedDetails);
  };

  const handleNotesChange = (index: number, value: string) => {
    const updatedDetails = [...details];
    updatedDetails[index].notes = value;
    setDetails(updatedDetails);
  };

  const handleSubmit = async () => {
    // Filter out products that were not checked (actualQuantity is 0)
    const checkedDetails = details.filter(d => d.actualQuantity > 0 || d.actualQuantity === 0);
    
    if (checkedDetails.length === 0) {
      alert('Vui lòng nhập số lượng thực tế cho ít nhất một sản phẩm');
      return;
    }

    // Warn if large differences
    const largeDiff = checkedDetails.filter(d => Math.abs(d.difference) > 100);
    if (largeDiff.length > 0) {
      const confirm = window.confirm(
        `Có ${largeDiff.length} sản phẩm có chênh lệch lớn hơn 100. Bạn có chắc muốn tiếp tục?`
      );
      if (!confirm) return;
    }

    try {
      setLoading(true);
      const response: any = await api.post('/inventory-checks', {
        checkDate,
        notes,
        details: checkedDetails.map(d => ({
          productId: d.productId,
          variantSize: d.variantSize,
          actualQuantity: d.actualQuantity,
          notes: d.notes,
        })),
      });

      alert('Tạo phiếu kiểm kê thành công');
      router.push(`/inventory-checks/${response.data.checkId}`);
    } catch (error: any) {
      console.error('Failed to create inventory check:', error);
      alert(error.message || 'Không thể tạo phiếu kiểm kê');
    } finally {
      setLoading(false);
    }
  };

  const filteredDetailsCount = details.filter(detail => 
    !searchTerm || 
    detail.productName?.toLowerCase().includes(searchTerm.toLowerCase())
  ).length;

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="p-6 max-w-7xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold">Tạo phiếu kiểm kê</h1>
            <p className="text-gray-600 mt-1">
              Nhập số liệu tồn kho thực tế cho tất cả sản phẩm (Hiển thị {filteredDetailsCount}/{details.length} sản phẩm)
            </p>
          </div>

          {/* Form info */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ngày kiểm kê
                </label>
                <input
                  type="date"
                  value={checkDate}
                  onChange={(e) => setCheckDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ghi chú
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ghi chú về phiếu kiểm kê..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Search filter */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tìm kiếm sản phẩm
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nhập tên sản phẩm để lọc..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          {/* Details table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
            <table className="min-w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Sản phẩm
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    Size
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Tồn HT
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
                {loadingProducts ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                      Đang tải danh sách sản phẩm...
                    </td>
                  </tr>
                ) : details.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                      Không có sản phẩm nào trong hệ thống
                    </td>
                  </tr>
                ) : (
                  details
                    .filter(detail => 
                      !searchTerm || 
                      detail.productName?.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map((detail, index) => (
                      <tr key={index} className={Math.abs(detail.difference) > 100 ? 'bg-yellow-50' : ''}>
                        <td className="px-4 py-3 text-sm">{detail.productName}</td>
                        <td className="px-4 py-3 text-sm text-center">{detail.variantSize || '-'}</td>
                        <td className="px-4 py-3 text-sm text-right">{detail.systemQuantity}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            value={detail.actualQuantity || ''}
                            onChange={(e) => handleActualQuantityChange(index, e.target.value)}
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-right"
                            min="0"
                            placeholder="0"
                          />
                        </td>
                        <td className={`px-4 py-3 text-sm text-right font-medium ${
                          detail.difference > 0 ? 'text-green-600' :
                          detail.difference < 0 ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {detail.difference > 0 ? '+' : ''}{detail.difference}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={detail.notes || ''}
                            onChange={(e) => handleNotesChange(index, e.target.value)}
                            placeholder="Ghi chú..."
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button
              onClick={() => router.back()}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Hủy
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || details.length === 0}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Đang lưu...' : 'Lưu phiếu kiểm kê'}
            </button>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
