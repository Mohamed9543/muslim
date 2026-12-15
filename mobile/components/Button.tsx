import React, { useState } from "react";
import { Pressable, Text, ActivityIndicator, PressableProps, ViewStyle } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";

interface ButtonProps extends Omit<PressableProps, "style" | "children"> {
  label: string;
  variant?: ButtonVariant;
  isLoading?: boolean;
}

/**
 * Single button component for every primary action in the app — extracted
 * from the near-identical submit-button blocks that were duplicated across
 * the auth screens. Handles disabled/loading opacity consistently (the
 * previous inline buttons only dimmed for `isLoading`, not for a plain
 * `disabled` state, so a disabled-but-not-loading button looked fully
 * active).
 *
 * Deliberately uses one plain (non-function) `style` object and no
 * `className` on the Pressable itself, tracking the pressed state via local
 * `useState` instead of Pressable's `style={(state) => ...}` callback form —
 * a previous version mixed NativeWind's `className` with a function-style
 * Pressable, which rendered with no visible background at all on web (text
 * only), while plain-object styles elsewhere in the app worked fine.
 */
export function Button({ label, variant = "primary", isLoading, disabled, onPressIn, onPressOut, ...pressableProps }: ButtonProps) {
  const colors = useThemeColors();
  const [isPressed, setIsPressed] = useState(false);
  const isDisabled = Boolean(disabled) || Boolean(isLoading);

  const variantStyles: Record<ButtonVariant, { backgroundColor?: string; borderColor?: string; borderWidth?: number; textColor: string }> = {
    primary: { backgroundColor: colors.primary, textColor: colors.onPrimary },
    secondary: { backgroundColor: colors.surfaceAlt, textColor: colors.textPrimary },
    outline: { borderColor: colors.primary, borderWidth: 1, textColor: colors.primary },
    ghost: { textColor: colors.primary },
    danger: { backgroundColor: colors.danger, textColor: colors.onPrimary },
  };
  const variantStyle = variantStyles[variant];

  const containerStyle: ViewStyle = {
    backgroundColor: variantStyle.backgroundColor,
    borderColor: variantStyle.borderColor,
    borderWidth: variantStyle.borderWidth,
    opacity: isDisabled ? 0.5 : isPressed ? 0.8 : 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingVertical: 16,
  };

  return (
    <Pressable
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      onPressIn={(e) => {
        setIsPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setIsPressed(false);
        onPressOut?.(e);
      }}
      style={containerStyle}
      {...pressableProps}
    >
      {isLoading ? (
        <ActivityIndicator color={variantStyle.textColor} />
      ) : (
        <Text style={{ color: variantStyle.textColor, fontSize: 16, fontWeight: "bold" }}>{label}</Text>
      )}
    </Pressable>
  );
}

export default Button;
