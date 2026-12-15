import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Coordinates, CalculationMethodKey, MadhabKey, NotifiablePrayer, PrayerSettings } from "@/types/prayer";
import { computeDailyPrayerTimes, PRAYER_LABELS } from "@/services/prayerService";
import { addDays } from "@/utils/date";

/**
 * Local prayer notifications (expo-notifications date triggers).
 *
 * Scheduling covers the next DAYS_AHEAD days and is redone on every app
 * launch / foreground and whenever a setting changes, so reminders keep
 * rolling forward. iOS caps pending local notifications at 64: 5 prayers ×
 * 3 days (+ optional pre-reminders) stays well under it.
 *
 * Not supported on web (no background scheduling there).
 */

export const NOTIFICATIONS_SUPPORTED = Platform.OS !== "web";
const DAYS_AHEAD = 3;
const CHANNEL_ID = "prayer-times";
const PREFIX = "noor-prayer-";
export const NOTIFIABLE_PRAYERS: NotifiablePrayer[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

if (NOTIFICATIONS_SUPPORTED) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function getPermissionStatus(): Promise<"granted" | "denied" | "undetermined" | "unsupported"> {
  if (!NOTIFICATIONS_SUPPORTED) return "unsupported";
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!NOTIFICATIONS_SUPPORTED) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function ensureAndroidChannel(sound: boolean): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "مواقيت الصلاة",
    importance: Notifications.AndroidImportance.HIGH,
    sound: sound ? "default" : null,
    vibrationPattern: [0, 250, 250, 250],
  });
}

export async function cancelAllPrayerNotifications(): Promise<void> {
  if (!NOTIFICATIONS_SUPPORTED) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((n) => n.identifier.startsWith(PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

export interface ScheduleInput {
  coordinates: Coordinates;
  method: CalculationMethodKey;
  madhab: MadhabKey;
  settings: Pick<PrayerSettings, "notificationsEnabled" | "adhanSoundEnabled" | "mutedPrayers" | "preReminderMinutes" | "locationLabel">;
}

/** Pure planner (unit-tested): which notifications to schedule from `now`. */
export function planPrayerNotifications(input: ScheduleInput, now: Date = new Date()) {
  const plan: Array<{ id: string; date: Date; title: string; body: string }> = [];
  if (!input.settings.notificationsEnabled) return plan;
  const muted = new Set(input.settings.mutedPrayers ?? []);
  const pre = input.settings.preReminderMinutes ?? 0;
  for (let d = 0; d < DAYS_AHEAD; d++) {
    const day = addDays(now, d);
    const times = computeDailyPrayerTimes(input.coordinates, day, input.method, input.madhab);
    for (const prayer of NOTIFIABLE_PRAYERS) {
      if (muted.has(prayer)) continue;
      const at = new Date(times[prayer]);
      const where = input.settings.locationLabel ? ` · ${input.settings.locationLabel}` : "";
      if (at.getTime() > now.getTime()) {
        plan.push({ id: `${PREFIX}${prayer}-${times.date}`, date: at, title: `صلاة ${PRAYER_LABELS[prayer]}`, body: `حان الآن وقت صلاة ${PRAYER_LABELS[prayer]}${where}` });
      }
      if (pre > 0) {
        const preAt = new Date(at.getTime() - pre * 60_000);
        if (preAt.getTime() > now.getTime()) {
          plan.push({ id: `${PREFIX}pre-${prayer}-${times.date}`, date: preAt, title: `اقترب وقت ${PRAYER_LABELS[prayer]}`, body: `بقي ${pre} دقيقة على صلاة ${PRAYER_LABELS[prayer]}` });
        }
      }
    }
  }
  return plan.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 60);
}

/** Replaces every scheduled prayer notification with a fresh plan. */
export async function schedulePrayerNotifications(input: ScheduleInput): Promise<number> {
  if (!NOTIFICATIONS_SUPPORTED) return 0;
  await cancelAllPrayerNotifications();
  if (!input.settings.notificationsEnabled) return 0;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") return 0;
  await ensureAndroidChannel(input.settings.adhanSoundEnabled);
  const plan = planPrayerNotifications(input);
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body, sound: input.settings.adhanSoundEnabled ? true : undefined },
      trigger: { date: n.date, channelId: CHANNEL_ID },
    });
  }
  return plan.length;
}

export const notificationService = {
  NOTIFICATIONS_SUPPORTED,
  getPermissionStatus,
  requestNotificationPermission,
  ensureAndroidChannel,
  schedulePrayerNotifications,
  planPrayerNotifications,
  cancelAllPrayerNotifications,
};

export default notificationService;
