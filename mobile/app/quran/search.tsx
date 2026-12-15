import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Search, X } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { IconButton, SegmentedControl, SourceNote, StateView, useLayout } from "@/components/ui";
import quranService from "@/services/quranService";
import { JUZ, SURAHS } from "@/data/quranIndex";
import { MUSHAF_FIRST_PAGE, MUSHAF_LAST_PAGE, getPageInfo, mushafPageForAyah, mushafPageForJuz, mushafPageForSurah, searchSurahs } from "@/services/mushafSource";
import type { QuranSearchResult } from "@/types/quran";

type Mode = "text" | "surah" | "page" | "juz";

const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

function openPage(page: number) {
  router.push({ pathname: "/quran/qaloon", params: { page: String(page) } });
}

export default function QuranSearchScreen() {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  const [mode, setMode] = useState<Mode>("text");
  const [input, setInput] = useState("");
  const [result, setResult] = useState<QuranSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runTextSearch = async () => {
    const q = input.trim();
    if (q.length < 2) {
      setError("اكتب كلمتين أو حرفين على الأقل");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResult(await quranService.searchQuran(q));
    } catch (e: any) {
      // The API answers 404 when nothing matches.
      if (e?.response?.status === 404) setResult({ count: 0, matches: [] });
      else setError("تعذر إجراء البحث. البحث في النص يحتاج اتصالًا بالإنترنت.");
    } finally {
      setLoading(false);
    }
  };

  const surahResults = useMemo(() => (mode === "surah" ? searchSurahs(input) : []), [mode, input]);
  const pageNumber = parseInt(toLatinDigits(input), 10);
  const validPage = !Number.isNaN(pageNumber) && pageNumber >= 1 && pageNumber <= MUSHAF_LAST_PAGE ? Math.max(MUSHAF_FIRST_PAGE, pageNumber) : null;

  const placeholder = mode === "text" ? "كلمة أو عبارة من القرآن" : mode === "surah" ? "اسم السورة أو رقمها" : mode === "page" ? `رقم الصفحة (${MUSHAF_FIRST_PAGE}–${MUSHAF_LAST_PAGE})` : "رقم الجزء (1–30)";

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="البحث في القرآن" />
      <View style={{ padding: gutter, paddingBottom: 8, width: "100%", maxWidth, alignSelf: "center" }}>
        <SegmentedControl<Mode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError(null);
          }}
          options={[
            { value: "text", label: "النص" },
            { value: "surah", label: "السورة" },
            { value: "page", label: "الصفحة" },
            { value: "juz", label: "الجزء" },
          ]}
        />
        <View style={{ flexDirection: "row-reverse", alignItems: "center", marginTop: 12, backgroundColor: colors.surface, borderColor: error ? colors.danger : colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12 }}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={input}
            onChangeText={(t) => {
              setInput(t);
              setError(null);
            }}
            onSubmitEditing={() => {
              if (mode === "text") runTextSearch();
              else if (mode === "page" && validPage) openPage(validPage);
            }}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            keyboardType={mode === "page" || mode === "juz" ? "number-pad" : "default"}
            returnKeyType="search"
            accessibilityLabel={placeholder}
            style={{ flex: 1, minHeight: 48, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8, fontSize: 16 }}
          />
          {input ? <IconButton icon={X} label="مسح" onPress={() => setInput("")} size={16} /> : null}
        </View>
        {error ? <Text style={{ color: colors.danger, fontSize: 13, textAlign: "right", marginTop: 6 }}>{error}</Text> : null}
        {mode === "text" ? (
          <View style={{ marginTop: 8 }}>
            <SourceNote>يتم البحث في نص رواية حفص عن عاصم (الرسم الإملائي) عبر alquran.cloud، ثم تُفتح الآية في صفحتها من مصحف قالون.</SourceNote>
          </View>
        ) : null}
      </View>

      {mode === "text" ? (
        loading ? (
          <StateView kind="loading" title="جارٍ البحث..." />
        ) : !result ? (
          <StateView kind="empty" icon={Search} title="ابحث في آيات القرآن الكريم" description="اكتب كلمة ثم اضغط بحث." />
        ) : result.count === 0 ? (
          <StateView kind="empty" title="لا توجد نتائج" description="جرّب كتابة الكلمة دون تشكيل." />
        ) : (
          <FlatList
            data={result.matches}
            keyExtractor={(m) => String(m.number)}
            contentContainerStyle={{ padding: gutter, paddingTop: 0, width: "100%", maxWidth, alignSelf: "center" }}
            ListHeaderComponent={<Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right", marginBottom: 8 }}>{result.count} نتيجة</Text>}
            renderItem={({ item }) => {
              const page = mushafPageForAyah(item.surah.number, item.numberInSurah);
              return (
                <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 8 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 18, lineHeight: 34, textAlign: "right", fontFamily: "AmiriQuran_400Regular" }}>{item.text}</Text>
                  <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      سورة {SURAHS[item.surah.number - 1]?.shortName ?? item.surah.name} · الآية {item.numberInSurah}
                    </Text>
                    <View style={{ flexDirection: "row-reverse", gap: 8 }}>
                      <Pressable onPress={() => openPage(page)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 12, borderRadius: 10, justifyContent: "center", backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 })}>
                        <Text style={{ color: colors.onPrimary, fontSize: 12, fontWeight: "700" }}>المصحف ص {page}</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => router.push({ pathname: "/quran/[surah]", params: { surah: String(item.surah.number), ayah: String(item.numberInSurah) } })}
                        accessibilityRole="button"
                        style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 12, borderRadius: 10, justifyContent: "center", backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.8 : 1 })}
                      >
                        <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "700" }}>النص</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )
      ) : mode === "surah" ? (
        <FlatList
          data={surahResults}
          keyExtractor={(s) => String(s.number)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: gutter, paddingTop: 0, width: "100%", maxWidth, alignSelf: "center" }}
          renderItem={({ item }) => (
            <ResultRow title={`${item.number}. سورة ${item.shortName}`} subtitle={`${item.numberOfAyahs} آية · صفحة ${mushafPageForSurah(item.number)}`} onPress={() => openPage(mushafPageForSurah(item.number))} />
          )}
          ListEmptyComponent={<StateView kind="empty" title="لا توجد سورة بهذا الاسم" />}
        />
      ) : mode === "page" ? (
        <View style={{ padding: gutter, width: "100%", maxWidth, alignSelf: "center" }}>
          {validPage ? (
            <ResultRow
              title={`الصفحة ${validPage}`}
              subtitle={`${getPageInfo(validPage).surahs.map((s) => s.shortName).join("، ")} · الجزء ${getPageInfo(validPage).juz}`}
              onPress={() => openPage(validPage)}
            />
          ) : input ? (
            <Text style={{ color: colors.danger, textAlign: "right" }}>رقم الصفحة يجب أن يكون بين {MUSHAF_FIRST_PAGE} و {MUSHAF_LAST_PAGE}</Text>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={JUZ.filter((j) => !input || String(j.number).startsWith(toLatinDigits(input).trim()))}
          keyExtractor={(j) => String(j.number)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: gutter, paddingTop: 0, width: "100%", maxWidth, alignSelf: "center" }}
          renderItem={({ item }) => {
            const page = mushafPageForJuz(item.number);
            return <ResultRow title={`الجزء ${item.number}`} subtitle={`يبدأ من ${getPageInfo(page).surahs[0]?.shortName} · صفحة ${page}`} onPress={() => openPage(page)} />;
          }}
        />
      )}
    </View>
  );
}

function ResultRow({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ minHeight: 60, justifyContent: "center", paddingHorizontal: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600", textAlign: "right" }}>{title}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>{subtitle}</Text>
    </Pressable>
  );
}
