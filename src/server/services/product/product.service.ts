import { productRepository, FindProductsOptions } from '@/server/repositories/product/product.repository';
import { categoryRepository } from '@/server/repositories/category/category.repository';
import { productVariantRepository } from '@/server/repositories/product/product-variant.repository';
import { productVariantService } from './product-variant.service';

export class ProductService {
  /**
   * Get all products with filters and pagination (includes variants)
   */
  async getAllProducts(
    page: number = 1,
    limit: number = 50,
    filters?: {
      category_id?: number;
      minPrice?: number;
      maxPrice?: number;
      inStock?: boolean;
      search?: string;
    }
  ) {
    const skip = (page - 1) * limit;
    
    const options: FindProductsOptions = {
      skip,
      limit,
      ...filters,
    };

    const [products, total] = await Promise.all([
      productRepository.findAll(options),
      productRepository.count(filters),
    ]);

    // Populate variants and calculate total stock for each product
    const productsWithVariants = await Promise.all(
      products.map(async (product) => {
        const variants = await productVariantRepository.findByProductId(product.product_id);
        const totalStock = variants.reduce((sum, v) => sum + v.quantity_in_stock, 0);
        
        return {
          ...product.toObject(),
          variants,
          totalStock,
        };
      })
    );

    return {
      data: productsWithVariants,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single product by ID (includes variants)
   */
  async getProductById(id: number) {
    const product = await productRepository.findById(id);
    
    if (!product) {
      throw new Error('Product not found');
    }

    const variants = await productVariantRepository.findByProductId(id);
    const totalStock = variants.reduce((sum, v) => sum + v.quantity_in_stock, 0);
    
    return {
      ...product.toObject(),
      variants,
      totalStock,
    };
  }

  /**
   * Get products by category
   */
  async getProductsByCategory(categoryId: number, page: number = 1, limit: number = 50) {
    // Verify category exists
    const category = await categoryRepository.findById(categoryId);
    if (!category) {
      throw new Error('Category not found');
    }

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      productRepository.findByCategory(categoryId, { skip, limit }),
      productRepository.count({ category_id: categoryId }),
    ]);

    return {
      data: products,
      category: category,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Search products (includes variants)
   */
  async searchProducts(searchTerm: string, page: number = 1, limit: number = 50) {
    if (!searchTerm || searchTerm.trim().length === 0) {
      return {
        data: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      productRepository.search(searchTerm, { skip, limit }),
      productRepository.count({
        $or: [
          { name: { $regex: searchTerm, $options: 'i' } },
          { description: { $regex: searchTerm, $options: 'i' } },
        ],
      }),
    ]);

    // Populate variants for search results
    const productsWithVariants = await Promise.all(
      products.map(async (product) => {
        const variants = await productVariantRepository.findByProductId(product.product_id);
        const totalStock = variants.reduce((sum, v) => sum + v.quantity_in_stock, 0);
        
        return {
          ...product.toObject(),
          variants,
          totalStock,
        };
      })
    );

    return {
      data: productsWithVariants,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Create new product with variants
   */
  async createProduct(data: {
    name: string;
    description?: string;
    price: number;
    category_id: number;
    image?: string;
    variants: Array<{ size: string; quantity_in_stock: number; sku?: string }>;
  }) {
    // Validate required fields
    if (!data.name || data.name.trim().length === 0) {
      throw new Error('Product name is required');
    }

    if (!data.price || data.price <= 0) {
      throw new Error('Product price must be greater than 0');
    }

    if (!data.category_id) {
      throw new Error('Category is required');
    }

    if (!data.variants || data.variants.length === 0) {
      throw new Error('At least one size variant is required');
    }

    // Verify category exists
    const categoryExists = await categoryRepository.findById(data.category_id);
    if (!categoryExists) {
      throw new Error('Category not found');
    }

    // Create product first
    const product = await productRepository.create({
      name: data.name,
      description: data.description,
      price: data.price,
      category_id: data.category_id,
      image: data.image,
    });

    // Create variants
    const variants = await productVariantService.upsertVariants(
      product.product_id,
      data.variants
    );

    const totalStock = variants.reduce((sum, v) => sum + v.quantity_in_stock, 0);

    return {
      ...product.toObject(),
      variants,
      totalStock,
    };
  }

  /**
   * Update product with variants
   */
  async updateProduct(
    id: number,
    data: {
      name?: string;
      description?: string;
      price?: number;
      category_id?: number;
      image?: string;
      variants?: Array<{ size: string; quantity_in_stock: number; sku?: string }>;
    }
  ) {
    // Check if product exists
    const product = await productRepository.findById(id);
    if (!product) {
      throw new Error('Product not found');
    }

    // Validate name if provided
    if (data.name !== undefined && data.name.trim().length === 0) {
      throw new Error('Product name cannot be empty');
    }

    // Validate price if provided
    if (data.price !== undefined && data.price <= 0) {
      throw new Error('Product price must be greater than 0');
    }

    // Validate category if provided
    if (data.category_id !== undefined) {
      const categoryExists = await categoryRepository.findById(data.category_id);
      if (!categoryExists) {
        throw new Error('Category not found');
      }
    }

    // Update product
    const updatedProduct = await productRepository.update(id, {
      name: data.name,
      description: data.description,
      price: data.price,
      category_id: data.category_id,
      image: data.image,
    });

    // Update variants if provided
    let variants;
    if (data.variants && data.variants.length > 0) {
      variants = await productVariantService.upsertVariants(id, data.variants);
    } else {
      variants = await productVariantRepository.findByProductId(id);
    }

    const totalStock = variants.reduce((sum, v) => sum + v.quantity_in_stock, 0);

    return {
      ...updatedProduct!.toObject(),
      variants,
      totalStock,
    };
  }

  /**
   * Delete product (also deletes all variants)
   */
  async deleteProduct(id: number) {
    // Check if product exists
    const product = await productRepository.findById(id);
    if (!product) {
      throw new Error('Product not found');
    }

    // Delete all variants first
    await productVariantRepository.deleteByProductId(id);

    // Delete product
    return productRepository.delete(id);
  }
}

export const productService = new ProductService();
