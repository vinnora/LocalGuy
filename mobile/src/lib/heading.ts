/**
 * Live compass heading, shared by every component that needs it (one sensor subscription).
 * Runs only while the app is in the foreground to save battery.
 */
import { useSyncExternalStore } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import * as Location from 'expo-location';

export interface Heading {
  /** Degrees clockwise from north, 0–359. True north when location permission is granted, else magnetic. */
  degrees: number;
  /** 0 = uncalibrated … 3 = high accuracy. */
  accuracy: number;
  isTrueNorth: boolean;
}

let current: Heading | null = null;
let sub: Location.LocationSubscription | null = null;
let starting = false;
let appSub: { remove: () => void } | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

async function start() {
  if (sub || starting) return;
  starting = true;
  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (perm.status === 'undetermined') perm = await Location.requestForegroundPermissionsAsync();
    // Magnetic heading works without permission; true north needs it.
    sub = await Location.watchHeadingAsync((h) => {
      const isTrueNorth = h.trueHeading >= 0;
      const deg = ((isTrueNorth ? h.trueHeading : h.magHeading) + 360) % 360;
      // Ignore jitter below 1° to avoid needless re-renders.
      if (current && Math.abs(angleDelta(current.degrees, deg)) < 1 && current.accuracy === h.accuracy) return;
      current = { degrees: deg, accuracy: h.accuracy, isTrueNorth };
      emit();
    });
  } catch {
    current = null; // no compass sensor (e.g. some emulators): UI falls back to a static dial
    emit();
  } finally {
    starting = false;
  }
}

function stop() {
  sub?.remove();
  sub = null;
}

function onAppState(s: AppStateStatus) {
  if (s === 'active') start();
  else stop();
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (listeners.size === 1) {
    start();
    appSub = AppState.addEventListener('change', onAppState);
  }
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) {
      stop();
      appSub?.remove();
      appSub = null;
    }
  };
}

export function useHeading(): Heading | null {
  return useSyncExternalStore(subscribe, () => current);
}

/** Shortest signed difference from a to b in degrees (-180..180). */
export function angleDelta(a: number, b: number): number {
  return ((b - a + 540) % 360) - 180;
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
export const cardinal = (deg: number) => POINTS[Math.round(deg / 45) % 8];

const NAMES = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' } as const;
export const cardinalName = (deg: number) => NAMES[cardinal(deg)];
