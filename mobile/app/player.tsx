import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator, GestureResponderEvent, LayoutChangeEvent, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Download,
  CheckCircle2,
  BookOpen,
  Headphones,
} from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { BottomSheet, Chip, IconButton, ListRow, SegmentedControl, StateView, useLayout } from "@/components/ui";
import { downloadKey, useAudioStore } from "@/store/audioStore";
import { RECITERS, RIWAYA_LABELS, getReciter } from "@/constants/reciters";
import { DOWNLOADS_SUPPORTED } from "@/services/audioService";
import { mushafPageForSurah } from "@/services/mushafSource";
import { SURAHS } from "@/data/quranIndex";
import type { Riwaya } from "@/types/audio";

const RATES = [0.75, 1, 1.25, 1.5, 2];

function formatTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0:00";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export default function PlayerScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { maxWidth } = useLayout();
  const s = useAudioStore();
  const [reciterSheet, setReciterSheet] = useState(false);
  const [surahSheet, setSurahSheet] = useState(false);
  const track = s.currentTrack;
  const reciter = getReciter(track?.reciterId ?? s.selectedReciterId);
  const key = track ? downloadKey(track.reciterId, track.surahNumber) : "";
  const isDownloaded = !!track && s.downloads.includes(key);
  const downloadProgress = track ? s.downloading[key] : undefined;

  const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

  if (!track) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
        <View style={{ flexDirection: "row-reverse", padding: 4 }}>
          <IconButton icon={ChevronDown} label="إغلاق" onPress={close} />
        </View>
        <StateView
          kind="empty"
          icon={Headphones}
          title="لا توجد تلاوة قيد التشغيل"
          description={s.lastTrack ? "يمكنك متابعة آخر تلاوة استمعت إليها." : "اختر سورة من فهرس القرآن للاستماع إليها."}
          action={
            s.lastTrack
              ? { label: `متابعة ${SURAHS[s.lastTrack.surahNumber - 1]?.shortName ?? ""}`, onPress: () => s.resumeLast() }
              : { label: "اختيار سورة", onPress: () => setSurahSheet(true) }
          }
        />
        <SurahPicker visible={surahSheet} onClose={() => setSurahSheet(false)} onPick={(n) => s.playSurahNumber(n)} />
      </View>
    );
  }

  const surah = SURAHS[track.surahNumber - 1];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom + 12 }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }}>
        <IconButton icon={ChevronDown} label="تصغير المشغل" onPress={close} />
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>يُستمع الآن</Text>
        <IconButton
          icon={BookOpen}
          label="فتح السورة في المصحف"
          onPress={() => router.push({ pathname: "/quran/qaloon", params: { page: String(mushafPageForSurah(track.surahNumber)) } })}
        />
      </View>

      <View style={{ flex: 1, width: "100%", maxWidth, alignSelf: "center", paddingHorizontal: 24, justifyContent: "center" }}>
        <View style={{ alignItems: "center" }}>
          <View style={{ width: 168, height: 168, borderRadius: 84, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: colors.gold, fontSize: 13, fontWeight: "600" }}>سورة</Text>
            <Text style={{ color: colors.textPrimary, fontSize: 28, fontFamily: "AmiriQuran_400Regular", lineHeight: 56 }}>{surah?.shortName}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {surah ? `${surah.numberOfAyahs} آية · ${surah.revelationType === "Meccan" ? "مكية" : "مدنية"}` : ""}
            </Text>
          </View>
          <Pressable onPress={() => setReciterSheet(true)} accessibilityRole="button" accessibilityLabel={`القارئ ${reciter.name}، اضغط للتغيير`} style={({ pressed }) => ({ alignItems: "center", marginTop: 20, minHeight: 44, opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700" }}>{reciter.name}</Text>
            <Text style={{ color: reciter.riwaya === "qaloon" ? colors.primary : colors.textSecondary, fontSize: 13, marginTop: 2 }}>{reciter.riwayaLabel} · تغيير القارئ</Text>
          </Pressable>
        </View>

        {s.error ? (
          <Text style={{ color: colors.danger, textAlign: "center", marginTop: 16 }} accessibilityLiveRegion="polite">
            {s.error}
          </Text>
        ) : null}

        <SeekBar position={s.positionMillis} duration={s.durationMillis} onSeek={s.seekTo} />

        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 8 }}>
          <IconButton icon={SkipForward} label="السورة السابقة" onPress={s.previous} size={24} />
          <IconButton icon={RotateCcw} label="رجوع ١٠ ثوانٍ" onPress={() => s.skipBy(-10000)} />
          <Pressable
            onPress={s.togglePlayPause}
            accessibilityRole="button"
            accessibilityLabel={s.isPlaying ? "إيقاف مؤقت" : "تشغيل"}
            style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, marginHorizontal: 8, opacity: pressed ? 0.85 : 1 })}
          >
            {s.isBuffering ? <ActivityIndicator color={colors.onPrimary} /> : s.isPlaying ? <Pause size={30} color={colors.onPrimary} /> : <Play size={30} color={colors.onPrimary} />}
          </Pressable>
          <IconButton icon={RotateCw} label="تقديم ١٠ ثوانٍ" onPress={() => s.skipBy(10000)} />
          <IconButton icon={SkipBack} label="السورة التالية" onPress={s.next} size={24} />
        </View>

        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 8, marginTop: 20 }}>
          {RATES.map((r) => (
            <Chip key={r} label={`${r}×`} selected={s.rate === r} onPress={() => s.setPlaybackRate(r)} />
          ))}
        </View>

        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 16 }}>
          <Pressable
            onPress={s.cycleRepeatMode}
            accessibilityRole="button"
            accessibilityLabel={s.repeatMode === "one" ? "تكرار السورة" : s.repeatMode === "all" ? "تشغيل متواصل للسور" : "بدون تكرار"}
            style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: "row-reverse", alignItems: "center", gap: 6, backgroundColor: s.repeatMode === "off" ? colors.surfaceAlt : colors.primary, opacity: pressed ? 0.7 : 1 })}
          >
            {s.repeatMode === "one" ? <Repeat1 size={16} color={colors.onPrimary} /> : <Repeat size={16} color={s.repeatMode === "off" ? colors.textSecondary : colors.onPrimary} />}
            <Text style={{ color: s.repeatMode === "off" ? colors.textSecondary : colors.onPrimary, fontSize: 13, fontWeight: "600" }}>
              {s.repeatMode === "one" ? "تكرار السورة" : s.repeatMode === "all" ? "تشغيل متواصل" : "بدون تكرار"}
            </Text>
          </Pressable>
          {DOWNLOADS_SUPPORTED ? (
            <Pressable
              onPress={() => (isDownloaded ? s.removeDownload(track.surahNumber, track.reciterId) : s.downloadSurah(track.surahNumber, track.reciterId))}
              disabled={downloadProgress !== undefined}
              accessibilityRole="button"
              accessibilityLabel={isDownloaded ? "حذف التنزيل" : "تنزيل للاستماع دون اتصال"}
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: "row-reverse", alignItems: "center", gap: 6, backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.7 : 1 })}
            >
              {isDownloaded ? <CheckCircle2 size={16} color={colors.success} /> : <Download size={16} color={colors.textSecondary} />}
              <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>
                {downloadProgress !== undefined ? `جارٍ التنزيل ${Math.round(downloadProgress * 100)}%` : isDownloaded ? "محفوظة دون اتصال" : "تنزيل"}
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => setSurahSheet(true)}
            accessibilityRole="button"
            style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: "center", backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>السور</Text>
          </Pressable>
        </View>
        <Text style={{ color: colors.textMuted, fontSize: 11, textAlign: "center", marginTop: 16 }}>المصدر: {reciter.source}</Text>
      </View>

      <ReciterPicker visible={reciterSheet} onClose={() => setReciterSheet(false)} />
      <SurahPicker visible={surahSheet} onClose={() => setSurahSheet(false)} onPick={(n) => s.playSurahNumber(n)} current={track.surahNumber} />
    </View>
  );
}

/* ------------------------------------------------------------------ */

function SeekBar({ position, duration, onSeek }: { position: number; duration: number; onSeek: (ms: number) => void }) {
  const colors = useThemeColors();
  const width = useRef(0);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const ratio = dragRatio ?? (duration > 0 ? Math.min(1, position / duration) : 0);

  // RTL: the bar fills from the right, so the ratio is measured from the right edge.
  const ratioFor = (e: GestureResponderEvent) => {
    if (!width.current) return 0;
    return Math.max(0, Math.min(1, 1 - e.nativeEvent.locationX / width.current));
  };

  return (
    <View style={{ marginTop: 28 }}>
      <View
        onLayout={(e: LayoutChangeEvent) => (width.current = e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => duration > 0}
        onMoveShouldSetResponder={() => duration > 0}
        onResponderGrant={(e) => setDragRatio(ratioFor(e))}
        onResponderMove={(e) => setDragRatio(ratioFor(e))}
        onResponderRelease={(e) => {
          const r = ratioFor(e);
          setDragRatio(null);
          onSeek(r * duration);
        }}
        onResponderTerminate={() => setDragRatio(null)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="موضع التلاوة"
        accessibilityValue={{ text: `${formatTime(position)} من ${formatTime(duration)}` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => onSeek(position + (e.nativeEvent.actionName === "increment" ? 15000 : -15000))}
        style={{ height: 32, justifyContent: "center" }}
      >
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.surfaceAlt, flexDirection: "row-reverse" }}>
          <View style={{ width: `${ratio * 100}%`, backgroundColor: colors.primary, borderRadius: 2 }} />
        </View>
        <View
          pointerEvents="none"
          style={{ position: "absolute", right: `${ratio * 100}%`, marginRight: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.primary }}
        />
      </View>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}>
        <Text style={{ color: colors.textMuted, fontSize: 12, fontVariant: ["tabular-nums"] }}>{formatTime(dragRatio !== null ? dragRatio * duration : position)}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12, fontVariant: ["tabular-nums"] }}>{duration > 0 ? formatTime(duration) : "--:--"}</Text>
      </View>
    </View>
  );
}

export function ReciterPicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useThemeColors();
  const selected = useAudioStore((s) => s.currentTrack?.reciterId ?? s.selectedReciterId);
  const setReciter = useAudioStore((s) => s.setReciter);
  const [riwaya, setRiwaya] = useState<Riwaya>(getReciter(selected).riwaya);
  const list = useMemo(() => RECITERS.filter((r) => r.riwaya === riwaya), [riwaya]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="اختيار القارئ">
      <SegmentedControl<Riwaya>
        value={riwaya}
        onChange={setRiwaya}
        options={[
          { value: "qaloon", label: "قالون عن نافع" },
          { value: "hafs", label: "حفص عن عاصم" },
        ]}
      />
      <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginVertical: 10, lineHeight: 18 }}>
        {riwaya === "qaloon"
          ? "تلاوات مسجّلة برواية قالون عن نافع، وهي الرواية الموافقة لمصحف قالون التونسي في التطبيق."
          : "تلاوات برواية حفص عن عاصم — تختلف في بعض الأحرف عن مصحف قالون المعروض."}
      </Text>
      {list.map((r) => (
        <ListRow
          key={r.id}
          title={r.name}
          subtitle={r.riwayaLabel}
          showChevron={false}
          trailing={r.id === selected ? <CheckCircle2 size={20} color={colors.primary} /> : null}
          onPress={() => {
            setReciter(r.id);
            onClose();
          }}
          accessibilityLabel={`${r.name}، ${RIWAYA_LABELS[r.riwaya]}`}
        />
      ))}
    </BottomSheet>
  );
}

function SurahPicker({ visible, onClose, onPick, current }: { visible: boolean; onClose: () => void; onPick: (n: number) => void; current?: number }) {
  const colors = useThemeColors();
  return (
    <BottomSheet visible={visible} onClose={onClose} title="اختيار سورة" scroll={false}>
      <ScrollView style={{ maxHeight: 460 }}>
        {SURAHS.map((s) => (
          <Pressable
            key={s.number}
            onPress={() => {
              onPick(s.number);
              onClose();
            }}
            accessibilityRole="button"
            style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", minHeight: 48, borderBottomWidth: 1, borderColor: colors.border, opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={{ width: 36, textAlign: "center", color: colors.gold, fontWeight: "700" }}>{s.number}</Text>
            <Text style={{ flex: 1, textAlign: "right", color: s.number === current ? colors.primary : colors.textPrimary, fontWeight: s.number === current ? "700" : "500" }}>{s.shortName}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </BottomSheet>
  );
}
