import mongoose, { Schema, Document } from 'mongoose';
import connectDB from '../db/mongodb';

export type PurchaseOrderStatus = 'draft' | 'pending' | 'approved' | 'received' | 'cancelled';
export type PaymentStatus = 'pending' | 'partial' | 'paid';

export interface IPurchaseOrder extends Document {
  purchaseOrderID: number;
  supplierID: number;
  orderDate: Date;
  status: PurchaseOrderStatus;
  totalAmount: number;
  depositAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  paymentStatus?: PaymentStatus;
  notes?: string;
  importedFileName?: string;
  createdByUserID?: number;
  createdAt: Date;
  updatedAt: Date;
}

const PurchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    purchaseOrderID: {
      type: Number,
      unique: true,
    },
    supplierID: {
      type: Number,
      required: true,
      ref: 'Supplier',
    },
    orderDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'received', 'cancelled'],
      default: 'pending',
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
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
    notes: {
      type: String,
      default: '',
    },
    importedFileName: {
      type: String,
      default: '',
    },
    createdByUserID: {
      type: Number,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'purchase_orders',
  }
);

// Auto-increment purchaseOrderID
PurchaseOrderSchema.pre('save', async function (next) {
  if (this.isNew && !this.purchaseOrderID) {
    try {
      await connectDB();
      const { Counter } = await import('./counter.model');
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'PurchaseOrder', fieldName: 'purchaseOrderID' },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      this.purchaseOrderID = counter.count;
    } catch (error) {
      console.error('Error generating purchaseOrderID:', error);
      throw error;
    }
  }
  next();
});

// Indexes
PurchaseOrderSchema.index({ supplierID: 1 });
PurchaseOrderSchema.index({ orderDate: -1 });
PurchaseOrderSchema.index({ status: 1 });
// Note: purchaseOrderID already has unique index from field definition

// Force clear cached model to pick up schema changes
if (mongoose.models.PurchaseOrder) {
  delete mongoose.models.PurchaseOrder;
}

export const PurchaseOrder = mongoose.model<IPurchaseOrder>('PurchaseOrder', PurchaseOrderSchema);
