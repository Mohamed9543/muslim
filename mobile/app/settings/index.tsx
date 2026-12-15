import React, { useRef, useState } from "react";
import { Platform, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { BookOpen, Clock, Download, HardDrive, Headphones, Info, Minus, Plus, ShieldCheck, Trash2, Type } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { BottomSheet, Card, IconButton, ListRow, PrimaryButton, ProgressBar, ScreenScroll, SectionHeader, SegmentedControl } from "@/components/ui";
import { useSettingsStore, QURAN_FONT_MAX, QURAN_FONT_MIN, QURAN_LINE_MAX, QURAN_LINE_MIN, DefaultReader } from "@/store/settingsStore";
import { usePrayerStore } from "@/store/prayerStore";
import { useAudioStore } from "@/store/audioStore";
import { getReciter } from "@/constants/reciters";
import { CALCULATION_METHODS } from "@/services/prayerService";
import { OFFLINE_SUPPORTED, BulkDownloadHandle, deleteAllPages, downloadAllPages, useMushafOfflineStore } from "@/services/mushafOffline";
import { MUSHAF_PAGE_COUNT } from "@/services/mushafSource";
import { DOWNLOADS_SUPPORTED } from "@/services/audioService";
import { APP_VERSION } from "@/config/env";
import { QURAN_FONT } from "@/utils/fonts";
import type { ThemeMode } from "@/constants/theme";

const CACHE_PREFIXES = ["noor_hadith_", "noor_mosques_", "noor_quran_cache_", "noor_daily_ayah"];

export default function SettingsScreen() {
  const colors = useThemeColors();
  const s = useSettingsStore();
  const prayer = usePrayerStore((st) => st.settings);
  const reciterId = useAudioStore((st) => st.selectedReciterId);
  const audioDownloads = useAudioStore((st) => st.downloads);
  const clearAudio = useAudioStore((st) => st.clearDownloads);
  const pagesDownloaded = useMushafOfflineStore((st) => st.downloaded.length);
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null);
  const handle = useRef<BulkDownloadHandle | null>(null);
  const [confirm, setConfirm] = useState<"pages" | "audio" | "cache" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const reciter = getReciter(reciterId);
  const method = CALCULATION_METHODS.find((m) => m.key === prayer.calculationMethod);

  const startBulk = () => {
    setBulk({ done: 0, total: MUSHAF_PAGE_COUNT });
    handle.current = downloadAllPages((done, total) => setBulk({ done, total }));
    handle.current.done.then((r) => {
      handle.current = null;
      setBulk(null);
      if (r.failed) setNotice(`تعذر تنزيل ${r.failed} صفحة. أعد المحاولة عند توفر اتصال أفضل.`);
      else if (!r.cancelled) setNotice("تم تنزيل المصحف كاملًا للقراءة دون اتصال.");
    });
  };

  const runConfirm = async () => {
    if (confirm === "pages") await deleteAllPages();
    if (confirm === "audio") await clearAudio();
    if (confirm === "cache") {
      const keys = await AsyncStorage.getAllKeys();
      await AsyncStorage.multiRemove(keys.filter((k) => CACHE_PREFIXES.some((p) => k.startsWith(p))));
      await Promise.all([Image.clearDiskCache().catch(() => false), Image.clearMemoryCache().catch(() => false)]);
      setNotice("تم مسح الذاكرة المؤقتة. بياناتك وتقدّمك ومفضلتك لم تتأثر.");
    }
    setConfirm(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="الإعدادات" />
      <ScreenScroll>
        <SectionHeader title="المظهر" />
        <SegmentedControl<ThemeMode>
          value={s.themeMode}
          onChange={s.setThemeMode}
          options={[
            { value: "light", label: "فاتح" },
            { value: "dark", label: "داكن" },
            { value: "quran", label: "وضع المصحف" },
          ]}
        />

        <SectionHeader title="القرآن" />
        <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginBottom: 8 }}>القارئ الافتراضي عند فتح سورة</Text>
        <SegmentedControl<DefaultReader>
          value={s.defaultReader}
          onChange={s.setDefaultReader}
          options={[
            { value: "mushaf", label: "مصحف قالون (صفحات)" },
            { value: "text", label: "النص المكتوب (حفص)" },
          ]}
        />
        <Card style={{ marginTop: 12 }}>
          <Stepper label="حجم خط النص" icon={Type} value={`${s.quranFontSize}`} onMinus={() => s.setQuranFontSize(s.quranFontSize - 2)} onPlus={() => s.setQuranFontSize(s.quranFontSize + 2)} minusDisabled={s.quranFontSize <= QURAN_FONT_MIN} plusDisabled={s.quranFontSize >= QURAN_FONT_MAX} />
          <Stepper label="تباعد الأسطر" icon={Type} value={s.quranLineHeight.toFixed(1)} onMinus={() => s.setQuranLineHeight(s.quranLineHeight - 0.2)} onPlus={() => s.setQuranLineHeight(s.quranLineHeight + 0.2)} minusDisabled={s.quranLineHeight <= QURAN_LINE_MIN} plusDisabled={s.quranLineHeight >= QURAN_LINE_MAX} />
          <Text
            style={{ color: colors.textPrimary, fontFamily: QURAN_FONT, fontSize: s.quranFontSize, lineHeight: s.quranFontSize * s.quranLineHeight, textAlign: "center", marginTop: 8 }}
            accessibilityLabel="معاينة حجم الخط"
          >
            ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: "center" }}>معاينة (الفاتحة: 2، رواية حفص) — يطبَّق على قارئ النص فقط</Text>
        </Card>
        <ListRow title="حفظ موضع القراءة تلقائيًا" showChevron={false} trailing={<Switch value={s.autoSaveReading} onValueChange={s.setAutoSaveReading} trackColor={{ true: colors.primary, false: colors.border }} />} />
        <ListRow title="فتح المصحف بملء الشاشة" showChevron={false} trailing={<Switch value={s.mushafFullscreenByDefault} onValueChange={s.setMushafFullscreenByDefault} trackColor={{ true: colors.primary, false: colors.border }} />} />
        <ListRow title="القارئ الافتراضي للتلاوة" subtitle={reciter ? `${reciter.name} — ${reciter.riwayaLabel}` : undefined} icon={Headphones} onPress={() => router.push("/player")} />

        <SectionHeader title="الصلاة" />
        <ListRow
          title="طريقة الحساب والتنبيهات"
          subtitle={`${method?.label ?? ""} · العصر ${prayer.madhab === "Hanafi" ? "حنفي" : "الجمهور"} · التنبيهات ${prayer.notificationsEnabled ? "مفعّلة" : "متوقفة"}`}
          icon={Clock}
          onPress={() => router.push("/prayer")}
        />

        <SectionHeader title="التنزيلات ودون اتصال" />
        {OFFLINE_SUPPORTED ? (
          <Card>
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ color: colors.textPrimary, fontWeight: "600" }}>صفحات مصحف قالون</Text>
              <Text style={{ color: colors.textSecondary, fontVariant: ["tabular-nums"] }}>
                {bulk ? bulk.done : pagesDownloaded} / {MUSHAF_PAGE_COUNT}
              </Text>
            </View>
            <ProgressBar value={(bulk ? bulk.done : pagesDownloaded) / MUSHAF_PAGE_COUNT} label="الصفحات المحفوظة على الجهاز" />
            <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 8 }}>تُحفظ الصفحات التي تفتحها تلقائيًا. تنزيل المصحف كاملًا يحتاج مساحة كبيرة.</Text>
            <View style={{ flexDirection: "row-reverse", gap: 8, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                {bulk ? (
                  <PrimaryButton label="إيقاف التنزيل" variant="secondary" onPress={() => handle.current?.cancel()} />
                ) : (
                  <PrimaryButton label="تنزيل كل الصفحات" icon={Download} onPress={startBulk} disabled={pagesDownloaded >= MUSHAF_PAGE_COUNT} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton label="حذف الصفحات" icon={Trash2} variant="danger" onPress={() => setConfirm("pages")} disabled={!pagesDownloaded || !!bulk} />
              </View>
            </View>
          </Card>
        ) : (
          <Card tone="alt">
            <Text style={{ color: colors.textSecondary, textAlign: "right", fontSize: 13, lineHeight: 22 }}>
              في المتصفح تُحفظ الصفحات والتلاوات تلقائيًا في ذاكرة المتصفح المؤقتة. التنزيل الكامل للقراءة دون اتصال متاح في تطبيق الجوال.
            </Text>
          </Card>
        )}
        {DOWNLOADS_SUPPORTED ? (
          <ListRow
            title="التلاوات المنزّلة"
            subtitle={audioDownloads.length ? `${audioDownloads.length} سورة` : "لا توجد تلاوات منزّلة — نزّلها من مشغل التلاوات"}
            icon={Headphones}
            showChevron={false}
            trailing={audioDownloads.length ? <IconButton icon={Trash2} label="حذف التلاوات المنزّلة" onPress={() => setConfirm("audio")} color={colors.danger} /> : null}
          />
        ) : null}
        <ListRow title="مسح الذاكرة المؤقتة" subtitle="الأحاديث والمساجد والصور المحفوظة مؤقتًا" icon={HardDrive} onPress={() => setConfirm("cache")} />
        {notice ? <Text style={{ color: colors.success, fontSize: 13, textAlign: "right", marginTop: 4 }}>{notice}</Text> : null}

        <SectionHeader title="اللغة" />
        <ListRow title="العربية" subtitle="لغة التطبيق الافتراضية" icon={BookOpen} showChevron={false} />

        <SectionHeader title="حول" />
        <ListRow title="سياسة الخصوصية" icon={ShieldCheck} onPress={() => router.push("/privacy")} />
        <ListRow title="عن نور والمصادر" icon={Info} onPress={() => router.push("/about")} />
        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "center", marginTop: 16 }}>
          نور · الإصدار {APP_VERSION} · {Platform.OS}
        </Text>
      </ScreenScroll>

      <BottomSheet visible={confirm !== null} onClose={() => setConfirm(null)} title={confirm === "pages" ? "حذف صفحات المصحف؟" : confirm === "audio" ? "حذف التلاوات المنزّلة؟" : "مسح الذاكرة المؤقتة؟"}>
        <Text style={{ color: colors.textSecondary, textAlign: "right", marginBottom: 16, lineHeight: 22 }}>
          {confirm === "cache" ? "ستُعاد تحميل الأحاديث ونتائج المساجد والصور عند الحاجة. لا يُحذف تقدّمك ولا مفضلتك." : "ستحتاج إلى اتصال بالإنترنت لإعادة تنزيلها."}
        </Text>
        <PrimaryButton label="تأكيد" variant="danger" onPress={runConfirm} />
      </BottomSheet>
    </View>
  );
}

function Stepper({ label, icon: Icon, value, onMinus, onPlus, minusDisabled, plusDisabled }: { label: string; icon: typeof Type; value: string; onMinus: () => void; onPlus: () => void; minusDisabled?: boolean; plusDisabled?: boolean }) {
  const colors = useThemeColors();
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", minHeight: 48 }}>
      <Icon size={18} color={colors.primary} />
      <Text style={{ flex: 1, color: colors.textPrimary, fontWeight: "600", textAlign: "right", marginRight: 8 }}>{label}</Text>
      <IconButton icon={Plus} label={`زيادة ${label}`} onPress={onPlus} disabled={plusDisabled} />
      <Text style={{ color: colors.textPrimary, minWidth: 36, textAlign: "center", fontVariant: ["tabular-nums"] }}>{value}</Text>
      <IconButton icon={Minus} label={`تقليل ${label}`} onPress={onMinus} disabled={minusDisabled} />
    </View>
  );
}
