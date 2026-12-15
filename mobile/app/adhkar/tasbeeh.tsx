import React, { useRef, useState } from "react";
import { Animated, Platform, Pressable, Text, TextInput, View, useWindowDimensions } from "react-native";
import * as Haptics from "expo-haptics";
import { RotateCcw } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useDhikrStore, TASBEEH_PHRASES } from "@/store/dhikrStore";
import { AppHeader } from "@/components/AppHeader";
import { BottomSheet, Chip, PrimaryButton, ProgressRing, useReducedMotion } from "@/components/ui";
import { localDateKey } from "@/utils/date";

const TARGET_PRESETS = [33, 99, 100, 1000];

export default function TasbeehScreen() {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const tasbeeh = useDhikrStore((s) => s.tasbeeh);
  const increment = useDhikrStore((s) => s.incrementTasbeeh);
  const reset = useDhikrStore((s) => s.resetTasbeeh);
  const setTarget = useDhikrStore((s) => s.setTasbeehTarget);
  const setPhrase = useDhikrStore((s) => s.setTasbeehPhrase);
  const todayTotal = useDhikrStore((s) => s.dailyCounts[localDateKey()] ?? 0);
  const lifetime = useDhikrStore((s) => s.lifetimeTotal);
  const [customOpen, setCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const pulse = useRef(new Animated.Value(1)).current;

  const phrase = TASBEEH_PHRASES.find((p) => p.id === tasbeeh.phraseId) ?? TASBEEH_PHRASES[0];
  const rounds = Math.floor(tasbeeh.count / tasbeeh.target);
  const inRound = tasbeeh.count % tasbeeh.target;
  const justCompleted = tasbeeh.count > 0 && inRound === 0;
  const progress = justCompleted ? 1 : inRound / tasbeeh.target;
  const size = Math.min(width - 64, height * 0.42, 300);

  const onPress = () => {
    increment();
    const next = tasbeeh.count + 1;
    if (next % tasbeeh.target === 0) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reducedMotion) {
      pulse.setValue(0.96);
      Animated.spring(pulse, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
    }
  };

  const applyCustom = () => {
    const n = parseInt(customValue.replace(/[^\d]/g, ""), 10);
    if (Number.isFinite(n) && n >= 1 && n <= 100000) {
      setTarget(n);
      setCustomOpen(false);
      setCustomValue("");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader
        title="المسبحة الإلكترونية"
        trailing={
          <Pressable
            onPress={() => (tasbeeh.count > 0 ? setConfirmReset(true) : undefined)}
            accessibilityRole="button"
            accessibilityLabel="تصفير العداد"
            style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.5 : tasbeeh.count > 0 ? 1 : 0.4 })}
          >
            <RotateCcw size={20} color={colors.textSecondary} />
          </Pressable>
        }
      />

      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
          {TASBEEH_PHRASES.map((p) => (
            <Chip key={p.id} label={p.label} selected={p.id === phrase.id} onPress={() => setPhrase(p.id)} />
          ))}
        </View>
      </View>

      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 }}>
        <Text style={{ color: colors.textPrimary, fontSize: 26, fontWeight: "700", textAlign: "center", marginBottom: 20 }} accessibilityRole="header">
          {phrase.label}
        </Text>
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`سبّح. العدد ${tasbeeh.count}، الهدف ${tasbeeh.target}`}
            accessibilityHint="اضغط مرة لكل تسبيحة"
            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, borderRadius: size / 2 })}
          >
            <ProgressRing value={progress} size={size} stroke={10} color={justCompleted ? colors.gold : colors.primary} trackColor={colors.surfaceAlt}>
              <View style={{ width: size - 36, height: size - 36, borderRadius: (size - 36) / 2, backgroundColor: justCompleted ? colors.gold : colors.primary, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: colors.onPrimary, fontSize: size * 0.24, fontWeight: "700", fontVariant: ["tabular-nums"] }} accessibilityLiveRegion="polite">
                  {tasbeeh.count}
                </Text>
                <Text style={{ color: colors.onPrimary, opacity: 0.8, fontSize: 14 }}>
                  {justCompleted ? "اكتملت الدورة" : `${inRound} / ${tasbeeh.target}`}
                </Text>
              </View>
            </ProgressRing>
          </Pressable>
        </Animated.View>
        <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 16 }}>
          الدورات المكتملة: {rounds} · اليوم: {todayTotal} · الإجمالي: {lifetime.toLocaleString("en")}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 16, paddingBottom: Platform.OS === "ios" ? 32 : 20 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "center", marginBottom: 8 }}>الهدف</Text>
        <View style={{ flexDirection: "row-reverse", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
          {TARGET_PRESETS.map((t) => (
            <Chip key={t} label={String(t)} selected={tasbeeh.target === t} onPress={() => setTarget(t)} />
          ))}
          <Chip label={TARGET_PRESETS.includes(tasbeeh.target) ? "مخصص" : `مخصص: ${tasbeeh.target}`} selected={!TARGET_PRESETS.includes(tasbeeh.target)} onPress={() => setCustomOpen(true)} />
        </View>
      </View>

      <BottomSheet visible={customOpen} onClose={() => setCustomOpen(false)} title="هدف مخصص">
        <TextInput
          value={customValue}
          onChangeText={setCustomValue}
          keyboardType="number-pad"
          placeholder="مثال: 500"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="عدد الهدف"
          onSubmitEditing={applyCustom}
          style={{ minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, color: colors.textPrimary, textAlign: "center", fontSize: 18, marginBottom: 12 }}
        />
        <PrimaryButton label="تعيين الهدف" onPress={applyCustom} disabled={!/^\d+$/.test(customValue) || +customValue < 1 || +customValue > 100000} />
      </BottomSheet>

      <BottomSheet visible={confirmReset} onClose={() => setConfirmReset(false)} title="تصفير العداد؟">
        <Text style={{ color: colors.textSecondary, textAlign: "right", marginBottom: 16 }}>سيعود العداد إلى الصفر. يبقى ما سبّحته محسوبًا في إحصاءاتك اليومية.</Text>
        <PrimaryButton
          label="تصفير"
          variant="danger"
          onPress={() => {
            reset();
            setConfirmReset(false);
          }}
        />
      </BottomSheet>
    </View>
  );
}
