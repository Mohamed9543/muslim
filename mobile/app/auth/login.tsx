import React, { useState } from "react";
import { View, Text, Pressable, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { router, Link } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Mail, Lock } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthStore } from "@/store/authStore";
import { DEMO_MODE, DEMO_CREDENTIALS } from "@/config/env";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/Button";

export default function LoginScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async () => {
    clearError();
    try {
      await login({ email, password });
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)");
    } catch {
      // error already set in store
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, width: "100%", maxWidth: 480, alignSelf: "center" }}>
        <Text style={{ color: colors.textPrimary, textAlign: "right" }} className="mb-1 text-3xl font-bold">
          نور
        </Text>
        <Text style={{ color: colors.textSecondary, textAlign: "right" }} className="mb-8 text-base">
          سجّل دخولك لمتابعة رحلتك اليومية
        </Text>

        {DEMO_MODE ? (
          <View style={{ backgroundColor: colors.surfaceAlt }} className="mb-4 rounded-xl p-3">
            <Text style={{ color: colors.textSecondary, textAlign: "right" }} className="text-xs">
              وضع تجريبي: {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
            </Text>
          </View>
        ) : null}

        <TextField
          label="البريد الإلكتروني"
          icon={Mail}
          value={email}
          onChangeText={setEmail}
          placeholder="example@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextField
          label="كلمة المرور"
          icon={Lock}
          isPassword
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
        />

        <Link href="/auth/forgot-password" asChild>
          <Pressable className="mb-6 self-end">
            <Text style={{ color: colors.primary }} className="text-sm font-semibold">
              نسيت كلمة المرور؟
            </Text>
          </Pressable>
        </Link>

        {error ? (
          <Text style={{ color: colors.danger, textAlign: "right" }} className="mb-3 text-sm">
            {error}
          </Text>
        ) : null}

        <Button
          label="تسجيل الدخول"
          onPress={handleSubmit}
          disabled={!email || !password}
          isLoading={isLoading}
        />

        <View className="mt-6 flex-row-reverse justify-center gap-1">
          <Text style={{ color: colors.textSecondary }}>ليس لديك حساب؟</Text>
          <Link href="/auth/register" asChild>
            <Pressable>
              <Text style={{ color: colors.primary }} className="font-semibold">
                إنشاء حساب
              </Text>
            </Pressable>
          </Link>
        </View>

        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))}
          accessibilityRole="button"
          style={({ pressed }) => ({ minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 12, opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={{ color: colors.textSecondary, fontWeight: "600" }}>المتابعة كضيف</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>كل الميزات متاحة دون حساب</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
