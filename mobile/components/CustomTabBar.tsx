import React from "react";
import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useThemeColors } from "@/hooks/useThemeColors";

/**
 * Replaces @react-navigation/bottom-tabs's default bar. Two real bugs made
 * that necessary:
 *
 * 1. react-native-web's `I18nManager` is a hard no-op (`forceRTL`/`allowRTL`
 *    do nothing, `isRTL` is hardcoded `false` — see
 *    node_modules/react-native-web/dist/cjs/exports/I18nManager). On native,
 *    real RTL mirrors the tab bar's row layout automatically; on web nothing
 *    does, so tabs rendered in raw declaration order (home on the left,
 *    "more" on the right) instead of the RTL order Arabic users expect.
 * 2. The library's own label Text (BottomTabItem.js) sets `numberOfLines: 1`
 *    with no `writingDirection`/`textAlign` override. Without real ambient
 *    RTL on web, that truncates from the wrong edge for Arabic text — the
 *    leading "ال" prefix (which sits on the visual *right* in true RTL) was
 *    getting clipped instead of the trailing letters.
 *
 * This component sidesteps both by rendering `state.routes` reversed and
 * giving every label explicit RTL-correct text styling — the same manual
 * approach already used everywhere else in this app's screens.
 */
export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const routes = [...state.routes].reverse();
  const activeIndexFromEnd = state.routes.length - 1 - state.index;

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        paddingBottom: Math.max(insets.bottom, 8),
      }}
      className="flex-row border-t"
    >
      {routes.map((route, reversedIndex) => {
        const { options } = descriptors[route.key];
        const isFocused = reversedIndex === activeIndexFromEnd;
        const color = isFocused ? colors.primary : colors.textMuted;
        const label = typeof options.title === "string" ? options.title : route.name;

        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={label}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 64,
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              paddingTop: 8,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            {/* Material 3 active indicator: a soft emerald pill behind the icon. */}
            <View
              style={{
                width: 56,
                height: 32,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isFocused ? colors.primarySoft : "transparent",
              }}
            >
              {options.tabBarIcon?.({ color, size: 22, focused: isFocused })}
            </View>
            <Text
              numberOfLines={1}
              style={{
                color: isFocused ? colors.textPrimary : colors.textMuted,
                fontSize: 12,
                fontWeight: isFocused ? "700" : "500",
                textAlign: "center",
                writingDirection: "rtl",
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default CustomTabBar;
