import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ThemeMode } from "@/constants/theme";

export type DefaultReader = "mushaf" | "text";

interface SettingsState {
  themeMode: ThemeMode;
  quranFontSize: number; // px, text reader
  quranLineHeight: number; // multiplier, text reader
  language: "ar"; // Arabic-only for now; strings are centralised per screen so a locale layer can be added later
  defaultReader: DefaultReader;
  autoSaveReading: boolean;
  /** Keep the screen awake / hide chrome while reading the Mushaf. */
  mushafFullscreenByDefault: boolean;
  hasSeenOnboarding: boolean;
  /** Daily goals shown on the statistics screen (encouragement only). */
  dailyPageGoal: number;
  dailyDhikrGoal: number;
  setThemeMode: (mode: ThemeMode) => void;
  setQuranFontSize: (size: number) => void;
  setQuranLineHeight: (lineHeight: number) => void;
  setDefaultReader: (reader: DefaultReader) => void;
  setAutoSaveReading: (value: boolean) => void;
  setMushafFullscreenByDefault: (value: boolean) => void;
  markOnboardingSeen: () => void;
  setDailyGoals: (goals: { pages?: number; dhikr?: number }) => void;
}

export const QURAN_FONT_MIN = 16;
export const QURAN_FONT_MAX = 40;
export const QURAN_LINE_MIN = 1.6;
export const QURAN_LINE_MAX = 2.6;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: "light",
      quranFontSize: 26,
      quranLineHeight: 2,
      language: "ar",
      defaultReader: "mushaf",
      autoSaveReading: true,
      mushafFullscreenByDefault: false,
      hasSeenOnboarding: false,
      dailyPageGoal: 5,
      dailyDhikrGoal: 100,

      setThemeMode: (mode) => set({ themeMode: mode }),
      setQuranFontSize: (size) => set({ quranFontSize: Math.min(QURAN_FONT_MAX, Math.max(QURAN_FONT_MIN, size)) }),
      setQuranLineHeight: (lineHeight) =>
        set({ quranLineHeight: Math.round(Math.min(QURAN_LINE_MAX, Math.max(QURAN_LINE_MIN, lineHeight)) * 10) / 10 }),
      setDefaultReader: (defaultReader) => set({ defaultReader }),
      setAutoSaveReading: (autoSaveReading) => set({ autoSaveReading }),
      setMushafFullscreenByDefault: (mushafFullscreenByDefault) => set({ mushafFullscreenByDefault }),
      markOnboardingSeen: () => set({ hasSeenOnboarding: true }),
      setDailyGoals: ({ pages, dhikr }) =>
        set((s) => ({
          dailyPageGoal: pages === undefined ? s.dailyPageGoal : Math.max(1, Math.min(604, Math.round(pages))),
          dailyDhikrGoal: dhikr === undefined ? s.dailyDhikrGoal : Math.max(1, Math.min(100000, Math.round(dhikr))),
        })),
    }),
    {
      name: "noor-settings-store",
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted: any) => ({
        ...persisted,
        quranLineHeight: Math.max(QURAN_LINE_MIN, persisted?.quranLineHeight ?? 2),
        defaultReader: persisted?.defaultReader ?? "mushaf",
        autoSaveReading: persisted?.autoSaveReading ?? true,
        dailyPageGoal: persisted?.dailyPageGoal ?? 5,
        dailyDhikrGoal: persisted?.dailyDhikrGoal ?? 100,
      }),
    }
  )
);

export default useSettingsStore;
