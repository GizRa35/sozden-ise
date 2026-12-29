import type { State } from './store';
import { DAY, startOfDay } from './time';

/** Plak şu an ağızda mı */
export const wearing = (s: State) => (s.events.length ? s.events[s.events.length - 1].on : s.mode === 'aligner');
/** Son takma/çıkarma anı */
export const since = (s: State) => (s.events.length ? s.events[s.events.length - 1].t : s.startedAt);

/**
 * Günün başlangıcı. Plakta gece yarısı; retainer'da öğlen 12,
 * böylece gece boyunca takılan retainer tek güne sayılır.
 */
export function dayStart(s: State, ms: number): number {
  if (s.mode === 'aligner') return startOfDay(ms);
  const noon = startOfDay(ms) + 12 * 3600000;
  return ms >= noon ? noon : noon - DAY;
}

/** [from, to) aralığında plağın ağızda kaldığı süre (yalnızca takip başladıktan sonrası) */
export function wornIn(s: State, from: number, to: number, now = Date.now()): number {
  const a = Math.max(from, s.startedAt);
  const b = Math.min(to, now);
  if (b <= a) return 0;
  let total = 0;
  let cur = s.mode === 'aligner'; // ilk kayıttan önce: plakta takılı, retainer'da çıkarılmış kabul
  let curT = s.startedAt;
  const evs = s.events;
  for (let i = 0; i <= evs.length; i++) {
    const nextT = i < evs.length ? evs[i].t : Infinity;
    if (cur) {
      const x = Math.max(curT, a);
      const y = Math.min(nextT, b);
      if (y > x) total += y - x;
    }
    if (nextT >= b) break;
    cur = evs[i].on;
    curT = evs[i].t;
  }
  return total;
}

export type Day = {
  start: number; end: number; tracked: number; worn: number; out: number; changes: number;
  /** true: hedef tuttu, false: tutmadı, null: bilinmiyor ya da gün sürüyor */
  met: boolean | null; done: boolean;
};

export function dayInfo(s: State, start: number, now = Date.now()): Day {
  const end = start + DAY;
  const a = Math.max(start, s.startedAt);
  const b = Math.min(end, now);
  const tracked = Math.max(0, b - a);
  const worn = wornIn(s, start, end, now);
  const out = tracked - worn;
  const changes = s.events.filter((e) => e.t >= start && e.t < end && (s.mode === 'aligner' ? !e.on : e.on)).length;
  const done = now >= end;
  const goal = s.goalH * 3600000;
  let met: boolean | null = null;
  if (tracked > 0) {
    if (s.mode === 'aligner') {
      const allowance = DAY - goal;
      if (out > allowance) met = false;
      else if (done && tracked >= 3600000) met = true;
    } else if (worn >= goal) met = true;
    else if (done && tracked >= goal) met = false;
  }
  return { start, end, tracked, worn, out, changes, met, done };
}

export const today = (s: State, now = Date.now()) => dayInfo(s, dayStart(s, now), now);

/** Son n gün, en eskiden en yeniye (bugün dahil) */
export function lastDays(s: State, n: number, now = Date.now()): Day[] {
  const t = dayStart(s, now);
  const out: Day[] = [];
  for (let i = n - 1; i >= 0; i--) {
    // Yaz saati değişiminde 23/25 saatlik günler: başlangıcı yeniden hesapla
    const st = dayStart(s, t - i * DAY + 3 * 3600000);
    out.push(dayInfo(s, st, now));
  }
  return out;
}

/** Üst üste hedefi tutan gün sayısı */
export function streak(s: State, now = Date.now()): number {
  let n = 0;
  const t = today(s, now);
  if (t.met === true) n++;
  else if (t.met === false) return 0;
  let st = t.start;
  for (let i = 0; i < 2000; i++) {
    st = dayStart(s, st - DAY + 3 * 3600000);
    if (st + DAY <= s.startedAt) break;
    const d = dayInfo(s, st, now);
    if (d.met === true) n++;
    else break;
  }
  return n;
}

/** Ortalama (biten günlerden, en fazla son 7) */
export function avgWorn(s: State, now = Date.now()): number | null {
  const days = lastDays(s, 8, now).filter((d) => d.done && d.tracked >= 12 * 3600000);
  if (!days.length) return null;
  return days.slice(-7).reduce((x, d) => x + d.worn, 0) / Math.min(7, days.length);
}

/* --- Plak değiştirme --- */
export const trayDayNo = (s: State, now = Date.now()) => Math.floor((startOfDay(now) - startOfDay(s.trayStart)) / DAY) + 1;
/** Değiştirme günü (yeni plağa geçilecek gün) */
export const trayChangeAt = (s: State) => startOfDay(s.trayStart) + s.trayDays * DAY;
export const trayDue = (s: State, now = Date.now()) => s.mode === 'aligner' && s.tray < s.trayTotal && now >= trayChangeAt(s);
/** Tedavinin tahmini bitişi */
export const finishAt = (s: State) => trayChangeAt(s) + Math.max(0, s.trayTotal - s.tray) * s.trayDays * DAY;
