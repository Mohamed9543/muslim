import React from "react";
import { View, Text } from "react-native";
import { Inbox, LucideIcon } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
}

export function EmptyState({ title, description, icon: Icon = Inbox }: EmptyStateProps) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center px-8 py-12">
      <Icon size={40} color={colors.textMuted} />
      <Text
        style={{ color: colors.textPrimary }}
        className="mt-4 text-center text-base font-semibold"
      >
        {title}
      </Text>
      {description ? (
        <Text style={{ color: colors.textMuted }} className="mt-2 text-center text-sm">
          {description}
        </Text>
      ) : null}
    </View>
  );
}

export default EmptyState;
