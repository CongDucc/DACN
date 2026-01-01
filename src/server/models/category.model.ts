import mongoose, { Schema, Document } from 'mongoose';

export interface ICategory extends Document {
  category_id: number;
  category_name: string;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    category_id: {
      type: Number,
      unique: true,
    },
    category_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'categories',
  }
);

// Auto-increment category_id
CategorySchema.pre('save', async function (next) {
  if (this.isNew) {
    const lastCategory = await mongoose
      .model('Category')
      .findOne({}, {}, { sort: { category_id: -1 } });
    this.category_id = lastCategory ? lastCategory.category_id + 1 : 1;
  }
  next();
});

export const Category = mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);
