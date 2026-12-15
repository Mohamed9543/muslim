import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronLeft, Search } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { SourceNote, StateView, useLayout } from "@/components/ui";
import { GradeBadges } from "@/components/content/GradeBadges";
import { HADITH_SOURCE_NOTE, HadithEntry, filterEntries, getCollection, getSection } from "@/services/hadithLibrary";

/**
 * Two levels in one route:
 *   /hadith/category/bukhari    → list of books (sections) of the collection
 *   /hadith/category/bukhari-2  → hadiths of book 2
 */
export default function HadithCollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [key, sectionRaw] = String(id).split("-");
  const collection = getCollection(key);
  const section = sectionRaw ? Number(sectionRaw) : null;

  if (!collection) {
    return <Missing />;
  }
  return section ? <SectionHadiths collectionKey={key} section={section} /> : <SectionList collectionKey={key} />;
}

function Missing() {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="الأحاديث" />
      <StateView kind="empty" title="الكتاب غير موجود" />
    </View>
  );
}

function SectionList({ collectionKey }: { collectionKey: string }) {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  const collection = getCollection(collectionKey)!;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title={collection.name} />
      <FlatList
        data={collection.sections}
        keyExtractor={(s) => String(s.n)}
        contentContainerStyle={{ padding: gutter, paddingBottom: 32, width: "100%", maxWidth, alignSelf: "center" }}
        ListHeaderComponent={<Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginBottom: 10 }}>عناوين الكتب كما وردت في المجموعة (بالإنجليزية). يُحمَّل كل كتاب عند فتحه ويُحفظ للقراءة دون اتصال.</Text>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/hadith/category/${collectionKey}-${item.n}`)}
            accessibilityRole="button"
            accessibilityLabel={`الكتاب ${item.n}، ${item.title}، الأحاديث ${item.first} إلى ${item.last}`}
            style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 })}
          >
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center", marginLeft: 12 }}>
              <Text style={{ color: colors.primary, fontWeight: "700" }}>{item.n}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600", textAlign: "right", writingDirection: "ltr" }}>{item.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
                الأحاديث {item.first}–{item.last}
              </Text>
            </View>
            <ChevronLeft size={18} color={colors.textMuted} />
          </Pressable>
        )}
      />
    </View>
  );
}

function SectionHadiths({ collectionKey, section }: { collectionKey: string; section: number }) {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  const collection = getCollection(collectionKey)!;
  const meta = collection.sections.find((s) => s.n === section);
  const [entries, setEntries] = useState<HadithEntry[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setError(false);
    setEntries(null);
    try {
      setEntries(await getSection(collectionKey, section));
    } catch {
      setError(true);
    }
  }, [collectionKey, section]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => (entries ? filterEntries(entries, query) : []), [entries, query]);
  const title = collectionKey === "nawawi" || collectionKey === "qudsi" ? collection.name : `${collection.name} · الكتاب ${section}`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title={title} />
      {error ? (
        <StateView kind="offline" title="تعذر تحميل الأحاديث" description="هذا الكتاب لم يُحفظ بعد على جهازك. تحقق من الاتصال ثم أعد المحاولة." action={{ label: "إعادة المحاولة", onPress: load }} />
      ) : !entries ? (
        <StateView kind="loading" title="جارٍ تحميل الأحاديث..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(h) => String(h.number)}
          initialNumToRender={8}
          contentContainerStyle={{ padding: gutter, paddingBottom: 32, width: "100%", maxWidth, alignSelf: "center" }}
          ListHeaderComponent={
            <View>
              {meta && meta.title && collectionKey !== "nawawi" && collectionKey !== "qudsi" ? (
                <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right", marginBottom: 8, writingDirection: "ltr" }}>{meta.title}</Text>
              ) : null}
              <View style={{ flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, marginBottom: 12 }}>
                <Search size={18} color={colors.textMuted} />
                <TextInput value={query} onChangeText={setQuery} placeholder="ابحث في هذا الكتاب" placeholderTextColor={colors.textMuted} accessibilityLabel="بحث في الكتاب" style={{ flex: 1, minHeight: 46, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8 }} />
              </View>
            </View>
          }
          ListEmptyComponent={<Text style={{ color: colors.textMuted, textAlign: "center", marginTop: 24 }}>لا توجد نتائج</Text>}
          ListFooterComponent={<SourceNote>{HADITH_SOURCE_NOTE}</SourceNote>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/hadith/${collectionKey}-${item.number}`)}
              accessibilityRole="button"
              accessibilityLabel={`الحديث رقم ${item.number}`}
              style={({ pressed }) => ({ padding: 16, marginBottom: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 })}
            >
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "700", textAlign: "right", marginBottom: 6 }}>رقم {item.number}</Text>
              <Text numberOfLines={5} style={{ color: colors.textPrimary, fontSize: 16, lineHeight: 30, textAlign: "right" }}>
                {item.text}
              </Text>
              <GradeBadges grades={item.grades} compact />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
