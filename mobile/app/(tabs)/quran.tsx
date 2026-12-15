import React, { memo, useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookOpen, BookText, Bookmark, Hash, Search, X } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { Card, IconButton, SegmentedControl, StateView, useLayout } from "@/components/ui";
import { MushafIndexSheet } from "@/components/mushaf/MushafIndexSheet";
import { JUZ, SurahIndexEntry } from "@/data/quranIndex";
import { MUSHAF_EDITION, MUSHAF_FIRST_PAGE, getPageInfo, mushafPageForJuz, mushafPageForSurah, searchSurahs } from "@/services/mushafSource";
import { describePage, useReadingStore } from "@/store/readingStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useKhatmaStore } from "@/store/khatmaStore";
import { JuzTiles } from "@/components/JuzTiles";
import { computeJuzTiles } from "@/utils/juzProgress";

type Tab = "surah" | "juz" | "bookmarks";

function openMushaf(page: number) {
  router.push({ pathname: "/quran/qaloon", params: { page: String(page) } });
}

export default function QuranTab() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { gutter, maxWidth } = useLayout();
  const [tab, setTab] = useState<Tab>("surah");
  const [query, setQuery] = useState("");
  const [goToOpen, setGoToOpen] = useState(false);
  const lastPage = useReadingStore((s) => s.lastPage);
  const bookmarks = useReadingStore((s) => s.pageBookmarks);
  const defaultReader = useSettingsStore((s) => s.defaultReader);

  const surahs = useMemo(() => searchSurahs(query), [query]);
  const currentSurah = lastPage ? getPageInfo(lastPage).surahs[0]?.number : undefined;

  const openSurah = useCallback(
    (n: number) => {
      if (defaultReader === "text") router.push(`/quran/${n}`);
      else openMushaf(mushafPageForSurah(n));
    },
    [defaultReader]
  );

  const header = (
    <View>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <View>
          <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 24, fontWeight: "700", textAlign: "right" }}>
            القرآن الكريم
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right" }}>{MUSHAF_EDITION.subtitle}</Text>
        </View>
        <IconButton icon={Search} label="البحث في القرآن" onPress={() => router.push("/quran/search")} />
      </View>

      <ContinueCard lastPage={lastPage} />

      <View style={{ flexDirection: "row-reverse", gap: 8, marginTop: 12 }}>
        <View style={{ flex: 1, flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12 }}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              if (t && tab !== "surah") setTab("surah");
            }}
            placeholder="ابحث باسم السورة أو رقمها"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="ابحث عن سورة"
            style={{ flex: 1, minHeight: 46, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8, fontSize: 15 }}
          />
          {query ? <IconButton icon={X} label="مسح البحث" onPress={() => setQuery("")} size={16} /> : null}
        </View>
        <Pressable
          onPress={() => setGoToOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="الانتقال إلى صفحة"
          style={({ pressed }) => ({ minWidth: 72, minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row-reverse", gap: 4, backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.7 : 1 })}
        >
          <Hash size={14} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontWeight: "600" }}>صفحة</Text>
        </Pressable>
      </View>

      <View style={{ marginTop: 12, marginBottom: 8 }}>
        <SegmentedControl<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "surah", label: "السور" },
            { value: "juz", label: "الأجزاء" },
            { value: "bookmarks", label: `العلامات${bookmarks.length ? ` (${bookmarks.length})` : ""}` },
          ]}
        />
      </View>
    </View>
  );

  const listProps = {
    ListHeaderComponent: header,
    contentContainerStyle: { padding: gutter, paddingTop: insets.top + 12, paddingBottom: 24, width: "100%" as const, maxWidth, alignSelf: "center" as const },
    keyboardShouldPersistTaps: "handled" as const,
    style: { flex: 1, backgroundColor: colors.background },
  };

  return (
    <>
      {tab === "surah" ? (
        <FlatList
          {...listProps}
          data={surahs}
          keyExtractor={(s) => String(s.number)}
          initialNumToRender={14}
          windowSize={7}
          renderItem={({ item }) => <SurahRow surah={item} current={item.number === currentSurah} onOpen={openSurah} />}
          ListEmptyComponent={<StateView kind="empty" title="لا توجد سورة بهذا الاسم" description="جرّب الاسم دون «ال» أو اكتب رقم السورة." />}
        />
      ) : tab === "juz" ? (
        <FlatList
          {...listProps}
          data={JUZ}
          keyExtractor={(j) => String(j.number)}
          renderItem={({ item }) => {
            const page = mushafPageForJuz(item.number);
            const info = getPageInfo(page);
            const active = !!lastPage && info.juz === getPageInfo(lastPage).juz;
            return (
              <Pressable
                onPress={() => openMushaf(page)}
                accessibilityRole="button"
                accessibilityLabel={`الجزء ${item.number}، يبدأ من سورة ${info.surahs[0]?.shortName} صفحة ${page}`}
                style={({ pressed }) => ({
                  flexDirection: "row-reverse",
                  alignItems: "center",
                  minHeight: 60,
                  paddingHorizontal: 14,
                  marginBottom: 8,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: colors.surface,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center", marginLeft: 12 }}>
                  <Text style={{ color: colors.primary, fontWeight: "700" }}>{item.number}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600", textAlign: "right" }}>الجزء {item.number}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
                    {info.surahs[0]?.shortName} · الآية {item.ayah}
                  </Text>
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>ص {page}</Text>
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          {...listProps}
          data={bookmarks}
          keyExtractor={(b) => String(b.page)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => openMushaf(item.page)}
              accessibilityRole="button"
              style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", minHeight: 60, paddingHorizontal: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 })}
            >
              <Bookmark size={18} color={colors.gold} fill={colors.gold} style={{ marginLeft: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600", textAlign: "right" }}>{describePage(item.page)}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
                  {item.note ?? new Date(item.createdAt).toLocaleDateString("ar-TN-u-nu-latn")}
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <StateView kind="empty" icon={Bookmark} title="لا توجد علامات بعد" description="أثناء القراءة في المصحف اضغط زر العلامة لحفظ الصفحة والعودة إليها لاحقًا." />
          }
        />
      )}
      <MushafIndexSheet visible={goToOpen} initialTab="page" onClose={() => setGoToOpen(false)} onGoTo={openMushaf} currentPage={lastPage ?? MUSHAF_FIRST_PAGE} />
    </>
  );
}

function ContinueCard({ lastPage }: { lastPage: number | null }) {
  const colors = useThemeColors();
  if (!lastPage) {
    return (
      <Card tone="primary" onPress={() => openMushaf(MUSHAF_FIRST_PAGE)} accessibilityLabel="ابدأ القراءة في مصحف قالون">
        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
          <BookOpen size={28} color={colors.goldLight} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.onDeep, fontSize: 18, fontWeight: "700", textAlign: "right" }}>{MUSHAF_EDITION.title}</Text>
            <Text style={{ color: colors.onDeepMuted, fontSize: 13, textAlign: "right" }}>ابدأ القراءة من سورة الفاتحة</Text>
          </View>
        </View>
      </Card>
    );
  }
  const info = getPageInfo(lastPage);
  return (
    <Card tone="primary" onPress={() => openMushaf(lastPage)} accessibilityLabel={`متابعة القراءة من صفحة ${lastPage}`}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "700" }}>متابعة القراءة</Text>
        <Text style={{ color: colors.onDeepMuted, fontSize: 13, fontVariant: ["tabular-nums"] }}>الجزء {info.juz} · الحزب {info.hizb}</Text>
      </View>
      <Text style={{ color: colors.onDeep, fontSize: 24, fontWeight: "800", textAlign: "right", marginTop: 6, lineHeight: 38 }}>سورة {info.surahs[0]?.shortName}</Text>
      <Text style={{ color: colors.onDeepMuted, fontSize: 14, textAlign: "right", marginBottom: 14, fontVariant: ["tabular-nums"] }}>
        الصفحة {lastPage} من {MUSHAF_EDITION.lastPage}
      </Text>
      <ContinueTiles lastPage={lastPage} />
    </Card>
  );
}

function ContinueTiles({ lastPage }: { lastPage: number }) {
  const colors = useThemeColors();
  const history = useReadingStore((s) => s.history);
  const khatma = useKhatmaStore((s) => s.khatmas.find((k) => k.status === "active"));
  const tiles = useMemo(() => computeJuzTiles(khatma ? khatma.readPages ?? [] : Object.values(history).flat(), lastPage), [khatma, history, lastPage]);
  const done = tiles.filter((t) => t.done).length;
  const label = khatma ? `أتممت ${done} من 30 جزءًا في الختمة` : `أتممت قراءة ${done} من 30 جزءًا`;
  return (
    <>
      <JuzTiles tiles={tiles} label={label} />
      <Text style={{ color: colors.onDeepMuted, fontSize: 13, textAlign: "right", marginTop: 8 }}>{label}</Text>
    </>
  );
}

const SurahRow = memo(function SurahRow({ surah, current, onOpen }: { surah: SurahIndexEntry; current: boolean; onOpen: (n: number) => void }) {
  const colors = useThemeColors();
  const page = mushafPageForSurah(surah.number);
  const type = surah.revelationType === "Meccan" ? "مكية" : "مدنية";
  return (
    <View
      style={{
        flexDirection: "row-reverse",
        alignItems: "center",
        marginBottom: 8,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: current ? colors.primary : colors.border,
        backgroundColor: current ? colors.primarySoft : colors.surface,
      }}
    >
      <Pressable
        onPress={() => onOpen(surah.number)}
        accessibilityRole="button"
        accessibilityLabel={`سورة ${surah.shortName}، ${surah.numberOfAyahs} آية، ${type}، صفحة ${page}`}
        style={({ pressed }) => ({ flex: 1, flexDirection: "row-reverse", alignItems: "center", minHeight: 64, paddingHorizontal: 12, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ width: 40, height: 40, borderRadius: 6, backgroundColor: current ? colors.deep : colors.primarySoft, alignItems: "center", justifyContent: "center", marginLeft: 12 }}>
          <Text style={{ color: current ? colors.onDeep : colors.primary, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{surah.number}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: "700", textAlign: "right" }}>{surah.shortName}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
            {type} · {surah.numberOfAyahs} آية{current ? " · تقرأ الآن" : ""}
          </Text>
        </View>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginRight: 4 }}>ص {page}</Text>
      </Pressable>
      <View style={{ width: 1, alignSelf: "stretch", backgroundColor: colors.border, marginVertical: 12 }} />
      <IconButton icon={BookText} label={`النص المكتوب لسورة ${surah.shortName}`} onPress={() => router.push(`/quran/${surah.number}`)} size={18} />
    </View>
  );
});
