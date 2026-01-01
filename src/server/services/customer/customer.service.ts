import { customerRepository, CustomerFilters } from '@/server/repositories/customer/customer.repository';
import { ICustomer } from '@/server/models/customer.model';

class CustomerService {
  /**
   * Get all customers with filters
   */
  async getAllCustomers(filters: CustomerFilters) {
    return await customerRepository.findAll(filters);
  }

  /**
   * Get customer by ID
   */
  async getCustomerById(customerID: number) {
    const customer = await customerRepository.findById(customerID);
    if (!customer) {
      throw new Error('Không tìm thấy khách hàng');
    }
    return customer;
  }

  /**
   * Create new customer
   */
  async createCustomer(data: {
    customerName: string;
    address?: string;
    phone?: string;
    email?: string;
  }) {
    // Validate required fields
    if (!data.customerName || data.customerName.trim() === '') {
      throw new Error('Tên khách hàng không được để trống');
    }

    // Check if phone already exists
    if (data.phone) {
      const existingCustomer = await customerRepository.findByPhone(data.phone);
      if (existingCustomer) {
        throw new Error('Số điện thoại đã tồn tại');
      }
    }

    return await customerRepository.create(data);
  }

  /**
   * Update customer
   */
  async updateCustomer(
    customerID: number,
    data: {
      customerName?: string;
      address?: string;
      phone?: string;
      email?: string;
    }
  ) {
    // Check if customer exists
    const existingCustomer = await customerRepository.findById(customerID);
    if (!existingCustomer) {
      throw new Error('Không tìm thấy khách hàng');
    }

    // Validate name if provided
    if (data.customerName !== undefined && data.customerName.trim() === '') {
      throw new Error('Tên khách hàng không được để trống');
    }

    // Check if phone already exists for another customer
    if (data.phone && data.phone !== existingCustomer.phone) {
      const phoneExists = await customerRepository.findByPhone(data.phone);
      if (phoneExists && phoneExists.customerID !== customerID) {
        throw new Error('Số điện thoại đã tồn tại');
      }
    }

    return await customerRepository.update(customerID, data);
  }

  /**
   * Delete customer
   */
  async deleteCustomer(customerID: number) {
    // Check if customer exists
    const existingCustomer = await customerRepository.findById(customerID);
    if (!existingCustomer) {
      throw new Error('Không tìm thấy khách hàng');
    }

    // TODO: Check if customer has any sales orders before deleting
    // For now, we'll allow deletion

    const deleted = await customerRepository.delete(customerID);
    if (!deleted) {
      throw new Error('Không thể xóa khách hàng');
    }

    return { success: true };
  }
}

export const customerService = new CustomerService();
