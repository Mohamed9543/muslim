import * as Location from "expo-location";
import { getQiblaDirection } from "@/utils/qibla";
import type { Coordinates } from "@/types/prayer";

export interface QiblaResolution {
  coordinates: Coordinates;
  qiblaBearing: number; // degrees from true north
}

/**
 * Resolves the device's current location (requesting permission if needed)
 * and computes the qibla bearing via the adhan library wrapper in utils/qibla.
 * Throws if permission is denied — screens should catch and show a
 * graceful fallback (see app/qibla/index.tsx).
 */
export async function resolveQibla(): Promise<QiblaResolution> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("PERMISSION_DENIED");
  }
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const coordinates: Coordinates = {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
  const qiblaBearing = getQiblaDirection(coordinates);
  return { coordinates, qiblaBearing };
}

export const qiblaService = { resolveQibla };

export default qiblaService;
