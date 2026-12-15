export type Riwaya = "qaloon" | "hafs";

export interface Reciter {
  id: string;
  name: string; // Arabic display name
  englishName: string;
  riwaya: Riwaya;
  /** Arabic riwaya line shown under the reciter's name, e.g. "رواية قالون عن نافع". */
  riwayaLabel: string;
  /**
   * Verified full base URL (from mp3quran.net's own /api/v3/reciters
   * endpoint), ending in "/". Full-surah files are at
   * `${serverBase}${surahNumberPadded3}.mp3` — see constants/reciters.ts.
   */
  serverBase: string;
  source: string;
}

export type RepeatMode = "off" | "one" | "all";

export interface AudioTrack {
  surahNumber: number;
  surahName: string;
  reciterId: string;
  url: string;
  localUri?: string;
}

export interface AudioPlaybackState {
  currentTrack: AudioTrack | null;
  isPlaying: boolean;
  isBuffering: boolean;
  positionMillis: number;
  durationMillis: number;
  rate: number;
  repeatMode: RepeatMode;
  /** Arabic, user-facing message when the current track failed to load/play. */
  error: string | null;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}
