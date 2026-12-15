import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { ChartColumn, Heart, LogIn, LogOut, RefreshCw, Settings, Target } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { BottomSheet, Card, ListRow, PrimaryButton, ScreenScroll, SectionHeader } from "@/components/ui";
import { useAuthStore } from "@/store/authStore";
import { useFavoritesStore } from "@/store/favoritesStore";
import { useReadingStore, readingStreak } from "@/store/readingStore";
import { useKhatmaStore, computeKhatmaProgress } from "@/store/khatmaStore";
import { syncNow } from "@/services/syncService";
import { JuzTiles } from "@/components/JuzTiles";
import { computeJuzTiles } from "@/utils/juzProgress";

export default function ProfileScreen() {
  const colors = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const favorites = useFavoritesStore((s) => s.items.length);
  const reading = useReadingStore();
  const khatmas = useKhatmaStore((s) => s.khatmas);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const active = khatmas.find((k) => k.status === "active");
  const kp = active ? computeKhatmaProgress(active) : null;
  const completed = khatmas.filter((k) => k.status === "completed").length;
  const isDemo = user?.id === "demo-user";
  const tiles = useMemo(
    () => computeJuzTiles(active ? active.readPages ?? [] : Object.values(reading.history).flat(), reading.lastPage ?? null),
    [active, reading.history, reading.lastPage]
  );

  const doSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      await syncNow();
      setSyncMsg("تمت المزامنة");
    } catch {
      setSyncMsg("تعذرت المزامنة الآن. ستتم تلقائيًا عند عودة الاتصال.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="الملف الشخصي" />
      <ScreenScroll>
        <Card tone="primary">
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 14 }}>
            <View style={{ width: 60, height: 60, borderRadius: 6, backgroundColor: colors.tileDone, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.onDeep, fontSize: 26, fontWeight: "800" }}>{isAuthenticated ? user?.name?.charAt(0) ?? "؟" : "ض"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.onDeep, fontSize: 22, fontWeight: "800", textAlign: "right" }}>{isAuthenticated ? user?.name : "ضيف"}</Text>
              <Text style={{ color: colors.onDeepMuted, fontSize: 14, textAlign: "right", marginTop: 2 }}>{isAuthenticated ? user?.email : "بياناتك محفوظة على هذا الجهاز"}</Text>
              {isDemo ? <Text style={{ color: colors.goldLight, fontSize: 13, textAlign: "right", marginTop: 4 }}>حساب تجريبي — لا تتم المزامنة مع الخادم</Text> : null}
            </View>
          </View>

          <View style={{ marginTop: 20 }}>
            <JuzTiles tiles={tiles} label={`أتممت قراءة ${tiles.filter((t) => t.done).length} من 30 جزءًا`} />
            <Text style={{ color: colors.onDeepMuted, fontSize: 13, textAlign: "right", marginTop: 8 }}>أتممت قراءة {tiles.filter((t) => t.done).length} من 30 جزءًا</Text>
          </View>

          <View style={{ flexDirection: "row-reverse", marginTop: 18, borderTopWidth: 1, borderTopColor: colors.tileEmpty, paddingTop: 14 }}>
            <Mini label="أيام متتالية" value={readingStreak(reading)} />
            <Mini label="صفحات مقروءة" value={reading.totalPagesRead} divider />
            <Mini label="ختمات مكتملة" value={completed} divider />
          </View>
        </Card>

        <SectionHeader title="تقدّمي" />
        <ListRow title="ختم القرآن" subtitle={kp ? `${active!.title} · ${Math.floor(kp.percent * 100)}%` : "لا توجد خطة نشطة"} icon={Target} onPress={() => router.push("/khatma")} />
        <ListRow title="الإحصاءات" icon={ChartColumn} onPress={() => router.push("/stats")} />
        <ListRow title="المفضلة والعلامات" subtitle={`${favorites} عنصر · ${reading.pageBookmarks.length} علامة`} icon={Heart} onPress={() => router.push("/favorites")} />
        <ListRow title="الإعدادات" icon={Settings} onPress={() => router.push("/settings")} />

        <SectionHeader title="الحساب" />
        {isAuthenticated ? (
          <>
            {!isDemo ? <ListRow title="مزامنة الآن" subtitle={syncMsg ?? "تُزامن القراءة والأهداف تلقائيًا"} icon={RefreshCw} onPress={syncing ? undefined : doSync} showChevron={false} /> : null}
            <View style={{ marginTop: 8 }}>
              <PrimaryButton label="تسجيل الخروج" icon={LogOut} variant="danger" onPress={() => setConfirmLogout(true)} />
            </View>
          </>
        ) : (
          <PrimaryButton label="تسجيل الدخول أو إنشاء حساب" icon={LogIn} onPress={() => router.push("/auth/login")} />
        )}
      </ScreenScroll>

      <BottomSheet visible={confirmLogout} onClose={() => setConfirmLogout(false)} title="تسجيل الخروج؟">
        <Text style={{ color: colors.textSecondary, textAlign: "right", marginBottom: 16, lineHeight: 22 }}>
          يبقى تقدّمك المحلي على هذا الجهاز، ويمكنك الاستمرار كضيف.
        </Text>
        <PrimaryButton
          label="تسجيل الخروج"
          variant="danger"
          onPress={async () => {
            setConfirmLogout(false);
            await logout();
            router.replace("/");
          }}
        />
      </BottomSheet>
    </View>
  );
}

function Mini({ label, value, divider }: { label: string; value: number; divider?: boolean }) {
  const colors = useThemeColors();
  return (
    <View
      style={{ flex: 1, alignItems: "center", borderRightWidth: divider ? 1 : 0, borderRightColor: colors.tileEmpty }}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={{ color: colors.onDeep, fontSize: 24, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{value.toLocaleString("en")}</Text>
      <Text style={{ color: colors.onDeepMuted, fontSize: 13, textAlign: "center" }}>{label}</Text>
    </View>
  );
}
