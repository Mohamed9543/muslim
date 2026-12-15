import React from "react";
import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "@/hooks/useThemeColors";
import { BackButton } from "@/components/BackButton";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional element on the opposite side from the back button (e.g. a page counter, an action icon). */
  trailing?: React.ReactNode;
  /** Override the default router.back() behavior. */
  onBack?: () => void;
}

/**
 * Standard screen header: back button, centered title (+ optional subtitle),
 * and an optional trailing slot — extracted from the near-identical
 * `<View className="flex-row-reverse items-center..."><BackButton/><Text>...</Text></View>`
 * markup that was duplicated across 17 screens. When there's no `trailing`,
 * a same-size invisible spacer keeps the title visually centered instead of
 * skewed toward the back button.
 */
export function AppHeader({ title, subtitle, trailing, onBack }: AppHeaderProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        borderColor: colors.border,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        flexDirection: "row-reverse",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 56 + insets.top,
        paddingTop: insets.top,
        paddingHorizontal: 4,
      }}
    >
      <BackButton onPress={onBack} />
      <View className="flex-1 items-center">
        <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700" }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={{ minWidth: 44, alignItems: "flex-end" }}>{trailing}</View>
    </View>
  );
}

export default AppHeader;
