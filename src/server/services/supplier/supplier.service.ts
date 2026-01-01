import { supplierRepository, FindSuppliersOptions } from '@/server/repositories/supplier/supplier.repository';

export class SupplierService {
  /**
   * Get all suppliers with pagination
   */
  async getAllSuppliers(
    page: number = 1,
    limit: number = 50,
    filters?: {
      search?: string;
      activeOnly?: boolean;
    }
  ) {
    const skip = (page - 1) * limit;
    
    const options: FindSuppliersOptions = {
      skip,
      limit,
      ...filters,
    };

    const [suppliers, total] = await Promise.all([
      supplierRepository.findAll(options),
      supplierRepository.count(filters),
    ]);

    return {
      data: suppliers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single supplier by ID
   */
  async getSupplierById(id: number) {
    const supplier = await supplierRepository.findById(id);
    
    if (!supplier) {
      throw new Error('Supplier not found');
    }
    
    return supplier;
  }

  /**
   * Search suppliers
   */
  async searchSuppliers(searchTerm: string, page: number = 1, limit: number = 50) {
    if (!searchTerm || searchTerm.trim().length === 0) {
      return {
        data: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }

    const skip = (page - 1) * limit;
    const [suppliers, total] = await Promise.all([
      supplierRepository.search(searchTerm, { skip, limit }),
      supplierRepository.count({
        $or: [
          { supplierName: { $regex: searchTerm, $options: 'i' } },
          { supplierMobilePhone: { $regex: searchTerm, $options: 'i' } },
          { address: { $regex: searchTerm, $options: 'i' } },
        ],
      }),
    ]);

    return {
      data: suppliers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Create new supplier
   */
  async createSupplier(data: {
    supplierName: string;
    address: string;
    supplierMobilePhone: string;
    taxInfo: string;
    supplierCode?: string;
  }) {
    // Validate required fields
    if (!data.supplierName || data.supplierName.trim().length === 0) {
      throw new Error('Supplier name is required');
    }

    if (!data.address || data.address.trim().length === 0) {
      throw new Error('Address is required');
    }

    if (!data.supplierMobilePhone || data.supplierMobilePhone.trim().length === 0) {
      throw new Error('Mobile phone is required');
    }

    if (!data.taxInfo || data.taxInfo.trim().length === 0) {
      throw new Error('Tax info is required');
    }

    // If supplierCode is provided, check for duplicates
    if (data.supplierCode && data.supplierCode.trim().length > 0) {
      const existingSupplier = await supplierRepository.findByCode(data.supplierCode);
      if (existingSupplier) {
        throw new Error(`Mã nhà cung cấp "${data.supplierCode}" đã tồn tại. Vui lòng sử dụng mã khác hoặc để trống để tự động tạo mã.`);
      }
    }

    return supplierRepository.create(data);
  }

  /**
   * Update supplier
   */
  async updateSupplier(
    id: number,
    data: {
      supplierName?: string;
      address?: string;
      supplierMobilePhone?: string;
      taxInfo?: string;
    }
  ) {
    // Check if supplier exists
    const supplier = await supplierRepository.findById(id);
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    // Validate fields if provided
    if (data.supplierName !== undefined && data.supplierName.trim().length === 0) {
      throw new Error('Supplier name cannot be empty');
    }

    if (data.address !== undefined && data.address.trim().length === 0) {
      throw new Error('Address cannot be empty');
    }

    if (data.supplierMobilePhone !== undefined && data.supplierMobilePhone.trim().length === 0) {
      throw new Error('Mobile phone cannot be empty');
    }

    if (data.taxInfo !== undefined && data.taxInfo.trim().length === 0) {
      throw new Error('Tax info cannot be empty');
    }

    return supplierRepository.update(id, data);
  }

  /**
   * Delete supplier
   */
  async deleteSupplier(id: number) {
    // Check if supplier exists
    const supplier = await supplierRepository.findById(id);
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    // TODO: Check if supplier has related purchase orders before deleting
    // This will be implemented later

    return supplierRepository.delete(id);
  }
}

export const supplierService = new SupplierService();
