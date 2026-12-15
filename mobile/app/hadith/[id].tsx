import React, { useCallback, useEffect, useState } from "react";
import { Platform, Share, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { ChevronLeft, ChevronRight, Copy, Heart, Share as ShareIcon } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { Card, IconButton, ScreenScroll, SourceNote, StateView } from "@/components/ui";
import { GradeBadges } from "@/components/content/GradeBadges";
import { useFavoritesStore } from "@/store/favoritesStore";
import { HADITH_SOURCE_NOTE, HadithEntry, favoriteId, getCollection, getHadith, hadithReference } from "@/services/hadithLibrary";

/** Route id: "<collection>-<number>", e.g. "bukhari-8" or "nawawi-1". */
export default function HadithDetailScreen() {
  const colors = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [key, numRaw] = String(id).split("-");
  const number = Number(numRaw);
  const collection = getCollection(key);
  const [hadith, setHadith] = useState<HadithEntry | null | undefined>(undefined);
  const [error, setError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const isFav = useFavoritesStore((s) => s.items.some((i) => i.kind === "hadith" && i.id === `${key}:${number}`));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  const load = useCallback(async () => {
    setError(false);
    setHadith(undefined);
    try {
      setHadith(await getHadith(key, number));
    } catch {
      setError(true);
    }
  }, [key, number]);

  useEffect(() => {
    if (collection && Number.isFinite(number)) load();
  }, [collection, number, load]);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 1600);
  };

  const go = (delta: number) => router.replace(`/hadith/${key}-${number + delta}`);
  const canPrev = number > 1;
  const canNext = collection ? number < collection.total : false;

  if (!collection || !Number.isFinite(number)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <AppHeader title="الحديث" />
        <StateView kind="empty" title="الحديث غير موجود" />
      </View>
    );
  }

  const ref = hadithReference({ collection: key, number });
  const shareText = hadith ? `${hadith.text}\n\n— ${ref}` : "";

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title={`${collection.name} · ${number}`} />
      {error ? (
        <StateView kind="offline" title="تعذر تحميل الحديث" description="تحقق من اتصالك بالإنترنت ثم أعد المحاولة." action={{ label: "إعادة المحاولة", onPress: load }} />
      ) : hadith === undefined ? (
        <StateView kind="loading" title="جارٍ التحميل..." />
      ) : hadith === null ? (
        <StateView kind="empty" title="لا يوجد حديث بهذا الرقم في المجموعة" />
      ) : (
        <ScreenScroll>
          <Card>
            <Text selectable style={{ color: colors.textPrimary, fontSize: 19, lineHeight: 38, textAlign: "right", writingDirection: "rtl" }}>
              {hadith.text}
            </Text>
            <GradeBadges grades={hadith.grades} />
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600", textAlign: "right", marginTop: 12 }}>{ref}</Text>
            {hadith.book && hadith.inBook ? (
              <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
                الكتاب {hadith.book}، الحديث {hadith.inBook} في الكتاب
              </Text>
            ) : null}
            <View style={{ flexDirection: "row-reverse", gap: 8, marginTop: 12 }}>
              <IconButton
                icon={Heart}
                label={isFav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
                active={isFav}
                color={isFav ? colors.danger : undefined}
                onPress={() => toggleFavorite("hadith", favoriteId(hadith), hadith.text.slice(0, 140))}
              />
              <IconButton
                icon={Copy}
                label="نسخ"
                onPress={async () => {
                  await Clipboard.setStringAsync(shareText);
                  flash("تم النسخ");
                }}
              />
              {Platform.OS !== "web" ? <IconButton icon={ShareIcon} label="مشاركة" onPress={() => Share.share({ message: shareText }).catch(() => {})} /> : null}
            </View>
          </Card>

          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginTop: 16 }}>
            <IconButton icon={ChevronRight} label="الحديث السابق" disabled={!canPrev} onPress={() => go(-1)} />
            <Text style={{ color: colors.textMuted, alignSelf: "center" }}>
              {number} / {collection.total}
            </Text>
            <IconButton icon={ChevronLeft} label="الحديث التالي" disabled={!canNext} onPress={() => go(1)} />
          </View>
          <View style={{ marginTop: 16 }}>
            <SourceNote>{HADITH_SOURCE_NOTE}</SourceNote>
          </View>
        </ScreenScroll>
      )}
      {toast ? (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: "absolute", bottom: 32, alignSelf: "center", backgroundColor: colors.textPrimary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 }}>
          <Text style={{ color: colors.background, fontWeight: "600" }}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}
