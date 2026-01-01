'use client';

import { useState, useEffect } from 'react';
import SupplierForm from '../components/SupplierForm';
import SupplierTable from '../components/SupplierTable';
import { supplierApi } from '../api';
import type { Supplier, CreateSupplierFormData } from '../types';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | undefined>();
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      const response = await supplierApi.getAll();
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error loading suppliers:', error);
      alert('Không thể tải danh sách nhà cung cấp');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      loadSuppliers();
      return;
    }

    try {
      setLoading(true);
      const response = await supplierApi.getAll({ search: searchTerm });
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error searching suppliers:', error);
      alert('Không thể tìm kiếm nhà cung cấp');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (data: CreateSupplierFormData) => {
    try {
      await supplierApi.create(data);
      await loadSuppliers();
      alert('Thêm nhà cung cấp thành công!');
    } catch (error: any) {
      throw new Error(error.message || 'Không thể thêm nhà cung cấp');
    }
  };

  const handleUpdate = async (data: CreateSupplierFormData) => {
    if (!editingSupplier) return;

    try {
      await supplierApi.update(editingSupplier.supplierID, data);
      await loadSuppliers();
      alert('Cập nhật nhà cung cấp thành công!');
    } catch (error: any) {
      throw new Error(error.message || 'Không thể cập nhật nhà cung cấp');
    }
  };

  const handleEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormMode('edit');
    setIsFormOpen(true);
  };

  const handleDelete = async (supplier: Supplier) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa nhà cung cấp "${supplier.supplierName}"?`)) {
      return;
    }

    try {
      await supplierApi.delete(supplier.supplierID);
      await loadSuppliers();
      alert('Xóa nhà cung cấp thành công!');
    } catch (error: any) {
      alert(error.message || 'Không thể xóa nhà cung cấp');
    }
  };

  const handleOpenCreateForm = () => {
    setEditingSupplier(undefined);
    setFormMode('create');
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingSupplier(undefined);
  };

  const filteredSuppliers = suppliers;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Quản lý nhà cung cấp</h1>
                <p className="text-gray-600 mt-1">Quản lý thông tin các nhà cung cấp cho kho hàng</p>
              </div>
              <button
                onClick={handleOpenCreateForm}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Thêm nhà cung cấp
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Tìm kiếm theo tên, số điện thoại hoặc địa chỉ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-12">
              <div className="text-gray-600 text-lg">Đang tải...</div>
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredSuppliers.length === 0 && (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <div className="text-gray-600 mb-4 text-lg">
                {searchTerm
                  ? 'Không tìm thấy nhà cung cấp nào'
                  : 'Chưa có nhà cung cấp nào'}
              </div>
              {!searchTerm && (
                <button
                  onClick={handleOpenCreateForm}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
                >
                  Thêm nhà cung cấp đầu tiên
                </button>
              )}
            </div>
          )}

          {/* Suppliers Table */}
          {!loading && filteredSuppliers.length > 0 && (
            <>
              <SupplierTable
                suppliers={filteredSuppliers.slice((page - 1) * itemsPerPage, page * itemsPerPage)}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />

              {/* Pagination */}
              <div className="mt-4 flex justify-between items-center px-4 py-3 bg-white rounded-lg border">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-700 font-medium">
                    Tổng số: {filteredSuppliers.length} nhà cung cấp
                  </div>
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
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span>/ trang</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    Hiển thị {Math.min((page - 1) * itemsPerPage + 1, filteredSuppliers.length)} - {Math.min(page * itemsPerPage, filteredSuppliers.length)} của {filteredSuppliers.length}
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
                    Trang {page} / {Math.ceil(filteredSuppliers.length / itemsPerPage)}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(Math.ceil(filteredSuppliers.length / itemsPerPage), p + 1))}
                    disabled={page >= Math.ceil(filteredSuppliers.length / itemsPerPage)}
                    className="px-4 py-2 border rounded disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-gray-50"
                  >
                    Sau
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Supplier Form Modal */}
        <SupplierForm
          isOpen={isFormOpen}
          onClose={handleCloseForm}
          onSubmit={formMode === 'create' ? handleCreate : handleUpdate}
          initialData={editingSupplier}
          mode={formMode}
        />
      </div>
  );
}
