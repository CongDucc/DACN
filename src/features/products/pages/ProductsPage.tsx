'use client';

import React, { useState, useEffect } from 'react';
import { Product, Category } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductForm } from '../components/ProductForm';
import { productApi, categoryApi } from '../api';

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number>(0);
  const [stockFilter, setStockFilter] = useState<'all' | 'in-stock' | 'low-stock' | 'out-of-stock'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'stock'>('name');
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  useEffect(() => {
    loadCategories();
    loadProducts();
    setPage(1); // Reset to page 1 when category changes
  }, [selectedCategory]);

  const loadCategories = async () => {
    try {
      const response: any = await categoryApi.getAll({ limit: 100 });
      if (response.success) {
        setCategories(response.data);
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params: any = { limit: 100 };
      if (selectedCategory > 0) {
        params.category_id = selectedCategory;
      }
      
      const response: any = await productApi.getAll(params);
      if (response.success) {
        setProducts(response.data);
      }
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadProducts();
      return;
    }

    try {
      setLoading(true);
      const response: any = await productApi.search(searchQuery);
      if (response.success) {
        setProducts(response.data);
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (data: any) => {
    try {
      const response = editingProduct 
        ? await productApi.update(editingProduct.product_id, data)
        : await productApi.create(data);
      
      if (response.success) {
        setShowForm(false);
        setEditingProduct(null);
        loadProducts();
        alert(editingProduct ? 'Cập nhật sản phẩm thành công!' : 'Thêm sản phẩm thành công!');
      } else {
        alert('Lỗi: ' + response.error);
      }
    } catch (error: any) {
      alert('Lỗi: ' + error.message);
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
      return;
    }

    try {
      const response: any = await productApi.delete(id);
      if (response.success) {
        loadProducts();
        alert('Xóa sản phẩm thành công!');
      } else {
        alert('Lỗi: ' + response.error);
      }
    } catch (error: any) {
      alert('Lỗi: ' + error.message);
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  const getSelectedCategoryName = () => {
    if (selectedCategory === 0) return 'Tất cả';
    const category = categories.find(c => c.category_id === selectedCategory);
    return category?.category_name || 'Tất cả';
  };

  const getProductCountByCategory = (categoryId: number) => {
    return products.filter(p => p.category_id === categoryId).length;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Category Stats */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="grid grid-cols-5 gap-4 mb-4">
          {/* All Products */}
          <button
            onClick={() => setSelectedCategory(0)}
            className={`text-center p-3 rounded-lg transition-colors ${
              selectedCategory === 0
                ? 'bg-blue-100 border-2 border-blue-500'
                : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <div className="text-2xl font-bold text-gray-900">{products.length}</div>
            <div className="text-sm text-gray-600">Tất cả</div>
            <div className="text-xs text-green-600 mt-1">Tổng sản phẩm</div>
          </button>

          {/* Category Stats */}
          {categories.slice(0, 4).map((category) => {
            const count = getProductCountByCategory(category.category_id);
            return (
              <button
                key={category.category_id}
                onClick={() => setSelectedCategory(category.category_id)}
                className={`text-center p-3 rounded-lg transition-colors ${
                  selectedCategory === category.category_id
                    ? 'bg-blue-100 border-2 border-blue-500'
                    : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className="text-2xl font-bold text-gray-900">{count}</div>
                <div className="text-sm text-gray-600 truncate">{category.category_name}</div>
                <div className="text-xs text-green-600 mt-1">Còn hàng</div>
              </button>
            );
          })}
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm (tên, mã SKU, barcode)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          >
            <option value="all">Tất cả tồn kho</option>
            <option value="in-stock">Còn hàng (&gt;10)</option>
            <option value="low-stock">Sắp hết (1-10)</option>
            <option value="out-of-stock">Hết hàng</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          >
            <option value="name">Sắp xếp: Tên A-Z</option>
            <option value="price">Sắp xếp: Giá cao-thấp</option>
            <option value="stock">Sắp xếp: Tồn kho</option>
          </select>
          
          <button
            onClick={() => setShowForm(true)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="px-6 py-3 bg-white border-b border-gray-200">
        <div className="flex items-center gap-2 text-sm">
          <button 
            onClick={() => setSelectedCategory(0)}
            className="text-gray-600 hover:text-gray-900"
          >
            Loại
          </button>
          {selectedCategory > 0 && (
            <>
              <span className="text-gray-400">/</span>
              <button className="text-gray-900 font-medium">
                {getSelectedCategoryName()}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Products Grid */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-600">Đang tải...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="mt-4 text-gray-600">
              {selectedCategory > 0 
                ? `Chưa có sản phẩm nào trong danh mục "${getSelectedCategoryName()}"`
                : 'Chưa có sản phẩm nào'}
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Thêm sản phẩm đầu tiên
            </button>
          </div>
        ) : (
          <>
            {/* Apply filters and sorting */}
            {(() => {
              let filtered = products.filter(product => {
                const matchesSearch = searchQuery === '' || 
                  product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  product.description?.toLowerCase().includes(searchQuery.toLowerCase());
                
                const totalStock = product.totalStock || 0;
                let matchesStock = true;
                if (stockFilter === 'in-stock') {
                  matchesStock = totalStock > 10;
                } else if (stockFilter === 'low-stock') {
                  matchesStock = totalStock > 0 && totalStock <= 10;
                } else if (stockFilter === 'out-of-stock') {
                  matchesStock = totalStock === 0;
                }
                
                return matchesSearch && matchesStock;
              });

              // Sort
              filtered = filtered.sort((a, b) => {
                if (sortBy === 'name') {
                  return a.name.localeCompare(b.name, 'vi');
                } else if (sortBy === 'price') {
                  return b.price - a.price;
                } else if (sortBy === 'stock') {
                  const stockA = a.totalStock || 0;
                  const stockB = b.totalStock || 0;
                  return stockB - stockA;
                }
                return 0;
              });

              const paginatedProducts = filtered.slice((page - 1) * itemsPerPage, page * itemsPerPage);

              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                    {paginatedProducts.map((product) => (
                      <ProductCard 
                        key={product.product_id} 
                        product={product}
                        onEdit={handleEditProduct}
                        onDelete={handleDeleteProduct}
                      />
                    ))}
                  </div>
            
            {/* Pagination */}
            {products.length > 0 && (
              <div className="mt-6 flex justify-between items-center px-4 py-3 bg-white rounded-lg border">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span>Hiển thị</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setPage(1);
                      }}
                      className="border rounded px-2 py-1 bg-white"
                    >
                      <option value={8}>8</option>
                      <option value={12}>12</option>
                      <option value={24}>24</option>
                      <option value={48}>48</option>
                      <option value={96}>96</option>
                    </select>
                    <span>/ trang</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    Hiển thị {Math.min((page - 1) * itemsPerPage + 1, products.length)} - {Math.min(page * itemsPerPage, products.length)} của {products.length} sản phẩm
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                  >
                    Trước
                  </button>
                  <span className="px-4 py-2 text-sm flex items-center">
                    Trang {page} / {Math.ceil(products.length / itemsPerPage)}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(Math.ceil(products.length / itemsPerPage), p + 1))}
                    disabled={page >= Math.ceil(products.length / itemsPerPage)}
                    className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
                </>
              );
            })()}
          </>
        )}
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <ProductForm
          product={editingProduct || undefined}
          onSubmit={handleCreateProduct}
          onCancel={handleCancelForm}
        />
      )}
    </div>
  );
};
