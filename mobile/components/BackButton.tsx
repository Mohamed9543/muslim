import React from "react";
import { Pressable } from "react-native";
import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";

interface BackButtonProps {
  onPress?: () => void;
  color?: string;
}

/**
 * Shared header back-button. Was previously copy-pasted across 19 screens as
 * `<Pressable onPress={() => router.back()} hitSlop={8}><ArrowRight size={22} .../></Pressable>`
 * — a 22px icon with 8px hitSlop gives a ~38px tap target, under the
 * platform-standard 44x44pt minimum (Apple HIG / Material Design). This
 * version reserves a full 44x44 box and adds a visible press state (opacity),
 * per the "touch-target-size" and "press-feedback" UX rules.
 */
export function BackButton({ onPress, color }: BackButtonProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      accessibilityRole="button"
      accessibilityLabel="رجوع"
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <ArrowRight size={22} color={color ?? colors.textPrimary} />
    </Pressable>
  );
}

export default BackButton;
