import { apiClient } from '@/lib/api/client';
import {
  SalesOrder,
  SalesOrderWithDetails,
  CreateSalesOrderRequest,
  SalesOrdersResponse,
  SalesOrderStatus,
  Payment,
  CreatePaymentRequest,
} from '@/types/sales';

export const salesOrderApi = {
  /**
   * Get all sales orders
   */
  getAll: async (params?: {
    page?: number;
    limit?: number;
    customerId?: number;
    status?: SalesOrderStatus;
    startDate?: string;
    endDate?: string;
  }): Promise<SalesOrdersResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.customerId) queryParams.append('customerId', params.customerId.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);

    const url = `/sales-orders${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return apiClient.get<SalesOrdersResponse>(url);
  },

  /**
   * Get sales order by ID with details
   */
  getById: async (salesId: number): Promise<SalesOrderWithDetails> => {
    return apiClient.get<SalesOrderWithDetails>(`/sales-orders/${salesId}`);
  },

  /**
   * Create new sales order
   */
  create: async (data: CreateSalesOrderRequest): Promise<SalesOrderWithDetails> => {
    return apiClient.post<SalesOrderWithDetails>('/sales-orders', data);
  },

  /**
   * Confirm sales order (reduce stock)
   */
  confirm: async (salesId: number): Promise<SalesOrderWithDetails> => {
    return apiClient.post<SalesOrderWithDetails>(`/sales-orders/${salesId}/confirm`, {});
  },

  /**
   * Mark order as delivered
   */
  deliver: async (salesId: number): Promise<SalesOrderWithDetails> => {
    return apiClient.post<SalesOrderWithDetails>(`/sales-orders/${salesId}/deliver`, {});
  },

  /**
   * Cancel sales order
   */
  cancel: async (salesId: number): Promise<SalesOrderWithDetails> => {
    return apiClient.post<SalesOrderWithDetails>(`/sales-orders/${salesId}/cancel`, {});
  },

  /**
   * Delete sales order
   */
  delete: async (salesId: number): Promise<{ success: boolean }> => {
    return apiClient.delete<{ success: boolean }>(`/sales-orders/${salesId}`);
  },

  /**
   * Get all payments for a sales order
   */
  getPayments: async (salesId: number): Promise<Payment[]> => {
    const response = await apiClient.get<{ success: boolean; data: Payment[] }>(
      `/sales-orders/${salesId}/payments`
    );
    return response.data;
  },

  /**
   * Create a new payment for a sales order
   */
  createPayment: async (salesId: number, data: CreatePaymentRequest): Promise<Payment> => {
    const response = await apiClient.post<{ success: boolean; message: string; data: Payment }>(
      `/sales-orders/${salesId}/payments`,
      data
    );
    return response.data;
  },
};
