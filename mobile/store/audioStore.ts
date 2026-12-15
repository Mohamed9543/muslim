import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import audioService from "@/services/audioService";
import { DEFAULT_RECITER_ID, buildSurahAudioUrl, getReciter } from "@/constants/reciters";
import { SURAHS } from "@/data/quranIndex";
import type { AudioPlaybackState, AudioTrack, RepeatMode } from "@/types/audio";

export interface LastTrack {
  surahNumber: number;
  reciterId: string;
  positionMillis: number;
  updatedAt: string;
}

interface AudioState extends AudioPlaybackState {
  selectedReciterId: string;
  lastTrack: LastTrack | null;
  /** Downloaded recordings, as "reciterId:surah" keys. */
  downloads: string[];
  /** In-progress downloads → 0..1. */
  downloading: Record<string, number>;

  setReciter: (reciterId: string) => void;
  /** Plays a surah (1..114) with the selected reciter (or the given one). */
  playSurahNumber: (surahNumber: number, reciterId?: string, startAtMillis?: number) => Promise<void>;
  /** @deprecated use playSurahNumber */
  playSurah: (surah: { number: number }) => Promise<void>;
  resumeLast: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  stopPlayback: () => Promise<void>;
  seekTo: (millis: number) => Promise<void>;
  skipBy: (deltaMillis: number) => Promise<void>;
  setPlaybackRate: (rate: number) => Promise<void>;
  cycleRepeatMode: () => void;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  downloadSurah: (surahNumber: number, reciterId?: string) => Promise<boolean>;
  removeDownload: (surahNumber: number, reciterId: string) => Promise<void>;
  clearDownloads: () => Promise<void>;
}

export const downloadKey = (reciterId: string, surahNumber: number) => `${reciterId}:${surahNumber}`;

function makeTrack(surahNumber: number, reciterId: string): AudioTrack {
  const reciter = getReciter(reciterId);
  const surah = SURAHS[surahNumber - 1];
  return {
    surahNumber,
    surahName: surah ? `سورة ${surah.shortName}` : `سورة ${surahNumber}`,
    reciterId: reciter.id,
    url: buildSurahAudioUrl(reciter, surahNumber),
  };
}

let bridged = false;
let lastSavedPosition = 0;

export const useAudioStore = create<AudioState>()(
  persist(
    (set, get) => {
      // Bridge the module-level audioService pub/sub into this store using the
      // creator's own set/get (the outer binding is not assigned yet here).
      if (!bridged) {
        audioService.subscribe((playback) => {
          set(playback);
          const track = playback.currentTrack;
          // Remember where the listener stopped — on pause, or every 15 s.
          if (track && (Math.abs(playback.positionMillis - lastSavedPosition) > 15000 || !playback.isPlaying)) {
            lastSavedPosition = playback.positionMillis;
            const prev = get().lastTrack;
            if (!prev || prev.surahNumber !== track.surahNumber || prev.reciterId !== track.reciterId || prev.positionMillis !== playback.positionMillis) {
              set({ lastTrack: { surahNumber: track.surahNumber, reciterId: track.reciterId, positionMillis: playback.positionMillis, updatedAt: new Date().toISOString() } });
            }
          }
        });
        audioService.onTrackEnd(() => {
          const { repeatMode, currentTrack, next } = get();
          // "all" = continuous recitation: move on to the next surah.
          if (repeatMode === "all") {
            next();
          } else if (currentTrack) {
            set({ lastTrack: { surahNumber: currentTrack.surahNumber, reciterId: currentTrack.reciterId, positionMillis: 0, updatedAt: new Date().toISOString() } });
          }
        });
        bridged = true;
      }

      return {
        currentTrack: null,
        isPlaying: false,
        isBuffering: false,
        positionMillis: 0,
        durationMillis: 0,
        rate: 1.0,
        repeatMode: "off" as RepeatMode,
        error: null,
        selectedReciterId: DEFAULT_RECITER_ID,
        lastTrack: null,
        downloads: [],
        downloading: {},

        setReciter: (reciterId) => {
          set({ selectedReciterId: getReciter(reciterId).id });
          // Switching reciter mid-surah restarts the same surah with the new voice.
          const { currentTrack, playSurahNumber } = get();
          if (currentTrack && currentTrack.reciterId !== reciterId) playSurahNumber(currentTrack.surahNumber, reciterId);
        },

        playSurahNumber: async (surahNumber, reciterId, startAtMillis = 0) => {
          const n = Math.min(114, Math.max(1, Math.round(surahNumber)));
          const id = reciterId ?? get().selectedReciterId;
          lastSavedPosition = startAtMillis;
          await audioService.play(makeTrack(n, id), startAtMillis);
        },

        playSurah: async (surah) => get().playSurahNumber(surah.number),

        resumeLast: async () => {
          const last = get().lastTrack;
          if (!last) return;
          await get().playSurahNumber(last.surahNumber, last.reciterId, last.positionMillis);
        },

        togglePlayPause: async () => {
          const { isPlaying, currentTrack, error } = get();
          if (currentTrack && (error || !audioService.hasLoadedSound())) {
            await get().playSurahNumber(currentTrack.surahNumber, currentTrack.reciterId, get().positionMillis);
            return;
          }
          if (isPlaying) await audioService.pause();
          else await audioService.resume();
        },

        stopPlayback: async () => {
          await audioService.stop();
        },

        seekTo: async (millis) => {
          await audioService.seek(millis);
        },

        skipBy: async (delta) => {
          await audioService.seek(get().positionMillis + delta);
        },

        setPlaybackRate: async (rate) => {
          await audioService.setRate(rate);
        },

        cycleRepeatMode: () => {
          const order: RepeatMode[] = ["off", "one", "all"];
          const nextMode = order[(order.indexOf(get().repeatMode) + 1) % order.length];
          audioService.setRepeatMode(nextMode);
          set({ repeatMode: nextMode });
        },

        next: async () => {
          const track = get().currentTrack;
          if (!track) return;
          const n = track.surahNumber >= 114 ? 1 : track.surahNumber + 1;
          await get().playSurahNumber(n, track.reciterId);
        },

        previous: async () => {
          const track = get().currentTrack;
          if (!track) return;
          // Like most players: restart the surah if more than 5 s in.
          if (get().positionMillis > 5000) {
            await audioService.seek(0);
            return;
          }
          const n = track.surahNumber <= 1 ? 114 : track.surahNumber - 1;
          await get().playSurahNumber(n, track.reciterId);
        },

        downloadSurah: async (surahNumber, reciterId) => {
          const id = reciterId ?? get().selectedReciterId;
          const key = downloadKey(id, surahNumber);
          if (get().downloads.includes(key) || key in get().downloading) return true;
          set((s) => ({ downloading: { ...s.downloading, [key]: 0 } }));
          try {
            await audioService.download(makeTrack(surahNumber, id), (ratio) =>
              set((s) => ({ downloading: { ...s.downloading, [key]: ratio } }))
            );
            set((s) => ({ downloads: [...s.downloads, key] }));
            return true;
          } catch {
            return false;
          } finally {
            set((s) => {
              const { [key]: _done, ...rest } = s.downloading;
              return { downloading: rest };
            });
          }
        },

        removeDownload: async (surahNumber, reciterId) => {
          await audioService.deleteDownload({ surahNumber, reciterId });
          const key = downloadKey(reciterId, surahNumber);
          set((s) => ({ downloads: s.downloads.filter((k) => k !== key) }));
        },

        clearDownloads: async () => {
          await audioService.deleteAllDownloads();
          set({ downloads: [] });
        },
      };
    },
    {
      name: "noor-audio-store",
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedReciterId: state.selectedReciterId,
        rate: state.rate,
        repeatMode: state.repeatMode,
        lastTrack: state.lastTrack,
        downloads: state.downloads,
      }),
      // v1 stored Hafs-only reciter ids, which are still valid; nothing to drop.
      migrate: (persisted: any) => ({ ...persisted, selectedReciterId: getReciter(persisted?.selectedReciterId).id }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          audioService.setRepeatMode(state.repeatMode);
          audioService.setRate(state.rate).catch(() => {});
        }
      },
    }
  )
);

export default useAudioStore;
