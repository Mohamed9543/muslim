import React, { useCallback, useEffect, useState } from "react";
import { Platform, ScrollView, Share, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { AArrowDown, AArrowUp, BookOpen, Bookmark, Copy, Heart, Info, Play, Share2, ChevronsDownUp, ChevronsUpDown, X } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useQuranStore } from "@/store/quranStore";
import { useSettingsStore, QURAN_FONT_MAX, QURAN_FONT_MIN, QURAN_LINE_MAX, QURAN_LINE_MIN } from "@/store/settingsStore";
import { useAudioStore } from "@/store/audioStore";
import { useFavoritesStore } from "@/store/favoritesStore";
import quranService from "@/services/quranService";
import { MushafText } from "@/components/MushafText";
import { AppHeader } from "@/components/AppHeader";
import { IconButton, StateView, useLayout } from "@/components/ui";
import { SURAHS } from "@/data/quranIndex";
import { mushafPageForAyah } from "@/services/mushafSource";
import type { Ayah, SurahDetail } from "@/types/quran";

/** Shown on every text screen: this text is Hafs, not the Qaloun Mushaf. */
export const TEXT_RIWAYA_NOTE = "النص المكتوب برواية حفص عن عاصم (الرسم العثماني) — المصدر: alquran.cloud. لقراءة رواية قالون افتح المصحف المصوَّر.";

export default function SurahTextReaderScreen() {
  const { surah: surahParam, ayah: ayahParam } = useLocalSearchParams<{ surah: string; ayah?: string }>();
  const surahNumber = Math.min(114, Math.max(1, Number(surahParam) || 1));
  const meta = SURAHS[surahNumber - 1];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { gutter, maxWidth } = useLayout();
  const setLastRead = useQuranStore((s) => s.setLastRead);
  const addBookmark = useQuranStore((s) => s.addBookmark);
  const bookmarks = useQuranStore((s) => s.bookmarks);
  const fontSize = useSettingsStore((s) => s.quranFontSize);
  const setFontSize = useSettingsStore((s) => s.setQuranFontSize);
  const lineHeight = useSettingsStore((s) => s.quranLineHeight);
  const setLineHeight = useSettingsStore((s) => s.setQuranLineHeight);
  const playSurahNumber = useAudioStore((s) => s.playSurahNumber);
  const isFavorite = useFavoritesStore((s) => s.isFavorite);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  const [detail, setDetail] = useState<SurahDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Ayah | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelected(null);
    quranService
      .getSurahDetail(surahNumber)
      .then((data) => {
        if (cancelled) return;
        setDetail(data);
        const target = ayahParam ? data.ayahs.find((a) => a.numberInSurah === Number(ayahParam)) : null;
        if (target) setSelected(target);
      })
      .catch(() => !cancelled && setError("تعذر تحميل نص السورة. تحقق من اتصالك بالإنترنت — السور التي فتحتها سابقًا تبقى متاحة دون اتصال."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [surahNumber, ayahParam, attempt]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const onSelect = useCallback((ayah: Ayah) => {
    Haptics.selectionAsync().catch(() => {});
    setSelected((cur) => (cur?.number === ayah.number ? null : ayah));
  }, []);

  const remember = (ayah: Ayah) =>
    setLastRead({
      surahNumber,
      surahName: meta?.shortName ?? "",
      ayahNumber: ayah.numberInSurah,
      page: mushafPageForAyah(surahNumber, ayah.numberInSurah),
      updatedAt: new Date().toISOString(),
    });

  const reference = (ayah: Ayah) => `سورة ${meta?.shortName ?? ""}، الآية ${ayah.numberInSurah} — رواية حفص عن عاصم`;

  const actions = selected
    ? {
        play: () => {
          playSurahNumber(surahNumber);
          remember(selected);
        },
        copy: async () => {
          await Clipboard.setStringAsync(`${selected.text}\n﴿${reference(selected)}﴾`);
          setToast("نُسخت الآية");
        },
        share: async () => {
          try {
            await Share.share({ message: `${selected.text}\n(${reference(selected)})` });
          } catch {
            // dismissed
          }
        },
        favorite: () => {
          Haptics.selectionAsync().catch(() => {});
          toggleFavorite("ayah", String(selected.number), `${selected.text} (${reference(selected)})`);
        },
        bookmark: () => {
          addBookmark({ id: `${surahNumber}-${selected.numberInSurah}`, surahNumber, ayahNumber: selected.numberInSurah, createdAt: new Date().toISOString() });
          remember(selected);
          setToast("حُفظت العلامة");
        },
        mushaf: () => router.push({ pathname: "/quran/qaloon", params: { page: String(mushafPageForAyah(surahNumber, selected.numberInSurah)) } }),
      }
    : null;

  const isBookmarked = selected ? bookmarks.some((b) => b.id === `${surahNumber}-${selected.numberInSurah}`) : false;
  const fav = selected ? isFavorite("ayah", String(selected.number)) : false;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader
        title={meta ? `سورة ${meta.shortName}` : "..."}
        subtitle="النص المكتوب · رواية حفص"
        trailing={
          <View style={{ flexDirection: "row-reverse" }}>
            <IconButton icon={AArrowDown} label="تصغير الخط" onPress={() => setFontSize(fontSize - 2)} disabled={fontSize <= QURAN_FONT_MIN} />
            <IconButton icon={AArrowUp} label="تكبير الخط" onPress={() => setFontSize(fontSize + 2)} disabled={fontSize >= QURAN_FONT_MAX} />
            <IconButton
              icon={lineHeight >= 2.2 ? ChevronsDownUp : ChevronsUpDown}
              label={lineHeight >= 2.2 ? "تقليل تباعد الأسطر" : "زيادة تباعد الأسطر"}
              onPress={() => setLineHeight(lineHeight >= QURAN_LINE_MAX - 0.05 ? QURAN_LINE_MIN : lineHeight + 0.2)}
            />
          </View>
        }
      />

      {loading ? (
        <StateView kind="loading" title="جارٍ تحميل الآيات..." />
      ) : error || !detail ? (
        <StateView kind="error" title="تعذر عرض السورة" description={error ?? undefined} action={{ label: "إعادة المحاولة", onPress: () => setAttempt((a) => a + 1) }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: selected ? 120 : 40, width: "100%", maxWidth, alignSelf: "center" }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "flex-start", gap: 8, backgroundColor: colors.surfaceAlt, borderRadius: 12, padding: 12, marginBottom: 16 }}>
            <Info size={16} color={colors.textSecondary} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, color: colors.textSecondary, fontSize: 12, lineHeight: 20, textAlign: "right" }}>{TEXT_RIWAYA_NOTE}</Text>
          </View>
          <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 20, padding: 20 }}>
            <View style={{ alignItems: "center", marginBottom: 12 }}>
              <Text style={{ color: colors.gold, fontSize: 12, fontWeight: "600" }}>
                {meta?.revelationType === "Meccan" ? "مكية" : "مدنية"} · {meta?.numberOfAyahs} آية
              </Text>
            </View>
            <MushafText ayahs={detail.ayahs} surahNumber={surahNumber} selectedAyahNumber={selected?.number ?? null} onSelectAyah={onSelect} />
          </View>
        </ScrollView>
      )}

      {toast ? (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: "absolute", alignSelf: "center", bottom: insets.bottom + 96, backgroundColor: colors.textPrimary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 }}>
          <Text style={{ color: colors.background, fontSize: 13 }}>{toast}</Text>
        </View>
      ) : null}

      {selected && actions ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 8 : 4),
            paddingTop: 4,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "center" }}>الآية {selected.numberInSurah} · صفحة {mushafPageForAyah(surahNumber, selected.numberInSurah)} في المصحف</Text>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-evenly", alignItems: "center" }}>
            <IconButton icon={BookOpen} label="عرض الآية في مصحف قالون" onPress={actions.mushaf} />
            <IconButton icon={Play} label="الاستماع إلى السورة" onPress={actions.play} />
            <IconButton icon={Copy} label="نسخ الآية" onPress={actions.copy} />
            <IconButton icon={Share2} label="مشاركة الآية" onPress={actions.share} />
            <IconButton icon={Heart} label={fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"} onPress={actions.favorite} active={fav} color={fav ? colors.danger : undefined} />
            <IconButton icon={Bookmark} label="حفظ علامة عند هذه الآية" onPress={actions.bookmark} active={isBookmarked} color={isBookmarked ? colors.gold : undefined} />
            <IconButton icon={X} label="إلغاء التحديد" onPress={() => setSelected(null)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}
