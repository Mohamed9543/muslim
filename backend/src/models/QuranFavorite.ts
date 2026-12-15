import { Schema, model, Document, Types } from 'mongoose';

export interface IQuranFavorite extends Document {
  userId: Types.ObjectId;
  surah: number;
  ayah: number;
  createdAt: Date;
  updatedAt: Date;
}

const quranFavoriteSchema = new Schema<IQuranFavorite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    surah: { type: Number, required: true, min: 1, max: 114 },
    ayah: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }
);

quranFavoriteSchema.index({ userId: 1, surah: 1, ayah: 1 }, { unique: true });

export const QuranFavorite = model<IQuranFavorite>('QuranFavorite', quranFavoriteSchema);
