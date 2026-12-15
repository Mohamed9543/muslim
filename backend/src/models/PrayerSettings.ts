import { Schema, model, Document, Types } from 'mongoose';

export interface IPrayerSettings extends Document {
  userId: Types.ObjectId;
  city: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  calcMethod: number; // aladhan API calculation method id
  madhab: 'shafi' | 'hanafi';
  notificationsEnabled: boolean;
  notifyBefore: number; // minutes before prayer
  mutedPrayers: string[]; // e.g. ["sunrise"]
  createdAt: Date;
  updatedAt: Date;
}

const prayerSettingsSchema = new Schema<IPrayerSettings>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    city: { type: String, required: true },
    country: { type: String },
    latitude: { type: Number },
    longitude: { type: Number },
    calcMethod: { type: Number, default: 4 }, // 4 = Umm al-Qura (default for many Arabic apps)
    madhab: { type: String, enum: ['shafi', 'hanafi'], default: 'shafi' },
    notificationsEnabled: { type: Boolean, default: true },
    notifyBefore: { type: Number, default: 10 },
    mutedPrayers: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const PrayerSettings = model<IPrayerSettings>('PrayerSettings', prayerSettingsSchema);
