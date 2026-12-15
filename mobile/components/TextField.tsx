import React, { useState } from "react";
import { View, Text, TextInput, Pressable, TextInputProps } from "react-native";
import { Eye, EyeOff, LucideIcon } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";

interface TextFieldProps extends TextInputProps {
  label?: string;
  icon?: LucideIcon;
  error?: string;
  /** Renders an eye/eye-off toggle and manages secureTextEntry internally. */
  isPassword?: boolean;
}

/**
 * Single labeled input, RTL-first (icon + text right-aligned), with
 * optional error state and password visibility toggle. Extracted from the
 * near-identical input blocks that were duplicated across the auth screens.
 */
export function TextField({ label, icon: Icon, error, isPassword, ...inputProps }: TextFieldProps) {
  const colors = useThemeColors();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View className="mb-4">
      {label ? (
        <Text style={{ color: colors.textSecondary, textAlign: "right" }} className="mb-1 text-sm">
          {label}
        </Text>
      ) : null}
      <View
        style={{ backgroundColor: colors.surface, borderColor: error ? colors.danger : colors.border }}
        className="flex-row-reverse items-center rounded-xl border px-3"
      >
        {Icon ? <Icon size={18} color={colors.textMuted} /> : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          style={{ color: colors.textPrimary, textAlign: "right", flex: 1 }}
          className="px-2 py-3"
          {...inputProps}
        />
        {isPassword ? (
          <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={13}>
            {showPassword ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={{ color: colors.danger, textAlign: "right" }} className="mt-1 text-xs">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export default TextField;
