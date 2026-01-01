import mongoose, { Schema, Document } from 'mongoose';
import connectDB from '../db/mongodb';

export interface IPurchaseOrderDetail extends Document {
  detailID: number;
  purchaseOrderID: number;
  productID: number;
  variantSize: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  vatRate: number; // VAT percentage (default 10)
  vatAmount: number; // VAT amount = subtotal * vatRate / 100
  totalAmount: number; // Total = subtotal + vatAmount
  rowIndex?: number; // Row number in Excel file
  createdAt: Date;
  updatedAt: Date;
}

const PurchaseOrderDetailSchema = new Schema<IPurchaseOrderDetail>(
  {
    detailID: {
      type: Number,
      unique: true,
    },
    purchaseOrderID: {
      type: Number,
      required: true,
      ref: 'PurchaseOrder',
    },
    productID: {
      type: Number,
      required: true,
      ref: 'Product',
    },
    variantSize: {
      type: String,
      required: true,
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
    subtotal: {
      type: Number,
      min: 0,
      default: 0,
    },
    vatRate: {
      type: Number,
      default: 10, // Default 10% VAT
      min: 0,
      max: 100,
    },
    vatAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    totalAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    rowIndex: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'purchase_order_details',
  }
);

// Auto-increment detailID
PurchaseOrderDetailSchema.pre('save', async function (next) {
  if (this.isNew && !this.detailID) {
    try {
      await connectDB();
      const { Counter } = await import('./counter.model');
      const counter = await Counter.findOneAndUpdate(
        { modelName: 'PurchaseOrderDetail', fieldName: 'detailID' },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      this.detailID = counter.count;
    } catch (error) {
      console.error('Error generating detailID:', error);
      throw error;
    }
  }
  next();
});

// Auto-calculate subtotal, VAT, and total
PurchaseOrderDetailSchema.pre('save', function (next) {
  // Calculate subtotal (before VAT)
  this.subtotal = this.quantity * this.unitPrice;
  
  // Calculate VAT amount
  this.vatAmount = (this.subtotal * this.vatRate) / 100;
  
  // Calculate total (subtotal + VAT)
  this.totalAmount = this.subtotal + this.vatAmount;
  
  next();
});

// Indexes
PurchaseOrderDetailSchema.index({ purchaseOrderID: 1 });
PurchaseOrderDetailSchema.index({ productID: 1 });
PurchaseOrderDetailSchema.index({ productID: 1, variantSize: 1 });

// Force clear cached model to pick up schema changes
if (mongoose.models.PurchaseOrderDetail) {
  delete mongoose.models.PurchaseOrderDetail;
}

export const PurchaseOrderDetail = mongoose.model<IPurchaseOrderDetail>('PurchaseOrderDetail', PurchaseOrderDetailSchema);
