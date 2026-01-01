import mongoose, { Schema, Document } from 'mongoose';

export interface IProductVariant extends Document {
  variant_id: number;
  product_id: number;
  size: string;
  quantity_in_stock: number;
  sku?: string; // Stock Keeping Unit (optional)
  createdAt: Date;
  updatedAt: Date;
}

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    variant_id: {
      type: Number,
      unique: true,
    },
    product_id: {
      type: Number,
      required: true,
      ref: 'Product',
    },
    size: {
      type: String,
      required: true,
      trim: true,
    },
    quantity_in_stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    sku: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // Allow null values
    },
  },
  {
    timestamps: true,
    collection: 'product_variants',
  }
);

// Auto-increment variant_id
ProductVariantSchema.pre('save', async function (next) {
  if (this.isNew) {
    const lastVariant = await mongoose
      .model('ProductVariant')
      .findOne({}, {}, { sort: { variant_id: -1 } });
    this.variant_id = lastVariant ? lastVariant.variant_id + 1 : 1;
  }
  next();
});

// Compound index to ensure unique size per product
ProductVariantSchema.index({ product_id: 1, size: 1 }, { unique: true });
ProductVariantSchema.index({ product_id: 1 });
ProductVariantSchema.index({ quantity_in_stock: 1 });

export const ProductVariant = mongoose.models.ProductVariant || 
  mongoose.model<IProductVariant>('ProductVariant', ProductVariantSchema);
