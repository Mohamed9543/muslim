import React, { useMemo, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { BookOpen, CalendarCheck, CheckCircle2, Pause, Play, Target, Trash2 } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { BottomSheet, Card, Chip, PrimaryButton, ProgressBar, ScreenScroll, SectionHeader, SourceNote } from "@/components/ui";
import { JuzTiles } from "@/components/JuzTiles";
import { useReadingStore } from "@/store/readingStore";
import { computeJuzTiles } from "@/utils/juzProgress";
import { countLabel, DAYS } from "@/utils/arabicPlural";
import { KHATMA_TOTAL_PAGES, Khatma, computeKhatmaProgress, useKhatmaStore } from "@/store/khatmaStore";
import { scheduleReadingSync } from "@/services/syncService";

const PLANS = [7, 15, 30, 60];

function formatDate(d: Date) {
  return d.toLocaleDateString("ar-TN-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
}

export default function KhatmaScreen() {
  const colors = useThemeColors();
  const khatmas = useKhatmaStore((s) => s.khatmas);
  const createKhatma = useKhatmaStore((s) => s.createKhatma);
  const active = khatmas.find((k) => k.status === "active") ?? khatmas.find((k) => k.status === "paused");
  const history = khatmas.filter((k) => k !== active);
  const [creating, setCreating] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="ختم القرآن" />
      <ScreenScroll>
        {active ? <ActivePlan khatma={active} /> : <EmptyPlan onCreate={() => setCreating(true)} />}

        {active ? (
          <View style={{ marginTop: 12 }}>
            <PrimaryButton label="خطة جديدة" variant="secondary" onPress={() => setCreating(true)} />
          </View>
        ) : null}

        {history.length ? (
          <>
            <SectionHeader title="الخطط السابقة" />
            {history.map((k) => (
              <HistoryRow key={k.id} khatma={k} />
            ))}
          </>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <SourceNote>{`تُحسب الختمة على صفحات المصحف المطبوع من ص 2 إلى ص 604 (${KHATMA_TOTAL_PAGES} صفحة). تُسجَّل الصفحة مقروءة بعد بقائها على الشاشة بضع ثوانٍ في قارئ المصحف.`}</SourceNote>
        </View>
      </ScreenScroll>

      <CreateSheet
        visible={creating}
        onClose={() => setCreating(false)}
        onCreate={(title, days) => {
          createKhatma({ title, targetDays: days });
          setCreating(false);
          scheduleReadingSync();
        }}
        replacesActive={!!active && active.status === "active"}
      />
    </View>
  );
}

function EmptyPlan({ onCreate }: { onCreate: () => void }) {
  const colors = useThemeColors();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 28 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
        <Target size={28} color={colors.primary} />
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700", textAlign: "center" }}>ابدأ خطة لختم القرآن</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 14, textAlign: "center", marginTop: 6, marginBottom: 16, lineHeight: 22 }}>
        اختر المدة، ونحسب لك وِرد كل يوم ونتابع تقدّمك تلقائيًا أثناء القراءة في المصحف.
      </Text>
      <PrimaryButton label="إنشاء خطة" icon={Target} onPress={onCreate} />
    </Card>
  );
}

function ActivePlan({ khatma }: { khatma: Khatma }) {
  const colors = useThemeColors();
  const pause = useKhatmaStore((s) => s.pauseKhatma);
  const resume = useKhatmaStore((s) => s.resumeKhatma);
  const complete = useKhatmaStore((s) => s.completeKhatma);
  const remove = useKhatmaStore((s) => s.deleteKhatma);
  const [confirm, setConfirm] = useState<"complete" | "delete" | null>(null);
  const p = useMemo(() => computeKhatmaProgress(khatma), [khatma]);
  const paused = khatma.status === "paused";
  const todayDone = p.todayPages >= p.dailyTarget;
  const lastPage = useReadingStore((s) => s.lastPage);
  const tiles = useMemo(() => computeJuzTiles(khatma.readPages ?? [], lastPage), [khatma.readPages, lastPage]);

  return (
    <>
      <Card tone="primary">
        <Text style={{ color: colors.goldLight, fontSize: 13, fontWeight: "700", textAlign: "right" }}>
          {paused ? "متوقفة مؤقتًا" : `خطة ${countLabel(khatma.targetDays, DAYS)} · ${p.daysLeft > 0 ? `بقي ${countLabel(p.daysLeft, DAYS)}` : "انتهت المدة"}`}
        </Text>
        <View style={{ flexDirection: "row-reverse", alignItems: "baseline", justifyContent: "space-between", marginTop: 4 }}>
          <Text style={{ color: colors.onDeep, fontSize: 22, fontWeight: "800", textAlign: "right", flex: 1 }}>{khatma.title}</Text>
          <Text style={{ color: colors.onDeep, fontSize: 30, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{Math.floor(p.percent * 100)}%</Text>
        </View>
        <Text style={{ color: colors.onDeepMuted, fontSize: 14, textAlign: "right", marginBottom: 14 }}>
          {p.onTrack ? "على المسار الصحيح" : "متأخر قليلًا — لا بأس، واصل بهدوء"}
        </Text>
        <JuzTiles tiles={tiles} label={`أتممت ${tiles.filter((t) => t.done).length} من 30 جزءًا في هذه الختمة`} />
        <Text style={{ color: colors.onDeepMuted, fontSize: 13, textAlign: "right", marginTop: 8 }}>
          أتممت {tiles.filter((t) => t.done).length} من 30 جزءًا
        </Text>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <View style={{ flexDirection: "row-reverse", gap: 8 }}>
          <Stat label="مقروءة" value={p.completed} />
          <Stat label="متبقية" value={p.remaining} />
          <Stat label="وِرد اليوم" value={p.dailyTarget} suffix="صفحة" />
        </View>

        <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 6 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>إنجاز اليوم</Text>
            <Text style={{ color: todayDone ? colors.success : colors.textSecondary, fontSize: 13, fontWeight: "600" }}>
              {p.todayPages} / {p.dailyTarget}
            </Text>
          </View>
          <ProgressBar value={Math.min(1, p.todayPages / Math.max(1, p.dailyTarget))} color={todayDone ? colors.success : undefined} label={`قرأت اليوم ${p.todayPages} من ${p.dailyTarget} صفحة`} />
        </View>

        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 6, marginTop: 14 }}>
          <CalendarCheck size={16} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>الختم المتوقع: {formatDate(p.targetEndDate)}</Text>
        </View>

        <View style={{ marginTop: 16, gap: 8 }}>
          {!paused && p.remaining > 0 ? (
            <PrimaryButton label={`تابع القراءة من ص ${p.nextPage}`} icon={BookOpen} onPress={() => router.push(`/quran/qaloon?page=${p.nextPage}`)} />
          ) : null}
          <View style={{ flexDirection: "row-reverse", gap: 8 }}>
            <View style={{ flex: 1 }}>
              {paused ? (
                <PrimaryButton label="استئناف" icon={Play} variant="secondary" onPress={() => resume(khatma.id)} />
              ) : (
                <PrimaryButton label="إيقاف مؤقت" icon={Pause} variant="secondary" onPress={() => pause(khatma.id)} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton label="تمّت الختمة" icon={CheckCircle2} variant="secondary" onPress={() => setConfirm("complete")} />
            </View>
          </View>
          <PrimaryButton label="حذف الخطة" icon={Trash2} variant="danger" onPress={() => setConfirm("delete")} />
        </View>
      </Card>

      <BottomSheet visible={confirm !== null} onClose={() => setConfirm(null)} title={confirm === "delete" ? "حذف الخطة؟" : "تسجيل الختمة كمكتملة؟"}>
        <Text style={{ color: colors.textSecondary, textAlign: "right", marginBottom: 16, lineHeight: 22 }}>
          {confirm === "delete"
            ? "ستُحذف الخطة وتقدّمها من هذا الجهاز. لا يؤثر ذلك على سجل قراءتك اليومي."
            : p.remaining > 0
            ? `بقيت ${p.remaining} صفحة غير مسجّلة. هل أتممت الختمة فعلًا (مثلًا من مصحف ورقي)؟`
            : "مبارك! ستنتقل الخطة إلى الخطط السابقة."}
        </Text>
        <PrimaryButton
          label={confirm === "delete" ? "حذف" : "نعم، تمّت"}
          variant={confirm === "delete" ? "danger" : "primary"}
          onPress={() => {
            if (confirm === "delete") remove(khatma.id);
            else complete(khatma.id);
            setConfirm(null);
            scheduleReadingSync();
          }}
        />
      </BottomSheet>
    </>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 12, paddingVertical: 10, alignItems: "center" }}>
      <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{value}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{suffix ? `${label} (${suffix})` : label}</Text>
    </View>
  );
}

function HistoryRow({ khatma }: { khatma: Khatma }) {
  const colors = useThemeColors();
  const remove = useKhatmaStore((s) => s.deleteKhatma);
  const p = computeKhatmaProgress(khatma);
  const status = khatma.status === "completed" ? `مكتملة${khatma.completedAt ? ` · ${new Date(khatma.completedAt).toLocaleDateString("ar-TN-u-nu-latn")}` : ""}` : khatma.status === "paused" ? "متوقفة" : "نشطة";
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", padding: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      {khatma.status === "completed" ? <CheckCircle2 size={20} color={colors.success} /> : <Pause size={20} color={colors.textMuted} />}
      <View style={{ flex: 1, marginHorizontal: 10 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: "600", textAlign: "right" }}>{khatma.title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
          {status} · {Math.floor(p.percent * 100)}%
        </Text>
      </View>
      <View>
        <PrimaryButton label="حذف" variant="danger" onPress={() => remove(khatma.id)} />
      </View>
    </View>
  );
}

function CreateSheet({ visible, onClose, onCreate, replacesActive }: { visible: boolean; onClose: () => void; onCreate: (title: string, days: number) => void; replacesActive: boolean }) {
  const colors = useThemeColors();
  const [days, setDays] = useState(30);
  const [custom, setCustom] = useState("");
  const [title, setTitle] = useState("");
  const customDays = parseInt(custom, 10);
  const effective = custom ? customDays : days;
  const valid = Number.isFinite(effective) && effective >= 1 && effective <= 365;
  const perDay = valid ? Math.ceil(KHATMA_TOTAL_PAGES / effective) : 0;

  return (
    <BottomSheet visible={visible} onClose={onClose} title="خطة ختمة جديدة">
      <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginBottom: 8 }}>المدة</Text>
      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }}>
        {PLANS.map((d) => (
          <Chip
            key={d}
            label={countLabel(d, DAYS)}
            selected={!custom && days === d}
            onPress={() => {
              setDays(d);
              setCustom("");
            }}
          />
        ))}
      </View>
      <TextInput
        value={custom}
        onChangeText={(t) => setCustom(t.replace(/[^\d]/g, "").slice(0, 3))}
        keyboardType="number-pad"
        placeholder="أو أدخل عدد الأيام (1–365)"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="عدد الأيام المخصص"
        style={{ minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 12, marginTop: 12 }}
      />
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="اسم الخطة (اختياري)"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="اسم الخطة"
        maxLength={60}
        style={{ minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 12, marginTop: 8 }}
      />
      <Card tone="alt" style={{ marginTop: 12 }}>
        <Text style={{ color: colors.textPrimary, textAlign: "right", fontWeight: "600" }}>{valid ? `وِردك اليومي: نحو ${perDay} صفحة (≈ ${(perDay / 20).toFixed(1)} جزء)` : "أدخل مدة بين 1 و365 يومًا"}</Text>
      </Card>
      {replacesActive ? <Text style={{ color: colors.gold, fontSize: 12, textAlign: "right", marginTop: 8 }}>سيتم إيقاف الخطة الحالية مؤقتًا، ويمكنك استئنافها لاحقًا.</Text> : null}
      <View style={{ marginTop: 12 }}>
        <PrimaryButton label="ابدأ الخطة" disabled={!valid} onPress={() => onCreate(title.trim() || `ختمة ${countLabel(effective, DAYS)}`, effective)} />
      </View>
    </BottomSheet>
  );
}
