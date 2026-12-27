import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { FREE_PER_MONTH } from './config';
import type { Extracted } from './engine/extract';
import { lower, type Lang } from './engine/text';
import { lang } from './i18n';
import { ME_PEN, NOBODY_PEN, PENS } from './theme';

export type Person = { id: string; name: string; pen: string };
export type Task = {
  id: string; recId: string; title: string; who: string | null; // 'me', kişi kimliği ya da boş
  due: number | null; hasTime: boolean; done: boolean; quote: string; pos: number; at: number;
  added: 'calendar' | 'reminders' | null; notifId: string | null;
};
export type Rec = {
  id: string; title: string; createdAt: number; duration: number; file: string | null; // belge klasörüne göre dosya adı
  lang: Lang; status: 'waiting' | 'working' | 'done' | 'error'; error?: string; why?: string;
  text: string; marks: { pos: number; at: number }[]; smart: boolean; sample?: boolean;
};
export type State = {
  recs: Rec[]; tasks: Task[]; people: Person[];
  speech: Lang; smart: boolean; target: 'calendar' | 'reminders'; notify: boolean; meet: boolean; meetAsked: boolean;
  month: string; used: number; bonus: number;
  purchasedCache: boolean; onboarded: boolean; askedReview: boolean;
};
const DEFAULTS: State = {
  recs: [], tasks: [], people: [], speech: lang, smart: true, target: 'calendar', notify: true, meet: false, meetAsked: false,
  month: '', used: 0, bonus: 0, purchasedCache: false, onboarded: false, askedReview: false,
};
const KEY = 'sozdenise-v1';
let state: State = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

export async function loadState() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  // Analiz sırasında uygulama kapandıysa yeniden denenebilsin
  state = { ...state, recs: state.recs.map((r) => (r.status === 'working' ? { ...r, status: 'waiting' } : r)) };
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

/* --- Kişiler --- */
export function ensurePerson(name: string): string {
  const n = name.trim();
  const found = state.people.find((p) => lower(p.name, state.speech) === lower(n, state.speech));
  if (found) return found.id;
  const used = state.people.map((p) => p.pen);
  const pen = PENS.find((c) => !used.includes(c)) ?? PENS[state.people.length % PENS.length];
  const p = { id: uid(), name: n, pen };
  setState((s) => ({ people: [...s.people, p] }));
  return p.id;
}
export const penOf = (who: string | null, people: Person[]) => (who === 'me' ? ME_PEN : (people.find((p) => p.id === who)?.pen ?? NOBODY_PEN));
export const removePerson = (id: string) => setState((s) => ({ people: s.people.filter((p) => p.id !== id), tasks: s.tasks.map((t) => (t.who === id ? { ...t, who: null } : t)) }));
export const renamePerson = (id: string, name: string) => setState((s) => ({ people: s.people.map((p) => (p.id === id ? { ...p, name } : p)) }));

/* --- Kayıtlar ve görevler --- */
export const patchRec = (id: string, p: Partial<Rec>) => setState((s) => ({ recs: s.recs.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
export const patchTask = (id: string, p: Partial<Task>) => setState((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
export function toTasks(recId: string, list: Extracted[]): Task[] {
  return list.map((x) => ({
    id: uid(), recId, title: x.title, who: !x.who ? null : x.who.kind === 'me' ? 'me' : ensurePerson(x.who.name),
    due: x.due, hasTime: x.hasTime, done: false, quote: x.quote, pos: x.pos, at: x.at, added: null, notifId: null,
  }));
}

/* --- Ücretsiz hak --- */
const month = () => new Date().toISOString().slice(0, 7);
export const leftOf = (s: State) => Math.max(0, FREE_PER_MONTH - (s.month === month() ? s.used : 0)) + s.bonus;
export function spend() {
  setState((s) => {
    const used = s.month === month() ? s.used : 0;
    return used < FREE_PER_MONTH ? { month: month(), used: used + 1 } : { month: month(), used, bonus: Math.max(0, s.bonus - 1) };
  });
}
