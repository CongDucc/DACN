import mongoose, { Schema, Document } from 'mongoose';
import connectDB from '../db/mongodb';

export type PaymentType = 'sales' | 'purchase';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'credit_card' | 'e_wallet';

export interface IPayment extends Document {
  paymentId: number;
  paymentType: PaymentType; // 'sales' hoặc 'purchase'
  orderId: number; // salesId hoặc purchaseOrderID
  paymentDate: Date;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdByUserID?: number;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    paymentId: {
      type: Number,
      unique: true,
    },
    paymentType: {
      type: String,
      required: true,
      enum: ['sales', 'purchase'],
    },
    orderId: {
      type: Number,
      required: true,
    },
    paymentDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'credit_card', 'e_wallet'],
      required: true,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    createdByUserID: {
      type: Number,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'payments',
  }
);

// Indexes
PaymentSchema.index({ paymentId: 1 }, { unique: true });
PaymentSchema.index({ paymentType: 1, orderId: 1 });
PaymentSchema.index({ paymentDate: 1 });

// Auto-increment paymentId
PaymentSchema.pre('save', async function (next) {
  if (this.isNew && !this.paymentId) {
    try {
      await connectDB();
      const { Counter } = await import('./counter.model');
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'Payment', fieldName: 'paymentId' },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      this.paymentId = counter.count;
    } catch (error) {
      console.error('Error generating paymentId:', error);
      throw error;
    }
  }
  next();
});

const Payment = mongoose.models.Payment || 
  mongoose.model<IPayment>('Payment', PaymentSchema);

export default Payment;
