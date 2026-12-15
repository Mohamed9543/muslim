import { Schema, model, Document } from 'mongoose';

/**
 * Local cache/mirror of ayah data fetched from the external Quran API
 * (https://api.alquran.cloud/v1). Populated by scripts/import-quran.ts
 * for offline-first serving. Never write fabricated ayah text here.
 */
export interface IQuranCache extends Document {
  surah: number;
  ayah: number;
  surahName: string;
  surahNameEn: string;
  text: string; // Arabic (uthmani) text as returned by the API
  edition: string; // API edition identifier, e.g. "quran-uthmani"
  juz?: number;
  page?: number;
  numberInQuran?: number; // global ayah number per the API
  fetchedAt: Date;
}

const quranCacheSchema = new Schema<IQuranCache>({
  surah: { type: Number, required: true, min: 1, max: 114, index: true },
  ayah: { type: Number, required: true, min: 1 },
  surahName: { type: String, required: true },
  surahNameEn: { type: String, required: true },
  text: { type: String, required: true },
  edition: { type: String, required: true, default: 'quran-uthmani' },
  juz: { type: Number },
  page: { type: Number },
  numberInQuran: { type: Number },
  fetchedAt: { type: Date, default: Date.now },
});

quranCacheSchema.index({ surah: 1, ayah: 1, edition: 1 }, { unique: true });

export const QuranCache = model<IQuranCache>('QuranCache', quranCacheSchema);
