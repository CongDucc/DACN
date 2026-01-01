import mongoose, { Schema, Document } from 'mongoose';

export interface IRole extends Document {
  roleID: number;
  roleName: string;
  description?: string;
  permissions: string[]; // Array of permission codes
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    roleID: {
      type: Number,
      required: true,
      unique: true,
    },
    roleName: {
      type: String,
      required: true,
      unique: true,
      enum: ['Admin', 'Warehouse Manager', 'Warehouse Staff'],
    },
    description: {
      type: String,
    },
    permissions: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'roles',
  }
);

// Indexes
roleSchema.index({ roleID: 1 }, { unique: true });
roleSchema.index({ roleName: 1 }, { unique: true });

// Avoid model recompilation error
delete mongoose.models.Role;

const Role = mongoose.model<IRole>('Role', roleSchema);

export default Role;
