import React, { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import {
  AlarmClock,
  BedDouble,
  CheckCircle2,
  CloudRain,
  HandHeart,
  House,
  Landmark,
  LucideIcon,
  Plane,
  Repeat,
  Search,
  Sparkles,
  Stethoscope,
  Sunrise,
  Utensils,
  HeartCrack,
  BookOpen,
  ChevronLeft,
} from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { Card, ListRow, ScreenScroll, SectionHeader, SourceNote } from "@/components/ui";
import { useDhikrStore } from "@/store/dhikrStore";
import { Khatam } from "@/components/JuzTiles";
import { ADHKAR_CATEGORIES, DUA_CATEGORIES, HISN_SOURCE, categoryItems, hisnReference, searchHisn } from "@/services/contentService";
import { localDateKey } from "@/utils/date";

const ICONS: Record<string, LucideIcon> = {
  "adhkar:morning-evening": Sunrise,
  "adhkar:after-prayer": Landmark,
  "adhkar:sleep": BedDouble,
  "adhkar:waking": AlarmClock,
  "adhkar:tasbeeh": Sparkles,
  "adhkar:istighfar": HandHeart,
  "adhkar:general": BookOpen,
  "duas:morning-evening": Sunrise,
  "duas:travel": Plane,
  "duas:food": Utensils,
  "duas:sleep": BedDouble,
  "duas:mosque": Landmark,
  "duas:distress": HeartCrack,
  "duas:prayer": HandHeart,
  "duas:home": House,
  "duas:illness": Stethoscope,
  "duas:weather": CloudRain,
  "duas:general": BookOpen,
};

export function HisnIndexView({ kind }: { kind: "adhkar" | "duas" }) {
  const colors = useThemeColors();
  const [query, setQuery] = useState("");
  const completions = useDhikrStore((s) => s.completions[localDateKey()] ?? []);
  const tasbeeh = useDhikrStore((s) => s.tasbeeh);
  const categories = kind === "adhkar" ? ADHKAR_CATEGORIES : DUA_CATEGORIES;
  const results = useMemo(() => searchHisn(query), [query]);
  const doneCount = categories.filter((c) => completions.includes(c.id)).length;
  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, categoryItems(c).length])), [categories]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title={kind === "adhkar" ? "الأذكار" : "الأدعية"} />
      <ScreenScroll>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, marginBottom: 16 }}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={kind === "adhkar" ? "ابحث في الأذكار" : "ابحث في الأدعية"}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="بحث"
            style={{ flex: 1, minHeight: 48, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8, fontSize: 15 }}
          />
        </View>

        {query.trim().length >= 2 ? (
          <>
            <SectionHeader title={`نتائج البحث (${results.length})`} />
            {results.length === 0 ? <Text style={{ color: colors.textMuted, textAlign: "center", marginVertical: 24 }}>لا توجد نتائج مطابقة</Text> : null}
            {results.map((r) => (
              <Card key={r.id} style={{ marginBottom: 10 }}>
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "700", textAlign: "right", marginBottom: 6 }}>{r.chapterTitle}</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 17, lineHeight: 32, textAlign: "right" }} selectable>
                  {r.text}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 6 }}>{hisnReference(r)}</Text>
              </Card>
            ))}
          </>
        ) : (
          <>
            {kind === "adhkar" ? (
              <Card tone="primary" style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "baseline" }}>
                  <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "700" }}>ورد اليوم</Text>
                  <Text style={{ color: colors.onDeepMuted, fontSize: 13, fontVariant: ["tabular-nums"] }}>
                    {doneCount} من {categories.length}
                  </Text>
                </View>
                <Text style={{ color: colors.onDeep, fontSize: 20, fontWeight: "800", textAlign: "right", marginTop: 4, marginBottom: 14 }}>
                  {doneCount === categories.length ? "أتممت أذكار اليوم كلها" : doneCount === 0 ? "ابدأ بأذكار الصباح" : `أتممت ${doneCount} من أقسام الأذكار اليوم`}
                </Text>
                <View
                  style={{ flexDirection: "row-reverse", gap: 6 }}
                  accessible
                  accessibilityRole="progressbar"
                  accessibilityLabel={`أذكار اليوم: أتممت ${doneCount} من ${categories.length} أقسام`}
                  accessibilityValue={{ min: 0, max: categories.length, now: doneCount }}
                >
                  {categories.map((c) => {
                    const done = completions.includes(c.id);
                    return (
                      <View key={c.id} style={{ flex: 1, aspectRatio: 1, maxHeight: 44, borderRadius: 4, backgroundColor: done ? colors.tileDone : colors.tileEmpty, alignItems: "center", justifyContent: "center" }}>
                        {done ? <Khatam size={14} color={colors.goldLight} /> : null}
                      </View>
                    );
                  })}
                </View>
                <Pressable
                  onPress={() => router.push("/adhkar/tasbeeh")}
                  accessibilityRole="button"
                  accessibilityLabel={`المسبحة الإلكترونية، العدد الحالي ${tasbeeh.count} من ${tasbeeh.target}`}
                  style={({ pressed }) => ({
                    flexDirection: "row-reverse",
                    alignItems: "center",
                    gap: 12,
                    marginTop: 18,
                    paddingTop: 14,
                    minHeight: 56,
                    borderTopWidth: 1,
                    borderTopColor: colors.tileEmpty,
                    opacity: pressed ? 0.75 : 1,
                  })}
                >
                  <View style={{ width: 44, height: 44, borderRadius: 6, backgroundColor: colors.tileEmpty, alignItems: "center", justifyContent: "center" }}>
                    <Repeat size={22} color={colors.goldLight} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.onDeep, fontSize: 17, fontWeight: "700", textAlign: "right" }}>المسبحة الإلكترونية</Text>
                    <Text style={{ color: colors.onDeepMuted, fontSize: 13, textAlign: "right", fontVariant: ["tabular-nums"] }}>
                      العدد الحالي {tasbeeh.count} · الهدف {tasbeeh.target}
                    </Text>
                  </View>
                  <ChevronLeft size={20} color={colors.onDeepMuted} />
                </Pressable>
              </Card>
            ) : null}
            <SectionHeader title="الأقسام" />
            {categories.map((c) => {
              const done = completions.includes(c.id);
              return (
                <ListRow
                  key={c.id}
                  title={c.title}
                  subtitle={`${c.description} · ${counts[c.id]} ${kind === "adhkar" ? "ذكرًا" : "دعاءً"}`}
                  icon={ICONS[`${kind}:${c.id}`] ?? BookOpen}
                  onPress={() => router.push(`/${kind}/category/${c.id}`)}
                  trailing={done ? <CheckCircle2 size={20} color={colors.success} accessibilityLabel="مكتمل اليوم" /> : undefined}
                />
              );
            })}
          </>
        )}
        <View style={{ marginTop: 16 }}>
          <SourceNote>{`جميع النصوص من كتاب «${HISN_SOURCE.book}» للشيخ ${HISN_SOURCE.author}، مع رقم كل ذكر في الكتاب.`}</SourceNote>
        </View>
      </ScreenScroll>
    </View>
  );
}

export default HisnIndexView;

