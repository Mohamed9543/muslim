import { Schema, model, Document } from 'mongoose';

/**
 * Standard adhkar/tasbeeh phrases. Only widely-published, ubiquitously
 * identical wording should be seeded here (see scripts/seed.ts). If wording
 * accuracy is in doubt, source should be set to "يتطلب تحقق" (needs verification)
 * instead of guessing.
 */
export interface IDhikr extends Document {
  arabicText: string;
  transliteration?: string;
  translation?: string;
  category: string; // e.g. "morning", "evening", "after_prayer", "general"
  repeatCount?: number;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const dhikrSchema = new Schema<IDhikr>(
  {
    arabicText: { type: String, required: true },
    transliteration: { type: String },
    translation: { type: String },
    category: { type: String, required: true, index: true },
    repeatCount: { type: Number, default: 1 },
    source: { type: String, required: true },
  },
  { timestamps: true }
);

export const Dhikr = model<IDhikr>('Dhikr', dhikrSchema);
