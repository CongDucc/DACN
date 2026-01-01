import { api } from '@/lib/api';
import type { Supplier, CreateSupplierFormData, UpdateSupplierFormData } from '../types';

interface GetSuppliersResponse {
  data: Supplier[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const supplierApi = {
  /**
   * Get all suppliers with pagination
   */
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    activeOnly?: boolean;
  }): Promise<GetSuppliersResponse> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.search) searchParams.append('search', params.search);
    if (params?.activeOnly) searchParams.append('activeOnly', 'true');

    const response = await api.get<{ data: GetSuppliersResponse }>(
      `/suppliers?${searchParams.toString()}`
    );
    return response.data;
  },

  /**
   * Get single supplier by ID
   */
  getById: async (id: number): Promise<Supplier> => {
    const response = await api.get<{ data: Supplier }>(`/suppliers/${id}`);
    return response.data;
  },

  /**
   * Create new supplier
   */
  create: async (data: CreateSupplierFormData): Promise<Supplier> => {
    const response = await api.post<{ data: Supplier }>('/suppliers', data);
    return response.data;
  },

  /**
   * Update supplier
   */
  update: async (id: number, data: UpdateSupplierFormData): Promise<Supplier> => {
    const response = await api.put<{ data: Supplier }>(`/suppliers/${id}`, data);
    return response.data;
  },

  /**
   * Delete supplier
   */
  delete: async (id: number): Promise<void> => {
    await api.delete(`/suppliers/${id}`);
  },
};
