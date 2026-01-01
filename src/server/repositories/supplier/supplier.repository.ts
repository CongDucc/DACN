import { Supplier, ISupplier } from '../../models/supplier.model';
import connectDB from '../../db/mongodb';

export interface FindSuppliersOptions {
  skip?: number;
  limit?: number;
  search?: string;
  activeOnly?: boolean;
}

export class SupplierRepository {
  /**
   * Get all suppliers with filters
   */
  async findAll(options?: FindSuppliersOptions) {
    await connectDB();
    
    const filter: any = {};
    
    // Filter by active status
    if (options?.activeOnly) {
      filter.isActive = true;
    }
    
    if (options?.search) {
      filter.$or = [
        { supplierName: { $regex: options.search, $options: 'i' } },
        { supplierMobilePhone: { $regex: options.search, $options: 'i' } },
        { address: { $regex: options.search, $options: 'i' } },
      ];
    }
    
    const query = Supplier.find(filter);
    
    if (options?.skip) query.skip(options.skip);
    if (options?.limit) query.limit(options.limit);
    
    return query.sort({ supplierID: 1 }).exec();
  }

  /**
   * Get supplier by ID
   */
  async findById(id: number) {
    await connectDB();
    return Supplier.findOne({ supplierID: id }).exec();
  }

  /**
   * Get supplier by mobile phone
   */
  async findByMobilePhone(mobilePhone: string) {
    await connectDB();
    return Supplier.findOne({ supplierMobilePhone: mobilePhone }).exec();
  }

  /**
   * Get supplier by supplier code
   */
  async findByCode(supplierCode: string) {
    await connectDB();
    return Supplier.findOne({ supplierCode: supplierCode.toUpperCase() }).exec();
  }

  /**
   * Search suppliers
   */
  async search(searchTerm: string, options?: { skip?: number; limit?: number }) {
    await connectDB();
    
    const query = Supplier.find({
      $or: [
        { supplierName: { $regex: searchTerm, $options: 'i' } },
        { supplierMobilePhone: { $regex: searchTerm, $options: 'i' } },
        { address: { $regex: searchTerm, $options: 'i' } },
      ],
    });
    
    if (options?.skip) query.skip(options.skip);
    if (options?.limit) query.limit(options.limit);
    
    return query.exec();
  }

  /**
   * Create new supplier
   */
  async create(data: {
    supplierName: string;
    address: string;
    supplierMobilePhone: string;
    taxInfo: string;
    supplierCode?: string;
  }) {
    await connectDB();
    const supplier = new Supplier(data);
    return supplier.save();
  }

  /**
   * Update supplier
   */
  async update(id: number, data: Partial<ISupplier>) {
    await connectDB();
    return Supplier.findOneAndUpdate(
      { supplierID: id },
      { $set: data },
      { new: true, runValidators: true }
    ).exec();
  }

  /**
   * Delete supplier
   */
  async delete(id: number) {
    await connectDB();
    return Supplier.findOneAndDelete({ supplierID: id }).exec();
  }

  /**
   * Count total suppliers
   */
  async count(filter?: any) {
    await connectDB();
    return Supplier.countDocuments(filter || {}).exec();
  }

  /**
   * Check if supplier exists
   */
  async exists(id: number) {
    await connectDB();
    const supplier = await Supplier.findOne({ supplierID: id }).exec();
    return supplier !== null;
  }
}

export const supplierRepository = new SupplierRepository();
