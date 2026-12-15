import React, { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Platform, Pressable, Share, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { Copy, Heart, RotateCcw, Share as ShareIcon } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { ProgressBar, ProgressRing, SourceNote, StateView, showSnackbar, useLayout, useReducedMotion } from "@/components/ui";
import { Khatam } from "@/components/JuzTiles";
import { countLabel, TIMES } from "@/utils/arabicPlural";
import { useDhikrStore } from "@/store/dhikrStore";
import { useFavoritesStore } from "@/store/favoritesStore";
import { HISN_SOURCE, HisnItem, categoryItems, getCategory, hisnReference } from "@/services/contentService";

type Item = HisnItem & { chapterTitle: string };

export const hisnKey = (item: Pick<HisnItem, "id">) => `hisn-${item.id}`;

/**
 * One Hisn al-Muslim category. In "adhkar" mode each card is a tap counter
 * (with haptics and auto-advance); in "duas" mode it is a plain reading list.
 */
export function HisnCategoryView({ kind, categoryId }: { kind: "adhkar" | "duas"; categoryId: string }) {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  const reducedMotion = useReducedMotion();
  const category = getCategory(kind, categoryId);
  const items = useMemo(() => (category ? categoryItems(category) : []), [category]);
  const counting = kind === "adhkar";

  const adhkarCounts = useDhikrStore((s) => s.adhkarCounts);
  const adhkarDay = useDhikrStore((s) => s.adhkarDay);
  const countAdhkar = useDhikrStore((s) => s.countAdhkar);
  const resetAdhkar = useDhikrStore((s) => s.resetAdhkar);
  const markCategoryComplete = useDhikrStore((s) => s.markCategoryComplete);
  const listRef = useRef<FlatList<Item>>(null);

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const counts = adhkarDay === todayKey ? adhkarCounts : {};
  const doneCount = counting ? items.filter((i) => (counts[hisnKey(i)] ?? 0) >= i.repeat).length : 0;

  const flash = (msg: string) => showSnackbar(msg);

  const onCount = useCallback(
    (item: Item, index: number) => {
      const next = countAdhkar(hisnKey(item), item.repeat);
      if (next >= item.repeat) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        const remaining = items.findIndex((it, i) => i > index && (useDhikrStore.getState().getAdhkarCount(hisnKey(it)) ?? 0) < it.repeat);
        if (remaining >= 0) {
          setTimeout(() => listRef.current?.scrollToIndex({ index: remaining, animated: !reducedMotion, viewPosition: 0.1 }), 250);
        } else if (items.every((it) => useDhikrStore.getState().getAdhkarCount(hisnKey(it)) >= it.repeat)) {
          markCategoryComplete(categoryId);
          flash("أتممت أذكار هذا القسم اليوم، تقبّل الله منك");
        }
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    },
    [countAdhkar, items, reducedMotion, markCategoryComplete, categoryId]
  );

  if (!category) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <AppHeader title={kind === "adhkar" ? "الأذكار" : "الأدعية"} />
        <StateView kind="empty" title="القسم غير موجود" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader
        title={category.title}
        trailing={
          counting ? (
            <Pressable
              onPress={() => {
                resetAdhkar(items.map(hisnKey));
                listRef.current?.scrollToOffset({ offset: 0, animated: !reducedMotion });
              }}
              accessibilityRole="button"
              accessibilityLabel="تصفير عدادات هذا القسم"
              style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.5 : 1 })}
            >
              <RotateCcw size={20} color={colors.textSecondary} />
            </Pressable>
          ) : undefined
        }
      />
      {counting ? (
        <View style={{ paddingHorizontal: gutter, paddingVertical: 8, width: "100%", maxWidth, alignSelf: "center" }}>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 6 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>التقدّم اليوم</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, fontVariant: ["tabular-nums"] }}>
              {doneCount} / {items.length}
            </Text>
          </View>
          <ProgressBar value={items.length ? doneCount / items.length : 0} label={`أنجزت ${doneCount} من ${items.length}`} />
        </View>
      ) : null}
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: gutter, paddingBottom: 40, width: "100%", maxWidth, alignSelf: "center" }}
        onScrollToIndexFailed={(info) => listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false })}
        ListFooterComponent={<SourceNote>{`المصدر: «${HISN_SOURCE.book}» — ${HISN_SOURCE.author}. الأرقام وفق ترقيم الكتاب، والنص كما نشره ${HISN_SOURCE.provider}.`}</SourceNote>}
        renderItem={({ item, index }) => (
          <HisnCard
            item={item}
            index={index}
            showChapter={index === 0 || items[index - 1].chapterTitle !== item.chapterTitle}
            count={counting ? counts[hisnKey(item)] ?? 0 : undefined}
            onCount={counting ? () => onCount(item, index) : undefined}
            favoriteKind={counting ? "dhikr" : "dua"}
            onToast={flash}
          />
        )}
      />
    </View>
  );
}

const HisnCard = React.memo(function HisnCard({
  item,
  showChapter,
  count,
  onCount,
  favoriteKind,
  onToast,
}: {
  item: Item;
  index: number;
  showChapter: boolean;
  count?: number;
  onCount?: () => void;
  favoriteKind: "dhikr" | "dua";
  onToast: (msg: string) => void;
}) {
  const colors = useThemeColors();
  const fav = useFavoritesStore((s) => s.items.some((f) => f.kind === favoriteKind && f.id === hisnKey(item)));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const counting = typeof count === "number";
  const done = counting && count! >= item.repeat;
  const ref = hisnReference(item);
  const shareText = `${item.text}\n\n— ${ref}`;

  const cardStyle = {
    backgroundColor: done ? colors.primarySoft : colors.surface,
    borderColor: done ? colors.primary : colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  } as const;
  const text = (
    <Text
      style={{ color: done ? colors.textSecondary : colors.textPrimary, fontSize: 20, lineHeight: 40, textAlign: "right", writingDirection: "rtl" }}
      selectable={!counting}
    >
      {item.text}
    </Text>
  );
  const counter = counting ? (
    <Pressable
      onPress={done ? undefined : onCount}
      accessibilityRole="button"
      accessibilityLabel={done ? "اكتمل" : `عُدّ مرة، ${count} من ${item.repeat}`}
      accessibilityState={{ disabled: done }}
      style={({ pressed }) => ({ width: 60, height: 60, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}
    >
      <ProgressRing value={Math.min(1, count! / item.repeat)} size={56} stroke={5} color={colors.primary} trackColor={done ? colors.primary : colors.surfaceAlt}>
        {done ? (
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.deep, alignItems: "center", justifyContent: "center" }}>
            <Khatam size={18} color={colors.goldLight} />
          </View>
        ) : (
          <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] }}>
            {count}/{item.repeat}
          </Text>
        )}
      </ProgressRing>
    </Pressable>
  ) : item.repeat > 1 ? (
    <Text style={{ color: colors.primary, fontSize: 14, fontWeight: "600" }}>يُكرَّر {countLabel(item.repeat, TIMES)}</Text>
  ) : null;

  return (
    <View style={{ marginBottom: 12 }}>
      {showChapter ? <Text style={{ color: colors.primary, fontSize: 14, fontWeight: "700", textAlign: "right", marginBottom: 8, marginTop: 4 }}>{item.chapterTitle}</Text> : null}
      <View style={cardStyle}>
        {counting ? (
          <Pressable
            onPress={done ? undefined : onCount}
            accessibilityRole="button"
            accessibilityLabel={done ? `اكتمل. ${ref}` : `اضغط للعد، ${count} من ${item.repeat}`}
            accessibilityState={{ disabled: done }}
            style={({ pressed }) => ({ transform: [{ scale: pressed && !done ? 0.99 : 1 }], opacity: pressed && !done ? 0.85 : 1 })}
          >
            {text}
          </Pressable>
        ) : (
          text
        )}
        <View style={{ flexDirection: "row-reverse", alignItems: "center", marginTop: 12, gap: 4 }}>
          {counter}
          <Text style={{ flex: 1, color: colors.textMuted, fontSize: 13, textAlign: "right", marginRight: 8 }}>{ref}</Text>
          <SmallAction label={fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"} onPress={() => toggleFavorite(favoriteKind, hisnKey(item), item.text.slice(0, 120))}>
            <Heart size={18} color={fav ? colors.danger : colors.textMuted} fill={fav ? colors.danger : "transparent"} />
          </SmallAction>
          <SmallAction
            label="نسخ"
            onPress={async () => {
              await Clipboard.setStringAsync(shareText);
              onToast("تم النسخ");
            }}
          >
            <Copy size={18} color={colors.textMuted} />
          </SmallAction>
          {Platform.OS !== "web" ? (
            <SmallAction label="مشاركة" onPress={() => Share.share({ message: shareText }).catch(() => {})}>
              <ShareIcon size={18} color={colors.textMuted} />
            </SmallAction>
          ) : null}
        </View>
      </View>
    </View>
  );
});

function SmallAction({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? colors.primarySoft : "transparent" })}>
      {children}
    </Pressable>
  );
}
