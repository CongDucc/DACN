import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryTransaction extends Document {
  transaction_id: number;
  variant_id: number;
  product_id: number;
  size: string;
  type: 'PURCHASE_IN' | 'SALE_OUT' | 'ADJUSTMENT' | 'RETURN_IN' | 'DAMAGE_OUT' | 'CHECK_ADJUST';
  quantity_change: number; // Positive for increase, negative for decrease
  quantity_before: number;
  quantity_after: number;
  reference_type?: 'PURCHASE_ORDER' | 'SALES_ORDER' | 'INVENTORY_CHECK' | 'MANUAL';
  reference_id?: number;
  reference_code?: string;
  notes?: string;
  created_by?: number;
  createdAt: Date;
}

const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    transaction_id: {
      type: Number,
      unique: true,
    },
    variant_id: {
      type: Number,
      required: true,
      ref: 'ProductVariant',
    },
    product_id: {
      type: Number,
      required: true,
      ref: 'Product',
    },
    size: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['PURCHASE_IN', 'SALE_OUT', 'ADJUSTMENT', 'RETURN_IN', 'DAMAGE_OUT', 'CHECK_ADJUST'],
    },
    quantity_change: {
      type: Number,
      required: true,
    },
    quantity_before: {
      type: Number,
      required: true,
    },
    quantity_after: {
      type: Number,
      required: true,
    },
    reference_type: {
      type: String,
      enum: ['PURCHASE_ORDER', 'SALES_ORDER', 'INVENTORY_CHECK', 'MANUAL'],
    },
    reference_id: {
      type: Number,
    },
    reference_code: {
      type: String,
    },
    notes: {
      type: String,
    },
    created_by: {
      type: Number,
      ref: 'User',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'inventory_transactions',
  }
);

// Auto-increment transaction_id
InventoryTransactionSchema.pre('save', async function (next) {
  if (this.isNew) {
    const lastTransaction = await mongoose
      .model('InventoryTransaction')
      .findOne({}, {}, { sort: { transaction_id: -1 } });
    this.transaction_id = lastTransaction ? lastTransaction.transaction_id + 1 : 1;
  }
  next();
});

// Indexes for efficient queries
InventoryTransactionSchema.index({ variant_id: 1, createdAt: -1 });
InventoryTransactionSchema.index({ product_id: 1, createdAt: -1 });
InventoryTransactionSchema.index({ reference_type: 1, reference_id: 1 });
InventoryTransactionSchema.index({ type: 1, createdAt: -1 });

export const InventoryTransaction = mongoose.models.InventoryTransaction || 
  mongoose.model<IInventoryTransaction>('InventoryTransaction', InventoryTransactionSchema);
