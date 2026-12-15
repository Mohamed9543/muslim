import { computeDailyPrayerTimes, getNextPrayerAcrossDays, resolveCalculationParams } from "@/services/prayerService";
import { planPrayerNotifications } from "@/services/notificationService";
import { getQiblaDirection, greatCircleBearing, KAABA, shortestAngleDelta, distanceKm } from "@/utils/qibla";
import { TUNISIAN_CITIES, findCity } from "@/constants/cities";

const TUNIS = { latitude: 36.8065, longitude: 10.1815 };
const minutes = (iso: string) => {
  const d = new Date(iso);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};
const hm = (h: number, m: number) => h * 60 + m;

describe("prayer times (Tunisia method, 18°/18°)", () => {
  // Cross-checked against api.aladhan.com method=18 for Tunis on 2026-12-14 (UTC+1).
  const day = new Date(Date.UTC(2026, 11, 14, 11, 0, 0));
  const t = computeDailyPrayerTimes(TUNIS, day, "Tunisia", "Shafi");

  it.each([
    ["fajr", hm(4, 51)],
    ["sunrise", hm(6, 24)],
    ["dhuhr", hm(11, 14)],
    ["asr", hm(13, 46)],
    ["maghrib", hm(16, 4)],
    ["isha", hm(17, 37)],
  ] as const)("%s matches the reference within a minute", (name, expectedUtc) => {
    expect(Math.abs(minutes(t[name]) - expectedUtc)).toBeLessThanOrEqual(1);
  });

  it("uses 18° for both Fajr and Isha", () => {
    const p = resolveCalculationParams("Tunisia");
    expect(p.fajrAngle).toBe(18);
    expect(p.ishaAngle).toBe(18);
  });

  it("Hanafi Asr is later than the majority (Shafi) Asr", () => {
    const h = computeDailyPrayerTimes(TUNIS, day, "Tunisia", "Hanafi");
    expect(new Date(h.asr).getTime()).toBeGreaterThan(new Date(t.asr).getTime());
  });

  it("rolls over to tomorrow's Fajr after Isha", () => {
    const afterIsha = new Date(new Date(t.isha).getTime() + 60_000);
    const next = getNextPrayerAcrossDays(TUNIS, "Tunisia", "Shafi", afterIsha);
    expect(next.name).toBe("fajr");
    expect(new Date(next.time).getTime()).toBeGreaterThan(afterIsha.getTime());
    expect(new Date(next.time).getTime() - afterIsha.getTime()).toBeLessThan(14 * 3600_000);
  });
});

describe("notification planning", () => {
  const base = { coordinates: TUNIS, method: "Tunisia" as const, madhab: "Shafi" as const };
  const now = new Date(Date.UTC(2026, 11, 14, 0, 0, 0));

  it("plans nothing when notifications are off", () => {
    const plan = planPrayerNotifications({ ...base, settings: { notificationsEnabled: false } as any }, now);
    expect(plan).toHaveLength(0);
  });

  it("skips muted prayers and adds pre-reminders", () => {
    const plan = planPrayerNotifications({ ...base, settings: { notificationsEnabled: true, mutedPrayers: ["fajr"], preReminderMinutes: 10 } as any }, now);
    expect(plan.some((p) => p.id.includes("fajr"))).toBe(false);
    expect(plan.some((p) => p.id.includes("pre-dhuhr"))).toBe(true);
    expect(plan.every((p) => p.date.getTime() > now.getTime())).toBe(true);
    expect(plan.length).toBeLessThanOrEqual(60);
    const sorted = [...plan].sort((a, b) => a.date.getTime() - b.date.getTime());
    expect(plan.map((p) => p.id)).toEqual(sorted.map((p) => p.id));
  });
});

describe("Qibla", () => {
  it.each([
    ["London", { latitude: 51.5074, longitude: -0.1278 }, 118.99],
    ["New York", { latitude: 40.7128, longitude: -74.006 }, 58.48],
    ["Tunis", TUNIS, 112.67],
  ] as const)("%s bearing matches the published value", (_n, c, expected) => {
    expect(getQiblaDirection(c)).toBeCloseTo(expected, 1);
  });

  it("adhan and the independent great-circle formula agree", () => {
    for (const c of TUNISIAN_CITIES) {
      expect(Math.abs(getQiblaDirection(c.coordinates) - greatCircleBearing(c.coordinates, KAABA))).toBeLessThan(0.05);
    }
  });

  it("uses the Kaaba coordinates from the spec", () => {
    expect(KAABA).toEqual({ latitude: 21.4225, longitude: 39.8262 });
  });

  it("rotates along the shortest path", () => {
    expect(shortestAngleDelta(350, 10)).toBe(20);
    expect(shortestAngleDelta(10, 350)).toBe(-20);
    expect(shortestAngleDelta(0, 180)).toBe(180);
  });

  it("computes the great-circle distance (Tunis → Makkah ≈ 3,330 km)", () => {
    const d = distanceKm(TUNIS, KAABA);
    expect(d).toBeGreaterThan(3250);
    expect(d).toBeLessThan(3400);
  });
});

describe("Tunisian cities", () => {
  it("has distinct coordinates per governorate (no single hardcoded city)", () => {
    const keys = new Set(TUNISIAN_CITIES.map((c) => `${c.coordinates.latitude},${c.coordinates.longitude}`));
    expect(keys.size).toBe(TUNISIAN_CITIES.length);
    expect(TUNISIAN_CITIES.length).toBeGreaterThanOrEqual(24);
    for (const id of ["tn-tunis", "tn-sfax", "tn-sousse", "tn-bizerte", "tn-kairouan", "tn-gabes", "tn-gafsa", "tn-monastir", "tn-kasserine", "tn-nabeul"]) {
      expect(findCity(id)).toBeDefined();
    }
    for (const c of TUNISIAN_CITIES) {
      expect(c.coordinates.latitude).toBeGreaterThan(30);
      expect(c.coordinates.latitude).toBeLessThan(37.6);
      expect(c.coordinates.longitude).toBeGreaterThan(7.5);
      expect(c.coordinates.longitude).toBeLessThan(11.7);
    }
  });
});
