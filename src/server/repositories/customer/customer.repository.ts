import connectDB from '@/server/db/mongodb';
import Customer, { ICustomer } from '@/server/models/customer.model';

export interface CustomerFilters {
  page?: number;
  limit?: number;
  search?: string;
}

class CustomerRepository {
  /**
   * Find all customers with pagination and filters
   */
  async findAll(filters: CustomerFilters = {}) {
    await connectDB();
    
    const {
      page = 1,
      limit = 50,
      search,
    } = filters;

    const query: any = {};

    // Search by name, phone, email
    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Customer.find(query)
        .sort({ customerID: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Customer.countDocuments(query),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find customer by ID
   */
  async findById(customerID: number): Promise<ICustomer | null> {
    await connectDB();
    return Customer.findOne({ customerID }).lean().exec() as unknown as ICustomer | null;
  }

  /**
   * Find customer by phone
   */
  async findByPhone(phone: string): Promise<ICustomer | null> {
    await connectDB();
    return Customer.findOne({ phone }).lean().exec() as unknown as ICustomer | null;
  }

  /**
   * Create new customer
   */
  async create(data: Partial<ICustomer>): Promise<ICustomer> {
    await connectDB();
    const customer = new Customer(data);
    await customer.save();
    return customer.toObject();
  }

  /**
   * Update customer
   */
  async update(customerID: number, data: Partial<ICustomer>): Promise<ICustomer | null> {
    await connectDB();
    return Customer.findOneAndUpdate(
      { customerID },
      { $set: data },
      { new: true, runValidators: true }
    ).lean().exec() as unknown as ICustomer | null;
  }

  /**
   * Delete customer
   */
  async delete(customerID: number): Promise<boolean> {
    await connectDB();
    const result = await Customer.deleteOne({ customerID });
    return result.deletedCount > 0;
  }
}

export const customerRepository = new CustomerRepository();
