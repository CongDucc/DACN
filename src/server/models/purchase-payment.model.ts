import mongoose, { Schema, Document } from 'mongoose';
import connectDB from '../db/mongodb';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'credit_card' | 'e_wallet';

export interface IPurchasePayment extends Document {
  paymentId: number;
  purchaseOrderID: number;
  paymentDate: Date;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdByUserID?: number;
  createdAt: Date;
  updatedAt: Date;
}

const PurchasePaymentSchema = new Schema<IPurchasePayment>(
  {
    paymentId: {
      type: Number,
      unique: true,
    },
    purchaseOrderID: {
      type: Number,
      required: true,
      ref: 'PurchaseOrder',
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
    collection: 'purchase_payments',
  }
);

// Indexes
PurchasePaymentSchema.index({ paymentId: 1 }, { unique: true });
PurchasePaymentSchema.index({ purchaseOrderID: 1 });
PurchasePaymentSchema.index({ paymentDate: 1 });

// Auto-increment paymentId
PurchasePaymentSchema.pre('save', async function (next) {
  if (this.isNew && !this.paymentId) {
    try {
      await connectDB();
      const { Counter } = await import('./counter.model');
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'PurchasePayment', fieldName: 'paymentId' },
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

const PurchasePayment = mongoose.models.PurchasePayment || 
  mongoose.model<IPurchasePayment>('PurchasePayment', PurchasePaymentSchema);

export default PurchasePayment;
