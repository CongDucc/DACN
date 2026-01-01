import { ProductVariant, IProductVariant } from '../../models/product-variant.model';

export class ProductVariantRepository {
  // Create variant
  async create(variantData: Partial<IProductVariant>): Promise<IProductVariant> {
    const variant = new ProductVariant(variantData);
    return await variant.save();
  }

  // Get all variants for a product
  async findByProductId(productId: number): Promise<IProductVariant[]> {
    return await ProductVariant.find({ product_id: productId }).sort({ size: 1 });
  }

  // Get single variant by ID
  async findById(variantId: number): Promise<IProductVariant | null> {
    return await ProductVariant.findOne({ variant_id: variantId });
  }

  // Get variant by product_id and size
  async findByProductIdAndSize(productId: number, size: string): Promise<IProductVariant | null> {
    return await ProductVariant.findOne({ product_id: productId, size });
  }

  // Update variant
  async update(variantId: number, updateData: Partial<IProductVariant>): Promise<IProductVariant | null> {
    return await ProductVariant.findOneAndUpdate(
      { variant_id: variantId },
      updateData,
      { new: true, runValidators: true }
    );
  }

  // Update stock quantity
  async updateStock(variantId: number, quantity: number): Promise<IProductVariant | null> {
    return await ProductVariant.findOneAndUpdate(
      { variant_id: variantId },
      { quantity_in_stock: quantity },
      { new: true, runValidators: true }
    );
  }

  // Delete variant
  async delete(variantId: number): Promise<boolean> {
    const result = await ProductVariant.deleteOne({ variant_id: variantId });
    return result.deletedCount > 0;
  }

  // Delete all variants for a product
  async deleteByProductId(productId: number): Promise<number> {
    const result = await ProductVariant.deleteMany({ product_id: productId });
    return result.deletedCount;
  }

  // Get total stock for a product (sum of all variants)
  async getTotalStockByProductId(productId: number): Promise<number> {
    const result = await ProductVariant.aggregate([
      { $match: { product_id: productId } },
      { $group: { _id: null, total: { $sum: '$quantity_in_stock' } } }
    ]);
    return result.length > 0 ? result[0].total : 0;
  }

  // Get low stock variants
  async findLowStock(threshold: number = 5): Promise<IProductVariant[]> {
    return await ProductVariant.find({
      quantity_in_stock: { $lte: threshold, $gt: 0 }
    }).sort({ quantity_in_stock: 1 });
  }

  // Get out of stock variants
  async findOutOfStock(): Promise<IProductVariant[]> {
    return await ProductVariant.find({ quantity_in_stock: 0 });
  }

  // Create or update multiple variants at once
  async upsertMany(productId: number, variants: Array<{ size: string; quantity_in_stock: number; sku?: string }>): Promise<IProductVariant[]> {
    const results: IProductVariant[] = [];
    
    for (const variantData of variants) {
      const existing = await this.findByProductIdAndSize(productId, variantData.size);
      
      if (existing) {
        const updated = await this.update(existing.variant_id, variantData);
        if (updated) results.push(updated);
      } else {
        const created = await this.create({ product_id: productId, ...variantData });
        results.push(created);
      }
    }
    
    return results;
  }
}

export const productVariantRepository = new ProductVariantRepository();
