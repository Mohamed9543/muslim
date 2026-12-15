import React, { useState } from "react";
import { View, Text, Pressable, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { router, Link } from "expo-router";
import { Mail, Lock, User } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthStore } from "@/store/authStore";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/Button";

export default function RegisterScreen() {
  const colors = useThemeColors();
  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async () => {
    clearError();
    if (passwordsMismatch) return;
    try {
      await register({ name, email, password });
      router.replace("/(tabs)");
    } catch {
      // error already set in store
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
        <Text style={{ color: colors.textPrimary, textAlign: "right" }} className="mb-1 text-3xl font-bold">
          إنشاء حساب جديد
        </Text>
        <Text style={{ color: colors.textSecondary, textAlign: "right" }} className="mb-8 text-base">
          انضم إلى نور وابدأ رحلتك اليومية
        </Text>

        <TextField label="الاسم" icon={User} value={name} onChangeText={setName} placeholder="اسمك الكامل" />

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

        <TextField
          label="تأكيد كلمة المرور"
          icon={Lock}
          isPassword
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="••••••••"
          error={passwordsMismatch ? "كلمتا المرور غير متطابقتين" : undefined}
        />

        {error ? (
          <Text style={{ color: colors.danger, textAlign: "right" }} className="mb-3 mt-2 text-sm">
            {error}
          </Text>
        ) : null}

        <Button
          label="إنشاء الحساب"
          onPress={handleSubmit}
          disabled={!name || !email || !password || !confirmPassword || passwordsMismatch}
          isLoading={isLoading}
        />

        <View className="mt-6 flex-row-reverse justify-center gap-1">
          <Text style={{ color: colors.textSecondary }}>لديك حساب بالفعل؟</Text>
          <Link href="/auth/login" asChild>
            <Pressable>
              <Text style={{ color: colors.primary }} className="font-semibold">
                تسجيل الدخول
              </Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
