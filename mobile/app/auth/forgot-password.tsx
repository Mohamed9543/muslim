import React, { useState } from "react";
import { View, Text } from "react-native";
import { Mail } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthStore } from "@/store/authStore";
import { BackButton } from "@/components/BackButton";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/Button";

export default function ForgotPasswordScreen() {
  const colors = useThemeColors();
  const forgotPassword = useAuthStore((s) => s.forgotPassword);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      // error already set in store
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: 24, justifyContent: "center" }}>
      <View className="absolute right-3 top-12">
        <BackButton />
      </View>

      <Text style={{ color: colors.textPrimary, textAlign: "right" }} className="mb-2 text-2xl font-bold">
        استعادة كلمة المرور
      </Text>
      <Text style={{ color: colors.textSecondary, textAlign: "right" }} className="mb-8 text-base">
        أدخل بريدك الإلكتروني وسنرسل لك رابطًا لإعادة تعيين كلمة المرور
      </Text>

      {sent ? (
        <View style={{ backgroundColor: colors.surfaceAlt }} className="rounded-xl p-4">
          <Text style={{ color: colors.textPrimary, textAlign: "right" }}>
            إذا كان بريدك الإلكتروني مسجلاً لدينا، فستصلك رسالة تحتوي على رابط إعادة التعيين قريبًا.
          </Text>
        </View>
      ) : (
        <>
          <TextField
            icon={Mail}
            value={email}
            onChangeText={setEmail}
            placeholder="example@email.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />

          {error ? (
            <Text style={{ color: colors.danger, textAlign: "right" }} className="mb-3 text-sm">
              {error}
            </Text>
          ) : null}

          <Button label="إرسال الرابط" onPress={handleSubmit} disabled={!email} isLoading={isLoading} />
        </>
      )}
    </View>
  );
}
