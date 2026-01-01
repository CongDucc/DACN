import { Product, IProduct } from '@/server/models/product.model';
import connectDB from '@/server/db/mongodb';

export interface FindProductsOptions {
  skip?: number;
  limit?: number;
  category_id?: number;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  search?: string;
}

export class ProductRepository {
  /**
   * Get all products with filters
   */
  async findAll(options?: FindProductsOptions) {
    await connectDB();
    
    const filter: any = {};
    
    if (options?.category_id) {
      filter.category_id = options.category_id;
    }
    
    if (options?.minPrice !== undefined || options?.maxPrice !== undefined) {
      filter.price = {};
      if (options.minPrice !== undefined) filter.price.$gte = options.minPrice;
      if (options.maxPrice !== undefined) filter.price.$lte = options.maxPrice;
    }
    
    // Note: inStock filter removed - check variants instead
    
    if (options?.search) {
      filter.$or = [
        { name: { $regex: options.search, $options: 'i' } },
        { description: { $regex: options.search, $options: 'i' } },
      ];
    }
    
    const query = Product.find(filter);
    
    if (options?.skip) query.skip(options.skip);
    if (options?.limit) query.limit(options.limit);
    
    return query.sort({ product_id: 1 }).exec();
  }

  /**
   * Get product by ID
   */
  async findById(id: number) {
    await connectDB();
    return Product.findOne({ product_id: id }).exec();
  }

  /**
   * Get products by category
   */
  async findByCategory(categoryId: number, options?: { skip?: number; limit?: number }) {
    await connectDB();
    const query = Product.find({ category_id: categoryId });
    
    if (options?.skip) query.skip(options.skip);
    if (options?.limit) query.limit(options.limit);
    
    return query.exec();
  }

  /**
   * Search products
   */
  async search(searchTerm: string, options?: { skip?: number; limit?: number }) {
    await connectDB();
    
    const query = Product.find({
      $or: [
        { name: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } },
      ],
    });
    
    if (options?.skip) query.skip(options.skip);
    if (options?.limit) query.limit(options.limit);
    
    return query.exec();
  }

  /**
   * Create new product
   */
  async create(data: {
    name: string;
    description?: string;
    price: number;
    category_id: number;
    image?: string;
  }) {
    await connectDB();
    const product = new Product(data);
    return product.save();
  }

  /**
   * Update product
   */
  async update(id: number, data: Partial<IProduct> | any) {
    await connectDB();
    return Product.findOneAndUpdate(
      { product_id: id },
      { $set: data },
      { new: true, runValidators: true }
    ).exec();
  }

  /**
   * Delete product
   */
  async delete(id: number) {
    await connectDB();
    return Product.findOneAndDelete({ product_id: id }).exec();
  }

  /**
   * Count total products
   */
  async count(filter?: any) {
    await connectDB();
    return Product.countDocuments(filter || {}).exec();
  }

  /**
   * Check if product exists
   */
  async exists(id: number) {
    await connectDB();
    const product = await Product.findOne({ product_id: id }).exec();
    return product !== null;
  }
}

export const productRepository = new ProductRepository();
