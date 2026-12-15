export type CalculationMethodKey =
  | "Tunisia"
  | "MuslimWorldLeague"
  | "Egyptian"
  | "Karachi"
  | "UmmAlQura"
  | "Dubai"
  | "MoonsightingCommittee"
  | "NorthAmerica"
  | "Kuwait"
  | "Qatar"
  | "Singapore"
  | "Turkey"
  | "Tehran";

/** "Shafi" = the majority (Maliki / Shafi'i / Hanbali) Asr shadow ratio of 1; "Hanafi" = 2. */
export type MadhabKey = "Shafi" | "Hanafi";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type PrayerName = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";
export type NotifiablePrayer = Exclude<PrayerName, "sunrise">;

export type LocationMode = "auto" | "city" | "default";

export interface PrayerSettings {
  calculationMethod: CalculationMethodKey;
  madhab: MadhabKey;
  /** auto = device GPS; city = picked by the user; default = Tunis fallback (no permission). */
  locationMode: LocationMode;
  cityId?: string;
  /** Human label for the current location (city name, or "موقعك الحالي"). */
  locationLabel?: string;
  /** @deprecated kept for v1 persisted state */
  manualCity?: string;
  coordinates?: Coordinates;
  notificationsEnabled: boolean;
  adhanSoundEnabled: boolean;
  /** Prayers whose notification the user turned off. */
  mutedPrayers: NotifiablePrayer[];
  /** Minutes before each prayer for an extra reminder (0 = off). */
  preReminderMinutes: number;
}

export interface DailyPrayerTimes {
  date: string; // local YYYY-MM-DD
  fajr: string; // ISO datetime
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface NextPrayerInfo {
  name: PrayerName;
  time: string; // ISO datetime
  remainingMs: number;
  /** Time of the previous prayer, for the progress indicator. */
  previousTime?: string;
}
