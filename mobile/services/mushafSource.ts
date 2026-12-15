import { MUSHAF_PAGE_URL_TEMPLATE } from "@/config/env";
import { HIZB, JUZ, PAGE_STARTS, SURAHS, SurahIndexEntry } from "@/data/quranIndex";

/**
 * The Tunisian Qaloun Mushaf (مصحف قالون — الطبعة التونسية، برواية قالون عن نافع المدني).
 *
 * The page images are scans of a real printed edition. Nothing here
 * generates, re-typesets or reconstructs Quran text. Edition facts were
 * checked directly against the scan (docs/PROJECT_AUDIT.md §2):
 *   - printed page numbering runs 2…604; there is no separate page 1
 *     (Al-Fatiha shares page 2 with the opening of Al-Baqara);
 *   - pages 3…604 follow the standard 604-page layout, so the surah / juz /
 *     hizb index in data/quranIndex.ts applies unchanged.
 */
export const MUSHAF_EDITION = {
  id: "qaloon-tunisian",
  title: "مصحف قالون",
  subtitle: "الطبعة التونسية — برواية قالون عن نافع المدني",
  riwaya: "قالون عن نافع المدني",
  firstPage: 2,
  lastPage: 604,
} as const;

export const MUSHAF_FIRST_PAGE = MUSHAF_EDITION.firstPage;
export const MUSHAF_LAST_PAGE = MUSHAF_EDITION.lastPage;
export const MUSHAF_PAGE_COUNT = MUSHAF_LAST_PAGE - MUSHAF_FIRST_PAGE + 1;
/** Standard page count used for khatma maths (the edition's last page number). */
export const STANDARD_PAGE_COUNT = 604;

export function clampMushafPage(page: number): number {
  if (!Number.isFinite(page)) return MUSHAF_FIRST_PAGE;
  return Math.min(MUSHAF_LAST_PAGE, Math.max(MUSHAF_FIRST_PAGE, Math.round(page)));
}

/** Image URL for a printed page, from the configured source template. */
export function getMushafPageUrl(page: number): string {
  return MUSHAF_PAGE_URL_TEMPLATE.replace("{page}", String(clampMushafPage(page)));
}

/** Standard-layout page (1..604) on which an ayah sits. */
export function standardPageForAyah(surah: number, ayah: number): number {
  let lo = 0;
  let hi = PAGE_STARTS.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const [s, a] = PAGE_STARTS[mid];
    if (s < surah || (s === surah && a <= ayah)) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans + 1;
}

/** Printed Qaloun page for an ayah (page 1 folds into page 2 in this edition). */
export function mushafPageForAyah(surah: number, ayah: number): number {
  return clampMushafPage(standardPageForAyah(surah, ayah));
}

export function mushafPageForSurah(surah: number): number {
  const entry = SURAHS[surah - 1];
  return clampMushafPage(entry ? entry.startPage : MUSHAF_FIRST_PAGE);
}

export function mushafPageForJuz(juz: number): number {
  const entry = JUZ[juz - 1];
  return clampMushafPage(entry ? entry.startPage : MUSHAF_FIRST_PAGE);
}

export function mushafPageForHizb(hizb: number): number {
  const entry = HIZB[hizb - 1];
  return clampMushafPage(entry ? entry.startPage : MUSHAF_FIRST_PAGE);
}

function lastStartingAtOrBefore<T extends { startPage: number }>(list: T[], page: number): T {
  let found = list[0];
  for (const item of list) {
    if (item.startPage <= page) found = item;
    else break;
  }
  return found;
}

export interface PageInfo {
  page: number;
  /** Surahs that appear on this page (first is the one the page opens in). */
  surahs: SurahIndexEntry[];
  juz: number;
  hizb: number;
}

/** Which surah(s), juz and hizb a printed page belongs to. */
export function getPageInfo(printedPage: number): PageInfo {
  const page = clampMushafPage(printedPage);
  // Page 2 of this edition also carries Al-Fatiha (standard page 1).
  const standardPages = page === MUSHAF_FIRST_PAGE ? [1, 2] : [page];
  const surahNumbers = new Set<number>();
  for (const p of standardPages) {
    const [openingSurah] = PAGE_STARTS[p - 1];
    surahNumbers.add(openingSurah);
    const nextStart = PAGE_STARTS[p]; // first ayah of the following page
    const lastSurahOnPage = nextStart ? (nextStart[1] === 1 ? nextStart[0] - 1 : nextStart[0]) : 114;
    for (let s = openingSurah; s <= lastSurahOnPage; s++) surahNumbers.add(s);
  }
  const surahs = [...surahNumbers].sort((a, b) => a - b).map((n) => SURAHS[n - 1]);
  const juz = lastStartingAtOrBefore(JUZ, standardPages[standardPages.length - 1]).number;
  const hizb = lastStartingAtOrBefore(HIZB, standardPages[standardPages.length - 1]).number;
  return { page, surahs, juz, hizb };
}

/** Strips tashkeel/tatweel and unifies alef/yaa/taa-marbuta variants, for name search only. */
export function normalizeArabic(input: string): string {
  return input
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/^ال/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Surah search by Arabic name (diacritic-insensitive), English name or number. */
export function searchSurahs(query: string): SurahIndexEntry[] {
  const q = query.trim();
  if (!q) return SURAHS;
  const asNumber = parseInt(q.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))), 10);
  if (!Number.isNaN(asNumber) && /^[\d٠-٩]+$/.test(q)) {
    return SURAHS.filter((s) => String(s.number).startsWith(String(asNumber)));
  }
  const nq = normalizeArabic(q);
  const lq = q.toLowerCase();
  return SURAHS.filter(
    (s) => normalizeArabic(s.shortName).includes(nq) || s.englishName.toLowerCase().includes(lq) || s.englishNameTranslation.toLowerCase().includes(lq)
  );
}

export const mushafSource = {
  MUSHAF_EDITION,
  getMushafPageUrl,
  getPageInfo,
  mushafPageForAyah,
  mushafPageForSurah,
  mushafPageForJuz,
  mushafPageForHizb,
  searchSurahs,
};

export default mushafSource;
