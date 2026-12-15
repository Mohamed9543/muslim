import React, { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Bell, BellOff, Check, ChevronLeft, Compass, LocateFixed, MapPin, Moon, Search, SlidersHorizontal } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { usePrayerStore } from "@/store/prayerStore";
import { PrayerCountdownCard, useNow } from "@/components/PrayerCountdownCard";
import { BottomSheet, Chip, ListRow, SectionHeader, SegmentedControl, SourceNote, useLayout } from "@/components/ui";
import { CALCULATION_METHODS, PRAYER_LABELS, PRAYER_ORDER, computeSunnahTimes, getCurrentPrayer } from "@/services/prayerService";
import { NOTIFICATIONS_SUPPORTED } from "@/services/notificationService";
import { OTHER_CITIES, TUNISIAN_CITIES, City } from "@/constants/cities";
import { formatGregorianArabic, formatHijri, formatTime12hArabic } from "@/utils/hijriDate";
import type { MadhabKey, NotifiablePrayer } from "@/types/prayer";

const PRE_REMINDERS = [0, 5, 10, 15, 30];

export default function PrayerScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { gutter, maxWidth } = useLayout();
  const { settings, todayTimes, isLoading, error, permissionDenied, refreshLocation, recomputeTimes, toggleMutedPrayer, enableNotifications, updateSettings } = usePrayerStore();
  const [citySheet, setCitySheet] = useState(false);
  const [settingsSheet, setSettingsSheet] = useState(false);
  const [notifNotice, setNotifNotice] = useState<string | null>(null);
  const now = useNow(30_000);

  useEffect(() => {
    if (!todayTimes || todayTimes.date !== now.toISOString().slice(0, 10)) recomputeTimes();
    if (settings.locationMode === "default" && !permissionDenied) refreshLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Roll the table over at midnight.
  useEffect(() => {
    if (todayTimes) {
      const d = new Date();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (todayTimes.date !== key) recomputeTimes();
    }
  }, [now, todayTimes, recomputeTimes]);

  const current = todayTimes ? getCurrentPrayer(todayTimes, now) : null;
  const sunnah = useMemo(
    () => (settings.coordinates ? computeSunnahTimes(settings.coordinates, now, settings.calculationMethod, settings.madhab) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.coordinates, settings.calculationMethod, settings.madhab, todayTimes?.date]
  );
  const method = CALCULATION_METHODS.find((m) => m.key === settings.calculationMethod);

  const onToggleNotifications = async (value: boolean) => {
    if (!value) {
      updateSettings({ notificationsEnabled: false });
      return;
    }
    const ok = await enableNotifications();
    setNotifNotice(ok ? null : "لم يُسمح بالإشعارات. فعّلها من إعدادات الجهاز ثم أعد المحاولة.");
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: gutter, paddingTop: insets.top + 12, paddingBottom: 32, width: "100%", maxWidth, alignSelf: "center" }}>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 24, fontWeight: "700", textAlign: "right" }}>مواقيت الصلاة</Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right" }}>{formatGregorianArabic(now)} · {formatHijri(now)}</Text>
        </View>
        <Pressable onPress={() => setSettingsSheet(true)} accessibilityRole="button" accessibilityLabel="إعدادات الحساب والتنبيهات" style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
          <SlidersHorizontal size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <Pressable
        onPress={() => setCitySheet(true)}
        accessibilityRole="button"
        accessibilityLabel={`الموقع: ${settings.locationLabel ?? "غير محدد"}. اضغط للتغيير`}
        style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 12, opacity: pressed ? 0.7 : 1 })}
      >
        <MapPin size={18} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textPrimary, fontWeight: "600", textAlign: "right" }}>{isLoading ? "جارٍ تحديد الموقع..." : settings.locationLabel ?? "اختر مدينتك"}</Text>
          {settings.locationMode === "default" ? (
            <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right" }}>
              {permissionDenied ? "لم يُسمح بالوصول إلى الموقع — اختر مدينتك لمواقيت دقيقة" : "موقع افتراضي — اختر مدينتك أو فعّل تحديد الموقع"}
            </Text>
          ) : null}
        </View>
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>تغيير</Text>
      </Pressable>
      {error ? <Text style={{ color: colors.danger, textAlign: "right", marginBottom: 8, fontSize: 13 }}>{error}</Text> : null}

      <PrayerCountdownCard />

      <SectionHeader title="مواقيت اليوم" />
      <View style={{ backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
        {todayTimes
          ? PRAYER_ORDER.map((name, i) => {
              const isCurrent = current === name;
              const notifiable = name !== "sunrise";
              const muted = notifiable && settings.mutedPrayers.includes(name as NotifiablePrayer);
              const bellOn = settings.notificationsEnabled && !muted;
              return (
                <View
                  key={name}
                  style={{
                    flexDirection: "row-reverse",
                    alignItems: "center",
                    minHeight: 56,
                    paddingHorizontal: 14,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderColor: colors.border,
                    backgroundColor: isCurrent ? colors.surfaceAlt : "transparent",
                  }}
                >
                  <Text style={{ flex: 1, color: name === "sunrise" ? colors.textSecondary : colors.textPrimary, fontSize: 16, fontWeight: isCurrent ? "700" : "500", textAlign: "right" }}>
                    {PRAYER_LABELS[name]}
                    {isCurrent ? <Text style={{ color: colors.primary, fontSize: 12 }}>  · الوقت الحالي</Text> : null}
                  </Text>
                  <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "600", fontVariant: ["tabular-nums"], marginLeft: 8 }}>
                    {formatTime12hArabic(new Date(todayTimes[name]))}
                  </Text>
                  {notifiable && NOTIFICATIONS_SUPPORTED ? (
                    <Pressable
                      onPress={() => (settings.notificationsEnabled ? toggleMutedPrayer(name as NotifiablePrayer) : onToggleNotifications(true))}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: bellOn }}
                      accessibilityLabel={`تنبيه صلاة ${PRAYER_LABELS[name]}`}
                      style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
                    >
                      {bellOn ? <Bell size={18} color={colors.primary} /> : <BellOff size={18} color={colors.textMuted} />}
                    </Pressable>
                  ) : (
                    <View style={{ width: 44 }} />
                  )}
                </View>
              );
            })
          : null}
      </View>
      {notifNotice ? <Text style={{ color: colors.danger, fontSize: 13, textAlign: "right", marginTop: 8 }}>{notifNotice}</Text> : null}
      {!NOTIFICATIONS_SUPPORTED ? (
        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 8 }}>تنبيهات الصلاة متاحة في تطبيق الجوال (أندرويد و iOS).</Text>
      ) : null}

      {sunnah ? (
        <>
          <SectionHeader title="أوقات الليل" />
          <View style={{ flexDirection: "row-reverse", gap: 8 }}>
            <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14 }}>
              <Moon size={16} color={colors.gold} />
              <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 6 }}>منتصف الليل</Text>
              <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "right" }}>{formatTime12hArabic(new Date(sunnah.middleOfTheNight))}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14 }}>
              <Moon size={16} color={colors.gold} />
              <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 6 }}>الثلث الأخير</Text>
              <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "right" }}>{formatTime12hArabic(new Date(sunnah.lastThirdOfTheNight))}</Text>
            </View>
          </View>
        </>
      ) : null}

      <SectionHeader title="أدوات" />
      <ListRow title="اتجاه القبلة" subtitle="البوصلة واتجاه الكعبة من موقعك" icon={Compass} onPress={() => router.push("/qibla")} />
      <ListRow title="المساجد القريبة" subtitle="من بيانات OpenStreetMap" icon={MapPin} onPress={() => router.push("/mosques")} />

      <View style={{ marginTop: 12 }}>
        <SourceNote>{`طريقة الحساب: ${method?.label ?? ""} (${method?.detail ?? ""}) · العصر: ${settings.madhab === "Hanafi" ? "حنفي" : "الجمهور"}. تُحسب المواقيت على الجهاز بمكتبة adhan. قد تختلف بدقيقة أو دقيقتين عن التقويم الرسمي، فراجع إعلانات وزارة الشؤون الدينية عند الحاجة.`}</SourceNote>
      </View>

      <CitySheet visible={citySheet} onClose={() => setCitySheet(false)} />

      <BottomSheet visible={settingsSheet} onClose={() => setSettingsSheet(false)} title="إعدادات الصلاة">
        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginBottom: 8 }}>طريقة الحساب</Text>
        {CALCULATION_METHODS.map((m) => (
          <ListRow
            key={m.key}
            title={m.label}
            subtitle={m.detail}
            showChevron={false}
            onPress={() => updateSettings({ calculationMethod: m.key })}
            trailing={settings.calculationMethod === m.key ? <Check size={20} color={colors.primary} /> : null}
          />
        ))}
        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 12, marginBottom: 8 }}>وقت العصر</Text>
        <SegmentedControl<MadhabKey>
          value={settings.madhab}
          onChange={(madhab) => updateSettings({ madhab })}
          options={[
            { value: "Shafi", label: "الجمهور (مالكي/شافعي/حنبلي)" },
            { value: "Hanafi", label: "حنفي" },
          ]}
        />
        {NOTIFICATIONS_SUPPORTED ? (
          <>
            <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginTop: 16, marginBottom: 8 }}>التنبيهات</Text>
            <ListRow title="تنبيهات أوقات الصلاة" showChevron={false} trailing={<Switch value={settings.notificationsEnabled} onValueChange={onToggleNotifications} trackColor={{ true: colors.primary, false: colors.border }} />} />
            <ListRow
              title="صوت التنبيه"
              subtitle="صوت الإشعار الافتراضي للجهاز"
              showChevron={false}
              trailing={<Switch value={settings.adhanSoundEnabled} onValueChange={(v) => updateSettings({ adhanSoundEnabled: v })} trackColor={{ true: colors.primary, false: colors.border }} disabled={!settings.notificationsEnabled} />}
            />
            <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "right", marginTop: 8, marginBottom: 8 }}>تذكير قبل الصلاة</Text>
            <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }}>
              {PRE_REMINDERS.map((m) => (
                <Chip key={m} label={m === 0 ? "بدون" : `${m} دقيقة`} selected={settings.preReminderMinutes === m} onPress={() => updateSettings({ preReminderMinutes: m })} />
              ))}
            </View>
          </>
        ) : null}
      </BottomSheet>
    </ScrollView>
  );
}

function CitySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useThemeColors();
  const { settings, selectCity, refreshLocation } = usePrayerStore();
  const [query, setQuery] = useState("");
  const filter = (list: City[]) => (query.trim() ? list.filter((c) => c.name.includes(query.trim()) || c.country.includes(query.trim())) : list);
  const tunisia = filter(TUNISIAN_CITIES);
  const others = filter(OTHER_CITIES);

  const row = (c: City) => (
    <ListRow
      key={c.id}
      title={c.name}
      subtitle={c.country}
      showChevron={false}
      trailing={settings.cityId === c.id ? <Check size={20} color={colors.primary} /> : null}
      onPress={() => {
        selectCity(c.id);
        onClose();
      }}
    />
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title="اختيار الموقع">
      <ListRow
        title="استخدام موقعي الحالي"
        subtitle={Platform.OS === "web" ? "يطلب المتصفح إذن الوصول إلى الموقع" : "يتطلب إذن الوصول إلى الموقع"}
        icon={LocateFixed}
        trailing={settings.locationMode === "auto" ? <Check size={20} color={colors.primary} /> : <ChevronLeft size={18} color={colors.textMuted} />}
        showChevron={false}
        onPress={() => {
          onClose();
          refreshLocation();
        }}
      />
      <View style={{ flexDirection: "row-reverse", alignItems: "center", backgroundColor: colors.surfaceAlt, borderRadius: 12, paddingHorizontal: 12, marginVertical: 8 }}>
        <Search size={16} color={colors.textMuted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="ابحث عن مدينة" placeholderTextColor={colors.textMuted} accessibilityLabel="ابحث عن مدينة" style={{ flex: 1, minHeight: 44, color: colors.textPrimary, textAlign: "right", paddingHorizontal: 8 }} />
      </View>
      {tunisia.length ? <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginVertical: 6 }}>تونس</Text> : null}
      {tunisia.map(row)}
      {others.length ? <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", marginVertical: 6 }}>مدن أخرى</Text> : null}
      {others.map(row)}
    </BottomSheet>
  );
}
