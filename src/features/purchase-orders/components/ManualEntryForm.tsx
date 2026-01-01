'use client';

import { useState, useEffect } from 'react';
import { productRepository } from '@/server/repositories/product/product.repository';

interface ProductItem {
  id: string; // Temporary ID for React key
  productID: number;
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
}

interface ManualEntryFormProps {
  onItemsChange: (items: ProductItem[]) => void;
  disabled?: boolean;
}

interface Product {
  product_id: number;
  name: string;
  price: number;
}

export function ManualEntryForm({ onItemsChange, disabled = false }: ManualEntryFormProps) {
  const [items, setItems] = useState<ProductItem[]>([createEmptyItem()]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    onItemsChange(items);
  }, [items]);

  const loadProducts = async () => {
    try {
      setIsLoadingProducts(true);
      const response = await fetch('/api/products/export');
      const result = await response.json();
      if (result.success) {
        setProducts(result.data.map((p: any) => ({
          product_id: p.productId,
          name: p.productName,
          price: p.price,
        })));
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  function createEmptyItem(): ProductItem {
    return {
      id: `item-${Date.now()}-${Math.random()}`,
      productID: 0,
      productName: '',
      size: '',
      quantity: 1,
      unitPrice: 0,
      vatRate: 10,
      subtotal: 0,
      vatAmount: 0,
      totalAmount: 0,
    };
  }

  const calculateAmounts = (quantity: number, unitPrice: number, vatRate: number) => {
    const subtotal = quantity * unitPrice;
    const vatAmount = (subtotal * vatRate) / 100;
    const totalAmount = subtotal + vatAmount;
    return { subtotal, vatAmount, totalAmount };
  };

  const handleProductChange = (index: number, productID: number) => {
    const product = products.find(p => p.product_id === productID);
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productID,
      productName: product?.name || '',
      unitPrice: product?.price || 0,
    };
    
    // Recalculate amounts
    const amounts = calculateAmounts(
      newItems[index].quantity,
      newItems[index].unitPrice,
      newItems[index].vatRate
    );
    newItems[index] = { ...newItems[index], ...amounts };
    
    setItems(newItems);
  };

  const handleFieldChange = (
    index: number,
    field: keyof ProductItem,
    value: string | number
  ) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      [field]: value,
    };

    // Recalculate amounts if quantity, unitPrice, or vatRate changed
    if (['quantity', 'unitPrice', 'vatRate'].includes(field)) {
      const amounts = calculateAmounts(
        newItems[index].quantity,
        newItems[index].unitPrice,
        newItems[index].vatRate
      );
      newItems[index] = { ...newItems[index], ...amounts };
    }

    setItems(newItems);
  };

  const handleAddItem = () => {
    setItems([...items, createEmptyItem()]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      const newItems = items.filter((_, i) => i !== index);
      setItems(newItems);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price);
  };

  const totalAmount = items.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          Danh sách sản phẩm
        </h3>
        <button
          type="button"
          onClick={handleAddItem}
          disabled={disabled}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          + Thêm sản phẩm
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="bg-gray-50 border-b-2 border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                STT
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                Sản phẩm *
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">
                Size *
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                Số lượng *
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                Đơn giá *
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                Thành tiền
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                VAT (%)
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">
                Tổng
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {items.map((item, index) => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                  {index + 1}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={item.productID}
                    onChange={(e) => handleProductChange(index, parseInt(e.target.value))}
                    disabled={disabled || isLoadingProducts}
                    className="w-full px-3 py-2 border border-gray-300 rounded bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    required
                  >
                    <option value={0}>-- Chọn sản phẩm --</option>
                    {products.map((product) => (
                      <option key={product.product_id} value={product.product_id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="text"
                    value={item.size}
                    onChange={(e) => handleFieldChange(index, 'size', e.target.value)}
                    disabled={disabled}
                    placeholder="39, 40, 41..."
                    className="w-24 px-3 py-2 border border-gray-300 rounded text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    required
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => handleFieldChange(index, 'quantity', parseInt(e.target.value) || 0)}
                    disabled={disabled}
                    min="1"
                    className="w-24 px-3 py-2 border border-gray-300 rounded text-right text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    required
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) => handleFieldChange(index, 'unitPrice', parseInt(e.target.value) || 0)}
                    disabled={disabled}
                    min="0"
                    step="1000"
                    className="w-32 px-3 py-2 border border-gray-300 rounded text-right text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    required
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-sm font-medium text-gray-900">
                  {formatPrice(item.subtotal)}
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={item.vatRate}
                    onChange={(e) => handleFieldChange(index, 'vatRate', parseInt(e.target.value) || 0)}
                    disabled={disabled}
                    min="0"
                    max="100"
                    className="w-20 px-3 py-2 border border-gray-300 rounded text-right text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-sm font-bold text-blue-600">
                  {formatPrice(item.totalAmount)}
                </td>
                <td className="px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    disabled={disabled || items.length === 1}
                    className="px-3 py-1 text-red-600 hover:bg-red-50 rounded font-medium disabled:text-gray-400 disabled:cursor-not-allowed"
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-100 border-t-2 border-gray-300">
            <tr>
              <td colSpan={7} className="px-4 py-3 text-right font-bold text-gray-900">
                Tổng cộng (bao gồm VAT):
              </td>
              <td className="px-4 py-3 text-right font-bold text-blue-600 text-lg">
                {formatPrice(totalAmount)} ₫
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {items.some(item => !item.productID || !item.size || item.quantity < 1 || item.unitPrice < 0) && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm text-yellow-800">
            ⚠️ Vui lòng điền đầy đủ thông tin cho tất cả sản phẩm (đánh dấu *)
          </p>
        </div>
      )}
    </div>
  );
}
