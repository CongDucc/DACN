import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { Counter } from './counter.model';

export interface IUser extends Document {
  userID: number;
  username: string;
  password: string;
  fullName: string;
  email?: string;
  roleID: number;
  mobilePhone?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    userID: {
      type: Number,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      sparse: true, // Allow null but unique if exists
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    roleID: {
      type: Number,
      required: true,
      enum: [1, 2, 3], // 1: Admin, 2: Warehouse Manager, 3: Warehouse Staff
      default: 3,
    },
    mobilePhone: {
      type: String,
      trim: true,
      match: /^[0-9]{10,11}$/,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

// Indexes
userSchema.index({ userID: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ roleID: 1 });
userSchema.index({ isActive: 1 });

// Pre-save hook: Auto-increment userID
userSchema.pre('save', async function (next) {
  if (this.isNew && !this.userID) {
    const counter = await Counter.findOneAndUpdate(
      { modelName: 'User', fieldName: 'userID' },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );
    this.userID = counter.count;
  }
  next();
});

// Pre-save hook: Hash password
userSchema.pre('save', async function (next) {
  // Only hash if password is modified
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method: Compare password
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    return false;
  }
};

// Avoid model recompilation error
delete mongoose.models.User;

const User = mongoose.model<IUser>('User', userSchema);

export default User;
