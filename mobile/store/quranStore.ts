import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Bookmark, LastReadPosition, Surah } from "@/types/quran";

interface QuranState {
  surahs: Surah[];
  lastRead: LastReadPosition | null;
  bookmarks: Bookmark[];
  setSurahs: (surahs: Surah[]) => void;
  setLastRead: (position: LastReadPosition) => void;
  addBookmark: (bookmark: Bookmark) => void;
  removeBookmark: (id: string) => void;
}

export const useQuranStore = create<QuranState>()(
  persist(
    (set) => ({
      surahs: [],
      lastRead: null,
      bookmarks: [],

      setSurahs: (surahs) => set({ surahs }),

      setLastRead: (position) => set({ lastRead: position }),

      addBookmark: (bookmark) =>
        set((state) => ({ bookmarks: [bookmark, ...state.bookmarks.filter((b) => b.id !== bookmark.id)] })),

      removeBookmark: (id) => set((state) => ({ bookmarks: state.bookmarks.filter((b) => b.id !== id) })),
    }),
    {
      name: "noor-quran-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ lastRead: state.lastRead, bookmarks: state.bookmarks }),
    }
  )
);

export default useQuranStore;
