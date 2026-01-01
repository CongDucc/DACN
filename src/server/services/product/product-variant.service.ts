import { productVariantRepository } from '@/server/repositories/product/product-variant.repository';
import { IProductVariant } from '@/server/models/product-variant.model';

export class ProductVariantService {
  /**
   * Get all variants for a product
   */
  async getVariantsByProductId(productId: number): Promise<IProductVariant[]> {
    return await productVariantRepository.findByProductId(productId);
  }

  /**
   * Get single variant
   */
  async getVariantById(variantId: number): Promise<IProductVariant | null> {
    return await productVariantRepository.findById(variantId);
  }

  /**
   * Create new variant
   */
  async createVariant(data: {
    product_id: number;
    size: string;
    quantity_in_stock: number;
    sku?: string;
  }): Promise<IProductVariant> {
    // Check if variant with same size already exists
    const existing = await productVariantRepository.findByProductIdAndSize(
      data.product_id,
      data.size
    );

    if (existing) {
      throw new Error(`Size ${data.size} already exists for this product`);
    }

    return await productVariantRepository.create(data);
  }

  /**
   * Update variant
   */
  async updateVariant(
    variantId: number,
    data: Partial<IProductVariant>
  ): Promise<IProductVariant> {
    const variant = await productVariantRepository.findById(variantId);
    if (!variant) {
      throw new Error('Variant not found');
    }

    const updated = await productVariantRepository.update(variantId, data);
    if (!updated) {
      throw new Error('Failed to update variant');
    }

    return updated;
  }

  /**
   * Update stock quantity
   */
  async updateStock(variantId: number, quantity: number): Promise<IProductVariant> {
    if (quantity < 0) {
      throw new Error('Stock quantity cannot be negative');
    }

    const updated = await productVariantRepository.updateStock(variantId, quantity);
    if (!updated) {
      throw new Error('Variant not found');
    }

    return updated;
  }

  /**
   * Delete variant
   */
  async deleteVariant(variantId: number): Promise<void> {
    const deleted = await productVariantRepository.delete(variantId);
    if (!deleted) {
      throw new Error('Variant not found');
    }
  }

  /**
   * Create or update multiple variants at once
   */
  async upsertVariants(
    productId: number,
    variants: Array<{ size: string; quantity_in_stock: number; sku?: string }>
  ): Promise<IProductVariant[]> {
    if (!variants || variants.length === 0) {
      throw new Error('At least one variant is required');
    }

    // Validate all sizes are unique
    const sizes = variants.map(v => v.size.trim().toLowerCase());
    const uniqueSizes = new Set(sizes);
    if (sizes.length !== uniqueSizes.size) {
      throw new Error('Duplicate sizes found in variants');
    }

    return await productVariantRepository.upsertMany(productId, variants);
  }

  /**
   * Get total stock for a product
   */
  async getTotalStockByProductId(productId: number): Promise<number> {
    return await productVariantRepository.getTotalStockByProductId(productId);
  }

  /**
   * Get low stock variants
   */
  async getLowStockVariants(threshold: number = 5): Promise<IProductVariant[]> {
    return await productVariantRepository.findLowStock(threshold);
  }

  /**
   * Get out of stock variants
   */
  async getOutOfStockVariants(): Promise<IProductVariant[]> {
    return await productVariantRepository.findOutOfStock();
  }
}

export const productVariantService = new ProductVariantService();
