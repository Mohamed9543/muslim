import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Platform, Pressable, ScrollView, Share, Switch, Text, View, ViewToken, useWindowDimensions } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Headphones,
  ListTree,
  Maximize2,
  Minimize2,
  Settings2,
  Share2,
  ZoomIn,
  ZoomOut,
  X,
  BookText,
  CloudDownload,
  CheckCircle2,
} from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { BackButton } from "@/components/BackButton";
import { BottomSheet, Chip, IconButton, ListRow, showSnackbar, useReducedMotion } from "@/components/ui";
import { MushafPage, PAGE_ASPECT } from "@/components/mushaf/MushafPage";
import { MushafIndexSheet } from "@/components/mushaf/MushafIndexSheet";
import {
  MUSHAF_EDITION,
  MUSHAF_FIRST_PAGE,
  MUSHAF_LAST_PAGE,
  clampMushafPage,
  getMushafPageUrl,
  getPageInfo,
} from "@/services/mushafSource";
import { OFFLINE_SUPPORTED, downloadPage, pageSource, useMushafOfflineStore } from "@/services/mushafOffline";
import { useReadingStore } from "@/store/readingStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useAudioStore } from "@/store/audioStore";
import { scheduleReadingSync } from "@/services/syncService";

/** Pages in display order. The list runs 604 → 2 so the *next* page sits to the left, as in a printed Mushaf. */
const PAGES: number[] = Array.from({ length: MUSHAF_LAST_PAGE - MUSHAF_FIRST_PAGE + 1 }, (_, i) => MUSHAF_LAST_PAGE - i);
const indexOfPage = (page: number) => MUSHAF_LAST_PAGE - page;

/** Seconds a page must stay on screen before it counts as read. */
const READ_DWELL_MS = 5000;
const HEADER_H = 56;
const TOOLBAR_H = 60;

export default function MushafReaderScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const { page: pageParam } = useLocalSearchParams<{ page?: string }>();

  const lastPage = useReadingStore((s) => s.lastPage);
  const setLastPage = useReadingStore((s) => s.setLastPage);
  const markPageRead = useReadingStore((s) => s.markPageRead);
  const toggleBookmark = useReadingStore((s) => s.toggleBookmark);
  const autoSave = useSettingsStore((s) => s.autoSaveReading);
  const fullscreenDefault = useSettingsStore((s) => s.mushafFullscreenByDefault);
  const playSurahNumber = useAudioStore((s) => s.playSurahNumber);

  const initialPage = useMemo(() => {
    const requested = pageParam ? parseInt(pageParam, 10) : NaN;
    if (!Number.isNaN(requested)) return clampMushafPage(requested);
    return clampMushafPage(lastPage ?? MUSHAF_FIRST_PAGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageParam]);

  const [page, setPage] = useState(initialPage);
  const currentPageRef = useRef(initialPage);
  currentPageRef.current = page;
  const [chromeVisible, setChromeVisible] = useState(!fullscreenDefault);
  const [indexOpen, setIndexOpen] = useState<null | "surah" | "page" | "bookmarks">(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const listRef = useRef<FlatList<number>>(null);

  const info = useMemo(() => getPageInfo(page), [page]);
  const bookmarked = useReadingStore((s) => s.pageBookmarks.some((b) => b.page === page));

  const pageAreaHeight = Math.max(
    200,
    height - insets.top - insets.bottom - (chromeVisible ? HEADER_H + TOOLBAR_H : 0)
  );

  /* ---------- navigation ---------- */

  const goTo = useCallback(
    (target: number, animated = true) => {
      const p = clampMushafPage(target);
      listRef.current?.scrollToIndex({ index: indexOfPage(p), animated: animated && !reducedMotion && Math.abs(p - currentPageRef.current) <= 2 });
      setPage(p);
    },
    [reducedMotion]
  );

  const next = useCallback(() => goTo(currentPageRef.current + 1), [goTo]);
  const prev = useCallback(() => goTo(currentPageRef.current - 1), [goTo]);

  // Keep the current page in view when the window is resized/rotated.
  useEffect(() => {
    const t = setTimeout(() => listRef.current?.scrollToIndex({ index: indexOfPage(currentPageRef.current), animated: false }), 50);
    return () => clearTimeout(t);
  }, [width]);

  // Keyboard navigation on web (←: next page, →: previous page — RTL book order).
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onKey = (e: KeyboardEvent) => {
      if (indexOpen || settingsOpen || zoomOpen) return;
      if (e.key === "ArrowLeft") next();
      else if (e.key === "ArrowRight") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, indexOpen, settingsOpen, zoomOpen]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first && typeof first.item === "number" && first.item !== currentPageRef.current) {
      setPage(first.item);
    }
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  /* ---------- progress, prefetch ---------- */

  useEffect(() => {
    if (autoSave) {
      setLastPage(page);
      scheduleReadingSync();
    }
    const readTimer = setTimeout(() => markPageRead(page), READ_DWELL_MS);
    const neighbours = [page + 1, page - 1, page + 2].filter((p) => p >= MUSHAF_FIRST_PAGE && p <= MUSHAF_LAST_PAGE);
    const downloaded = useMushafOfflineStore.getState().downloaded;
    const remote = neighbours.filter((p) => !downloaded.includes(p)).map(getMushafPageUrl);
    if (remote.length) Image.prefetch(remote).catch(() => {});
    return () => clearTimeout(readTimer);
  }, [page, autoSave, setLastPage, markPageRead]);

  // Every page that loads successfully is also kept permanently for offline reading (native).
  const onPageLoaded = useCallback((p: number) => {
    if (OFFLINE_SUPPORTED) downloadPage(p).catch(() => {});
  }, []);

  /* ---------- actions ---------- */

  const handleBookmark = () => {
    Haptics.selectionAsync().catch(() => {});
    const p = page;
    const wasBookmarked = bookmarked;
    toggleBookmark(p);
    showSnackbar(wasBookmarked ? `أُزيلت العلامة من الصفحة ${p}` : `أُضيفت علامة على الصفحة ${p}`, { label: "تراجع", onPress: () => toggleBookmark(p) });
  };

  const handleListen = () => {
    const surah = info.surahs[info.surahs.length > 1 && info.surahs[0].number === 1 ? 0 : 0];
    if (surah) playSurahNumber(surah.number);
  };

  const handleShare = async () => {
    const names = info.surahs.map((s) => s.shortName).join("، ");
    // The scan's redistribution licence is not confirmed (see docs), so a
    // page *reference* is shared rather than the image itself.
    const message = `${MUSHAF_EDITION.title} — ${MUSHAF_EDITION.subtitle}\nالصفحة ${page} · ${names} · الجزء ${info.juz}`;
    try {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && !(navigator as any).share) {
        await (navigator as any).clipboard?.writeText(message);
        return;
      }
      await Share.share({ message });
    } catch {
      // user dismissed
    }
  };

  const renderPage = useCallback(
    ({ item }: { item: number }) => (
      <MushafPage page={item} width={width} height={pageAreaHeight} onPress={() => setChromeVisible((v) => !v)} onLoaded={onPageLoaded} />
    ),
    [width, pageAreaHeight, onPageLoaded]
  );

  const surahTitle =
    info.surahs.length > 1 ? `${info.surahs[0].shortName} — ${info.surahs[info.surahs.length - 1].shortName}` : info.surahs[0]?.shortName ?? "";

  return (
    <View style={{ flex: 1, backgroundColor: colors.mushafBackground, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {chromeVisible ? (
        <View
          style={{
            height: HEADER_H,
            flexDirection: "row-reverse",
            alignItems: "center",
            paddingHorizontal: 4,
            borderBottomWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/quran"))} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text numberOfLines={1} style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700" }}>
              {surahTitle}
            </Text>
            <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12 }}>
              الجزء {info.juz} · الحزب {info.hizb} · برواية قالون
            </Text>
          </View>
          <IconButton icon={Share2} label="مشاركة مرجع الصفحة" onPress={handleShare} />
          <Pressable
            onPress={() => setIndexOpen("page")}
            accessibilityRole="button"
            accessibilityLabel={`الصفحة ${page}، اضغط للانتقال إلى صفحة`}
            style={({ pressed }) => ({
              minWidth: 56,
              minHeight: 44,
              borderRadius: 6,
              paddingHorizontal: 8,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.deep,
              marginLeft: 6,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={{ color: colors.onDeep, fontWeight: "700", fontSize: 16, fontVariant: ["tabular-nums"] }}>{page}</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        data={PAGES}
        keyExtractor={(p) => String(p)}
        renderItem={renderPage}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={indexOfPage(initialPage)}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        removeClippedSubviews={Platform.OS === "android"}
        extraData={pageAreaHeight}
        onScrollToIndexFailed={({ index }) => setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 100)}
        style={{ flex: 1 }}
      />

      {chromeVisible ? (
        <View style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border }}>
          {/* Position in the Mushaf, read right-to-left like the pages. */}
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={`الموضع في المصحف: الصفحة ${page} من ${MUSHAF_LAST_PAGE}`}
            accessibilityValue={{ min: MUSHAF_FIRST_PAGE, max: MUSHAF_LAST_PAGE, now: page }}
            style={{ height: 2, flexDirection: "row-reverse", backgroundColor: colors.surfaceAlt }}
          >
            <View style={{ width: `${((page - MUSHAF_FIRST_PAGE) / (MUSHAF_LAST_PAGE - MUSHAF_FIRST_PAGE)) * 100}%`, backgroundColor: colors.primary }} />
          </View>
          <View style={{ height: TOOLBAR_H - 2, flexDirection: "row-reverse", alignItems: "center", paddingHorizontal: 4, gap: 2 }}>
            <IconButton stretch icon={ChevronRight} label="الصفحة السابقة" onPress={prev} disabled={page <= MUSHAF_FIRST_PAGE} />
            <IconButton stretch icon={Bookmark} label={bookmarked ? "إزالة العلامة" : "وضع علامة على الصفحة"} onPress={handleBookmark} active={bookmarked} color={bookmarked ? colors.gold : undefined} />
            <IconButton stretch icon={ListTree} label="فهرس السور والأجزاء" onPress={() => setIndexOpen("surah")} />
            <IconButton stretch icon={Headphones} label="الاستماع لسورة هذه الصفحة" onPress={handleListen} />
            <IconButton stretch icon={ZoomIn} label="تكبير الصفحة" onPress={() => setZoomOpen(true)} />
            <IconButton stretch icon={Settings2} label="إعدادات القراءة" onPress={() => setSettingsOpen(true)} />
            <IconButton stretch icon={Maximize2} label="ملء الشاشة" onPress={() => setChromeVisible(false)} />
            <IconButton stretch icon={ChevronLeft} label="الصفحة التالية" onPress={next} disabled={page >= MUSHAF_LAST_PAGE} />
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => setChromeVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`الصفحة ${page}. إظهار أدوات القراءة`}
          style={({ pressed }) => ({ position: "absolute", bottom: insets.bottom + 10, alignSelf: "center", minHeight: 44, minWidth: 72, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.deep, opacity: pressed ? 0.95 : 0.88, alignItems: "center", justifyContent: "center", flexDirection: "row-reverse", gap: 6 })}
        >
          <Minimize2 size={14} color={colors.onDeepMuted} />
          <Text style={{ color: colors.onDeep, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{page}</Text>
        </Pressable>
      )}

      <MushafIndexSheet
        visible={indexOpen !== null}
        initialTab={indexOpen ?? "surah"}
        onClose={() => setIndexOpen(null)}
        onGoTo={(p) => goTo(p, false)}
        currentPage={page}
      />

      <ReadingSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} page={page} onOpenBookmarks={() => { setSettingsOpen(false); setIndexOpen("bookmarks"); }} />

      {zoomOpen ? <ZoomViewer page={page} onClose={() => setZoomOpen(false)} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */

function ReadingSettingsSheet({ visible, onClose, page, onOpenBookmarks }: { visible: boolean; onClose: () => void; page: number; onOpenBookmarks: () => void }) {
  const colors = useThemeColors();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const fullscreenDefault = useSettingsStore((s) => s.mushafFullscreenByDefault);
  const setFullscreenDefault = useSettingsStore((s) => s.setMushafFullscreenByDefault);
  const autoSave = useSettingsStore((s) => s.autoSaveReading);
  const setAutoSave = useSettingsStore((s) => s.setAutoSaveReading);
  const isOffline = useMushafOfflineStore((s) => s.downloaded.includes(page));
  const info = getPageInfo(page);
  const firstSurah = info.surahs[0];

  return (
    <BottomSheet visible={visible} onClose={onClose} title="إعدادات القراءة">
      <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginBottom: 8 }}>المظهر</Text>
      <View style={{ flexDirection: "row-reverse", gap: 8, flexWrap: "wrap" }}>
        <Chip label="فاتح" selected={themeMode === "light"} onPress={() => setThemeMode("light")} />
        <Chip label="داكن" selected={themeMode === "dark"} onPress={() => setThemeMode("dark")} />
        <Chip label="وضع المصحف" selected={themeMode === "quran"} onPress={() => setThemeMode("quran")} />
      </View>
      <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 6, lineHeight: 18 }}>
        يغيّر المظهر ألوان الواجهة فقط؛ صفحات المصحف تُعرض كما طُبعت دون أي تعديل.
      </Text>

      <View style={{ marginTop: 16 }}>
        <ListRow
          title="فتح المصحف بملء الشاشة"
          subtitle="المس الصفحة لإظهار الأدوات أو إخفائها"
          showChevron={false}
          trailing={<Switch value={fullscreenDefault} onValueChange={setFullscreenDefault} trackColor={{ true: colors.primary, false: colors.border }} />}
        />
        <ListRow
          title="حفظ موضع القراءة تلقائيًا"
          showChevron={false}
          trailing={<Switch value={autoSave} onValueChange={setAutoSave} trackColor={{ true: colors.primary, false: colors.border }} />}
        />
        <ListRow title="العلامات المحفوظة" icon={Bookmark} onPress={onOpenBookmarks} />
        {firstSurah ? (
          <ListRow
            title={`النص المكتوب لسورة ${firstSurah.shortName}`}
            subtitle="برواية حفص عن عاصم — للنسخ والمشاركة والاستماع"
            icon={BookText}
            onPress={() => {
              onClose();
              router.push(`/quran/${firstSurah.number}`);
            }}
          />
        ) : null}
        <ListRow
          title={isOffline ? "هذه الصفحة محفوظة للقراءة دون اتصال" : OFFLINE_SUPPORTED ? "تُحفظ الصفحات تلقائيًا بعد قراءتها" : "القراءة دون اتصال متاحة في تطبيق الجوال"}
          subtitle={OFFLINE_SUPPORTED ? "لتنزيل المصحف كاملًا: الإعدادات ← التنزيلات" : "في المتصفح تُحفظ الصفحات في ذاكرة المتصفح المؤقتة"}
          icon={isOffline ? CheckCircle2 : CloudDownload}
          iconColor={isOffline ? colors.success : colors.textMuted}
          showChevron={false}
        />
      </View>
      <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: "right", marginTop: 8, lineHeight: 18 }}>
        المصدر: صور ممسوحة لطبعة مطبوعة من {MUSHAF_EDITION.title} ({MUSHAF_EDITION.subtitle}).
      </Text>
    </BottomSheet>
  );
}

/* ------------------------------------------------------------------ */

const ZOOM_LEVELS = [1, 1.5, 2, 3];

/** Full-screen zoom with explicit zoom steps (pinch works natively on iOS). Pans in both directions. */
function ZoomViewer({ page, onClose }: { page: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [level, setLevel] = useState(1.5);
  const downloaded = useMushafOfflineStore((s) => s.downloaded);
  const baseWidth = Math.min(width, (height - insets.top - insets.bottom) * PAGE_ASPECT);
  const w = baseWidth * level;
  const h = w / PAGE_ASPECT;
  const idx = ZOOM_LEVELS.indexOf(level);

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#111" }} accessibilityViewIsModal>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ minHeight: height, justifyContent: "center", paddingTop: insets.top }}
        maximumZoomScale={4}
        minimumZoomScale={1}
        bouncesZoom
      >
        <ScrollView horizontal contentContainerStyle={{ minWidth: width, justifyContent: "center" }}>
          <Image source={pageSource(page, downloaded)} style={{ width: w, height: h }} contentFit="contain" cachePolicy="memory-disk" />
        </ScrollView>
      </ScrollView>
      <View style={{ position: "absolute", top: insets.top + 8, right: 8, left: 8, flexDirection: "row-reverse", justifyContent: "space-between" }}>
        <View style={{ backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 22 }}>
          <IconButton icon={X} label="إغلاق التكبير" onPress={onClose} color="#fff" />
        </View>
        <View style={{ flexDirection: "row-reverse", backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 22, alignItems: "center" }}>
          <IconButton icon={ZoomIn} label="تكبير" onPress={() => setLevel(ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, idx + 1)])} color="#fff" disabled={idx >= ZOOM_LEVELS.length - 1} />
          <Text style={{ color: "#fff", minWidth: 40, textAlign: "center", fontVariant: ["tabular-nums"] }}>{level}×</Text>
          <IconButton icon={ZoomOut} label="تصغير" onPress={() => setLevel(ZOOM_LEVELS[Math.max(0, idx - 1)])} color="#fff" disabled={idx <= 0} />
        </View>
      </View>
    </View>
  );
}
