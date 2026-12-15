import { Schema, model, Document } from 'mongoose';

export interface IMosque extends Document {
  name: string;
  address?: string;
  city?: string;
  country?: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
  updatedAt: Date;
}

const mosqueSchema = new Schema<IMosque>(
  {
    name: { type: String, required: true },
    address: { type: String },
    city: { type: String },
    country: { type: String },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { timestamps: true }
);

mosqueSchema.index({ latitude: 1, longitude: 1 });

export const Mosque = model<IMosque>('Mosque', mosqueSchema);
