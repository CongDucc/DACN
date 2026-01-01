import mongoose, { Schema, Document } from 'mongoose';
import connectDB from '../db/mongodb';

export type SalesOrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'partial' | 'paid';

export interface ISalesOrder extends Document {
  salesId: number;
  salesDate: Date;
  customerId: number;
  status: SalesOrderStatus;
  total: number;
  vat: number;
  discount?: number;
  notes?: string;
  depositAmount: number;      // Tiền đặt cọc
  paidAmount: number;         // Đã thanh toán
  remainingAmount: number;    // Còn nợ
  paymentStatus: PaymentStatus;
  createdByUserID?: number;
  createdAt: Date;
  updatedAt: Date;
}

const SalesOrderSchema = new Schema<ISalesOrder>(
  {
    salesId: {
      type: Number,
      unique: true,
    },
    salesDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    customerId: {
      type: Number,
      required: true,
      ref: 'Customer',
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'delivered', 'cancelled'],
      default: 'pending',
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    vat: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    discount: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    depositAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    remainingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'paid'],
      default: 'pending',
    },
    createdByUserID: {
      type: Number,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'sales_orders',
  }
);

// Indexes
SalesOrderSchema.index({ salesId: 1 }, { unique: true });
SalesOrderSchema.index({ customerId: 1 });
SalesOrderSchema.index({ status: 1 });
SalesOrderSchema.index({ salesDate: 1 });

// Auto-increment salesId
SalesOrderSchema.pre('save', async function (next) {
  if (this.isNew && !this.salesId) {
    try {
      await connectDB();
      const { Counter } = await import('./counter.model');
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'SalesOrder', fieldName: 'salesId' },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      this.salesId = counter.count;
    } catch (error) {
      console.error('Error generating salesId:', error);
      throw error;
    }
  }
  next();
});

const SalesOrder = mongoose.models.SalesOrder || 
  mongoose.model<ISalesOrder>('SalesOrder', SalesOrderSchema);

export default SalesOrder;
