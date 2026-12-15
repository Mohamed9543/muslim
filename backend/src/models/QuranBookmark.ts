import { Schema, model, Document, Types } from 'mongoose';

export interface IQuranBookmark extends Document {
  userId: Types.ObjectId;
  surah: number;
  ayah: number;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const quranBookmarkSchema = new Schema<IQuranBookmark>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    surah: { type: Number, required: true, min: 1, max: 114 },
    ayah: { type: Number, required: true, min: 1 },
    note: { type: String, maxlength: 1000 },
  },
  { timestamps: true }
);

quranBookmarkSchema.index({ userId: 1, surah: 1, ayah: 1 }, { unique: true });

export const QuranBookmark = model<IQuranBookmark>('QuranBookmark', quranBookmarkSchema);
