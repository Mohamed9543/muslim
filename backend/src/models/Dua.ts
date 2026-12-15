import { Schema, model, Document } from 'mongoose';

/**
 * Duas (supplications). Prefer fewer, correctly-sourced entries over hitting
 * a count target. If wording accuracy is in doubt, source must be set to
 * "يتطلب تحقق" (needs verification) instead of guessing at exact Arabic wording.
 */
export interface IDua extends Document {
  arabicText: string;
  transliteration?: string;
  translation?: string;
  category: string; // e.g. "eating", "travel", "home", "morning", "evening"
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const duaSchema = new Schema<IDua>(
  {
    arabicText: { type: String, required: true },
    transliteration: { type: String },
    translation: { type: String },
    category: { type: String, required: true, index: true },
    source: { type: String, required: true },
  },
  { timestamps: true }
);

export const Dua = model<IDua>('Dua', duaSchema);
