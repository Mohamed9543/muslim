import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { BookHeart, BookOpen, ChevronLeft, Clock, Compass, Flame, HandHeart, LucideIcon, Repeat, Target } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthStore } from "@/store/authStore";
import { useReadingStore, readingStreak, pagesReadOn } from "@/store/readingStore";
import { useKhatmaStore, computeKhatmaProgress } from "@/store/khatmaStore";
import { useSettingsStore } from "@/store/settingsStore";
import { PrayerBoard } from "@/components/PrayerBoard";
import { JuzTiles } from "@/components/JuzTiles";
import { Card, ScreenScroll, SectionHeader } from "@/components/ui";
import { computeJuzTiles } from "@/utils/juzProgress";
import { countLabel, DAYS } from "@/utils/arabicPlural";
import { formatGregorianArabic, formatHijri } from "@/utils/hijriDate";
import { dailyIndex, localDateKey } from "@/utils/date";
import { dhikrOfTheDay, hadithOfTheDay } from "@/services/contentService";
import { getPageInfo, MUSHAF_EDITION } from "@/services/mushafSource";
import { QURAN_FONT } from "@/utils/fonts";

function getGreeting(): string {
  // "مساء النور" is only correct as a *reply* to "مساء الخير" — never use it to greet first.
  const hour = new Date().getHours();
  return hour >= 4 && hour < 12 ? "صباح الخير" : "مساء الخير";
}

const QUICK_ACTIONS: Array<{ label: string; icon: LucideIcon; href: string }> = [
  { label: "القرآن الكريم", icon: BookOpen, href: "/quran" },
  { label: "مواقيت الصلاة", icon: Clock, href: "/prayer" },
  { label: "اتجاه القبلة", icon: Compass, href: "/qibla" },
  { label: "الأذكار", icon: Repeat, href: "/adhkar" },
  { label: "الأدعية", icon: HandHeart, href: "/duas" },
  { label: "الأحاديث", icon: BookHeart, href: "/hadith" },
];

interface DailyAyah {
  day: string;
  text: string;
  surahName: string;
  surahNumber: number;
  numberInSurah: number;
}

/**
 * Ayah of the day — fetched from alquran.cloud (Hafs, Uthmani script) and labelled as such.
 * Cached per day; hidden entirely when it can't be loaded (no placeholder text).
 */
function useDailyAyah(): DailyAyah | null {
  const [ayah, setAyah] = useState<DailyAyah | null>(null);
  useEffect(() => {
    const day = localDateKey();
    const key = "noor_daily_ayah";
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(key);
        const cached = raw ? (JSON.parse(raw) as DailyAyah) : null;
        if (cached?.day === day) {
          if (!cancelled) setAyah(cached);
          return;
        }
        const n = dailyIndex(6236, new Date(), 3) + 1;
        const { data } = await axios.get(`https://api.alquran.cloud/v1/ayah/${n}/quran-uthmani`, { timeout: 10000 });
        const a = data?.data;
        if (!a?.text) return;
        const value: DailyAyah = {
          day,
          text: String(a.text).replace(/^﻿/, ""),
          surahName: a.surah?.name ?? "",
          surahNumber: a.surah?.number,
          numberInSurah: a.numberInSurah,
        };
        AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
        if (!cancelled) setAyah(value);
      } catch {
        // offline: the card simply isn't shown
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return ayah;
}

/** The six shortcuts as one tiled panel: cells divided by grout lines, not six floating cards. */
function QuickGrid() {
  const colors = useThemeColors();
  return (
    <View style={{ backgroundColor: colors.border, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: "hidden", flexDirection: "row-reverse", flexWrap: "wrap", gap: 1 }}>
      {QUICK_ACTIONS.map((a) => (
        <Pressable
          key={a.href}
          onPress={() => router.push(a.href as any)}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          style={({ pressed }) => ({
            // three per row with 1px grout between cells
            width: "33%",
            flexGrow: 1,
            minHeight: 88,
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            paddingVertical: 12,
            backgroundColor: pressed ? colors.primarySoft : colors.surface,
          })}
        >
          <a.icon size={24} color={colors.primary} strokeWidth={1.75} />
          <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600", textAlign: "center" }}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const reading = useReadingStore();
  const khatma = useKhatmaStore((s) => s.khatmas.find((k) => k.status === "active"));
  const pageGoal = useSettingsStore((s) => s.dailyPageGoal);
  const ayah = useDailyAyah();
  const hadith = useMemo(() => hadithOfTheDay(), []);
  const dhikr = useMemo(() => dhikrOfTheDay(), []);
  const now = new Date();

  const lastPage = reading.lastPage;
  const pageInfo = lastPage ? getPageInfo(lastPage) : null;
  const streak = readingStreak(reading);
  const today = pagesReadOn(reading, localDateKey());
  const kp = khatma ? computeKhatmaProgress(khatma) : null;
  const firstName = user && user.id !== "demo-user" ? user.name?.split(" ")[0] : null;

  // Tiles: an active khatma counts its own pages; otherwise every page ever read here.
  const tiles = useMemo(() => {
    const pages = khatma ? khatma.readPages ?? [] : Object.values(reading.history).flat();
    return computeJuzTiles(pages, lastPage);
  }, [khatma, reading.history, lastPage]);
  const juzDone = tiles.filter((t) => t.done).length;
  const tilesLabel = khatma ? `أتممت ${juzDone} من 30 جزءًا في الختمة` : `أتممت قراءة ${juzDone} من 30 جزءًا`;

  return (
    <ScreenScroll contentStyle={{ paddingTop: insets.top + 16 }}>
      {/* Welcome */}
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.primary, fontSize: 15, fontWeight: "600", textAlign: "right" }}>
            {getGreeting()}
            {firstName ? `، ${firstName}` : ""}
          </Text>
          <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 34, fontWeight: "800", textAlign: "right", lineHeight: 50 }}>
            نور
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 14, textAlign: "right" }}>
            {formatGregorianArabic(now)} · {formatHijri(now)}
          </Text>
        </View>
        {streak > 0 ? (
          <Pressable
            onPress={() => router.push("/stats")}
            accessibilityRole="button"
            accessibilityLabel={`قراءة متتالية منذ ${countLabel(streak, DAYS)}. فتح الإحصاءات`}
            style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", gap: 6, paddingHorizontal: 14, minHeight: 44, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1, marginTop: 4 })}
          >
            <Flame size={16} color={colors.gold} />
            <Text style={{ color: colors.textPrimary, fontWeight: "700", fontSize: 14 }}>{countLabel(streak, DAYS)}</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Continue reading — the screen's one emerald field */}
      <Card
        tone="primary"
        onPress={() => router.push(lastPage ? `/quran/qaloon?page=${lastPage}` : "/quran/qaloon")}
        accessibilityLabel={lastPage ? `متابعة القراءة من صفحة ${lastPage}` : "ابدأ القراءة في المصحف"}
      >
        <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "700", textAlign: "right" }}>
          {lastPage ? "متابعة القراءة" : "ابدأ القراءة"} · {MUSHAF_EDITION.title}
        </Text>
        <Text style={{ color: colors.onDeep, fontSize: 26, fontWeight: "800", textAlign: "right", lineHeight: 40, marginTop: 4 }}>
          {pageInfo ? pageInfo.surahs.slice(0, 2).map((s) => `سورة ${s.shortName}`).join(" · ") : "سورة الفاتحة"}
        </Text>
        <Text style={{ color: colors.onDeepMuted, fontSize: 14, textAlign: "right", fontVariant: ["tabular-nums"] }}>
          {pageInfo ? `الصفحة ${pageInfo.page} · الجزء ${pageInfo.juz} · الحزب ${pageInfo.hizb}` : MUSHAF_EDITION.subtitle}
        </Text>

        <View style={{ marginTop: 18 }}>
          <JuzTiles tiles={tiles} label={tilesLabel} />
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginTop: 8, gap: 8 }}>
            <Text style={{ color: colors.onDeepMuted, fontSize: 13 }}>{tilesLabel}</Text>
            <Text style={{ color: colors.onDeepMuted, fontSize: 13, fontVariant: ["tabular-nums"] }}>
              {kp ? `وِرد اليوم ${kp.todayPages}/${kp.dailyTarget}` : `اليوم ${today}/${pageGoal} صفحات`}
            </Text>
          </View>
        </View>

        <View
          style={{ marginTop: 16, minHeight: 52, borderRadius: 16, backgroundColor: colors.goldLight, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 8 }}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <BookOpen size={20} color={colors.deep} />
          <Text style={{ color: colors.deep, fontSize: 17, fontWeight: "800" }}>{lastPage ? `تابع من الصفحة ${lastPage}` : "افتح المصحف"}</Text>
        </View>
      </Card>

      {/* Today's prayers */}
      <SectionHeader title="الصلاة اليوم" action={{ label: "كل المواقيت", onPress: () => router.push("/(tabs)/prayer") }} />
      <PrayerBoard />

      {/* Shortcuts */}
      <SectionHeader title="الوصول السريع" action={{ label: "ختم القرآن", onPress: () => router.push("/khatma") }} />
      <QuickGrid />

      {/* Daily content */}
      {ayah ? (
        <>
          <SectionHeader title="آية اليوم" />
          <Card onPress={() => router.push(`/quran/${ayah.surahNumber}?ayah=${ayah.numberInSurah}`)} accessibilityLabel={`آية اليوم من ${ayah.surahName}`}>
            <Text style={{ color: colors.textPrimary, fontFamily: QURAN_FONT, fontSize: 24, lineHeight: 50, textAlign: "center", writingDirection: "rtl" }}>
              {ayah.text} ﴿{ayah.numberInSurah}﴾
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 8 }}>
              {ayah.surahName} · الآية {ayah.numberInSurah} — النص برواية حفص عن عاصم (alquran.cloud)
            </Text>
          </Card>
        </>
      ) : null}

      {dhikr ? (
        <>
          <SectionHeader title="ذكر اليوم" />
          <Card onPress={() => router.push("/adhkar/category/tasbeeh")} accessibilityLabel="ذكر اليوم">
            <Text numberOfLines={6} style={{ color: colors.textPrimary, fontSize: 17, lineHeight: 32, textAlign: "right" }}>
              {dhikr.text}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 8 }}>
              {dhikr.reference}
              {dhikr.repeat > 1 ? ` · ${dhikr.repeat} مرة` : ""}
            </Text>
          </Card>
        </>
      ) : null}

      <SectionHeader title="حديث اليوم" />
      <Card onPress={() => router.push(`/hadith/nawawi-${hadith.n}`)} accessibilityLabel="حديث اليوم">
        <Text numberOfLines={5} style={{ color: colors.textPrimary, fontSize: 17, lineHeight: 32, textAlign: "right" }}>
          {hadith.text}
        </Text>
        <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{hadith.reference}</Text>
          <ChevronLeft size={16} color={colors.textMuted} />
        </View>
      </Card>

      <Pressable onPress={() => router.push("/stats")} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, marginTop: 20, opacity: pressed ? 0.6 : 1 })}>
        <Target size={16} color={colors.primary} />
        <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 15 }}>إحصاءاتي وأهدافي اليومية</Text>
      </Pressable>
    </ScreenScroll>
  );
}
