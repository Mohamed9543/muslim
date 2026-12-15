import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Heart, Trash2 } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { SegmentedControl, StateView, useLayout } from "@/components/ui";
import { FavoriteItem, FavoriteKind, useFavoritesStore } from "@/store/favoritesStore";
import { useReadingStore } from "@/store/readingStore";
import { getHisnItem, hisnReference } from "@/services/contentService";
import { hadithReference, parseFavoriteId } from "@/services/hadithLibrary";
import { SURAHS } from "@/data/quranIndex";
import { getPageInfo } from "@/services/mushafSource";

type Tab = "pages" | FavoriteKind;

const TABS: Array<{ value: Tab; label: string }> = [
  { value: "pages", label: "صفحات" },
  { value: "ayah", label: "آيات" },
  { value: "hadith", label: "أحاديث" },
  { value: "dhikr", label: "أذكار" },
  { value: "dua", label: "أدعية" },
];

/** Global ayah number (1–6236) → surah/ayah. */
function splitGlobalAyah(n: number): { surah: number; ayah: number } | null {
  let rest = n;
  for (const s of SURAHS) {
    if (rest <= s.numberOfAyahs) return { surah: s.number, ayah: rest };
    rest -= s.numberOfAyahs;
  }
  return null;
}

export default function FavoritesScreen() {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>((TABS.find((t) => t.value === params.tab)?.value as Tab) ?? "pages");
  const items = useFavoritesStore((s) => s.items);
  const removeFavorite = useFavoritesStore((s) => s.removeFavorite);
  const bookmarks = useReadingStore((s) => s.pageBookmarks);
  const removeBookmark = useReadingStore((s) => s.removeBookmark);

  const list = useMemo(() => (tab === "pages" ? [] : items.filter((i) => i.kind === tab)), [items, tab]);

  const describe = (item: FavoriteItem): { ref: string; text: string; open?: () => void } => {
    if (item.kind === "ayah") {
      const loc = splitGlobalAyah(Number(item.id));
      const surah = loc ? SURAHS[loc.surah - 1] : undefined;
      return {
        ref: loc && surah ? `${surah.name} · الآية ${loc.ayah} (رواية حفص)` : "آية",
        text: item.preview ?? "",
        open: loc ? () => router.push(`/quran/${loc.surah}?ayah=${loc.ayah}`) : undefined,
      };
    }
    if (item.kind === "hadith") {
      const parsed = parseFavoriteId(item.id);
      return {
        ref: parsed ? hadithReference(parsed) : "حديث",
        text: item.preview ?? "",
        open: parsed ? () => router.push(`/hadith/${parsed.collection}-${parsed.number}`) : undefined,
      };
    }
    const hisn = getHisnItem(Number(item.id.replace("hisn-", "")));
    return { ref: hisn ? `${hisn.chapterTitle} · ${hisnReference(hisn)}` : "", text: hisn?.text ?? item.preview ?? "" };
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="المفضلة" />
      <View style={{ paddingHorizontal: gutter, paddingTop: 8, width: "100%", maxWidth, alignSelf: "center" }}>
        <SegmentedControl<Tab> value={tab} onChange={setTab} options={TABS} />
      </View>
      {tab === "pages" ? (
        <FlatList
          data={bookmarks}
          keyExtractor={(b) => String(b.page)}
          contentContainerStyle={{ padding: gutter, paddingBottom: 32, width: "100%", maxWidth, alignSelf: "center", flexGrow: 1 }}
          ListEmptyComponent={<StateView kind="empty" icon={Heart} title="لا توجد علامات بعد" description="اضغط زر العلامة أثناء القراءة في المصحف لحفظ الصفحة هنا." />}
          renderItem={({ item }) => {
            const info = getPageInfo(item.page);
            return (
              <Row
                title={`صفحة ${item.page} · ${info.surahs.map((s) => s.shortName).join("، ")}`}
                subtitle={item.note || `الجزء ${info.juz} · الحزب ${info.hizb} · ${new Date(item.createdAt).toLocaleDateString("ar-TN-u-nu-latn")}`}
                onOpen={() => router.push(`/quran/qaloon?page=${item.page}`)}
                onRemove={() => removeBookmark(item.page)}
              />
            );
          }}
        />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => `${i.kind}-${i.id}`}
          contentContainerStyle={{ padding: gutter, paddingBottom: 32, width: "100%", maxWidth, alignSelf: "center", flexGrow: 1 }}
          ListEmptyComponent={<StateView kind="empty" icon={Heart} title="لا توجد عناصر في المفضلة" description="اضغط على أيقونة القلب لحفظ ما تحب الرجوع إليه." />}
          renderItem={({ item }) => {
            const d = describe(item);
            return <Row title={d.ref} subtitle={d.text} onOpen={d.open} onRemove={() => removeFavorite(item.kind, item.id)} long />;
          }}
        />
      )}
    </View>
  );
}

function Row({ title, subtitle, onOpen, onRemove, long }: { title: string; subtitle: string; onOpen?: () => void; onRemove: () => void; long?: boolean }) {
  const colors = useThemeColors();
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "flex-start", marginBottom: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <Pressable
        onPress={onOpen}
        disabled={!onOpen}
        accessibilityRole={onOpen ? "button" : undefined}
        accessibilityLabel={title}
        style={({ pressed }) => ({ flex: 1, padding: 14, opacity: pressed ? 0.7 : 1 })}
      >
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "700", textAlign: "right" }}>{title}</Text>
        <Text numberOfLines={long ? 4 : 2} style={{ color: colors.textPrimary, fontSize: long ? 16 : 13, lineHeight: long ? 30 : 20, textAlign: "right", marginTop: 4 }}>
          {subtitle}
        </Text>
      </Pressable>
      <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel="إزالة" style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", margin: 4, opacity: pressed ? 0.5 : 1 })}>
        <Trash2 size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}
