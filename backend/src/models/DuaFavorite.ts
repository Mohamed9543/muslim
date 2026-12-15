import { Schema, model, Document, Types } from 'mongoose';

export interface IDuaFavorite extends Document {
  userId: Types.ObjectId;
  duaId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const duaFavoriteSchema = new Schema<IDuaFavorite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    duaId: { type: Schema.Types.ObjectId, ref: 'Dua', required: true },
  },
  { timestamps: true }
);

duaFavoriteSchema.index({ userId: 1, duaId: 1 }, { unique: true });

export const DuaFavorite = model<IDuaFavorite>('DuaFavorite', duaFavoriteSchema);
