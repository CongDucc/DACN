import mongoose, { Schema, Document } from 'mongoose';

export type InventoryCheckStatus = 'pending' | 'approved' | 'rejected';

export interface IInventoryCheck extends Document {
  checkId: number;
  checkDate: Date;
  status: InventoryCheckStatus;
  createdByUserID: number;
  approvedByUserID?: number;
  approvedDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryCheckSchema = new Schema<IInventoryCheck>(
  {
    checkId: {
      type: Number,
      required: true,
      unique: true,
    },
    checkDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      required: true,
    },
    createdByUserID: {
      type: Number,
      required: true,
    },
    approvedByUserID: {
      type: Number,
    },
    approvedDate: {
      type: Date,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: 'inventory_checks',
  }
);

export const InventoryCheck = mongoose.models.InventoryCheck || 
  mongoose.model<IInventoryCheck>('InventoryCheck', InventoryCheckSchema);
