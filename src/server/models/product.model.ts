import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  product_id: number;
  name: string;
  description?: string;
  price: number;
  category_id: number;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    product_id: {
      type: Number,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category_id: {
      type: Number,
      required: true,
      ref: 'Category',
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'products',
  }
);

// Auto-increment product_id
ProductSchema.pre('save', async function (next) {
  if (this.isNew) {
    const lastProduct = await mongoose
      .model('Product')
      .findOne({}, {}, { sort: { product_id: -1 } });
    this.product_id = lastProduct ? lastProduct.product_id + 1 : 1;
  }
  next();
});

// Indexes for better query performance
ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index({ category_id: 1 });
ProductSchema.index({ price: 1 });

const Product = mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);

export { Product };
export default Product;
