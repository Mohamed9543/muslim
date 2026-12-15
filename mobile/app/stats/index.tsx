import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Svg, { Line, Rect } from "react-native-svg";
import { BookOpen, Flame, Repeat, Target } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { countLabel, DAYS } from "@/utils/arabicPlural";
import { BottomSheet, Card, Chip, PrimaryButton, ProgressBar, ScreenScroll, SectionHeader, SegmentedControl, useLayout } from "@/components/ui";
import { useReadingStore, lastDaysSeries, readingStreak, pagesReadOn } from "@/store/readingStore";
import { useDhikrStore } from "@/store/dhikrStore";
import { useKhatmaStore, computeKhatmaProgress } from "@/store/khatmaStore";
import { useSettingsStore } from "@/store/settingsStore";
import { localDateKey } from "@/utils/date";

type Metric = "pages" | "dhikr";
const PAGE_GOALS = [2, 5, 10, 20];
const DHIKR_GOALS = [33, 100, 300, 1000];

export default function StatsScreen() {
  const colors = useThemeColors();
  const reading = useReadingStore();
  const dailyCounts = useDhikrStore((s) => s.dailyCounts);
  const lifetimeDhikr = useDhikrStore((s) => s.lifetimeTotal);
  const khatmas = useKhatmaStore((s) => s.khatmas);
  const { dailyPageGoal, dailyDhikrGoal, setDailyGoals } = useSettingsStore();
  const [metric, setMetric] = useState<Metric>("pages");
  const [range, setRange] = useState<7 | 30>(7);
  const [goalsOpen, setGoalsOpen] = useState(false);

  const today = localDateKey();
  const pagesToday = pagesReadOn(reading, today);
  const dhikrToday = dailyCounts[today] ?? 0;
  const streak = readingStreak(reading);
  const active = khatmas.find((k) => k.status === "active");
  const khatmaProgress = active ? computeKhatmaProgress(active) : null;
  const completedKhatmas = khatmas.filter((k) => k.status === "completed").length;

  const series = useMemo(() => {
    const pages = lastDaysSeries(reading, range);
    return metric === "pages" ? pages : pages.map((p) => ({ ...p, count: dailyCounts[p.day] ?? 0 }));
  }, [reading, dailyCounts, metric, range]);
  const goal = metric === "pages" ? dailyPageGoal : dailyDhikrGoal;
  const total = series.reduce((a, b) => a + b.count, 0);
  const daysMet = series.filter((d) => d.count >= goal).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="إحصاءاتي" />
      <ScreenScroll>
        <View style={{ flexDirection: "row-reverse", gap: 8 }}>
          <Tile icon={Flame} label="أيام متتالية" value={streak} accent={colors.gold} />
          <Tile icon={BookOpen} label="صفحات (الإجمالي)" value={reading.totalPagesRead} />
          <Tile icon={Repeat} label="أذكار (الإجمالي)" value={lifetimeDhikr} />
        </View>

        <SectionHeader title="أهداف اليوم" action={{ label: "تعديل", onPress: () => setGoalsOpen(true) }} />
        <Card>
          <GoalRow label="قراءة القرآن" value={pagesToday} goal={dailyPageGoal} unit="صفحة" />
          <View style={{ height: 14 }} />
          <GoalRow label="الذكر والتسبيح" value={dhikrToday} goal={dailyDhikrGoal} unit="مرة" />
          {khatmaProgress ? (
            <>
              <View style={{ height: 14 }} />
              <GoalRow label={`وِرد الختمة: ${active!.title}`} value={khatmaProgress.todayPages} goal={khatmaProgress.dailyTarget} unit="صفحة" />
            </>
          ) : null}
        </Card>

        <SectionHeader title="النشاط" />
        <Card>
          <SegmentedControl<Metric>
            value={metric}
            onChange={setMetric}
            options={[
              { value: "pages", label: "صفحات القرآن" },
              { value: "dhikr", label: "الأذكار" },
            ]}
          />
          <View style={{ flexDirection: "row-reverse", gap: 8, marginTop: 10 }}>
            <Chip label="7 أيام" selected={range === 7} onPress={() => setRange(7)} />
            <Chip label="30 يومًا" selected={range === 30} onPress={() => setRange(30)} />
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginTop: 12 }}>
            المجموع {total.toLocaleString("en")} · بلغت الهدف في {daysMet} من {range} {range === 7 ? "أيام" : "يومًا"}
          </Text>
          <BarChart data={series} goal={goal} unit={metric === "pages" ? "صفحة" : "مرة"} />
        </Card>

        <SectionHeader title="ختم القرآن" />
        <Card onPress={() => router.push("/khatma")} accessibilityLabel="فتح ختم القرآن">
          {khatmaProgress ? (
            <>
              <Text style={{ color: colors.textPrimary, fontWeight: "700", textAlign: "right" }}>{active!.title}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginVertical: 6 }}>
                {khatmaProgress.completed} من 603 صفحة · {Math.floor(khatmaProgress.percent * 100)}%
              </Text>
              <ProgressBar value={khatmaProgress.percent} label={`تقدّم الختمة ${Math.floor(khatmaProgress.percent * 100)}%`} />
            </>
          ) : (
            <Text style={{ color: colors.textSecondary, textAlign: "right" }}>لا توجد خطة ختمة نشطة. اضغط لإنشاء خطة.</Text>
          )}
          <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 8 }}>ختمات مكتملة: {completedKhatmas}</Text>
        </Card>

        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "center", marginTop: 16, lineHeight: 20 }}>
          الإحصاءات للتشجيع والمتابعة الشخصية فقط، وتُحفظ على جهازك وتُزامن مع حسابك عند تسجيل الدخول.
        </Text>
      </ScreenScroll>

      <BottomSheet visible={goalsOpen} onClose={() => setGoalsOpen(false)} title="الأهداف اليومية">
        <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginBottom: 8 }}>صفحات القرآن يوميًا</Text>
        <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }}>
          {PAGE_GOALS.map((g) => (
            <Chip key={g} label={`${g}`} selected={dailyPageGoal === g} onPress={() => setDailyGoals({ pages: g })} />
          ))}
        </View>
        <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginTop: 16, marginBottom: 8 }}>الأذكار يوميًا</Text>
        <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }}>
          {DHIKR_GOALS.map((g) => (
            <Chip key={g} label={`${g}`} selected={dailyDhikrGoal === g} onPress={() => setDailyGoals({ dhikr: g })} />
          ))}
        </View>
        <View style={{ marginTop: 16 }}>
          <PrimaryButton label="تم" onPress={() => setGoalsOpen(false)} />
        </View>
      </BottomSheet>
    </View>
  );
}

function Tile({ icon: Icon, label, value, accent }: { icon: typeof Flame; label: string; value: number; accent?: string }) {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12, alignItems: "flex-end" }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon size={18} color={accent ?? colors.primary} />
      <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "700", marginTop: 6, fontVariant: ["tabular-nums"] }}>{value.toLocaleString("en")}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>{label}</Text>
    </View>
  );
}

function GoalRow({ label, value, goal, unit }: { label: string; value: number; goal: number; unit: string }) {
  const colors = useThemeColors();
  const met = goal > 0 && value >= goal;
  return (
    <View>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 6 }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 6 }}>
          <Target size={14} color={met ? colors.success : colors.textMuted} />
          <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600" }}>{label}</Text>
        </View>
        <Text style={{ color: met ? colors.success : colors.textSecondary, fontSize: 13, fontVariant: ["tabular-nums"] }}>
          {value} / {goal} {unit}
          {met ? " · تحقق" : ""}
        </Text>
      </View>
      <ProgressBar value={goal ? Math.min(1, value / goal) : 0} color={met ? colors.success : undefined} label={`${label}: ${value} من ${goal}`} />
    </View>
  );
}

/** Single-series bar chart, newest day on the left (RTL time axis), dashed goal line, tap a bar for its value. */
function BarChart({ data, goal, unit }: { data: Array<{ day: string; count: number; date: Date }>; goal: number; unit: string }) {
  const colors = useThemeColors();
  const { width: screenW, maxWidth } = useLayout();
  const [selected, setSelected] = useState<number | null>(null);
  const width = Math.min(screenW, maxWidth) - 32 - 32;
  const height = 140;
  const max = Math.max(goal, ...data.map((d) => d.count), 1) * 1.1;
  const n = data.length;
  const slot = width / n;
  const gap = n > 10 ? 2 : 8;
  const barW = Math.max(3, slot - gap);
  const goalY = height - (goal / max) * height;
  // RTL: index 0 (oldest) on the right.
  const xFor = (i: number) => width - (i + 1) * slot + gap / 2;
  const sel = selected !== null ? data[selected] : null;
  const label = (d: Date) => d.toLocaleDateString("ar-TN-u-nu-latn", n > 10 ? { day: "numeric" } : { weekday: "short" });

  return (
    <View style={{ marginTop: 12 }} accessible accessibilityLabel={`رسم بياني لآخر ${countLabel(n, DAYS)}. المجموع ${data.reduce((a, b) => a + b.count, 0)} ${unit}. الهدف اليومي ${goal}.`}>
      <View style={{ height: 22, alignItems: "flex-end" }}>
        {sel ? (
          <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "600" }}>
            {sel.date.toLocaleDateString("ar-TN-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}: {sel.count} {unit}
          </Text>
        ) : (
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>اضغط على عمود لعرض قيمته</Text>
        )}
      </View>
      <View style={{ width, height }}>
        <Svg width={width} height={height}>
          <Line x1={0} y1={height - 0.5} x2={width} y2={height - 0.5} stroke={colors.border} strokeWidth={1} />
          {data.map((d, i) => {
            const h = d.count > 0 ? Math.max(4, (d.count / max) * height) : 0;
            const met = d.count >= goal;
            return h > 0 ? (
              <Rect key={d.day} x={xFor(i)} y={height - h} width={barW} height={h + 4} rx={Math.min(4, barW / 2)} fill={colors.primary} opacity={selected === null || selected === i ? (met ? 1 : 0.55) : 0.3} />
            ) : null;
          })}
          <Line x1={0} y1={goalY} x2={width} y2={goalY} stroke={colors.gold} strokeWidth={1.5} strokeDasharray="4 4" />
        </Svg>
        {/* Hit targets wider than the bars. */}
        <View style={{ position: "absolute", top: 0, left: 0, width, height, flexDirection: "row" }}>
          {data
            .map((d, i) => ({ d, i }))
            .reverse()
            .map(({ d, i }) => (
              <Pressable key={d.day} onPress={() => setSelected(selected === i ? null : i)} accessibilityRole="button" accessibilityLabel={`${label(d.date)}: ${d.count} ${unit}`} style={{ width: slot, height }} />
            ))}
        </View>
      </View>
      <View style={{ flexDirection: "row-reverse", width, marginTop: 4 }}>
        {data.map((d, i) => (
          <Text key={d.day} style={{ width: slot, textAlign: "center", color: d.day === localDateKey() ? colors.textPrimary : colors.textMuted, fontSize: 10, fontWeight: d.day === localDateKey() ? "700" : "400" }}>
            {n > 10 && i % 5 !== n % 5 - 1 && i !== n - 1 ? "" : label(d.date)}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 6, marginTop: 8 }}>
        <View style={{ width: 16, height: 0, borderTopWidth: 2, borderStyle: "dashed", borderColor: colors.gold }} />
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>الهدف اليومي ({goal})</Text>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.primary, marginRight: 12 }} />
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>بلغ الهدف</Text>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.primary, opacity: 0.55, marginRight: 12 }} />
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>دون الهدف</Text>
      </View>
    </View>
  );
}
