import React, { useMemo, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookHeart, Heart, Library, Search, Sparkles } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { Card, ListRow, ScreenScroll, SectionHeader, SourceNote } from "@/components/ui";
import { COLLECTIONS, HADITH_SOURCE_NOTE, searchLocalHadith, hadithReference } from "@/services/hadithLibrary";
import { hadithOfTheDay } from "@/services/contentService";
import { useFavoritesStore } from "@/store/favoritesStore";

export default function HadithTab() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const daily = useMemo(() => hadithOfTheDay(), []);
  const results = useMemo(() => searchLocalHadith(query), [query]);
  const favCount = useFavoritesStore((s) => s.items.filter((i) => i.kind === "hadith").length);
  const searching = query.trim().length >= 2;

  return (
    <ScreenScroll contentStyle={{ paddingTop: insets.top + 12 }}>
      <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 24, fontWeight: "700", textAlign: "right", marginBottom: 12 }}>
        الأحاديث النبوية
      </Text>

      <View style={{ flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, marginBottom: 16 }}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث في الأربعين النووية والقدسية"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="بحث في الأحاديث"
          style={{ flex: 1, minHeight: 48, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8, fontSize: 15 }}
        />
      </View>

      {searching ? (
        <>
          <SectionHeader title={`نتائج البحث (${results.length})`} />
          {results.length === 0 ? <Text style={{ color: colors.textMuted, textAlign: "center", marginVertical: 24 }}>لا توجد نتائج. يشمل البحث دون اتصال الأربعين النووية والقدسية؛ وللبحث في كتاب آخر افتح الباب المطلوب.</Text> : null}
          {results.map((h) => (
            <Card key={`${h.collection}-${h.number}`} style={{ marginBottom: 10 }} onPress={() => router.push(`/hadith/${h.collection}-${h.number}`)} accessibilityLabel={hadithReference(h)}>
              <Text numberOfLines={4} style={{ color: colors.textPrimary, fontSize: 16, lineHeight: 30, textAlign: "right" }}>
                {h.text}
              </Text>
              <Text style={{ color: colors.primary, fontSize: 12, textAlign: "right", marginTop: 6 }}>{hadithReference(h)}</Text>
            </Card>
          ))}
        </>
      ) : (
        <>
          <Card tone="primary" onPress={() => router.push(`/hadith/nawawi-${daily.n}`)} accessibilityLabel="حديث اليوم">
            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Sparkles size={16} color={colors.goldLight} />
              <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "700" }}>حديث اليوم</Text>
            </View>
            <Text numberOfLines={6} style={{ color: colors.onDeep, fontSize: 17, lineHeight: 32, textAlign: "right" }}>
              {daily.text}
            </Text>
            <Text style={{ color: colors.onDeepMuted, fontSize: 12, textAlign: "right", marginTop: 8 }}>{daily.reference} · اضغط للقراءة كاملًا</Text>
          </Card>

          <SectionHeader title="كتب الحديث" />
          {COLLECTIONS.map((c) => (
            <ListRow
              key={c.key}
              title={c.name}
              subtitle={c.key === "nawawi" || c.key === "qudsi" ? `${c.total} حديثًا · متاح دون اتصال` : `${c.sections.length} كتابًا · ${c.total.toLocaleString("en")} حديث`}
              icon={c.key === "nawawi" || c.key === "qudsi" ? BookHeart : Library}
              onPress={() => router.push(c.key === "nawawi" || c.key === "qudsi" ? `/hadith/category/${c.key}-1` : `/hadith/category/${c.key}`)}
            />
          ))}

          <SectionHeader title="المحفوظات" />
          <ListRow title="الأحاديث المفضلة" subtitle={favCount ? `${favCount} حديث` : "لم تحفظ أحاديث بعد"} icon={Heart} onPress={() => router.push("/favorites?tab=hadith")} />
        </>
      )}

      <View style={{ marginTop: 16 }}>
        <SourceNote>{HADITH_SOURCE_NOTE}</SourceNote>
      </View>
    </ScreenScroll>
  );
}
