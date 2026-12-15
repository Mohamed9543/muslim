import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { localDateKey } from "@/utils/date";
import type { TasbeehSession } from "@/types/adhkar";

export interface TasbeehPreset {
  id: string;
  label: string;
}

/** Common tasbeeh phrases (from the Hisn al-Muslim tasbeeh chapter). */
export const TASBEEH_PHRASES: TasbeehPreset[] = [
  { id: "subhanallah", label: "سُبْحَانَ اللَّهِ" },
  { id: "alhamdulillah", label: "الْحَمْدُ لِلَّهِ" },
  { id: "allahuakbar", label: "اللَّهُ أَكْبَرُ" },
  { id: "tahlil", label: "لَا إِلَهَ إِلَّا اللَّهُ" },
  { id: "subhanallah-wabihamdih", label: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ" },
  { id: "istighfar", label: "أَسْتَغْفِرُ اللَّهَ" },
  { id: "salawat", label: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ" },
];

interface DhikrState {
  tasbeeh: TasbeehSession & { phraseId: string };
  /** Dhikr repetitions per local day (tasbeeh + adhkar counters). */
  dailyCounts: Record<string, number>;
  lifetimeTotal: number;
  /** Today's per-item adhkar counters ("hisn-75" → 2). Reset automatically on a new day. */
  adhkarDay: string;
  adhkarCounts: Record<string, number>;
  /** Categories fully completed per day: { "2026-12-14": ["morning-evening"] }. */
  completions: Record<string, string[]>;

  recordDhikr: (n?: number) => void;
  todayTotal: () => number;

  incrementTasbeeh: () => void;
  resetTasbeeh: () => void;
  setTasbeehTarget: (target: number) => void;
  setTasbeehPhrase: (phraseId: string) => void;

  /** Increments an adhkar item's counter (capped at `repeat`); returns the new count. */
  countAdhkar: (key: string, repeat: number) => number;
  getAdhkarCount: (key: string) => number;
  resetAdhkar: (keys: string[]) => void;
  markCategoryComplete: (categoryId: string) => void;
}

function rollDay(state: Pick<DhikrState, "adhkarDay" | "adhkarCounts">) {
  const today = localDateKey();
  return state.adhkarDay === today ? state.adhkarCounts : {};
}

export const useDhikrStore = create<DhikrState>()(
  persist(
    (set, get) => ({
      tasbeeh: { count: 0, target: 33, phraseId: "subhanallah", updatedAt: new Date().toISOString() },
      dailyCounts: {},
      lifetimeTotal: 0,
      adhkarDay: localDateKey(),
      adhkarCounts: {},
      completions: {},

      recordDhikr: (n = 1) =>
        set((state) => {
          const day = localDateKey();
          return { dailyCounts: { ...state.dailyCounts, [day]: (state.dailyCounts[day] ?? 0) + n }, lifetimeTotal: state.lifetimeTotal + n };
        }),

      todayTotal: () => get().dailyCounts[localDateKey()] ?? 0,

      incrementTasbeeh: () => {
        get().recordDhikr(1);
        set((state) => ({ tasbeeh: { ...state.tasbeeh, count: state.tasbeeh.count + 1, updatedAt: new Date().toISOString() } }));
      },

      resetTasbeeh: () => set((state) => ({ tasbeeh: { ...state.tasbeeh, count: 0, updatedAt: new Date().toISOString() } })),

      setTasbeehTarget: (target) => set((state) => ({ tasbeeh: { ...state.tasbeeh, target: Math.max(1, Math.min(100000, Math.round(target))) } })),

      setTasbeehPhrase: (phraseId) => set((state) => ({ tasbeeh: { ...state.tasbeeh, phraseId, count: 0, updatedAt: new Date().toISOString() } })),

      countAdhkar: (key, repeat) => {
        const counts = rollDay(get());
        const current = counts[key] ?? 0;
        if (current >= repeat) return current;
        const next = current + 1;
        get().recordDhikr(1);
        set({ adhkarDay: localDateKey(), adhkarCounts: { ...counts, [key]: next } });
        return next;
      },

      getAdhkarCount: (key) => rollDay(get())[key] ?? 0,

      resetAdhkar: (keys) => {
        const counts = { ...rollDay(get()) };
        keys.forEach((k) => delete counts[k]);
        set({ adhkarDay: localDateKey(), adhkarCounts: counts });
      },

      markCategoryComplete: (categoryId) => {
        const day = localDateKey();
        const list = get().completions[day] ?? [];
        if (list.includes(categoryId)) return;
        // Keep ~60 days of history.
        const entries = Object.entries({ ...get().completions, [day]: [...list, categoryId] }).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 60);
        set({ completions: Object.fromEntries(entries) });
      },
    }),
    {
      name: "noor-dhikr-store",
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        tasbeeh: state.tasbeeh,
        dailyCounts: state.dailyCounts,
        lifetimeTotal: state.lifetimeTotal,
        adhkarDay: state.adhkarDay,
        adhkarCounts: state.adhkarCounts,
        completions: state.completions,
      }),
      migrate: (persisted: any) => ({
        ...persisted,
        tasbeeh: { phraseId: "subhanallah", ...(persisted?.tasbeeh ?? { count: 0, target: 33, updatedAt: new Date().toISOString() }) },
      }),
    }
  )
);

export default useDhikrStore;
