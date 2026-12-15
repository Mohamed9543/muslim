import { CalculationMethod, CalculationParameters, Coordinates as AdhanCoordinates, PrayerTimes, Madhab, SunnahTimes } from "adhan";
import type { CalculationMethodKey, Coordinates, DailyPrayerTimes, MadhabKey, NextPrayerInfo, PrayerName } from "@/types/prayer";
import { addDays, localDateKey } from "@/utils/date";

/**
 * Prayer-time calculation with the `adhan` library, on device. Nothing is
 * fetched from or stored on a server.
 */

export const CALCULATION_METHODS: Array<{ key: CalculationMethodKey; label: string; detail: string }> = [
  { key: "Tunisia", label: "تونس", detail: "الفجر 18° · العشاء 18°" },
  { key: "MuslimWorldLeague", label: "رابطة العالم الإسلامي", detail: "الفجر 18° · العشاء 17°" },
  { key: "Egyptian", label: "الهيئة المصرية العامة للمساحة", detail: "الفجر 19.5° · العشاء 17.5°" },
  { key: "UmmAlQura", label: "أم القرى (مكة المكرمة)", detail: "الفجر 18.5° · العشاء بعد المغرب بـ 90 دقيقة" },
  { key: "Karachi", label: "جامعة العلوم الإسلامية بكراتشي", detail: "الفجر 18° · العشاء 18°" },
  { key: "Dubai", label: "دبي", detail: "الفجر 18.2° · العشاء 18.2°" },
  { key: "Kuwait", label: "الكويت", detail: "الفجر 18° · العشاء 17.5°" },
  { key: "Qatar", label: "قطر", detail: "الفجر 18° · العشاء بعد المغرب بـ 90 دقيقة" },
  { key: "Turkey", label: "رئاسة الشؤون الدينية التركية", detail: "الفجر 18° · العشاء 17°" },
  { key: "MoonsightingCommittee", label: "لجنة رؤية الهلال", detail: "مع تعديلات موسمية" },
  { key: "NorthAmerica", label: "أمريكا الشمالية (ISNA)", detail: "الفجر 15° · العشاء 15°" },
  { key: "Singapore", label: "سنغافورة", detail: "الفجر 20° · العشاء 18°" },
  { key: "Tehran", label: "طهران", detail: "الفجر 17.7° · العشاء 14°" },
];

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: "الفجر",
  sunrise: "الشروق",
  dhuhr: "الظهر",
  asr: "العصر",
  maghrib: "المغرب",
  isha: "العشاء",
};

export function resolveCalculationParams(method: CalculationMethodKey): CalculationParameters {
  switch (method) {
    case "Tunisia":
      // Tunisia (as listed by aladhan.com, method 18): Fajr 18°, Isha 18°.
      return new CalculationParameters("Other", 18, 18);
    case "MuslimWorldLeague":
      return CalculationMethod.MuslimWorldLeague();
    case "Egyptian":
      return CalculationMethod.Egyptian();
    case "Karachi":
      return CalculationMethod.Karachi();
    case "UmmAlQura":
      return CalculationMethod.UmmAlQura();
    case "Dubai":
      return CalculationMethod.Dubai();
    case "MoonsightingCommittee":
      return CalculationMethod.MoonsightingCommittee();
    case "NorthAmerica":
      return CalculationMethod.NorthAmerica();
    case "Kuwait":
      return CalculationMethod.Kuwait();
    case "Qatar":
      return CalculationMethod.Qatar();
    case "Singapore":
      return CalculationMethod.Singapore();
    case "Turkey":
      return CalculationMethod.Turkey();
    case "Tehran":
      return CalculationMethod.Tehran();
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
}

function resolveMadhab(madhab: MadhabKey) {
  return madhab === "Hanafi" ? Madhab.Hanafi : Madhab.Shafi;
}

function adhanTimes(coordinates: Coordinates, date: Date, method: CalculationMethodKey, madhab: MadhabKey): PrayerTimes {
  const params = resolveCalculationParams(method);
  params.madhab = resolveMadhab(madhab);
  return new PrayerTimes(new AdhanCoordinates(coordinates.latitude, coordinates.longitude), date, params);
}

export function computeDailyPrayerTimes(coordinates: Coordinates, date: Date, calculationMethod: CalculationMethodKey, madhab: MadhabKey): DailyPrayerTimes {
  const times = adhanTimes(coordinates, date, calculationMethod, madhab);
  return {
    date: localDateKey(date),
    fajr: times.fajr.toISOString(),
    sunrise: times.sunrise.toISOString(),
    dhuhr: times.dhuhr.toISOString(),
    asr: times.asr.toISOString(),
    maghrib: times.maghrib.toISOString(),
    isha: times.isha.toISOString(),
  };
}

export interface SunnahTimesInfo {
  middleOfTheNight: string;
  lastThirdOfTheNight: string;
}

export function computeSunnahTimes(coordinates: Coordinates, date: Date, calculationMethod: CalculationMethodKey, madhab: MadhabKey): SunnahTimesInfo {
  const sunnah = new SunnahTimes(adhanTimes(coordinates, date, calculationMethod, madhab));
  return {
    middleOfTheNight: sunnah.middleOfTheNight.toISOString(),
    lastThirdOfTheNight: sunnah.lastThirdOfTheNight.toISOString(),
  };
}

export const PRAYER_ORDER: PrayerName[] = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];

/** Next prayer within a single day's table (null after Isha). */
export function getNextPrayer(today: DailyPrayerTimes, now: Date = new Date()): NextPrayerInfo | null {
  let previous: string | undefined;
  for (const name of PRAYER_ORDER) {
    const time = new Date(today[name]);
    if (time.getTime() > now.getTime()) {
      return { name, time: time.toISOString(), remainingMs: time.getTime() - now.getTime(), previousTime: previous };
    }
    previous = today[name];
  }
  return null;
}

/** Next prayer, rolling over to tomorrow's Fajr after Isha. */
export function getNextPrayerAcrossDays(
  coordinates: Coordinates,
  method: CalculationMethodKey,
  madhab: MadhabKey,
  now: Date = new Date()
): NextPrayerInfo {
  const today = computeDailyPrayerTimes(coordinates, now, method, madhab);
  const next = getNextPrayer(today, now);
  if (next) {
    if (!next.previousTime) {
      // Before Fajr: the previous prayer was yesterday's Isha.
      const yesterday = computeDailyPrayerTimes(coordinates, addDays(now, -1), method, madhab);
      next.previousTime = yesterday.isha;
    }
    return next;
  }
  const tomorrow = computeDailyPrayerTimes(coordinates, addDays(now, 1), method, madhab);
  const time = new Date(tomorrow.fajr);
  return { name: "fajr", time: tomorrow.fajr, remainingMs: time.getTime() - now.getTime(), previousTime: today.isha };
}

/** Current prayer window (the last prayer whose time has passed), or null before Fajr. */
export function getCurrentPrayer(today: DailyPrayerTimes, now: Date = new Date()): PrayerName | null {
  let current: PrayerName | null = null;
  for (const name of PRAYER_ORDER) {
    if (new Date(today[name]).getTime() <= now.getTime()) current = name;
  }
  return current;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export const prayerService = {
  computeDailyPrayerTimes,
  computeSunnahTimes,
  getNextPrayer,
  getNextPrayerAcrossDays,
  getCurrentPrayer,
  formatCountdown,
};

export default prayerService;
