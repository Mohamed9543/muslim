import { Schema, model, Document, Types } from 'mongoose';

export interface IKhatmaProgress extends Document {
  khatmaId: Types.ObjectId;
  userId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  juzCompleted: number[];
  pagesRead: number;
  createdAt: Date;
  updatedAt: Date;
}

const khatmaProgressSchema = new Schema<IKhatmaProgress>(
  {
    khatmaId: { type: Schema.Types.ObjectId, ref: 'Khatma', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    juzCompleted: { type: [Number], default: [] },
    pagesRead: { type: Number, default: 0 },
  },
  { timestamps: true }
);

khatmaProgressSchema.index({ khatmaId: 1, date: 1 }, { unique: true });

export const KhatmaProgress = model<IKhatmaProgress>('KhatmaProgress', khatmaProgressSchema);
