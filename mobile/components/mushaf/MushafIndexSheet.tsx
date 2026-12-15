import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { Bookmark, Search } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { BottomSheet, PrimaryButton, SegmentedControl } from "@/components/ui";
import { JUZ, HIZB } from "@/data/quranIndex";
import {
  MUSHAF_FIRST_PAGE,
  MUSHAF_LAST_PAGE,
  mushafPageForJuz,
  mushafPageForSurah,
  searchSurahs,
} from "@/services/mushafSource";
import { describePage, useReadingStore } from "@/store/readingStore";

type Tab = "surah" | "juz" | "bookmarks" | "page";

interface Props {
  visible: boolean;
  onClose: () => void;
  onGoTo: (page: number) => void;
  initialTab?: Tab;
  currentPage: number;
}

export function MushafIndexSheet({ visible, onClose, onGoTo, initialTab = "surah", currentPage }: Props) {
  const colors = useThemeColors();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState("");
  const [pageInput, setPageInput] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);
  const bookmarks = useReadingStore((s) => s.pageBookmarks);
  const surahs = useMemo(() => searchSurahs(query), [query]);

  React.useEffect(() => {
    if (visible) setTab(initialTab);
  }, [visible, initialTab]);

  const go = (page: number) => {
    onGoTo(page);
    onClose();
  };

  const submitPage = () => {
    const n = parseInt(pageInput.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))), 10);
    if (Number.isNaN(n) || n < 1 || n > MUSHAF_LAST_PAGE) {
      setPageError(`أدخل رقم صفحة بين ${MUSHAF_FIRST_PAGE} و ${MUSHAF_LAST_PAGE}`);
      return;
    }
    setPageError(null);
    go(Math.max(MUSHAF_FIRST_PAGE, n));
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="فهرس المصحف" scroll={false}>
      <View style={{ marginBottom: 12 }}>
        <SegmentedControl<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "surah", label: "السور" },
            { value: "juz", label: "الأجزاء" },
            { value: "bookmarks", label: "العلامات" },
            { value: "page", label: "صفحة" },
          ]}
        />
      </View>

      {tab === "surah" ? (
        <View style={{ flexShrink: 1 }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.surfaceAlt, borderRadius: 12, paddingHorizontal: 12, marginBottom: 8 }}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="اسم السورة أو رقمها"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="بحث عن سورة"
              style={{ flex: 1, minHeight: 44, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8 }}
            />
          </View>
          <FlatList
            data={surahs}
            keyExtractor={(s) => String(s.number)}
            style={{ maxHeight: 420 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => go(mushafPageForSurah(item.number))}
                accessibilityRole="button"
                accessibilityLabel={`سورة ${item.shortName}، صفحة ${mushafPageForSurah(item.number)}`}
                style={({ pressed }) => ({
                  flexDirection: "row-reverse",
                  alignItems: "center",
                  minHeight: 52,
                  borderBottomWidth: 1,
                  borderColor: colors.border,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text style={{ width: 36, color: colors.gold, fontWeight: "700", textAlign: "center" }}>{item.number}</Text>
                <Text style={{ flex: 1, color: colors.textPrimary, fontSize: 15, fontWeight: "600", textAlign: "right" }}>{item.shortName}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>ص {mushafPageForSurah(item.number)}</Text>
              </Pressable>
            )}
            ListEmptyComponent={<Text style={{ color: colors.textMuted, textAlign: "center", padding: 24 }}>لا توجد سورة بهذا الاسم</Text>}
          />
        </View>
      ) : null}

      {tab === "juz" ? (
        <FlatList
          data={JUZ}
          keyExtractor={(j) => String(j.number)}
          numColumns={3}
          style={{ maxHeight: 440 }}
          columnWrapperStyle={{ flexDirection: "row-reverse", gap: 8 }}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => {
            const page = mushafPageForJuz(item.number);
            const active = currentPage >= page && (item.number === 30 || currentPage < mushafPageForJuz(item.number + 1));
            return (
              <Pressable
                onPress={() => go(page)}
                accessibilityRole="button"
                accessibilityLabel={`الجزء ${item.number}، صفحة ${page}`}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 64,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? colors.primary : colors.surfaceAlt,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.textPrimary, fontSize: 15, fontWeight: "700" }}>الجزء {item.number}</Text>
                <Text style={{ color: active ? colors.onPrimary : colors.textMuted, fontSize: 11 }}>
                  ص {page} · الحزب {HIZB[(item.number - 1) * 2]?.number}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : null}

      {tab === "bookmarks" ? (
        bookmarks.length === 0 ? (
          <View style={{ alignItems: "center", paddingVertical: 32 }}>
            <Bookmark size={28} color={colors.textMuted} />
            <Text style={{ color: colors.textPrimary, fontWeight: "700", marginTop: 10 }}>لا توجد علامات بعد</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4, textAlign: "center" }}>استخدم زر العلامة في شريط الأدوات لحفظ الصفحة الحالية.</Text>
          </View>
        ) : (
          <FlatList
            data={bookmarks}
            keyExtractor={(b) => String(b.page)}
            style={{ maxHeight: 440 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => go(item.page)}
                accessibilityRole="button"
                style={({ pressed }) => ({ minHeight: 56, borderBottomWidth: 1, borderColor: colors.border, justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: "600", textAlign: "right" }}>{describePage(item.page)}</Text>
                {item.note ? <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>{item.note}</Text> : null}
              </Pressable>
            )}
          />
        )
      ) : null}

      {tab === "page" ? (
        <View style={{ paddingVertical: 8 }}>
          <Text style={{ color: colors.textSecondary, textAlign: "right", marginBottom: 8 }}>
            رقم الصفحة ({MUSHAF_FIRST_PAGE}–{MUSHAF_LAST_PAGE})
          </Text>
          <TextInput
            value={pageInput}
            onChangeText={(t) => {
              setPageInput(t);
              setPageError(null);
            }}
            keyboardType="number-pad"
            placeholder={String(currentPage)}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="رقم الصفحة"
            onSubmitEditing={submitPage}
            returnKeyType="go"
            style={{
              minHeight: 52,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: pageError ? colors.danger : colors.border,
              backgroundColor: colors.background,
              color: colors.textPrimary,
              fontSize: 20,
              textAlign: "center",
            }}
          />
          {pageError ? <Text style={{ color: colors.danger, marginTop: 6, textAlign: "right", fontSize: 13 }}>{pageError}</Text> : null}
          <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 8, lineHeight: 18 }}>
            في هذه الطبعة تبدأ الفاتحة في الصفحة ٢ مع أول سورة البقرة، ولا توجد صفحة ١ مستقلة.
          </Text>
          <View style={{ marginTop: 16 }}>
            <PrimaryButton label="انتقال" onPress={submitPage} />
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}

export default MushafIndexSheet;
