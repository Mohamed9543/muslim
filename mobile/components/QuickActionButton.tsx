import React from "react";
import { Pressable, Text, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useThemeColors } from "@/hooks/useThemeColors";

interface QuickActionButtonProps {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}

export function QuickActionButton({ label, icon: Icon, onPress }: QuickActionButtonProps) {
  const colors = useThemeColors();

  const handlePress = () => {
    Haptics.selectionAsync().catch(() => {});
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      className="items-center justify-center gap-2 rounded-2xl p-4"
      style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, width: "47%" }}
    >
      <View
        className="items-center justify-center rounded-full p-3"
        style={{ backgroundColor: colors.surfaceAlt }}
      >
        <Icon size={22} color={colors.primary} />
      </View>
      <Text style={{ color: colors.textPrimary }} className="text-sm font-semibold">
        {label}
      </Text>
    </Pressable>
  );
}

export default QuickActionButton;
