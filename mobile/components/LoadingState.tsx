import React from "react";
import { View, ActivityIndicator, Text, DimensionValue } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = "جارٍ التحميل..." }: LoadingStateProps) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center py-12">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={{ color: colors.textMuted }} className="mt-3 text-sm">
        {label}
      </Text>
    </View>
  );
}

/** Simple pulsing block, useful as a skeleton placeholder for list rows. */
export function SkeletonBlock({ height = 16, width = "100%", radius = 8 }: { height?: number; width?: DimensionValue; radius?: number }) {
  const colors = useThemeColors();
  return (
    <View
      style={{ height, width, borderRadius: radius, backgroundColor: colors.surfaceAlt }}
    />
  );
}

export default LoadingState;
