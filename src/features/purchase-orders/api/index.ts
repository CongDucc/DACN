import { api } from '@/lib/api';
import type {
  PurchaseOrder,
  PurchaseOrderWithDetails,
  ParsedExcelResult,
  CreatePurchaseOrderData,
  PurchaseOrderStatus,
} from '../types';

interface GetPurchaseOrdersResponse {
  data: PurchaseOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const purchaseOrderApi = {
  /**
   * Get all purchase orders with filters
   */
  getAll: async (params?: {
    page?: number;
    limit?: number;
    supplierID?: number;
    status?: PurchaseOrderStatus;
    startDate?: string;
    endDate?: string;
  }): Promise<GetPurchaseOrdersResponse> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.supplierID) searchParams.append('supplierID', params.supplierID.toString());
    if (params?.status) searchParams.append('status', params.status);
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);

    const response = await api.get<{ data: GetPurchaseOrdersResponse }>(
      `/purchase-orders?${searchParams.toString()}`
    );
    return response.data;
  },

  /**
   * Get single purchase order by ID with details
   */
  getById: async (id: number): Promise<PurchaseOrderWithDetails> => {
    const response = await api.get<{ data: PurchaseOrderWithDetails }>(
      `/purchase-orders/${id}`
    );
    return response.data;
  },

  /**
   * Upload and parse Excel file
   */
  uploadExcel: async (file: File): Promise<ParsedExcelResult> => {
    const formData = new FormData();
    formData.append('file', file);

    // Get auth token
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/purchase-orders/upload', {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to upload file');
    }

    const result = await response.json();
    return result.data;
  },

  /**
   * Create new purchase order
   */
  create: async (data: CreatePurchaseOrderData): Promise<PurchaseOrder> => {
    const response = await api.post<{ data: PurchaseOrder }>(
      '/purchase-orders',
      data
    );
    return response.data;
  },

  /**
   * Approve purchase order
   */
  approve: async (id: number): Promise<void> => {
    await api.post(`/purchase-orders/${id}/approve`);
  },

  /**
   * Cancel purchase order
   */
  cancel: async (id: number): Promise<void> => {
    await api.post(`/purchase-orders/${id}/cancel`);
  },

  /**
   * Delete purchase order
   */
  delete: async (id: number): Promise<void> => {
    await api.delete(`/purchase-orders/${id}`);
  },
};
