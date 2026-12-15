import { Schema, model, Document, Types } from 'mongoose';

export interface IReadingProgress extends Document {
  userId: Types.ObjectId;
  surah: number;
  ayah: number;
  page?: number;
  juz?: number;
  updatedAt: Date;
  createdAt: Date;
}

const readingProgressSchema = new Schema<IReadingProgress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    surah: { type: Number, required: true, min: 1, max: 114 },
    ayah: { type: Number, required: true, min: 1 },
    page: { type: Number },
    juz: { type: Number },
  },
  { timestamps: true }
);

export const ReadingProgress = model<IReadingProgress>('ReadingProgress', readingProgressSchema);
