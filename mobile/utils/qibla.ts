import { Qibla, Coordinates as AdhanCoordinates } from "adhan";
import type { Coordinates } from "@/types/prayer";

/** The Kaaba, Masjid al-Haram (21.4225° N, 39.8262° E). */
export const KAABA: Coordinates = { latitude: 21.4225, longitude: 39.8262 };

/**
 * Initial great-circle bearing to the Kaaba, degrees clockwise from true
 * north (0–360), via the `adhan` library (spherical trigonometry).
 */
export function getQiblaDirection(coords: Coordinates): number {
  return Qibla(new AdhanCoordinates(coords.latitude, coords.longitude));
}

const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

/** Independent spherical-bearing formula, used in tests to cross-check adhan. */
export function greatCircleBearing(from: Coordinates, to: Coordinates): number {
  const φ1 = toRad(from.latitude);
  const φ2 = toRad(to.latitude);
  const Δλ = toRad(to.longitude - from.longitude);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Great-circle distance in km (haversine, mean Earth radius 6371 km). */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const φ1 = toRad(a.latitude);
  const φ2 = toRad(b.latitude);
  const Δφ = φ2 - φ1;
  const Δλ = toRad(b.longitude - a.longitude);
  const h = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Degrees to rotate a needle (clockwise) so it points at the qibla, given the device heading. */
export function getQiblaOffsetFromHeading(headingDegrees: number, qiblaDegrees: number): number {
  return (qiblaDegrees - headingDegrees + 360) % 360;
}

/** Signed smallest difference a→b in (-180, 180]. Used for shortest-path rotation. */
export function shortestAngleDelta(from: number, to: number): number {
  let d = ((to - from) % 360 + 540) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

/** Arabic name of the compass sector for a bearing (8-wind rose). */
export function bearingLabel(deg: number): string {
  const names = ["الشمال", "الشمال الشرقي", "الشرق", "الجنوب الشرقي", "الجنوب", "الجنوب الغربي", "الغرب", "الشمال الغربي"];
  return names[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}
