import mongoose, { Schema, Document } from 'mongoose';

export interface ISupplier extends Document {
  supplierID: number;
  supplierCode: string; // Mã NCC
  supplierName: string;
  address: string;
  supplierMobilePhone: string;
  email?: string;
  contactPerson?: string; // Người liên hệ
  taxInfo: string;
  bankAccount?: string; // Số tài khoản
  bankName?: string; // Tên ngân hàng
  notes?: string; // Ghi chú
  totalDebt: number; // Tổng công nợ (VND)
  isActive: boolean; // Đang hoạt động
  createdAt: Date;
  updatedAt: Date;
}

const SupplierSchema = new Schema<ISupplier>(
  {
    supplierID: {
      type: Number,
      unique: true,
    },
    supplierCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    supplierName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    supplierMobilePhone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    contactPerson: {
      type: String,
      trim: true,
    },
    taxInfo: {
      type: String,
      required: true,
      trim: true,
    },
    bankAccount: {
      type: String,
      trim: true,
    },
    bankName: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    totalDebt: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'suppliers',
  }
);

// Auto-increment supplierID and generate supplierCode
SupplierSchema.pre('save', async function (next) {
  if (this.isNew) {
    // Get the last supplier ID
    const lastSupplier = await mongoose
      .model('Supplier')
      .findOne({}, {}, { sort: { supplierID: -1 } });
    
    this.supplierID = lastSupplier ? lastSupplier.supplierID + 1 : 1;
    
    // Auto-generate supplierCode only if not provided
    if (!this.supplierCode || this.supplierCode.trim().length === 0) {
      this.supplierCode = `NCC${String(this.supplierID).padStart(3, '0')}`;
    }
  }
  next();
});

// Indexes
SupplierSchema.index({ supplierName: 'text' });
SupplierSchema.index({ supplierMobilePhone: 1 });

export const Supplier = mongoose.models.Supplier || mongoose.model<ISupplier>('Supplier', SupplierSchema);
