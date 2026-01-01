import mongoose, { Schema, Document } from 'mongoose';
import connectDB from '../db/mongodb';

export interface ISalesOrderDetail extends Document {
  salesDetail_Id?: number;
  salesId: number;
  productId: number;
  variantSize?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const SalesOrderDetailSchema = new Schema<ISalesOrderDetail>(
  {
    salesDetail_Id: {
      type: Number,
      unique: true,
    },
    salesId: {
      type: Number,
      required: true,
      ref: 'SalesOrder',
    },
    productId: {
      type: Number,
      required: true,
    },
    variantSize: {
      type: String,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'sales_order_details',
  }
);

// Indexes
SalesOrderDetailSchema.index({ salesDetail_Id: 1 }, { unique: true });
SalesOrderDetailSchema.index({ salesId: 1 });
SalesOrderDetailSchema.index({ productId: 1 });

// Auto-increment salesDetail_Id
SalesOrderDetailSchema.pre('save', async function (next) {
  if (this.isNew && !this.salesDetail_Id) {
    try {
      await connectDB();
      const { Counter } = await import('./counter.model');
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'SalesOrderDetail', fieldName: 'salesDetail_Id' },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      this.salesDetail_Id = counter.count;
    } catch (error) {
      console.error('Error generating salesDetail_Id:', error);
      throw error;
    }
  }
  next();
});

const SalesOrderDetail = mongoose.models.SalesOrderDetail || 
  mongoose.model<ISalesOrderDetail>('SalesOrderDetail', SalesOrderDetailSchema);

export default SalesOrderDetail;
