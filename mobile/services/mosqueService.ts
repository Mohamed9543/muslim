import axios from "axios";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Coordinates } from "@/types/prayer";
import { distanceKm, greatCircleBearing } from "@/utils/qibla";

/**
 * Nearby mosques from OpenStreetMap (© OpenStreetMap contributors, ODbL).
 *
 * Source order: public Overpass mirrors (complete results), then Nominatim's
 * "[mosque]" search as a last resort (at most 50 results). Public mirrors
 * often answer HTTP 200 with an error body (rate limit, ban, runtime error);
 * those are treated as failures, never as "no mosques here", and are never
 * cached. Good results are cached on the device for 24 h per ~1 km cell and
 * radius. For production traffic, point OVERPASS_ENDPOINTS at a self-hosted
 * or commercial Overpass instance (public ones have strict usage policies).
 */

export interface NearbyMosque {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  /** Bearing from the user, degrees from north (for the plot view). */
  bearing: number;
  address?: string;
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const REQUEST_TIMEOUT_MS = 12000;
// v3: v2 could hold empty lists cached from error responses.
const CACHE_PREFIX = "noor_mosques_v3_";
const TTL_MS = 24 * 3600 * 1000;

function cacheKey(c: Coordinates, radius: number) {
  return `${CACHE_PREFIX}${c.latitude.toFixed(2)}_${c.longitude.toFixed(2)}_${radius}`;
}

function buildQuery(c: Coordinates, radius: number): string {
  const around = `(around:${radius},${c.latitude},${c.longitude})`;
  return `[out:json][timeout:20];(nwr["amenity"="place_of_worship"]["religion"="muslim"]${around};);out center tags;`;
}

function parse(elements: any[], origin: Coordinates): NearbyMosque[] {
  const seen = new Set<string>();
  const out: NearbyMosque[] = [];
  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    const id = `${el.type}/${el.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const t = el.tags ?? {};
    const name: string = t["name:ar"] || t.name || t["name:fr"] || "مسجد";
    const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
    const address = [street, t["addr:city"] || t["addr:suburb"]].filter(Boolean).join("، ") || undefined;
    const pos = { latitude: lat, longitude: lon };
    out.push({
      id,
      name,
      latitude: lat,
      longitude: lon,
      distanceMeters: Math.round(distanceKm(origin, pos) * 1000),
      bearing: greatCircleBearing(origin, pos),
      address,
    });
  }
  return out.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export interface MosqueResult {
  mosques: NearbyMosque[];
  fromCache: boolean;
  fetchedAt: string;
  /** "nominatim" results are capped at 50 and may miss small prayer rooms. */
  source: "overpass" | "nominatim";
}

interface CachedEntry {
  at: string;
  elements: any[];
  source?: "overpass" | "nominatim";
}

/** Throws unless the body is a genuine Overpass JSON result. */
export function assertOverpassResult(data: unknown): any[] {
  if (!data || typeof data !== "object") throw new Error("OVERPASS_BAD_BODY");
  const body = data as { elements?: unknown; error?: unknown; remark?: unknown };
  if (body.error) throw new Error(`OVERPASS_ERROR: ${String(body.error).slice(0, 120)}`);
  if (typeof body.remark === "string" && /error|timed out|out of memory|rate/i.test(body.remark)) {
    throw new Error(`OVERPASS_REMARK: ${body.remark.slice(0, 120)}`);
  }
  if (!Array.isArray(body.elements)) throw new Error("OVERPASS_NO_ELEMENTS");
  return body.elements;
}

async function fetchOverpass(coordinates: Coordinates, radiusMeters: number): Promise<any[]> {
  const body = `data=${encodeURIComponent(buildQuery(coordinates, radiusMeters))}`;
  let lastError: unknown = null;
  for (const url of OVERPASS_ENDPOINTS) {
    try {
      const { data } = await axios.post(url, body, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: REQUEST_TIMEOUT_MS,
        responseType: "json",
      });
      return assertOverpassResult(typeof data === "string" ? safeJson(data) : data);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError ?? new Error("OVERPASS_FAILED");
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Nominatim fallback, converted to Overpass-shaped elements so parsing and caching stay uniform. */
async function fetchNominatim(coordinates: Coordinates, radiusMeters: number): Promise<any[]> {
  const dLat = radiusMeters / 111320;
  const dLon = radiusMeters / (111320 * Math.max(0.1, Math.cos((coordinates.latitude * Math.PI) / 180)));
  const viewbox = [coordinates.longitude - dLon, coordinates.latitude + dLat, coordinates.longitude + dLon, coordinates.latitude - dLat]
    .map((n) => n.toFixed(5))
    .join(",");
  const { data } = await axios.get(NOMINATIM_URL, {
    params: { q: "[mosque]", format: "jsonv2", limit: 50, bounded: 1, viewbox, namedetails: 1, "accept-language": "ar" },
    // Browsers set their own User-Agent and Referer; native apps must identify themselves (Nominatim policy).
    headers: Platform.OS === "web" ? undefined : { "User-Agent": "Noor/1.0 (Islamic companion app)" },
    timeout: REQUEST_TIMEOUT_MS,
  });
  if (!Array.isArray(data)) throw new Error("NOMINATIM_BAD_BODY");
  return data
    .filter((x: any) => x?.type === "place_of_worship")
    .map((x: any) => ({
      type: x.osm_type,
      id: x.osm_id,
      lat: Number(x.lat),
      lon: Number(x.lon),
      tags: { name: x.namedetails?.name ?? x.name, "name:ar": x.namedetails?.["name:ar"] },
    }))
    .filter((el: any) => distanceKm(coordinates, { latitude: el.lat, longitude: el.lon }) * 1000 <= radiusMeters);
}

export async function getNearbyMosques(coordinates: Coordinates, radiusMeters = 3000, force = false): Promise<MosqueResult> {
  const key = cacheKey(coordinates, radiusMeters);
  const readCache = async (): Promise<CachedEntry | null> => {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw ? (JSON.parse(raw) as CachedEntry) : null;
    } catch {
      return null; // corrupt entry
    }
  };
  const fromEntry = (entry: CachedEntry, fromCache: boolean): MosqueResult => ({
    mosques: parse(entry.elements, coordinates),
    fromCache,
    fetchedAt: entry.at,
    source: entry.source ?? "overpass",
  });

  if (!force) {
    const cached = await readCache();
    if (cached && Date.now() - new Date(cached.at).getTime() < TTL_MS) return fromEntry(cached, true);
  }

  let entry: CachedEntry | null = null;
  let lastError: unknown = null;
  try {
    entry = { at: new Date().toISOString(), elements: await fetchOverpass(coordinates, radiusMeters), source: "overpass" };
  } catch (e) {
    lastError = e;
    try {
      entry = { at: new Date().toISOString(), elements: await fetchNominatim(coordinates, radiusMeters), source: "nominatim" };
    } catch (e2) {
      lastError = e2;
    }
  }
  if (entry) {
    AsyncStorage.setItem(key, JSON.stringify(entry)).catch(() => {});
    return fromEntry(entry, false);
  }
  // Every source failed (offline or blocked): serve a stale cache rather than nothing.
  const stale = await readCache();
  if (stale) return fromEntry(stale, true);
  throw lastError ?? new Error("MOSQUES_UNAVAILABLE");
}

/** Universal directions link (opens Google Maps app or site). */
export function directionsUrl(m: Pick<NearbyMosque, "latitude" | "longitude">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${m.latitude},${m.longitude}&travelmode=walking`;
}

export function osmUrl(m: Pick<NearbyMosque, "latitude" | "longitude">): string {
  return `https://www.openstreetmap.org/?mlat=${m.latitude}&mlon=${m.longitude}#map=18/${m.latitude}/${m.longitude}`;
}

export const mosqueService = { getNearbyMosques, directionsUrl, osmUrl };
export default mosqueService;
