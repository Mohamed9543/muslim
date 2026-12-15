import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Surah, SurahDetail, QuranSearchResult } from "@/types/quran";

/**
 * All Quran TEXT is fetched at runtime from a real API — never hardcoded in
 * this repo. This module talks to https://api.alquran.cloud/v1 (no key
 * needed) and caches responses in AsyncStorage so the app works offline
 * after the first successful fetch. The provider is swappable: anything
 * implementing `QuranProvider` can replace `AlQuranCloudProvider` below
 * without touching call sites (per product spec section 65).
 */

const CACHE_PREFIX = "noor_quran_cache_";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days — Quran text never changes

export interface QuranProvider {
  getSurahList(): Promise<Surah[]>;
  getSurahDetail(surahNumber: number, edition?: string): Promise<SurahDetail>;
  searchQuran(keyword: string, edition?: string): Promise<QuranSearchResult>;
  getSurahStartPage(surahNumber: number): Promise<number>;
}

interface CacheEnvelope<T> {
  cachedAt: number;
  data: T;
}

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed: CacheEnvelope<T> = JSON.parse(raw);
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

async function writeCache<T>(key: string, data: T): Promise<void> {
  try {
    const envelope: CacheEnvelope<T> = { cachedAt: Date.now(), data };
    await AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(envelope));
  } catch {
    // Best-effort cache; ignore write failures (e.g. storage full).
  }
}

const alQuranCloud = axios.create({
  baseURL: "https://api.alquran.cloud/v1",
  timeout: 15000,
});

/** Default edition for reading: Uthmani script, no diacritic stripping. */
const DEFAULT_EDITION = "quran-uthmani";

/**
 * `quran-uthmani` is not indexed by api.alquran.cloud's /search endpoint
 * (verified: identical queries 404 against `quran-uthmani` but succeed
 * against `quran-simple`) — use this edition for search specifically.
 */
const SEARCH_EDITION = "quran-simple";

class AlQuranCloudProvider implements QuranProvider {
  async getSurahList(): Promise<Surah[]> {
    const cacheKey = "surah-list";
    try {
      const { data } = await alQuranCloud.get("/surah");
      const surahs: Surah[] = data.data.map((s: any) => ({
        number: s.number,
        name: s.name,
        englishName: s.englishName,
        englishNameTranslation: s.englishNameTranslation,
        numberOfAyahs: s.numberOfAyahs,
        revelationType: s.revelationType,
      }));
      await writeCache(cacheKey, surahs);
      return surahs;
    } catch (error) {
      const cached = await readCache<Surah[]>(cacheKey);
      if (cached) return cached;
      throw error;
    }
  }

  async getSurahDetail(surahNumber: number, edition: string = DEFAULT_EDITION): Promise<SurahDetail> {
    const cacheKey = `surah-${surahNumber}-${edition}`;
    try {
      const { data } = await alQuranCloud.get(`/surah/${surahNumber}/${edition}`);
      const s = data.data;
      const detail: SurahDetail = {
        number: s.number,
        name: s.name,
        englishName: s.englishName,
        englishNameTranslation: s.englishNameTranslation,
        numberOfAyahs: s.numberOfAyahs,
        revelationType: s.revelationType,
        ayahs: s.ayahs.map((a: any) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          surah: { number: s.number, name: s.name, englishName: s.englishName },
          juz: a.juz,
          page: a.page,
          ruku: a.ruku,
          hizbQuarter: a.hizbQuarter,
          sajda: Boolean(a.sajda),
        })),
      };
      await writeCache(cacheKey, detail);
      return detail;
    } catch (error) {
      const cached = await readCache<SurahDetail>(cacheKey);
      if (cached) return cached;
      throw error;
    }
  }

  /**
   * The standard 604-page Hafs Madani Mushaf page number where a surah
   * starts, per api.alquran.cloud's own `page` metadata. Verified by direct
   * visual inspection to also match the Qaloon Tunisian scan used in
   * app/quran/qaloon.tsx at multiple checkpoints across the whole book
   * (pages 50/208/440/562) — see services/qaloonMushafService.ts. Not
   * guaranteed exact for every single surah (page 1/2 combine Al-Fatiha with
   * the start of Al-Baqara in that specific print, unlike the pure Hafs
   * convention), but reliable enough to navigate to the right neighborhood.
   */
  async getSurahStartPage(surahNumber: number): Promise<number> {
    const cacheKey = `surah-start-page-${surahNumber}`;
    try {
      const { data } = await alQuranCloud.get(`/ayah/${surahNumber}:1/${DEFAULT_EDITION}`);
      const page: number = data.data.page;
      await writeCache(cacheKey, page);
      return page;
    } catch (error) {
      const cached = await readCache<number>(cacheKey);
      if (cached) return cached;
      throw error;
    }
  }

  async searchQuran(keyword: string, edition: string = SEARCH_EDITION): Promise<QuranSearchResult> {
    // api.alquran.cloud search endpoint: /search/{keyword}/{surah|all}/{edition}
    const { data } = await alQuranCloud.get(`/search/${encodeURIComponent(keyword)}/all/${edition}`);
    return {
      count: data.data.count,
      matches: data.data.matches.map((m: any) => ({
        number: m.number,
        text: m.text,
        surah: { number: m.surah.number, name: m.surah.name, englishName: m.surah.englishName },
        numberInSurah: m.numberInSurah,
      })),
    };
  }
}

/** The active provider — swap this line to change data source app-wide. */
export const quranProvider: QuranProvider = new AlQuranCloudProvider();

export const quranService = {
  getSurahList: () => quranProvider.getSurahList(),
  getSurahDetail: (surahNumber: number, edition?: string) => quranProvider.getSurahDetail(surahNumber, edition),
  searchQuran: (keyword: string, edition?: string) => quranProvider.searchQuran(keyword, edition),
  getSurahStartPage: (surahNumber: number) => quranProvider.getSurahStartPage(surahNumber),
};

export default quranService;
