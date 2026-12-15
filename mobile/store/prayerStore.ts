import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import prayerService from "@/services/prayerService";
import notificationService from "@/services/notificationService";
import { DEFAULT_CITY, findCity } from "@/constants/cities";
import type { Coordinates, DailyPrayerTimes, NotifiablePrayer, PrayerSettings } from "@/types/prayer";

interface PrayerState {
  settings: PrayerSettings;
  todayTimes: DailyPrayerTimes | null;
  isLoading: boolean;
  error: string | null;
  /** True when location permission was refused (UI offers the city picker). */
  permissionDenied: boolean;
  updateSettings: (partial: Partial<PrayerSettings>) => void;
  /** Uses the device location (asks for permission). Falls back to Tunis, clearly labelled. */
  refreshLocation: () => Promise<void>;
  selectCity: (cityId: string) => void;
  toggleMutedPrayer: (prayer: NotifiablePrayer) => void;
  /** Enables notifications after asking for OS permission; returns false if refused. */
  enableNotifications: () => Promise<boolean>;
  recomputeTimes: (date?: Date) => void;
}

const defaultSettings: PrayerSettings = {
  calculationMethod: "Tunisia",
  madhab: "Shafi",
  locationMode: "default",
  notificationsEnabled: false,
  adhanSoundEnabled: true,
  mutedPrayers: [],
  preReminderMinutes: 0,
};

function reschedule(settings: PrayerSettings) {
  if (!settings.coordinates) return;
  notificationService
    .schedulePrayerNotifications({ coordinates: settings.coordinates, method: settings.calculationMethod, madhab: settings.madhab, settings })
    .catch(() => {});
}

export const usePrayerStore = create<PrayerState>()(
  persist(
    (set, get) => ({
      settings: defaultSettings,
      todayTimes: null,
      isLoading: false,
      error: null,
      permissionDenied: false,

      updateSettings: (partial) => {
        set((state) => ({ settings: { ...state.settings, ...partial } }));
        get().recomputeTimes();
      },

      refreshLocation: async () => {
        set({ isLoading: true, error: null });
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== "granted") {
            const { settings } = get();
            // Keep a city the user picked; otherwise fall back to Tunis — labelled as a default.
            if (settings.locationMode !== "city") {
              set((state) => ({
                settings: { ...state.settings, locationMode: "default", coordinates: DEFAULT_CITY.coordinates, locationLabel: `${DEFAULT_CITY.name} (افتراضي)` },
              }));
            }
            set({ isLoading: false, permissionDenied: true });
            get().recomputeTimes();
            return;
          }
          const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const coordinates: Coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
          let locationLabel = "موقعك الحالي";
          try {
            const [place] = await Location.reverseGeocodeAsync(coordinates);
            const name = place?.city || place?.subregion || place?.region;
            if (name) locationLabel = name;
          } catch {
            // reverse geocoding is optional (unsupported on web)
          }
          set((state) => ({ settings: { ...state.settings, coordinates, locationMode: "auto", locationLabel, cityId: undefined }, isLoading: false, permissionDenied: false }));
          get().recomputeTimes();
        } catch {
          set({ isLoading: false, error: "تعذر تحديد الموقع. اختر مدينتك يدويًا." });
          if (!get().settings.coordinates) {
            set((state) => ({ settings: { ...state.settings, locationMode: "default", coordinates: DEFAULT_CITY.coordinates, locationLabel: `${DEFAULT_CITY.name} (افتراضي)` } }));
            get().recomputeTimes();
          }
        }
      },

      selectCity: (cityId) => {
        const city = findCity(cityId);
        if (!city) return;
        set((state) => ({
          settings: { ...state.settings, locationMode: "city", cityId: city.id, coordinates: city.coordinates, locationLabel: city.name },
          error: null,
        }));
        get().recomputeTimes();
      },

      toggleMutedPrayer: (prayer) => {
        const muted = new Set(get().settings.mutedPrayers ?? []);
        if (muted.has(prayer)) muted.delete(prayer);
        else muted.add(prayer);
        get().updateSettings({ mutedPrayers: [...muted] });
      },

      enableNotifications: async () => {
        const granted = await notificationService.requestNotificationPermission();
        get().updateSettings({ notificationsEnabled: granted });
        return granted;
      },

      recomputeTimes: (date = new Date()) => {
        const { settings } = get();
        if (!settings.coordinates) {
          // First launch: show Tunis times immediately (labelled default) until location resolves.
          set((state) => ({ settings: { ...state.settings, locationMode: "default", coordinates: DEFAULT_CITY.coordinates, locationLabel: `${DEFAULT_CITY.name} (افتراضي)` } }));
        }
        const s = get().settings;
        const times = prayerService.computeDailyPrayerTimes(s.coordinates!, date, s.calculationMethod, s.madhab);
        set({ todayTimes: times });
        reschedule(s);
      },
    }),
    {
      name: "noor-prayer-store",
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ settings: state.settings }),
      migrate: (persisted: any) => {
        const old = persisted?.settings ?? {};
        return {
          settings: {
            ...defaultSettings,
            ...old,
            locationMode: old.locationMode ?? (old.coordinates ? "auto" : "default"),
            locationLabel: old.locationLabel ?? (old.coordinates ? "موقعك الحالي" : undefined),
            mutedPrayers: old.mutedPrayers ?? [],
            preReminderMinutes: old.preReminderMinutes ?? 0,
          },
        };
      },
    }
  )
);

export default usePrayerStore;
