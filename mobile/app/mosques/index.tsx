import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Linking, Pressable, Text, View, useWindowDimensions } from "react-native";
import * as Location from "expo-location";
import Svg, { Circle, G, Text as SvgText } from "react-native-svg";
import { LocateFixed, MapPin, Navigation2, RefreshCw } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { Chip, SegmentedControl, Skeleton, SourceNote, StateView, useLayout } from "@/components/ui";
import mosqueService, { NearbyMosque, directionsUrl } from "@/services/mosqueService";
import type { Coordinates } from "@/types/prayer";
import { usePrayerStore } from "@/store/prayerStore";

type Status = "locating" | "loading" | "ready" | "denied" | "error";
const RADII = [1000, 3000, 5000, 10000];

function formatDistance(m: number): string {
  return m < 1000 ? `${m} م` : `${(m / 1000).toFixed(1)} كم`;
}

export default function MosquesScreen() {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  const [status, setStatus] = useState<Status>("locating");
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState(3000);
  const [mosques, setMosques] = useState<NearbyMosque[]>([]);
  const [meta, setMeta] = useState<{ fromCache: boolean; fetchedAt: string; source: "overpass" | "nominatim" } | null>(null);
  const [view, setView] = useState<"list" | "plot">("list");
  const [selected, setSelected] = useState<string | null>(null);
  /** Set when searching around the prayer-times city instead of the device position. */
  const [originLabel, setOriginLabel] = useState<string | null>(null);
  const prayerLocation = usePrayerStore((s) => s.settings);

  const useSavedCity = useCallback(() => {
    if (!prayerLocation.coordinates) return;
    setOriginLabel(prayerLocation.locationLabel ?? "المدينة المختارة");
    setCoords({ ...prayerLocation.coordinates });
  }, [prayerLocation.coordinates, prayerLocation.locationLabel]);

  const locate = useCallback(async () => {
    setStatus("locating");
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") {
        setStatus("denied");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setOriginLabel(null);
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      setStatus("error");
    }
  }, []);

  const load = useCallback(
    async (force = false) => {
      if (!coords) return;
      setStatus("loading");
      try {
        const res = await mosqueService.getNearbyMosques(coords, radius, force);
        setMosques(res.mosques);
        setMeta({ fromCache: res.fromCache, fetchedAt: res.fetchedAt, source: res.source });
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    },
    [coords, radius]
  );

  useEffect(() => {
    locate();
  }, [locate]);

  useEffect(() => {
    load();
  }, [load]);

  const openDirections = (m: NearbyMosque) => Linking.openURL(directionsUrl(m)).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="المساجد القريبة" trailing={status === "ready" ? <Pressable onPress={() => load(true)} accessibilityRole="button" accessibilityLabel="تحديث" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><RefreshCw size={20} color={colors.textSecondary} /></Pressable> : undefined} />
      {status === "locating" ? (
        <StateView kind="loading" title="جارٍ تحديد موقعك..." />
      ) : status === "denied" ? (
        <StateView kind="empty" icon={LocateFixed} title="نحتاج إلى موقعك" description="للعثور على المساجد القريبة اسمح للتطبيق بالوصول إلى موقعك." action={{ label: "السماح بالوصول", onPress: locate }}
          secondaryAction={prayerLocation.coordinates ? { label: `البحث حول ${prayerLocation.locationLabel ?? "المدينة المختارة"}`, onPress: useSavedCity } : undefined}
        />
      ) : status === "error" ? (
        <StateView kind="error" title="تعذر تحميل المساجد" description="تحقق من اتصالك بالإنترنت ثم أعد المحاولة." action={{ label: "إعادة المحاولة", onPress: () => (coords ? load(true) : locate()) }} />
      ) : (
        <FlatList
          data={view === "list" ? mosques : []}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: gutter, paddingBottom: 32, width: "100%", maxWidth, alignSelf: "center" }}
          ListHeaderComponent={
            <View style={{ marginBottom: 12 }}>
              {originLabel ? (
                <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginBottom: 10, lineHeight: 20 }}>
                  النتائج حول مركز «{originLabel}» وليس حول موقعك الفعلي، فالمسافات تقريبية.
                </Text>
              ) : null}
              <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                {RADII.map((r) => (
                  <Chip key={r} label={formatDistance(r)} selected={radius === r} onPress={() => setRadius(r)} />
                ))}
              </View>
              <SegmentedControl
                value={view}
                onChange={setView}
                options={[
                  { value: "list", label: "قائمة" },
                  { value: "plot", label: "مخطط المواقع" },
                ]}
              />
              {status === "loading" ? (
                <View style={{ marginTop: 16 }} accessibilityLiveRegion="polite" accessibilityLabel="جارٍ البحث عن المساجد">
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={{ flexDirection: "row-reverse", alignItems: "center", gap: 14, minHeight: 72, padding: 14, marginBottom: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
                      <Skeleton width={52} height={52} radius={6} />
                      <View style={{ flex: 1, gap: 8, alignItems: "flex-end" }}>
                        <Skeleton width="55%" height={16} />
                        <Skeleton width="80%" height={12} />
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
              {status === "ready" && mosques.length === 0 ? (
                <StateView kind="empty" icon={MapPin} title="لا توجد مساجد مسجّلة في هذا النطاق" description="جرّب نطاقًا أوسع. تعتمد النتائج على بيانات OpenStreetMap للمنطقة." />
              ) : null}
              {view === "plot" && status === "ready" && mosques.length > 0 ? (
                <MosquePlot mosques={mosques} radius={radius} selected={selected} onSelect={setSelected} />
              ) : null}
              {view === "plot" && selected ? (
                <MosqueRow mosque={mosques.find((m) => m.id === selected)!} onDirections={openDirections} />
              ) : null}
            </View>
          }
          renderItem={({ item }) => <MosqueRow mosque={item} onDirections={openDirections} />}
          ListFooterComponent={
            meta ? (
              <View style={{ marginTop: 8 }}>
                <SourceNote>{`البيانات: © مساهمو OpenStreetMap${meta.source === "nominatim" ? " (بحث Nominatim، حتى 50 نتيجة)" : ""}${meta.fromCache ? ` · محفوظة منذ ${new Date(meta.fetchedAt).toLocaleTimeString("ar-TN-u-nu-latn", { hour: "numeric", minute: "2-digit" })}` : ""}. قد لا تكون كل المساجد مسجّلة.`}</SourceNote>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

function MosqueRow({ mosque, onDirections }: { mosque: NearbyMosque; onDirections: (m: NearbyMosque) => void }) {
  const colors = useThemeColors();
  if (!mosque) return null;
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", minHeight: 72, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <View style={{ width: 52, height: 52, borderRadius: 6, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", marginLeft: 14 }}>
        <Text style={{ color: colors.primary, fontSize: 15, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{formatDistance(mosque.distanceMeters)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "600", textAlign: "right", lineHeight: 26 }}>{mosque.name}</Text>
        {mosque.address ? (
          <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right", lineHeight: 20 }} numberOfLines={2}>
            {mosque.address}
          </Text>
        ) : null}
      </View>
      <Pressable
        onPress={() => onDirections(mosque)}
        accessibilityRole="link"
        accessibilityLabel={`الاتجاهات إلى ${mosque.name}`}
        style={({ pressed }) => ({ minHeight: 48, minWidth: 48, paddingHorizontal: 14, marginRight: 8, borderRadius: 24, flexDirection: "row-reverse", alignItems: "center", gap: 6, backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 })}
      >
        <Navigation2 size={16} color={colors.onPrimary} />
        <Text style={{ color: colors.onPrimary, fontSize: 14, fontWeight: "700" }}>اتجاهات</Text>
      </Pressable>
    </View>
  );
}

/** Tile-free position plot: you in the centre, north up, each mosque by bearing and distance. */
function MosquePlot({ mosques, radius, selected, onSelect }: { mosques: NearbyMosque[]; radius: number; selected: string | null; onSelect: (id: string) => void }) {
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const size = Math.min(width - 32, 360);
  const c = size / 2;
  const r = c - 16;
  const points = useMemo(
    () =>
      mosques.map((m) => {
        const d = Math.min(1, m.distanceMeters / radius) * r;
        const a = ((m.bearing - 90) * Math.PI) / 180;
        return { m, x: c + d * Math.cos(a), y: c + d * Math.sin(a) };
      }),
    [mosques, radius, r, c]
  );
  return (
    <View style={{ alignItems: "center", marginTop: 16 }} accessibilityLabel={`مخطط يوضّح ${mosques.length} مسجدًا حولك، الشمال للأعلى`}>
      <Svg width={size} height={size}>
        {[1, 0.66, 0.33].map((f) => (
          <Circle key={f} cx={c} cy={c} r={r * f} fill="none" stroke={colors.border} strokeWidth={1} />
        ))}
        <SvgText x={c} y={14} fontSize={13} fill={colors.gold} textAnchor="middle" fontWeight="bold">ش</SvgText>
        <SvgText x={c + r * 0.33 + 4} y={c - 4} fontSize={10} fill={colors.textMuted}>{formatDistance(Math.round(radius / 3))}</SvgText>
        {points.map(({ m, x, y }) => (
          <G key={m.id} onPress={() => onSelect(m.id)}>
            <Circle cx={x} cy={y} r={14} fill="transparent" />
            <Circle cx={x} cy={y} r={selected === m.id ? 8 : 6} fill={selected === m.id ? colors.goldLight : colors.primary} stroke={selected === m.id ? colors.deep : colors.surface} strokeWidth={2} />
          </G>
        ))}
        <Circle cx={c} cy={c} r={8} fill={colors.deep} stroke={colors.surface} strokeWidth={2} />
      </Svg>
      <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "center" }}>اضغط على نقطة لعرض المسجد · النقطة الداكنة في الوسط موقعك</Text>
    </View>
  );
}
