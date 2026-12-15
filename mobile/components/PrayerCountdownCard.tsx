import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { MapPin } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { usePrayerStore } from "@/store/prayerStore";
import { PRAYER_LABELS, formatCountdown, getNextPrayerAcrossDays } from "@/services/prayerService";
import { formatTime12hArabic } from "@/utils/hijriDate";
import { ProgressBar } from "@/components/ui";

/** Ticks once a second while mounted. */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/**
 * The "next prayer" card: name, time, live countdown and the elapsed share
 * of the current prayer window. Works for every hour of the day (after Isha
 * it counts down to tomorrow's Fajr).
 */
export function PrayerCountdownCard({ compact = false }: { compact?: boolean }) {
  const colors = useThemeColors();
  const settings = usePrayerStore((s) => s.settings);
  const now = useNow();

  const next = useMemo(
    () => (settings.coordinates ? getNextPrayerAcrossDays(settings.coordinates, settings.calculationMethod, settings.madhab, now) : null),
    // Recompute the table only when the minute changes; countdown uses `now` directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.coordinates, settings.calculationMethod, settings.madhab, Math.floor(now.getTime() / 60000)]
  );

  if (!next) {
    return (
      <View style={{ backgroundColor: colors.deep, borderRadius: 20, padding: 20 }}>
        <Text style={{ color: colors.onDeep, textAlign: "right" }}>جارٍ حساب مواقيت الصلاة...</Text>
      </View>
    );
  }

  const target = new Date(next.time).getTime();
  const remaining = target - now.getTime();
  const start = next.previousTime ? new Date(next.previousTime).getTime() : target - 6 * 3600_000;
  const progress = Math.min(1, Math.max(0, (now.getTime() - start) / (target - start)));
  const label = next.name === "sunrise" ? "الشروق" : `صلاة ${PRAYER_LABELS[next.name]}`;

  return (
    <Pressable
      onPress={() => router.push("/(tabs)/prayer")}
      accessibilityRole="button"
      accessibilityLabel={`الصلاة القادمة ${label} الساعة ${formatTime12hArabic(new Date(next.time))}، بعد ${formatCountdown(remaining)}`}
      style={({ pressed }) => ({ backgroundColor: colors.deep, borderRadius: 20, padding: compact ? 16 : 20, opacity: pressed ? 0.92 : 1 })}
    >
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "600" }}>{next.name === "sunrise" ? "الشروق القادم" : "الصلاة القادمة"}</Text>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 4, maxWidth: "60%" }}>
          <MapPin size={12} color={colors.onDeepMuted} />
          <Text numberOfLines={1} style={{ color: colors.onDeepMuted, fontSize: 12 }}>
            {settings.locationLabel ?? "—"}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row-reverse", alignItems: "flex-end", justifyContent: "space-between", marginTop: 8 }}>
        <View>
          <Text style={{ color: colors.onDeep, fontSize: compact ? 22 : 26, fontWeight: "700", textAlign: "right" }}>{label}</Text>
          <Text style={{ color: colors.onDeepMuted, fontSize: 14, textAlign: "right" }}>{formatTime12hArabic(new Date(next.time))}</Text>
        </View>
        <Text
          accessibilityLiveRegion="none"
          style={{ color: colors.onDeep, fontSize: compact ? 26 : 32, fontWeight: "700", fontVariant: ["tabular-nums"], letterSpacing: 1 }}
        >
          {formatCountdown(remaining)}
        </Text>
      </View>
      <View style={{ marginTop: 14 }}>
        <ProgressBar value={progress} color={colors.goldLight} trackColor={colors.tileEmpty} height={4} label="الوقت المنقضي حتى الصلاة القادمة" />
      </View>
    </Pressable>
  );
}

export default PrayerCountdownCard;
