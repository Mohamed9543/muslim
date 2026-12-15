import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { AppState, Platform, View } from "react-native";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SplashScreen from "expo-splash-screen";
import * as Font from "expo-font";
import { StatusBar } from "expo-status-bar";
import { NativeWindStyleSheet } from "nativewind";
import { configureLayoutDirection } from "@/utils/rtl";
import { FONT_ASSETS, installGlobalFont } from "@/utils/fonts";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useSettingsStore } from "@/store/settingsStore";
import { useAuthStore } from "@/store/authStore";
import { usePrayerStore } from "@/store/prayerStore";
import { OfflineBanner } from "@/components/OfflineBanner";
import { SnackbarHost, useReducedMotion } from "@/components/ui";
import { startSyncListeners } from "@/services/syncService";

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * NativeWind v2 defaults web to "css" output, which expects a compiled
 * Tailwind stylesheet this Metro-web setup never generates — every className
 * silently did nothing on web. "native" output resolves classNames to inline
 * styles at runtime on every platform.
 */
NativeWindStyleSheet.setOutput({ default: "native" });

configureLayoutDirection();
installGlobalFont();

if (Platform.OS === "web" && typeof document !== "undefined") {
  document.documentElement.lang = "ar";
}

function RootLayoutInner() {
  const colors = useThemeColors();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const reducedMotion = useReducedMotion();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={themeMode === "dark" ? "light" : "dark"} />
      <OfflineBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reducedMotion ? "none" : Platform.OS === "android" ? "fade_from_bottom" : "default",
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" options={{ presentation: "modal" }} />
        <Stack.Screen name="player" options={{ presentation: "modal" }} />
      </Stack>
      <SnackbarHost bottomOffset={112} />
    </View>
  );
}

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    (async () => {
      await Promise.all([
        Font.loadAsync(FONT_ASSETS).catch(() => {
          // Non-fatal: Text falls back to the system font.
        }),
        restoreSession().catch(() => {}),
      ]);
      setIsReady(true);
      await SplashScreen.hideAsync().catch(() => {});
      // Recompute today's prayer times and (re)schedule the next notifications
      // on every launch, so reminders keep rolling forward day after day.
      usePrayerStore.getState().recomputeTimes();
    })();
    const stopSync = startSyncListeners();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") usePrayerStore.getState().recomputeTimes();
    });
    return () => {
      stopSync();
      sub.remove();
    };
  }, [restoreSession]);

  if (!isReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RootLayoutInner />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
