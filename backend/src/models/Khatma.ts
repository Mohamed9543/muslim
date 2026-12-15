import { Schema, model, Document, Types } from 'mongoose';

export interface IKhatma extends Document {
  userId: Types.ObjectId;
  title: string;
  targetDays?: number;
  startDate: Date;
  targetEndDate?: Date;
  status: 'active' | 'paused' | 'completed' | 'abandoned';
  /** Printed Mushaf pages (2–604) read for this plan; merged from devices with $addToSet. */
  readPages: number[];
  pausedDays: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const khatmaSchema = new Schema<IKhatma>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    targetDays: { type: Number },
    startDate: { type: Date, default: Date.now },
    targetEndDate: { type: Date },
    status: { type: String, enum: ['active', 'paused', 'completed', 'abandoned'], default: 'active' },
    readPages: { type: [Number], default: [] },
    pausedDays: { type: Number, default: 0, min: 0 },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

khatmaSchema.index({ userId: 1, createdAt: -1 });

export const Khatma = model<IKhatma>('Khatma', khatmaSchema);
