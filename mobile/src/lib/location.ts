import * as Location from 'expo-location';
import { CHENNAI_AREAS } from '../store/categories';
import { distanceKm } from './format';
import type { Coords } from '../store/types';

export type LocateResult = { ok: true; coords: Coords; area: string } | { ok: false; reason: string };

/** Nearest launch area to a point, used to label GPS positions. */
export function nearestArea(c: Coords): string {
  let best = CHENNAI_AREAS[0];
  let bestD = Infinity;
  for (const a of CHENNAI_AREAS) {
    const d = distanceKm(c, a);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best.name;
}

export async function locateMe(): Promise<LocateResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { ok: false, reason: 'Location permission was not given.' };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    return { ok: true, coords, area: nearestArea(coords) };
  } catch {
    return { ok: false, reason: "Couldn't get your location. Check that GPS is on." };
  }
}

export const directionsUrl = (c: Coords) =>
  `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`;

export const mapUrl = (c: Coords) => `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`;
