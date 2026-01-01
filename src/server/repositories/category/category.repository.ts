import { Category, ICategory } from '@/server/models/category.model';
import connectDB from '@/server/db/mongodb';

export class CategoryRepository {
  /**
   * Get all categories
   */
  async findAll(options?: { skip?: number; limit?: number }) {
    await connectDB();
    const query = Category.find();
    
    if (options?.skip) query.skip(options.skip);
    if (options?.limit) query.limit(options.limit);
    
    return query.sort({ category_id: 1 }).exec();
  }

  /**
   * Get category by ID
   */
  async findById(id: number) {
    await connectDB();
    return Category.findOne({ category_id: id }).exec();
  }

  /**
   * Get category by name
   */
  async findByName(name: string) {
    await connectDB();
    return Category.findOne({ category_name: name }).exec();
  }

  /**
   * Create new category
   */
  async create(data: { category_name: string; image?: string }) {
    await connectDB();
    const category = new Category(data);
    return category.save();
  }

  /**
   * Update category
   */
  async update(id: number, data: { category_name?: string; image?: string }) {
    await connectDB();
    return Category.findOneAndUpdate(
      { category_id: id },
      { $set: data },
      { new: true, runValidators: true }
    ).exec();
  }

  /**
   * Delete category
   */
  async delete(id: number) {
    await connectDB();
    return Category.findOneAndDelete({ category_id: id }).exec();
  }

  /**
   * Count total categories
   */
  async count() {
    await connectDB();
    return Category.countDocuments().exec();
  }

  /**
   * Check if category name exists
   */
  async existsByName(name: string, excludeId?: number) {
    await connectDB();
    const query: any = { category_name: name };
    if (excludeId) {
      query.category_id = { $ne: excludeId };
    }
    const category = await Category.findOne(query).exec();
    return category !== null;
  }
}

export const categoryRepository = new CategoryRepository();
