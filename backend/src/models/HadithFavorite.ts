import { Schema, model, Document, Types } from 'mongoose';

export interface IHadithFavorite extends Document {
  userId: Types.ObjectId;
  hadithId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const hadithFavoriteSchema = new Schema<IHadithFavorite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    hadithId: { type: Schema.Types.ObjectId, ref: 'Hadith', required: true },
  },
  { timestamps: true }
);

hadithFavoriteSchema.index({ userId: 1, hadithId: 1 }, { unique: true });

export const HadithFavorite = model<IHadithFavorite>('HadithFavorite', hadithFavoriteSchema);
