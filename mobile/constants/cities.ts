import type { Coordinates } from "@/types/prayer";

export interface City {
  id: string;
  name: string;
  country: string;
  coordinates: Coordinates;
}

/**
 * Manual locations for prayer times. Tunisia's 24 governorate seats come
 * first; each has its own coordinates (city-centre, ~0.01° precision, i.e.
 * well under a minute of prayer-time difference) — no single city is reused
 * for the whole country.
 */
const tn = (id: string, name: string, latitude: number, longitude: number): City => ({ id: `tn-${id}`, name, country: "تونس", coordinates: { latitude, longitude } });

export const TUNISIAN_CITIES: City[] = [
  tn("tunis", "تونس العاصمة", 36.8065, 10.1815),
  tn("sfax", "صفاقس", 34.7406, 10.7603),
  tn("sousse", "سوسة", 35.8256, 10.6084),
  tn("bizerte", "بنزرت", 37.2744, 9.8739),
  tn("kairouan", "القيروان", 35.6781, 10.0963),
  tn("gabes", "قابس", 33.8815, 10.0982),
  tn("gafsa", "قفصة", 34.425, 8.7842),
  tn("monastir", "المنستير", 35.7643, 10.8113),
  tn("kasserine", "القصرين", 35.1676, 8.8365),
  tn("nabeul", "نابل", 36.4561, 10.7376),
  tn("ariana", "أريانة", 36.8625, 10.1956),
  tn("benarous", "بن عروس", 36.7531, 10.2189),
  tn("manouba", "منوبة", 36.8101, 10.0956),
  tn("zaghouan", "زغوان", 36.4029, 10.1429),
  tn("beja", "باجة", 36.7256, 9.1817),
  tn("jendouba", "جندوبة", 36.5011, 8.7802),
  tn("kef", "الكاف", 36.1742, 8.7049),
  tn("siliana", "سليانة", 36.0849, 9.3708),
  tn("mahdia", "المهدية", 35.5047, 11.0622),
  tn("sidibouzid", "سيدي بوزيد", 35.0382, 9.4849),
  tn("medenine", "مدنين", 33.3549, 10.5055),
  tn("tataouine", "تطاوين", 32.9297, 10.4518),
  tn("tozeur", "توزر", 33.9197, 8.1335),
  tn("kebili", "قبلي", 33.7044, 8.969),
  tn("djerba", "جربة (حومة السوق)", 33.8758, 10.8575),
];

const other = (id: string, name: string, country: string, latitude: number, longitude: number): City => ({ id, name, country, coordinates: { latitude, longitude } });

export const OTHER_CITIES: City[] = [
  other("sa-makkah", "مكة المكرمة", "السعودية", 21.4225, 39.8262),
  other("sa-madinah", "المدينة المنورة", "السعودية", 24.4672, 39.6111),
  other("dz-algiers", "الجزائر العاصمة", "الجزائر", 36.7538, 3.0588),
  other("ma-rabat", "الرباط", "المغرب", 34.0209, -6.8416),
  other("ly-tripoli", "طرابلس", "ليبيا", 32.8872, 13.1913),
  other("eg-cairo", "القاهرة", "مصر", 30.0444, 31.2357),
  other("fr-paris", "باريس", "فرنسا", 48.8566, 2.3522),
  other("de-berlin", "برلين", "ألمانيا", 52.52, 13.405),
  other("it-rome", "روما", "إيطاليا", 41.9028, 12.4964),
];

export const ALL_CITIES: City[] = [...TUNISIAN_CITIES, ...OTHER_CITIES];

/** Used when location permission is unavailable — always labelled as a default, never presented as the user's location. */
export const DEFAULT_CITY = TUNISIAN_CITIES[0];

export function findCity(id: string | undefined): City | undefined {
  return ALL_CITIES.find((c) => c.id === id);
}
