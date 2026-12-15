// `hijri-date/lib/safe` avoids the base package's side effect of patching
// the global Date prototype. It exports `{ toHijri }`, a conversion
// function — the package's `HijriDate` class itself is a *Hijri-native*
// date type whose constructor does not accept a Gregorian `Date`.
import { toHijri as toHijriDate } from "hijri-date/lib/safe";
import dayjs from "dayjs";

const HIJRI_MONTHS_AR = [
  "محرم",
  "صفر",
  "ربيع الأول",
  "ربيع الآخر",
  "جمادى الأولى",
  "جمادى الآخرة",
  "رجب",
  "شعبان",
  "رمضان",
  "شوال",
  "ذو القعدة",
  "ذو الحجة",
];

export interface HijriParts {
  day: number;
  month: number; // 1-12
  monthName: string;
  year: number;
}

/** Converts a Gregorian JS Date to Hijri parts using the `hijri-date` lib. */
export function toHijri(date: Date = new Date()): HijriParts {
  const hijri = toHijriDate(date);
  const month = hijri.getMonth(); // library's getMonth() is already 1-indexed
  return {
    day: hijri.getDate(),
    month,
    monthName: HIJRI_MONTHS_AR[month - 1] ?? "",
    year: hijri.getFullYear(),
  };
}

/** Formats a Hijri date like "١٤ رمضان ١٤٤٦هـ" (with Arabic-Indic digits). */
export function formatHijri(date: Date = new Date()): string {
  const { day, monthName, year } = toHijri(date);
  return `${toArabicDigits(day)} ${monthName} ${toArabicDigits(year)}هـ`;
}

/**
 * Product decision: use Western numerals (0-9) everywhere, not Arabic-Indic
 * digits (٠-٩), despite the Arabic-only UI text. Kept as a named pass-through
 * (rather than replacing every call site) so this stays a single toggle if
 * that decision changes.
 */
export function toArabicDigits(input: number | string): string {
  return String(input);
}

export const DATE_LOCALE = "ar-TN-u-nu-latn";

/** Formats a Gregorian date in Arabic, e.g. "الجمعة، ٥ سبتمبر ٢٠٢٦". */
export function formatGregorianArabic(date: Date = new Date()): string {
  // Tunisian Arabic month names (جانفي، فيفري…) with Western digits, per product decision.
  const formatter = new Intl.DateTimeFormat(DATE_LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return formatter.format(date);
}

export function formatTime12hArabic(date: Date): string {
  const formatter = new Intl.DateTimeFormat(DATE_LOCALE, { hour: "numeric", minute: "2-digit", hour12: true });
  return formatter.format(date);
}

export function isSameDay(a: Date, b: Date): boolean {
  return dayjs(a).isSame(dayjs(b), "day");
}
