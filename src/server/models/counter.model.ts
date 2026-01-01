import mongoose, { Schema, Document } from 'mongoose';

export interface ICounter extends Document {
  modelName: string;
  fieldName: string;
  count: number;
}

const CounterSchema = new Schema<ICounter>(
  {
    modelName: {
      type: String,
      required: true,
    },
    fieldName: {
      type: String,
      required: true,
    },
    count: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    collection: 'counters',
  }
);

// Compound unique index
CounterSchema.index({ modelName: 1, fieldName: 1 }, { unique: true });

export const Counter = mongoose.models.Counter || 
  mongoose.model<ICounter>('Counter', CounterSchema);
