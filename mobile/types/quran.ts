export interface Surah {
  number: number; // 1-114
  name: string; // Arabic name, e.g. "الفاتحة"
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: "Meccan" | "Medinan";
}

export interface Ayah {
  number: number; // global ayah number across the whole Quran
  numberInSurah: number;
  text: string; // fetched at runtime only — never hardcoded
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  juz?: number;
  page?: number;
  ruku?: number;
  hizbQuarter?: number;
  sajda?: boolean;
}

export interface SurahDetail extends Surah {
  ayahs: Ayah[];
}

export interface QuranSearchResult {
  count: number;
  matches: Array<{
    number: number;
    text: string;
    surah: { number: number; name: string; englishName: string };
    numberInSurah: number;
  }>;
}

export interface LastReadPosition {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  page?: number;
  updatedAt: string; // ISO date
}

export interface Bookmark {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  note?: string;
  createdAt: string;
}
