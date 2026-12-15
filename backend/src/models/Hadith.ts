import { Schema, model, Document } from 'mongoose';

/**
 * IMPORTANT (religious-content rule): arabicText must NEVER be filled from
 * model memory/training data. Only insert text obtained from a verified,
 * licensed source (e.g. sunnah.com API or a vetted dataset) via
 * scripts/import-hadith.ts. scripts/seed-hadith.ts seeds only a very small
 * set of entries explicitly marked as placeholders.
 */
export interface IHadith extends Document {
  arabicText: string;
  category: string;
  source: string; // book name, e.g. "صحيح البخاري" or "PLACEHOLDER - requires verified import"
  hadithNumber?: string;
  grade: string | null; // e.g. "صحيح" | "حسن" | null if unverified
  narrator?: string;
  createdAt: Date;
  updatedAt: Date;
}

const hadithSchema = new Schema<IHadith>(
  {
    arabicText: { type: String, required: true },
    category: { type: String, required: true, index: true },
    source: { type: String, required: true },
    hadithNumber: { type: String },
    grade: { type: String, default: null },
    narrator: { type: String },
  },
  { timestamps: true }
);

hadithSchema.index({ arabicText: 'text', narrator: 'text' });

export const Hadith = model<IHadith>('Hadith', hadithSchema);
