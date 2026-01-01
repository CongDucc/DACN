'use client';

import React from 'react';
import { Category } from '../types';

interface CategoryCardProps {
  category: Category;
  productCount?: number;
  onEdit?: (category: Category) => void;
  onDelete?: (id: number) => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ 
  category, 
  productCount = 0,
  onEdit, 
  onDelete 
}) => {
  return (
    <div className="bg-white rounded-2xl overflow-hidden hover:shadow-lg transition-shadow border border-gray-100">
      {/* Category Image */}
      <div className="relative h-32 bg-gradient-to-br from-blue-50 to-blue-100">
        {category.image ? (
          <img
            src={category.image}
            alt={category.category_name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-blue-400">
            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
          </div>
        )}
      </div>

      {/* Category Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-2">{category.category_name}</h3>
        
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500">{productCount} sản phẩm</span>
          <span className="text-xs text-gray-400">ID: #{category.category_id}</span>
        </div>

        {/* Actions */}
        {(onEdit || onDelete) && (
          <div className="flex gap-2">
            {onEdit && (
              <button
                onClick={() => onEdit(category)}
                className="flex-1 px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Chỉnh sửa
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(category.category_id)}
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
