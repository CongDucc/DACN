import { categoryRepository } from '@/server/repositories/category/category.repository';

export class CategoryService {
  /**
   * Get all categories with pagination
   */
  async getAllCategories(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const [categories, total] = await Promise.all([
      categoryRepository.findAll({ skip, limit }),
      categoryRepository.count(),
    ]);

    return {
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single category by ID
   */
  async getCategoryById(id: number) {
    const category = await categoryRepository.findById(id);
    
    if (!category) {
      throw new Error('Category not found');
    }
    
    return category;
  }

  /**
   * Create new category
   */
  async createCategory(data: { category_name: string; image?: string }) {
    // Validate category name
    if (!data.category_name || data.category_name.trim().length === 0) {
      throw new Error('Category name is required');
    }

    // Check if category already exists
    const exists = await categoryRepository.existsByName(data.category_name);
    if (exists) {
      throw new Error('Category with this name already exists');
    }

    return categoryRepository.create(data);
  }

  /**
   * Update category
   */
  async updateCategory(id: number, data: { category_name?: string; image?: string }) {
    // Check if category exists
    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new Error('Category not found');
    }

    // Validate category name if provided
    if (data.category_name) {
      if (data.category_name.trim().length === 0) {
        throw new Error('Category name cannot be empty');
      }

      // Check if new name conflicts with existing category
      const exists = await categoryRepository.existsByName(data.category_name, id);
      if (exists) {
        throw new Error('Category with this name already exists');
      }
    }

    return categoryRepository.update(id, data);
  }

  /**
   * Delete category
   */
  async deleteCategory(id: number) {
    // Check if category exists
    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new Error('Category not found');
    }

    // TODO: Check if category has products before deleting
    // This will be implemented when productRepository is integrated

    return categoryRepository.delete(id);
  }

  /**
   * Search categories by name
   */
  async searchCategories(searchTerm: string) {
    if (!searchTerm || searchTerm.trim().length === 0) {
      return [];
    }

    const category = await categoryRepository.findByName(searchTerm);
    return category ? [category] : [];
  }
}

export const categoryService = new CategoryService();
