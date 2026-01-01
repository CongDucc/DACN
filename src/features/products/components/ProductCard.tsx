'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onEdit?: (product: Product) => void;
  onDelete?: (id: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onEdit, onDelete }) => {
  const router = useRouter();
  
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const totalStock = product.totalStock || 0;

  const getStockBadgeColor = (stock: number) => {
    if (stock === 0) return 'bg-red-100 text-red-600';
    if (stock <= 10) return 'bg-yellow-100 text-yellow-600';
    return 'bg-green-100 text-green-600';
  };

  return (
    <div className="bg-white rounded-2xl overflow-hidden hover:shadow-lg transition-shadow border border-gray-100">
      {/* Product Image */}
      <div 
        onClick={() => router.push(`/products/${product.product_id}`)}
        className="relative h-48 bg-gradient-to-br from-gray-50 to-gray-100 cursor-pointer"
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        
        {/* Stock Badge */}
        <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium ${getStockBadgeColor(totalStock)}`}>
          {totalStock > 0 ? `${totalStock} sản phẩm` : 'Hết hàng'}
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <h3 
          onClick={() => router.push(`/products/${product.product_id}`)}
          className="font-semibold text-gray-900 mb-1 truncate cursor-pointer hover:text-blue-600 transition-colors"
        >
          {product.name}
        </h3>
        
        {product.description && (
          <p className="text-sm text-gray-500 mb-3 line-clamp-2">{product.description}</p>
        )}

        {/* Price & Stock */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-xs text-gray-400 block">Giá bán</span>
            <span className="text-lg font-bold text-gray-900">{formatPrice(product.price)}</span>
          </div>
        </div>

        {/* Product Code */}
        <div className="text-xs text-gray-400 mb-3">
          Mã: #{product.product_id}
        </div>

        {/* Available Sizes */}
        {product.variants && product.variants.length > 0 && (
          <div className="mb-3">
            <span className="text-xs text-gray-500 block mb-1">Sizes:</span>
            <div className="flex flex-wrap gap-1">
              {product.variants.map((variant) => (
                <span
                  key={variant.variant_id}
                  className={`text-xs px-2 py-1 rounded ${
                    variant.quantity_in_stock > 0
                      ? 'bg-blue-50 text-blue-600'
                      : 'bg-gray-100 text-gray-400 line-through'
                  }`}
                >
                  {variant.size}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {(onEdit || onDelete) && (
          <div className="flex gap-2">
            {onEdit && (
              <button
                onClick={() => onEdit(product)}
                className="flex-1 px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Chỉnh sửa
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(product.product_id)}
                className="flex-1 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
              >
                Xóa
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
