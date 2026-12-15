import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Platform, Text, View, useWindowDimensions } from "react-native";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from "react-native-svg";
import { Compass, LocateFixed, MapPin, RefreshCw } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { Card, ListRow, PrimaryButton, ScreenScroll, SourceNote, useReducedMotion } from "@/components/ui";
import { usePrayerStore } from "@/store/prayerStore";
import { KAABA, bearingLabel, distanceKm, getQiblaDirection, shortestAngleDelta } from "@/utils/qibla";

type SensorState = "checking" | "live" | "unavailable" | "denied";

/** Live compass heading on iOS/Android via Location.watchHeadingAsync (true north when available). */
function useHeading(): { heading: number | null; accuracy: number | null; state: SensorState; trueNorth: boolean } {
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [state, setState] = useState<SensorState>("checking");
  const [trueNorth, setTrueNorth] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") {
      // Browsers don't expose a reliable absolute compass heading; show the static bearing honestly.
      setState("unavailable");
      return;
    }
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") {
          const req = await Location.requestForegroundPermissionsAsync();
          if (req.status !== "granted") {
            if (!cancelled) setState("denied");
            return;
          }
        }
        sub = await Location.watchHeadingAsync((h) => {
          const useTrue = h.trueHeading >= 0;
          setTrueNorth(useTrue);
          setHeading(useTrue ? h.trueHeading : h.magHeading);
          setAccuracy(h.accuracy);
          setState("live");
        });
        // Devices without a magnetometer never emit; fall back after a grace period.
        setTimeout(() => {
          if (!cancelled) setState((s) => (s === "checking" ? "unavailable" : s));
        }, 4000);
      } catch {
        if (!cancelled) setState("unavailable");
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  return { heading, accuracy, state, trueNorth };
}

export default function QiblaScreen() {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const { settings, refreshLocation, isLoading } = usePrayerStore();
  const { heading, accuracy, state, trueNorth } = useHeading();
  const coords = settings.coordinates;
  const bearing = useMemo(() => (coords ? getQiblaDirection(coords) : null), [coords]);
  const distance = useMemo(() => (coords ? distanceKm(coords, KAABA) : null), [coords]);

  // Dial rotation follows -heading along the shortest path (no 359°→0° spin).
  const dialAngle = useRef(0);
  const dial = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (heading === null) return;
    const target = -heading;
    dialAngle.current += shortestAngleDelta(dialAngle.current, target);
    if (reducedMotion) dial.setValue(dialAngle.current);
    else Animated.timing(dial, { toValue: dialAngle.current, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [heading, dial, reducedMotion]);

  const delta = heading !== null && bearing !== null ? shortestAngleDelta(heading, bearing) : null;
  const aligned = delta !== null && Math.abs(delta) <= 3;
  const wasAligned = useRef(false);
  useEffect(() => {
    if (aligned && !wasAligned.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    wasAligned.current = aligned;
  }, [aligned]);

  // Android reports 0–3 (3 = high); iOS reports an error in degrees.
  const needsCalibration = accuracy !== null && (Platform.OS === "android" ? accuracy < 2 : accuracy < 0 || accuracy > 20);

  const size = Math.min(width - 88, 300);
  const live = state === "live" && heading !== null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="اتجاه القبلة" />
      <ScreenScroll>
        <ListRow
          title={settings.locationLabel ?? "لم يُحدَّد الموقع"}
          subtitle={settings.locationMode === "default" ? "موقع افتراضي — حدّد موقعك لاتجاه دقيق" : settings.locationMode === "city" ? "مدينة مختارة يدويًا" : "موقعك الحالي"}
          icon={MapPin}
          showChevron={false}
          trailing={
            <PrimaryButton label={isLoading ? "..." : "تحديث"} icon={LocateFixed} variant="secondary" onPress={refreshLocation} loading={isLoading} />
          }
        />

        {bearing === null ? (
          <Card>
            <Text style={{ color: colors.textPrimary, textAlign: "center" }}>اختر موقعك من شاشة مواقيت الصلاة لحساب اتجاه القبلة.</Text>
          </Card>
        ) : (
          <>
            <Card tone="primary" style={{ marginTop: 12, alignItems: "center", paddingVertical: 24 }}>
            <View style={{ alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: size, height: size }}>
                <Animated.View
                  style={{ position: "absolute", width: size, height: size, transform: [{ rotate: dial.interpolate({ inputRange: [-360, 360], outputRange: ["-360deg", "360deg"] }) }] }}
                >
                  <CompassDial size={size} bearing={bearing} highlight={aligned} />
                </Animated.View>
                {/* Fixed index at the top = the direction the phone points. */}
                <View pointerEvents="none" style={{ position: "absolute", top: -2, left: size / 2 - 8, width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 14, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: live ? (aligned ? colors.goldLight : colors.onDeep) : "transparent" }} />
              </View>
            </View>

            <View style={{ alignItems: "center" }} accessibilityLiveRegion="polite">
              <Text style={{ color: aligned ? colors.goldLight : colors.onDeep, fontSize: 44, fontWeight: "800", fontVariant: ["tabular-nums"], lineHeight: 56 }}>{Math.round(bearing)}°</Text>
              <Text style={{ color: colors.onDeepMuted, fontSize: 15, textAlign: "center", marginTop: 2 }}>
                اتجاه القبلة من {trueNorth || !live ? "الشمال الجغرافي" : "الشمال المغناطيسي"} نحو {bearingLabel(bearing)}
              </Text>
              {live && delta !== null ? (
                <Text style={{ color: aligned ? colors.goldLight : colors.onDeep, fontSize: 17, fontWeight: "700", marginTop: 12, textAlign: "center" }}>
                  {aligned ? "أنت متجه نحو القبلة" : `استدر ${Math.abs(Math.round(delta))}° نحو ${delta > 0 ? "اليمين" : "اليسار"}`}
                </Text>
              ) : null}
              {distance !== null ? <Text style={{ color: colors.onDeepMuted, fontSize: 13, marginTop: 8, fontVariant: ["tabular-nums"] }}>المسافة إلى الكعبة المشرفة: {Math.round(distance).toLocaleString("en")} كم</Text> : null}
            </View>
            </Card>

            {state === "checking" ? (
              <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: 16 }}>جارٍ تشغيل البوصلة...</Text>
            ) : !live ? (
              <Card tone="alt" style={{ marginTop: 16 }}>
                <View style={{ flexDirection: "row-reverse", gap: 10 }}>
                  <Compass size={20} color={colors.textSecondary} />
                  <Text style={{ flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 22, textAlign: "right" }}>
                    {state === "denied"
                      ? "لم يُسمح بالوصول إلى الموقع، لذا البوصلة الحية غير مفعّلة. الرسم أعلاه ثابت والشمال في الأعلى: استخدم بوصلة خارجية واتجه بالدرجة المذكورة."
                      : Platform.OS === "web"
                      ? "البوصلة الحية غير متاحة في المتصفح. الرسم أعلاه ثابت والشمال في الأعلى: اتجه بالدرجة المذكورة باستخدام بوصلة، أو افتح التطبيق على هاتفك."
                      : "لم يُعثر على مستشعر بوصلة في هذا الجهاز. الرسم أعلاه ثابت والشمال في الأعلى: اتجه بالدرجة المذكورة باستخدام بوصلة خارجية."}
                  </Text>
                </View>
              </Card>
            ) : needsCalibration ? (
              <Card tone="alt" style={{ marginTop: 16 }}>
                <View style={{ flexDirection: "row-reverse", gap: 10 }}>
                  <RefreshCw size={20} color={colors.gold} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.textPrimary, fontWeight: "700", textAlign: "right" }}>دقة البوصلة منخفضة</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 22, textAlign: "right" }}>
                      حرّك الهاتف في الهواء على شكل الرقم 8 عدة مرات، وابتعد عن الأجسام المعدنية والأجهزة الكهربائية والمغناطيس.
                    </Text>
                  </View>
                </View>
              </Card>
            ) : (
              <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "center", marginTop: 16, lineHeight: 20 }}>
                ضع الهاتف مستويًا بعيدًا عن المعادن. يشير المؤشر العلوي إلى اتجاه هاتفك، والكعبة على القرص إلى القبلة.
              </Text>
            )}
          </>
        )}
        <View style={{ marginTop: 20 }}>
          <SourceNote>يُحسب الاتجاه بالمسار الأقصر على سطح الكرة الأرضية (الدائرة العظمى) نحو الكعبة المشرفة (21.4225° شمالًا، 39.8262° شرقًا).</SourceNote>
        </View>
      </ScreenScroll>
    </View>
  );
}

function CompassDial({ size, bearing, highlight }: { size: number; bearing: number; highlight: boolean }) {
  const colors = useThemeColors();
  const c = size / 2;
  const r = c - 10;
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const cardinals: Array<[number, string]> = [
    [0, "ش"],
    [90, "ق"],
    [180, "ج"],
    [270, "غ"],
  ];
  const rad = ((bearing - 90) * Math.PI) / 180;
  const kx = c + (r - 34) * Math.cos(rad);
  const ky = c + (r - 34) * Math.sin(rad);

  return (
    <Svg width={size} height={size}>
      <Circle cx={c} cy={c} r={r} fill={colors.tileEmpty} stroke={colors.onDeepMuted} strokeOpacity={0.35} strokeWidth={1} />
      <Circle cx={c} cy={c} r={r - 40} fill="none" stroke={colors.onDeepMuted} strokeOpacity={0.2} strokeWidth={1} />
      {ticks.map((deg) => {
        const a = ((deg - 90) * Math.PI) / 180;
        const long = deg % 30 === 0;
        const r1 = r - (long ? 14 : 7);
        return <Line key={deg} x1={c + r1 * Math.cos(a)} y1={c + r1 * Math.sin(a)} x2={c + r * Math.cos(a)} y2={c + r * Math.sin(a)} stroke={deg === 0 ? colors.goldLight : colors.onDeepMuted} strokeOpacity={deg === 0 || long ? 1 : 0.6} strokeWidth={deg === 0 ? 3 : long ? 2 : 1} />;
      })}
      {cardinals.map(([deg, label]) => {
        const a = ((deg - 90) * Math.PI) / 180;
        return (
          <SvgText key={label} x={c + (r - 28) * Math.cos(a)} y={c + (r - 28) * Math.sin(a) + 6} fontSize={17} fontWeight="bold" fill={deg === 0 ? colors.goldLight : colors.onDeep} textAnchor="middle">
            {label}
          </SvgText>
        );
      })}
      <Line x1={c} y1={c} x2={kx} y2={ky} stroke={colors.goldLight} strokeWidth={highlight ? 4 : 3} strokeLinecap="round" />
      {highlight ? (
        <G transform={`translate(${c - 11}, ${c - 11})`}>
          <Polygon points={khatamPoints(22)} fill={colors.goldLight} />
        </G>
      ) : (
        <Circle cx={c} cy={c} r={6} fill={colors.goldLight} />
      )}
      {/* Kaaba glyph: a small cube with its gold band */}
      <G transform={`translate(${kx - 14}, ${ky - 14})`}>
        {/* Kiswa black is the Kaaba's own colour, kept literal on purpose. */}
        <Path d="M2 8 L14 2 L26 8 L26 22 L14 28 L2 22 Z" fill="#111412" stroke={colors.onDeep} strokeWidth={1.5} strokeLinejoin="round" />
        <Path d="M2 11 L14 5 L26 11" stroke={colors.goldLight} strokeWidth={2.5} fill="none" />
      </G>
    </Svg>
  );
}

/** Eight-pointed khatam, shown at the hub once the phone faces the Qibla. */
function khatamPoints(size: number): string {
  const c = size / 2;
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? size * 0.5 : size * 0.36;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}
