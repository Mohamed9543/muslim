import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { clampMushafPage, getPageInfo } from "@/services/mushafSource";
import { computeStreak, localDateKey } from "@/utils/date";
import { useKhatmaStore } from "@/store/khatmaStore";

export interface PageBookmark {
  page: number;
  note?: string;
  createdAt: string;
}

interface ReadingState {
  /** Last printed Mushaf page the reader was on. */
  lastPage: number | null;
  lastPageAt: string | null;
  pageBookmarks: PageBookmark[];
  /** Pages read per local day: { "2026-12-14": [2,3,4] }. A page counts once it stayed on screen for a few seconds. */
  history: Record<string, number[]>;
  /** Per-day counts reported by the server (reading done on other devices). Displayed as max(local, remote). */
  remoteDayCounts: Record<string, number>;
  /** Total page-reads on this device (a page re-read on another day counts again). */
  totalPagesRead: number;
  updatedAt: string | null;

  setLastPage: (page: number) => void;
  markPageRead: (page: number) => void;
  toggleBookmark: (page: number, note?: string) => void;
  updateBookmarkNote: (page: number, note: string) => void;
  removeBookmark: (page: number) => void;
  isBookmarked: (page: number) => boolean;
  /** Merge a remote daily history (max per day — never loses local progress). */
  mergeHistory: (remote: Record<string, number>) => void;
}

export const useReadingStore = create<ReadingState>()(
  persist(
    (set, get) => ({
      lastPage: null,
      lastPageAt: null,
      pageBookmarks: [],
      history: {},
      remoteDayCounts: {},
      totalPagesRead: 0,
      updatedAt: null,

      setLastPage: (page) => {
        const now = new Date().toISOString();
        set({ lastPage: clampMushafPage(page), lastPageAt: now, updatedAt: now });
      },

      markPageRead: (page) => {
        const p = clampMushafPage(page);
        const key = localDateKey();
        const today = get().history[key] ?? [];
        if (today.includes(p)) return;
        set((state) => ({
          history: { ...state.history, [key]: [...today, p] },
          totalPagesRead: state.totalPagesRead + 1,
          updatedAt: new Date().toISOString(),
        }));
        useKhatmaStore.getState().recordPageRead(p);
      },

      toggleBookmark: (page, note) => {
        const p = clampMushafPage(page);
        if (get().isBookmarked(p)) {
          get().removeBookmark(p);
          return;
        }
        set((state) => ({
          pageBookmarks: [{ page: p, note, createdAt: new Date().toISOString() }, ...state.pageBookmarks],
          updatedAt: new Date().toISOString(),
        }));
      },

      updateBookmarkNote: (page, note) =>
        set((state) => ({
          pageBookmarks: state.pageBookmarks.map((b) => (b.page === page ? { ...b, note } : b)),
          updatedAt: new Date().toISOString(),
        })),

      removeBookmark: (page) =>
        set((state) => ({ pageBookmarks: state.pageBookmarks.filter((b) => b.page !== page), updatedAt: new Date().toISOString() })),

      isBookmarked: (page) => get().pageBookmarks.some((b) => b.page === page),

      mergeHistory: (remote) => {
        const merged = { ...get().remoteDayCounts };
        for (const [day, count] of Object.entries(remote)) {
          merged[day] = Math.max(merged[day] ?? 0, count);
        }
        set({ remoteDayCounts: merged });
      },
    }),
    {
      name: "noor-reading-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        lastPage: state.lastPage,
        lastPageAt: state.lastPageAt,
        pageBookmarks: state.pageBookmarks,
        history: state.history,
        remoteDayCounts: state.remoteDayCounts,
        totalPagesRead: state.totalPagesRead,
        updatedAt: state.updatedAt,
      }),
    }
  )
);

/* ---------------- derived selectors (pure) ---------------- */

type HistoryState = Pick<ReadingState, "history" | "remoteDayCounts">;

export function pagesReadOn(state: HistoryState, day: string): number {
  return Math.max(state.history[day]?.length ?? 0, state.remoteDayCounts?.[day] ?? 0);
}

export function activeDays(state: HistoryState): string[] {
  const days = new Set([...Object.keys(state.history), ...Object.keys(state.remoteDayCounts ?? {})]);
  return [...days].filter((d) => pagesReadOn(state, d) > 0);
}

export function readingStreak(state: HistoryState): number {
  return computeStreak(activeDays(state));
}

/** Per-day counts for sync (local only — the server merges with max per day). */
export function localDayCounts(state: HistoryState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [day, pages] of Object.entries(state.history)) out[day] = pages.length;
  return out;
}

/** Last `days` days (oldest first) with page counts — for the statistics chart. */
export function lastDaysSeries(state: HistoryState, days = 7): Array<{ day: string; count: number; date: Date }> {
  const out: Array<{ day: string; count: number; date: Date }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = localDateKey(d);
    out.push({ day: key, count: pagesReadOn(state, key), date: d });
  }
  return out;
}

export function describePage(page: number): string {
  const info = getPageInfo(page);
  const first = info.surahs[0];
  return `${first?.shortName ?? ""} · الجزء ${info.juz} · ص ${info.page}`;
}

export default useReadingStore;
