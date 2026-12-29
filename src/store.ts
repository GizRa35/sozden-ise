import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { ThemeName } from './theme';

export type Mode = 'aligner' | 'retainer';
export type Why = 'meal' | 'drink' | 'clean' | 'other';
/** on: bu andan sonra plak ağızda mı */
export type Ev = { t: number; on: boolean; why?: Why };
export type Photo = { id: string; file: string; at: number; tray: number | null };
export type State = {
  onboarded: boolean; mode: Mode; goalH: number; startedAt: number; events: Ev[];
  trayTotal: number; tray: number; trayDays: number; trayStart: number;
  outLimit: number; trayRemind: boolean; trayHour: number; nightRemind: boolean; nightHour: number;
  photos: Photo[]; theme: ThemeName;
  purchasedCache: boolean; askedReview: boolean; reportCredits: number;
  outNotifs: string[]; live: boolean;
};
const DEFAULTS: State = {
  onboarded: false, mode: 'aligner', goalH: 22, startedAt: 0, events: [],
  trayTotal: 20, tray: 1, trayDays: 7, trayStart: 0,
  outLimit: 30, trayRemind: true, trayHour: 20, nightRemind: true, nightHour: 22,
  photos: [], theme: 'nane',
  purchasedCache: false, askedReview: false, reportCredits: 0,
  outNotifs: [], live: true,
};
const KEY = 'smilo-v1';
let state: State = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

export async function loadState() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  loaded = true;
  subs.forEach((l) => l());
}
export const getState = () => state;
export function setState(p: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof p === 'function' ? p(state) : p) };
  subs.forEach((l) => l());
  if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}
const on = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(on, () => sel(state), () => sel(state));
}
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
export { DAY, startOfDay } from './time';
