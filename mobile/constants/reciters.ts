import type { Reciter, Riwaya } from "@/types/audio";

/**
 * Reciter roster for full-surah audio playback, grouped by riwaya.
 *
 * Every `serverBase` comes from mp3quran.net's own reciters API
 * (`GET https://mp3quran.net/api/v3/reciters?language=ar`), which lists each
 * recording ("moshaf") with its riwaya and CDN folder — nothing is guessed.
 * Each entry below was spot-checked on 2026-12-14 with live requests for
 * surah 001 and surah 114 (HTTP 200, audio/mpeg), and the API reports all
 * 114 surahs for every listed recording.
 *
 * Riwaya integrity: a recording is labelled Qaloun only when mp3quran's
 * metadata lists it under «رواية قالون عن نافع». The Hafs recordings are
 * labelled Hafs and are never presented as Qaloun.
 */
const MP3QURAN = "mp3quran.net";

const qaloon = (id: string, name: string, englishName: string, folder: string, riwayaLabel = "رواية قالون عن نافع"): Reciter => ({
  id,
  name,
  englishName,
  riwaya: "qaloon",
  riwayaLabel,
  serverBase: `https://cdn.mp3quran.net/audio/${folder}/`,
  source: MP3QURAN,
});

const hafs = (id: string, name: string, englishName: string, serverBase: string): Reciter => ({
  id,
  name,
  englishName,
  riwaya: "hafs",
  riwayaLabel: "رواية حفص عن عاصم",
  serverBase,
  source: MP3QURAN,
});

export const RECITERS: Reciter[] = [
  // --- رواية قالون عن نافع ---
  qaloon("q-husary", "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "mahmoud-husary/r5"),
  qaloon("q-hudhaifi", "علي بن عبدالرحمن الحذيفي", "Ali Al-Hudhaifi", "ali-hudhaifi/r2"),
  qaloon("q-tarabulsi", "أحمد الطرابلسي", "Ahmad Al-Tarabulsi", "ahmad-tarabulsi/r1"),
  qaloon("q-maslati", "نور الدين المسلاتي", "Nour Al-Din Al-Maslati", "nour-al-din-al-maslati/r1"),
  qaloon("q-dokali", "الدوكالي محمد العالم", "Al-Dokali Mohammad Al-Alim", "dokali-alim/r1"),
  qaloon("q-daawob", "طارق عبدالغني دعوب", "Tareq Abdulghani Daawob", "tareq-daawob/r1"),
  qaloon("q-akri", "مروان العكري", "Marwan Al-Akri", "marwan-akri/r1"),
  qaloon("q-deeban", "أحمد ديبان", "Ahmad Deeban", "ahmad-deeban/r5"),
  qaloon("q-abusnaina", "محمد أبو سنينة", "Muhammad Abu Snaina", "muhammad-abusnaina/r1"),
  qaloon("q-qeniwa", "محمد الأمين قنيوة", "Muhammad Al-Amin Qeniwa", "muhammad-qeniwa/r1"),
  qaloon("q-kshidan", "إبراهيم كشيدان", "Ibrahim Kshidan", "ibrahim-kshidan/r1"),
  qaloon("q-naehi", "وليد النائحي", "Waleed Al-Naehi", "waleed-naehi/r1", "رواية قالون عن نافع — من طريق أبي نشيط"),

  // --- رواية حفص عن عاصم ---
  hafs("abdulbasit", "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "https://server7.mp3quran.net/basit/"),
  hafs("alafasy", "مشاري راشد العفاسي", "Mishary Rashid Alafasy", "https://server8.mp3quran.net/afs/"),
  hafs("maher", "ماهر المعيقلي", "Maher Al Muaiqly", "https://server12.mp3quran.net/maher/"),
  hafs("ghamdi", "سعد الغامدي", "Saad Al-Ghamdi", "https://server7.mp3quran.net/s_gmd/"),
  hafs("dosari", "ياسر الدوسري", "Yasser Al-Dosari", "https://server11.mp3quran.net/yasser/"),
  hafs("sudais", "عبد الرحمن السديس", "Abdur-Rahman As-Sudais", "https://server11.mp3quran.net/sds/"),
  hafs("shuraim", "سعود الشريم", "Saud Al-Shuraim", "https://server7.mp3quran.net/shur/"),
  hafs("abbad", "فارس عباد", "Fares Abbad", "https://server8.mp3quran.net/frs_a/"),
  hafs("minshawi", "محمد صديق المنشاوي", "Mohamed Siddiq Al-Minshawi", "https://server10.mp3quran.net/minsh/"),
];

export const DEFAULT_RECITER_ID = "q-husary";

export const RIWAYA_LABELS: Record<Riwaya, string> = {
  qaloon: "رواية قالون عن نافع",
  hafs: "رواية حفص عن عاصم",
};

export function getReciter(id: string | null | undefined): Reciter {
  return RECITERS.find((r) => r.id === id) ?? RECITERS.find((r) => r.id === DEFAULT_RECITER_ID)!;
}

/** Builds the full-surah audio URL for a reciter (every recording above covers all 114 surahs). */
export function buildSurahAudioUrl(reciter: Reciter, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, "0");
  return `${reciter.serverBase}${padded}.mp3`;
}

/** Only https URLs on the mp3quran CDN are ever handed to the player. */
export function isTrustedAudioUrl(url: string): boolean {
  return /^https:\/\/([a-z0-9-]+\.)*mp3quran\.net\//i.test(url);
}

export default RECITERS;
