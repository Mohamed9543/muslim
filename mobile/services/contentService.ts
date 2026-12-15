import hisnData from "@/data/hisn-muslim.json";
import nawawiData from "@/data/nawawi40.json";
import qudsiData from "@/data/qudsi40.json";
import { dailyIndex } from "@/utils/date";

/**
 * Bundled, offline religious content. Nothing here is written by hand:
 *
 * - Adhkar & duas: «حصن المسلم» by Sa'id ibn Wahf al-Qahtani, text as
 *   published by hisnmuslim.com's public API (fetched 2026-12-14, see
 *   scripts in docs). Each item keeps the book's own number so it can be
 *   checked against any printed copy. The author permits free distribution;
 *   confirm terms before any commercial release (docs/FEATURE_STATUS.md).
 * - Hadith: the Forty Nawawi and the forty Qudsi hadith from
 *   fawazahmed0/hadith-api (Unlicense). The narration line and the
 *   collection that reports it are part of each text as the book gives it.
 */

export interface HisnItem {
  id: number; // number in Hisn al-Muslim
  text: string;
  repeat: number;
}

export interface HisnChapter {
  id: number;
  title: string;
  items: HisnItem[];
}

export const HISN_SOURCE = hisnData.source;
export const HISN_CHAPTERS: HisnChapter[] = hisnData.chapters;
const chapterById = new Map(HISN_CHAPTERS.map((c) => [c.id, c]));

export function getChapter(id: number): HisnChapter | undefined {
  return chapterById.get(id);
}

export function hisnReference(item: HisnItem): string {
  return `حصن المسلم، رقم ${item.id}`;
}

export interface ContentCategory {
  id: string;
  title: string;
  description: string;
  chapters: number[];
}

/** Adhkar categories → Hisn al-Muslim chapters. */
export const ADHKAR_CATEGORIES: ContentCategory[] = [
  { id: "morning-evening", title: "أذكار الصباح والمساء", description: "تُقال بعد الفجر وبعد العصر", chapters: [27] },
  { id: "after-prayer", title: "أذكار بعد الصلاة", description: "بعد السلام من الصلاة المفروضة", chapters: [25] },
  { id: "sleep", title: "أذكار النوم", description: "عند النوم وإذا تقلّب ليلًا", chapters: [28, 29, 30] },
  { id: "waking", title: "أذكار الاستيقاظ", description: "عند الاستيقاظ من النوم", chapters: [1] },
  { id: "tasbeeh", title: "التسبيح والتحميد والتهليل", description: "فضل الذكر وكيف كان النبي ﷺ يسبّح", chapters: [130, 131] },
  { id: "istighfar", title: "الاستغفار والتوبة", description: "من الكتاب والسنة", chapters: [129, 44] },
  { id: "general", title: "أذكار عامة", description: "المجلس وكفارته والصلاة على النبي ﷺ", chapters: [84, 85, 107, 132] },
];

/** Dua categories → Hisn al-Muslim chapters. */
export const DUA_CATEGORIES: ContentCategory[] = [
  { id: "morning-evening", title: "أدعية الصباح والمساء", description: "من أذكار الصباح والمساء", chapters: [27] },
  { id: "travel", title: "أدعية السفر", description: "الركوب والسفر والرجوع", chapters: [95, 96, 97, 99, 100, 101, 102, 103, 104, 105] },
  { id: "food", title: "أدعية الطعام", description: "قبل الطعام وبعده والإفطار", chapters: [69, 70, 71, 73, 68, 74, 76] },
  { id: "sleep", title: "أدعية النوم", description: "عند النوم والفزع والرؤيا", chapters: [28, 29, 30, 31] },
  { id: "mosque", title: "أدعية المسجد", description: "الذهاب إليه والدخول والخروج والأذان", chapters: [12, 13, 14, 15] },
  { id: "distress", title: "أدعية الكرب والهم", description: "الهم والحزن والكرب والمصيبة", chapters: [34, 35, 43, 46, 53, 36, 37, 39, 41, 106] },
  { id: "prayer", title: "أدعية الصلاة", description: "الاستفتاح والركوع والسجود والتشهد والاستخارة", chapters: [16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 32, 33] },
  { id: "home", title: "أدعية المنزل واللباس", description: "الخروج والدخول والوضوء واللباس", chapters: [10, 11, 8, 9, 6, 7, 2, 3, 4, 5] },
  { id: "illness", title: "أدعية المرض والعزاء", description: "عيادة المريض والميت والتعزية", chapters: [49, 50, 51, 124, 52, 54, 55, 56, 57, 58, 59, 60] },
  { id: "weather", title: "أدعية المطر والريح", description: "الريح والرعد والمطر والهلال", chapters: [61, 62, 63, 64, 65, 66, 67] },
  { id: "general", title: "أدعية عامة", description: "أدعية متفرقة من حصن المسلم", chapters: [77, 82, 83, 86, 87, 89, 90, 91, 92, 93, 94, 98, 108, 113, 114, 122, 123, 125, 126, 128] },
];

export function getCategory(kind: "adhkar" | "duas", id: string): ContentCategory | undefined {
  return (kind === "adhkar" ? ADHKAR_CATEGORIES : DUA_CATEGORIES).find((c) => c.id === id);
}

export function categoryChapters(category: ContentCategory): HisnChapter[] {
  return category.chapters.map((id) => chapterById.get(id)).filter((c): c is HisnChapter => !!c);
}

export function categoryItems(category: ContentCategory): Array<HisnItem & { chapterTitle: string }> {
  return categoryChapters(category).flatMap((c) => c.items.map((i) => ({ ...i, chapterTitle: c.title })));
}

const allItems = new Map<number, HisnItem & { chapterTitle: string }>();
for (const c of HISN_CHAPTERS) for (const i of c.items) allItems.set(i.id, { ...i, chapterTitle: c.title });

export function getHisnItem(id: number) {
  return allItems.get(id);
}

/** Strips harakat/tatweel and unifies letter forms for search. */
export function normalizeForSearch(s: string): string {
  return s
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase();
}

export function searchHisn(query: string, limit = 50) {
  const q = normalizeForSearch(query.trim());
  if (q.length < 2) return [];
  const out: Array<HisnItem & { chapterTitle: string }> = [];
  for (const item of allItems.values()) {
    if (normalizeForSearch(item.text).includes(q) || normalizeForSearch(item.chapterTitle).includes(q)) {
      out.push(item);
      if (out.length >= limit) break;
    }
  }
  return out;
}

/* ---------------- Daily picks (same for everyone on a given day) ---------------- */

const DAILY_DHIKR_POOL = [130, 131, 129, 85].flatMap((id) => chapterById.get(id)?.items ?? []);

export function dhikrOfTheDay(date = new Date()) {
  const item = DAILY_DHIKR_POOL[dailyIndex(DAILY_DHIKR_POOL.length, date, 1)];
  return item ? { ...item, reference: hisnReference(item) } : null;
}

export interface LocalHadith {
  n: number;
  text: string;
}

export const NAWAWI = nawawiData as { book: string; source: string; hadiths: LocalHadith[] };
export const QUDSI = qudsiData as { book: string; source: string; hadiths: LocalHadith[] };

export function hadithOfTheDay(date = new Date()) {
  const h = NAWAWI.hadiths[dailyIndex(NAWAWI.hadiths.length, date, 2)];
  return { ...h, book: NAWAWI.book, reference: `${NAWAWI.book}، الحديث ${h.n}` };
}

export const contentService = {
  HISN_CHAPTERS,
  ADHKAR_CATEGORIES,
  DUA_CATEGORIES,
  getCategory,
  categoryItems,
  categoryChapters,
  getChapter,
  getHisnItem,
  searchHisn,
  dhikrOfTheDay,
  hadithOfTheDay,
};

export default contentService;
