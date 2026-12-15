import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type FavoriteKind = "ayah" | "hadith" | "dua" | "dhikr";

export interface FavoriteItem {
  id: string; // unique within kind
  kind: FavoriteKind;
  addedAt: string;
  // Lightweight snapshot for offline display — full record still fetched by id when needed.
  preview?: string;
}

interface FavoritesState {
  items: FavoriteItem[];
  isFavorite: (kind: FavoriteKind, id: string) => boolean;
  toggleFavorite: (kind: FavoriteKind, id: string, preview?: string) => void;
  removeFavorite: (kind: FavoriteKind, id: string) => void;
  getByKind: (kind: FavoriteKind) => FavoriteItem[];
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      items: [],

      isFavorite: (kind, id) => get().items.some((i) => i.kind === kind && i.id === id),

      toggleFavorite: (kind, id, preview) => {
        const exists = get().isFavorite(kind, id);
        if (exists) {
          get().removeFavorite(kind, id);
          return;
        }
        set((state) => ({
          items: [{ id, kind, addedAt: new Date().toISOString(), preview }, ...state.items],
        }));
      },

      removeFavorite: (kind, id) =>
        set((state) => ({ items: state.items.filter((i) => !(i.kind === kind && i.id === id)) })),

      getByKind: (kind) => get().items.filter((i) => i.kind === kind),
    }),
    {
      name: "noor-favorites-store",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export default useFavoritesStore;
