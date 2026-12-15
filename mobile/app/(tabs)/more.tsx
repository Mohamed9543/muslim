import React from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChartColumn, Compass, HandHeart, Heart, Info, LogIn, MapPin, Repeat, Settings, ShieldCheck, Target, User, BookHeart, Headphones } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthStore } from "@/store/authStore";
import { Card, ListRow, PrimaryButton, ScreenScroll, SectionHeader } from "@/components/ui";
import { APP_VERSION } from "@/config/env";

export default function MoreScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <ScreenScroll contentStyle={{ paddingTop: insets.top + 12 }}>
      <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 24, fontWeight: "700", textAlign: "right", marginBottom: 12 }}>
        المزيد
      </Text>

      {isAuthenticated && user ? (
        <Card onPress={() => router.push("/profile")} accessibilityLabel="الملف الشخصي">
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.onPrimary, fontSize: 20, fontWeight: "700" }}>{user.name?.charAt(0) ?? "؟"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "right" }}>{user.name}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right" }}>{user.email}</Text>
            </View>
          </View>
        </Card>
      ) : (
        <Card tone="alt">
          <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "right" }}>أنت تستخدم نور كضيف</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginTop: 4, marginBottom: 12, lineHeight: 22 }}>
            كل الميزات متاحة دون حساب، وتُحفظ بياناتك على هذا الجهاز. سجّل الدخول لمزامنة قراءتك وختماتك بين أجهزتك.
          </Text>
          <PrimaryButton label="تسجيل الدخول أو إنشاء حساب" icon={LogIn} onPress={() => router.push("/auth/login")} />
        </Card>
      )}

      <SectionHeader title="العبادات" />
      <ListRow title="الأذكار" subtitle="الصباح والمساء وبعد الصلاة والنوم" icon={Repeat} onPress={() => router.push("/adhkar")} />
      <ListRow title="المسبحة الإلكترونية" icon={Repeat} onPress={() => router.push("/adhkar/tasbeeh")} />
      <ListRow title="الأدعية" subtitle="من حصن المسلم" icon={HandHeart} onPress={() => router.push("/duas")} />
      <ListRow title="اتجاه القبلة" icon={Compass} onPress={() => router.push("/qibla")} />
      <ListRow title="المساجد القريبة" icon={MapPin} onPress={() => router.push("/mosques")} />

      <SectionHeader title="تقدّمي" />
      <ListRow title="ختم القرآن" subtitle="خطط 7 و15 و30 يومًا أو مدة مخصصة" icon={Target} onPress={() => router.push("/khatma")} />
      <ListRow title="إحصاءاتي" subtitle="الأهداف اليومية وسلسلة القراءة" icon={ChartColumn} onPress={() => router.push("/stats")} />
      <ListRow title="المفضلة والعلامات" icon={Heart} onPress={() => router.push("/favorites")} />
      <ListRow title="مشغل التلاوات" icon={Headphones} onPress={() => router.push("/player")} />

      <SectionHeader title="التطبيق" />
      {isAuthenticated ? <ListRow title="الملف الشخصي" icon={User} onPress={() => router.push("/profile")} /> : null}
      <ListRow title="الإعدادات" subtitle="المظهر والقراءة والصلاة والتنزيلات" icon={Settings} onPress={() => router.push("/settings")} />
      <ListRow title="المصادر والتراخيص" icon={BookHeart} onPress={() => router.push("/about")} />
      <ListRow title="سياسة الخصوصية" icon={ShieldCheck} onPress={() => router.push("/privacy")} />
      <ListRow title="عن نور" subtitle={`الإصدار ${APP_VERSION}`} icon={Info} onPress={() => router.push("/about")} />
    </ScreenScroll>
  );
}
