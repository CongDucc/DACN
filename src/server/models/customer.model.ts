import mongoose, { Schema, Document } from 'mongoose';
import { Counter } from './counter.model';

export interface ICustomer extends Document {
  customerID: number;
  customerName: string;
  address?: string;
  phone?: string;
  email?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    customerID: {
      type: Number,
      unique: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
  },
  {
    timestamps: true,
    collection: 'customers',
  }
);

// Indexes
CustomerSchema.index({ customerID: 1 }, { unique: true });
CustomerSchema.index({ customerName: 1 });
CustomerSchema.index({ phone: 1 });

// Auto-increment customerID
CustomerSchema.pre('save', async function (next) {
  if (this.isNew && !this.customerID) {
    const counter = await Counter.findOneAndUpdate(
      { modelName: 'Customer', fieldName: 'customerID' },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );
    this.customerID = counter.count;
  }
  next();
});

const Customer = mongoose.models.Customer || 
  mongoose.model<ICustomer>('Customer', CustomerSchema);

export default Customer;
