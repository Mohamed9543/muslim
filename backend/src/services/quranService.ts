import fetch from 'node-fetch';
import { LRUCache } from 'lru-cache';
import { env } from '../config/env';
import { QuranCache } from '../models/QuranCache';
import { AppError } from '../utils/AppError';

export interface AyahDTO {
  surah: number;
  ayah: number;
  surahName: string;
  surahNameEn: string;
  text: string;
  edition: string;
  juz?: number;
  page?: number;
  numberInQuran?: number;
}

export interface SurahMetaDTO {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface SurahDetailDTO extends SurahMetaDTO {
  ayahs: AyahDTO[];
}

/**
 * Abstraction over "where Quran content comes from" so the implementation
 * (remote API, local cache, future offline dataset) can be swapped without
 * touching controllers. NEVER hardcode ayah text anywhere in this codebase —
 * all text must flow through an implementation of this interface, sourced
 * from https://api.alquran.cloud/v1 (or a locally-imported mirror of it).
 */
export interface QuranProvider {
  getSurahList(): Promise<SurahMetaDTO[]>;
  getSurah(surahNumber: number, edition?: string): Promise<SurahDetailDTO>;
  getAyah(surahNumber: number, ayahNumber: number, edition?: string): Promise<AyahDTO>;
  search(query: string, edition?: string): Promise<AyahDTO[]>;
}

const DEFAULT_EDITION = 'quran-uthmani';

/**
 * `quran-uthmani` is not indexed by api.alquran.cloud's /search endpoint
 * (verified: identical queries 404 against `quran-uthmani` but succeed
 * against `quran-simple`) — use this edition for search specifically.
 */
const SEARCH_EDITION = 'quran-simple';

// In-memory LRU cache to avoid hammering the remote API / DB for hot data.
const memoryCache = new LRUCache<string, any>({
  max: 500,
  ttl: 1000 * 60 * 60, // 1 hour
});

function surahListCacheKey(): string {
  return 'surah-list';
}

function surahCacheKey(surah: number, edition: string): string {
  return `surah:${edition}:${surah}`;
}

function ayahCacheKey(surah: number, ayah: number, edition: string): string {
  return `ayah:${edition}:${surah}:${ayah}`;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.error(`[quranService] request failed (${res.status}): ${url}`);
    throw new AppError('تعذر تحميل النص القرآني حاليًا. حاول مرة أخرى لاحقًا', 502);
  }
  const json: any = await res.json();
  if (json?.code && json.code !== 200) {
    // eslint-disable-next-line no-console
    console.error(`[quranService] upstream error: ${json.status || json.code} for ${url}`);
    throw new AppError('تعذر تحميل النص القرآني حاليًا. حاول مرة أخرى لاحقًا', 502);
  }
  return json.data as T;
}

/**
 * Default implementation: fetches from api.alquran.cloud at request time,
 * caching results in-memory (LRU) and, when available, in the local
 * QuranCache Mongo collection populated by scripts/import-quran.ts.
 */
export class RemoteQuranProvider implements QuranProvider {
  async getSurahList(): Promise<SurahMetaDTO[]> {
    const cached = memoryCache.get(surahListCacheKey());
    if (cached) return cached;

    const data = await fetchJson<any[]>(`${env.quranApiUrl}/surah`);
    const list: SurahMetaDTO[] = data.map((s) => ({
      number: s.number,
      name: s.name,
      englishName: s.englishName,
      englishNameTranslation: s.englishNameTranslation,
      numberOfAyahs: s.numberOfAyahs,
      revelationType: s.revelationType,
    }));
    memoryCache.set(surahListCacheKey(), list);
    return list;
  }

  async getSurah(surahNumber: number, edition = DEFAULT_EDITION): Promise<SurahDetailDTO> {
    const key = surahCacheKey(surahNumber, edition);
    const cached = memoryCache.get(key);
    if (cached) return cached;

    // Try local cache collection first (offline-first).
    const cachedAyahs = await QuranCache.find({ surah: surahNumber, edition }).sort({ ayah: 1 }).lean();
    if (cachedAyahs.length > 0) {
      const surahMeta = await this.getSurahMetaFromList(surahNumber);
      const detail: SurahDetailDTO = {
        ...surahMeta,
        ayahs: cachedAyahs.map((a) => ({
          surah: a.surah,
          ayah: a.ayah,
          surahName: a.surahName,
          surahNameEn: a.surahNameEn,
          text: a.text,
          edition: a.edition,
          juz: a.juz,
          page: a.page,
          numberInQuran: a.numberInQuran,
        })),
      };
      memoryCache.set(key, detail);
      return detail;
    }

    const data = await fetchJson<any>(`${env.quranApiUrl}/surah/${surahNumber}/${edition}`);
    const detail: SurahDetailDTO = {
      number: data.number,
      name: data.name,
      englishName: data.englishName,
      englishNameTranslation: data.englishNameTranslation,
      numberOfAyahs: data.numberOfAyahs,
      revelationType: data.revelationType,
      ayahs: data.ayahs.map((a: any) => ({
        surah: data.number,
        ayah: a.numberInSurah,
        surahName: data.name,
        surahNameEn: data.englishName,
        text: a.text,
        edition,
        juz: a.juz,
        page: a.page,
        numberInQuran: a.number,
      })),
    };
    memoryCache.set(key, detail);
    return detail;
  }

  async getAyah(surahNumber: number, ayahNumber: number, edition = DEFAULT_EDITION): Promise<AyahDTO> {
    const key = ayahCacheKey(surahNumber, ayahNumber, edition);
    const cached = memoryCache.get(key);
    if (cached) return cached;

    const cachedDoc = await QuranCache.findOne({ surah: surahNumber, ayah: ayahNumber, edition }).lean();
    if (cachedDoc) {
      const dto: AyahDTO = {
        surah: cachedDoc.surah,
        ayah: cachedDoc.ayah,
        surahName: cachedDoc.surahName,
        surahNameEn: cachedDoc.surahNameEn,
        text: cachedDoc.text,
        edition: cachedDoc.edition,
        juz: cachedDoc.juz,
        page: cachedDoc.page,
        numberInQuran: cachedDoc.numberInQuran,
      };
      memoryCache.set(key, dto);
      return dto;
    }

    const data = await fetchJson<any>(`${env.quranApiUrl}/ayah/${surahNumber}:${ayahNumber}/${edition}`);
    const dto: AyahDTO = {
      surah: data.surah.number,
      ayah: data.numberInSurah,
      surahName: data.surah.name,
      surahNameEn: data.surah.englishName,
      text: data.text,
      edition,
      juz: data.juz,
      page: data.page,
      numberInQuran: data.number,
    };
    memoryCache.set(key, dto);
    return dto;
  }

  async search(query: string, edition = SEARCH_EDITION): Promise<AyahDTO[]> {
    if (!query || query.trim().length === 0) return [];
    const data = await fetchJson<any>(`${env.quranApiUrl}/search/${encodeURIComponent(query)}/all/${edition}`);
    const matches = data?.matches || [];
    return matches.map((m: any) => ({
      surah: m.surah.number,
      ayah: m.numberInSurah,
      surahName: m.surah.name,
      surahNameEn: m.surah.englishName,
      text: m.text,
      edition,
    }));
  }

  private async getSurahMetaFromList(surahNumber: number): Promise<SurahMetaDTO> {
    const list = await this.getSurahList();
    const meta = list.find((s) => s.number === surahNumber);
    if (!meta) {
      throw new AppError('رقم السورة غير صحيح', 404);
    }
    return meta;
  }
}

let providerInstance: QuranProvider = new RemoteQuranProvider();

export function getQuranProvider(): QuranProvider {
  return providerInstance;
}

/** Allows swapping the provider implementation (e.g. in tests or for a future offline dataset). */
export function setQuranProvider(provider: QuranProvider): void {
  providerInstance = provider;
}
