import React, { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { MapPin } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { usePrayerStore } from "@/store/prayerStore";
import { PRAYER_LABELS, PRAYER_ORDER, computeDailyPrayerTimes, formatCountdown, getNextPrayerAcrossDays } from "@/services/prayerService";
import { formatTime12hArabic } from "@/utils/hijriDate";
import { useNow } from "@/components/PrayerCountdownCard";
import { Skeleton } from "@/components/ui";

/**
 * Today's prayers as a fixed board: rows never move, they are ranked by time.
 * Passed rows recede, the next prayer's row is lit on the emerald field and
 * carries the live countdown, and stays lit until its time arrives.
 */
export function PrayerBoard() {
  const colors = useThemeColors();
  const settings = usePrayerStore((s) => s.settings);
  const now = useNow();
  const minute = Math.floor(now.getTime() / 60000);

  const { today, next } = useMemo(() => {
    if (!settings.coordinates) return { today: null, next: null };
    return {
      today: computeDailyPrayerTimes(settings.coordinates, now, settings.calculationMethod, settings.madhab),
      next: getNextPrayerAcrossDays(settings.coordinates, settings.calculationMethod, settings.madhab, now),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.coordinates, settings.calculationMethod, settings.madhab, minute]);

  if (!today || !next) {
    return (
      <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 12, alignItems: "flex-end" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width="100%" height={18} />
        ))}
      </View>
    );
  }

  const nextIsTomorrow = new Date(next.time).toDateString() !== now.toDateString();
  const remaining = new Date(next.time).getTime() - now.getTime();

  return (
    <Pressable
      onPress={() => router.push("/(tabs)/prayer")}
      accessibilityRole="button"
      accessibilityLabel={`مواقيت اليوم. القادمة ${PRAYER_LABELS[next.name]} الساعة ${formatTime12hArabic(new Date(next.time))} بعد ${formatCountdown(remaining)}. فتح صفحة الصلاة`}
      style={({ pressed }) => ({ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, overflow: "hidden", opacity: pressed ? 0.92 : 1 })}
    >
      {PRAYER_ORDER.map((name, i) => {
        const time = new Date(today[name]);
        const isNext = !nextIsTomorrow && next.name === name;
        const passed = !isNext && time.getTime() <= now.getTime();
        const isSunrise = name === "sunrise";
        if (isNext) {
          return (
            <View key={name} style={{ backgroundColor: colors.deep, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.onDeep, fontSize: 18, fontWeight: "700", textAlign: "right" }}>{PRAYER_LABELS[name]}</Text>
                <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "600", textAlign: "right", fontVariant: ["tabular-nums"] }}>
                  بعد {formatCountdown(remaining)}
                </Text>
              </View>
              <Text style={{ color: colors.onDeep, fontSize: 22, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatTime12hArabic(time)}</Text>
            </View>
          );
        }
        return (
          <View
            key={name}
            style={{
              minHeight: 48,
              paddingHorizontal: 16,
              flexDirection: "row-reverse",
              alignItems: "center",
              justifyContent: "space-between",
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.border,
            }}
          >
            <Text style={{ color: passed ? colors.textMuted : colors.textPrimary, fontSize: isSunrise ? 14 : 16, fontWeight: isSunrise ? "500" : "600" }}>{PRAYER_LABELS[name]}</Text>
            <Text style={{ color: passed ? colors.textMuted : colors.textPrimary, fontSize: isSunrise ? 14 : 16, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{formatTime12hArabic(time)}</Text>
          </View>
        );
      })}
      {nextIsTomorrow ? (
        <View style={{ backgroundColor: colors.deep, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.onDeep, fontSize: 16, fontWeight: "700" }}>فجر الغد</Text>
          <Text style={{ color: colors.goldLight, fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] }}>بعد {formatCountdown(remaining)}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
        <MapPin size={12} color={colors.textMuted} />
        <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12 }}>
          {settings.locationLabel ?? "—"}
        </Text>
      </View>
    </Pressable>
  );
}

export default PrayerBoard;
