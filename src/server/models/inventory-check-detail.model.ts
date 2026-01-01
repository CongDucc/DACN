import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryCheckDetail extends Document {
  checkDetailId: number;
  checkId: number;
  productId: number;
  variantSize?: string;
  systemQuantity: number; // Tồn cuối kỳ theo hệ thống
  actualQuantity: number; // Tồn thực tế kiểm đếm
  difference: number; // Chênh lệch = actualQuantity - systemQuantity
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryCheckDetailSchema = new Schema<IInventoryCheckDetail>(
  {
    checkDetailId: {
      type: Number,
      required: true,
      unique: true,
    },
    checkId: {
      type: Number,
      required: true,
      ref: 'InventoryCheck',
    },
    productId: {
      type: Number,
      required: true,
    },
    variantSize: {
      type: String,
    },
    systemQuantity: {
      type: Number,
      required: true,
      default: 0,
    },
    actualQuantity: {
      type: Number,
      required: true,
      default: 0,
    },
    difference: {
      type: Number,
      required: true,
      default: 0,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: 'inventory_check_details',
  }
);

// Index for faster queries
InventoryCheckDetailSchema.index({ checkId: 1 });
InventoryCheckDetailSchema.index({ productId: 1 });

export const InventoryCheckDetail = mongoose.models.InventoryCheckDetail || 
  mongoose.model<IInventoryCheckDetail>('InventoryCheckDetail', InventoryCheckDetailSchema);
