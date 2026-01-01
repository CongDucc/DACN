import { apiClient } from '@/lib/api/client';
import {
  Customer,
  CreateCustomerRequest,
  UpdateCustomerRequest,
  CustomersResponse,
} from '@/types/sales';

export const customerApi = {
  /**
   * Get all customers
   */
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<CustomersResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const url = `/customers${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return apiClient.get<CustomersResponse>(url);
  },

  /**
   * Get customer by ID
   */
  getById: async (customerID: number): Promise<Customer> => {
    return apiClient.get<Customer>(`/customers/${customerID}`);
  },

  /**
   * Create new customer
   */
  create: async (data: CreateCustomerRequest): Promise<Customer> => {
    return apiClient.post<Customer>('/customers', data);
  },

  /**
   * Update customer
   */
  update: async (
    customerID: number,
    data: UpdateCustomerRequest
  ): Promise<Customer> => {
    return apiClient.put<Customer>(`/customers/${customerID}`, data);
  },

  /**
   * Delete customer
   */
  delete: async (customerID: number): Promise<{ success: boolean }> => {
    return apiClient.delete<{ success: boolean }>(`/customers/${customerID}`);
  },
};
