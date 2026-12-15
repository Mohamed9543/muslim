import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import collectionsData from "@/data/hadith-collections.json";
import { NAWAWI, QUDSI, normalizeForSearch } from "@/services/contentService";

/**
 * Hadith library backed by fawazahmed0/hadith-api (Unlicense, served from
 * jsDelivr). The Forty Nawawi and the forty Qudsi hadith are bundled for
 * offline use; the nine collections' books are fetched per section and
 * cached on the device. Gradings are shown only when the dataset carries
 * them, with the grader's name — nothing is inferred. Bukhari and Muslim
 * carry no per-hadith grade in the dataset, so none is displayed.
 */

export const HADITH_SOURCE_NOTE = "المصدر: مجموعة hadith-api المفتوحة (fawazahmed0، رخصة Unlicense). الأرقام وفق ترقيم المجموعة، والأحكام منقولة كما هي مع اسم المحدّث.";

const CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";
const CACHE_PREFIX = "noor_hadith_v2_";

export interface HadithSection {
  n: number;
  title: string; // English title from the dataset
  first: number;
  last: number;
}

export interface HadithCollection {
  key: string;
  name: string;
  edition: string;
  sections: HadithSection[];
  total: number;
}

export interface HadithGrade {
  grader: string;
  grade: string;
}

export interface HadithEntry {
  collection: string; // key
  number: number;
  text: string;
  grades: HadithGrade[];
  book?: number; // reference.book
  inBook?: number; // reference.hadith
}

export const COLLECTIONS: HadithCollection[] = collectionsData.collections;
export function getCollection(key: string) {
  return COLLECTIONS.find((c) => c.key === key);
}

const GRADER_AR: Record<string, string> = {
  "Al-Albani": "الألباني",
  "Zubair Ali Zai": "زبير علي زئي",
  "Shuaib Al Arnaut": "شعيب الأرناؤوط",
  "Abu Ghuddah": "عبد الفتاح أبو غدة",
  "Muhammad Muhyi Al-Din Abdul Hamid": "محمد محيي الدين عبد الحميد",
  "Muhammad Fouad Abd al-Baqi": "محمد فؤاد عبد الباقي",
  "Ahmad Muhammad Shakir": "أحمد محمد شاكر",
  "Bashar Awad Maarouf": "بشار عواد معروف",
  "Salim al-Hilali": "سليم الهلالي",
};

/** Exact grade strings from the dataset → standard Arabic terms. Unlisted strings are shown as-is. */
const GRADE_AR: Record<string, string> = {
  Sahih: "صحيح",
  Daif: "ضعيف",
  Hasan: "حسن",
  "Hasan Sahih": "حسن صحيح",
  "Sahih - Agreed Upon": "صحيح - متفق عليه",
  "Isnaad Hasan": "إسناده حسن",
  "Isnaad Sahih": "إسناده صحيح",
  "Sahih Isnaad": "صحيح الإسناد",
  "Sahih Muslim": "صحيح (رواه مسلم)",
  "Sahih Bukhari": "صحيح (رواه البخاري)",
  "Sahih Lighairihi": "صحيح لغيره",
  "Hasan Lighairihi": "حسن لغيره",
  "Daif Isnaad": "إسناده ضعيف",
  "Mauquf Sahih": "موقوف صحيح",
  "Very Daif": "ضعيف جدًا",
  "Sahih - Bukhari And Muslim": "صحيح - رواه البخاري ومسلم",
  "Maqtu Sahih": "مقطوع صحيح",
  Shadh: "شاذ",
  Munkar: "منكر",
  "Mauquf Daif": "موقوف ضعيف",
  "Hasan Isnaad": "حسن الإسناد",
  Mawdu: "موضوع",
  "Sahih Mutawatir": "صحيح متواتر",
};

export function gradeLabel(g: HadithGrade): { grader: string; grade: string; tone: "sahih" | "hasan" | "daif" | "other" } {
  const raw = g.grade.trim();
  const grade = GRADE_AR[raw] ?? raw;
  const lower = raw.toLowerCase();
  const tone = /mawdu|munkar|daif|shadh/.test(lower) ? "daif" : lower.startsWith("hasan") && !lower.includes("sahih") ? "hasan" : lower.includes("sahih") ? "sahih" : "other";
  return { grader: GRADER_AR[g.grader] ?? g.grader, grade, tone };
}

function fromApi(collection: string, h: any): HadithEntry {
  return {
    collection,
    number: h.hadithnumber,
    text: String(h.text ?? "").replace(/\s+/g, " ").trim(),
    grades: (h.grades ?? []).map((g: any) => ({ grader: g.name, grade: g.grade })),
    book: h.reference?.book,
    inBook: h.reference?.hadith,
  };
}

function localEntries(key: "nawawi" | "qudsi"): HadithEntry[] {
  const src = key === "nawawi" ? NAWAWI : QUDSI;
  return src.hadiths.map((h) => ({ collection: key, number: h.n, text: h.text, grades: [] }));
}

async function cached<T>(key: string, fetcher: () => Promise<T>): Promise<{ data: T; offline: boolean }> {
  const ck = CACHE_PREFIX + key;
  try {
    const raw = await AsyncStorage.getItem(ck);
    if (raw) return { data: JSON.parse(raw) as T, offline: false };
  } catch {
    // ignore
  }
  const data = await fetcher();
  AsyncStorage.setItem(ck, JSON.stringify(data)).catch(() => {});
  return { data, offline: false };
}

/** Hadiths in one section (book) of a collection. Cached permanently once fetched. */
export async function getSection(collection: string, section: number): Promise<HadithEntry[]> {
  if (collection === "nawawi" || collection === "qudsi") return localEntries(collection);
  const col = getCollection(collection);
  if (!col) throw new Error("UNKNOWN_COLLECTION");
  const { data } = await cached(`${collection}_${section}`, async () => {
    const res = await axios.get(`${CDN}/${col.edition}/sections/${section}.min.json`, { timeout: 20000 });
    return (res.data?.hadiths ?? []).map((h: any) => fromApi(collection, h)).filter((h: HadithEntry) => h.text);
  });
  return data;
}

/** A single hadith by its number in the collection. */
export async function getHadith(collection: string, number: number): Promise<HadithEntry | null> {
  if (collection === "nawawi" || collection === "qudsi") return localEntries(collection).find((h) => h.number === number) ?? null;
  const col = getCollection(collection);
  if (!col) return null;
  const section = col.sections.find((s) => number >= s.first && number <= s.last);
  if (section) {
    try {
      const list = await getSection(collection, section.n);
      const hit = list.find((h) => h.number === number);
      if (hit) return hit;
    } catch {
      // fall through to the single-hadith endpoint
    }
  }
  const { data } = await cached(`${collection}_h${number}`, async () => {
    const res = await axios.get(`${CDN}/${col.edition}/${number}.min.json`, { timeout: 15000 });
    const h = res.data?.hadiths?.[0];
    return h ? fromApi(collection, h) : null;
  });
  return data;
}

/** Offline search over the bundled collections (Nawawi + Qudsi). */
export function searchLocalHadith(query: string): HadithEntry[] {
  const q = normalizeForSearch(query.trim());
  if (q.length < 2) return [];
  return [...localEntries("nawawi"), ...localEntries("qudsi")].filter((h) => normalizeForSearch(h.text).includes(q));
}

/** Searches inside one fetched section (used on the section screen). */
export function filterEntries(entries: HadithEntry[], query: string): HadithEntry[] {
  const q = normalizeForSearch(query.trim());
  if (q.length < 2) return entries;
  return entries.filter((h) => normalizeForSearch(h.text).includes(q));
}

export function hadithReference(h: Pick<HadithEntry, "collection" | "number">): string {
  const col = getCollection(h.collection);
  return `${col?.name ?? h.collection}، رقم ${h.number}`;
}

export function favoriteId(h: Pick<HadithEntry, "collection" | "number">) {
  return `${h.collection}:${h.number}`;
}

export function parseFavoriteId(id: string): { collection: string; number: number } | null {
  const [collection, n] = id.split(":");
  const number = Number(n);
  return collection && Number.isFinite(number) ? { collection, number } : null;
}
