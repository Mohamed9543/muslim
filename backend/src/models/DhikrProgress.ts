import { Schema, model, Document, Types } from 'mongoose';

export interface IDhikrProgress extends Document {
  userId: Types.ObjectId;
  dhikrId: Types.ObjectId;
  date: string; // YYYY-MM-DD, so progress can be tracked per day
  count: number;
  targetCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const dhikrProgressSchema = new Schema<IDhikrProgress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dhikrId: { type: Schema.Types.ObjectId, ref: 'Dhikr', required: true },
    date: { type: String, required: true },
    count: { type: Number, default: 0, min: 0 },
    targetCount: { type: Number, default: 33 },
  },
  { timestamps: true }
);

dhikrProgressSchema.index({ userId: 1, dhikrId: 1, date: 1 }, { unique: true });

export const DhikrProgress = model<IDhikrProgress>('DhikrProgress', dhikrProgressSchema);
