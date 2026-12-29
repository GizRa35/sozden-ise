import type { Tab } from '../App';
import { DAY, setState, startOfDay, type Ev } from './store';

/**
 * Yalnızca web önizlemesi (mağaza görselleri): gerçekçi örnek veriyle açılır.
 * ?ekran=disarida → plak şu an çıkarık (canlı sayaç), ?sekme=history → geçmiş sekmesi.
 */
export function runTour(fn: { tab: (t: Tab) => void; pay: (v: boolean) => void }) {
  const q = typeof location !== 'undefined' ? location.search : '';
  const now = Date.now();
  const start = startOfDay(now) - 12 * DAY;
  const evs: Ev[] = [{ t: start, on: true }];
  const why = ['meal', 'drink', 'meal', 'clean', 'meal'] as const;
  for (let d = 0; d <= 12; d++) {
    const base = start + d * DAY;
    // Günde 3-5 çıkarma: kahvaltı, öğle, akşam yemeği, bazen kahve
    const outs: [number, number][] = [[8 * 60, 22 + (d % 3) * 4], [13 * 60, 34 + (d % 4) * 6], [19 * 60 + 30, 40 + (d % 5) * 5]];
    if (d % 2) outs.push([16 * 60 + 10, 12]);
    if (d === 4) outs.push([21 * 60, 95]); // bir gün hedef kaçmış
    outs.sort((a, b) => a[0] - b[0]);
    outs.forEach(([m, len], i) => {
      const t = base + m * 60000;
      if (t + len * 60000 > now - 40 * 60000) return;
      evs.push({ t, on: false, why: why[(d + i) % why.length] });
      evs.push({ t: t + len * 60000, on: true });
    });
  }
  if (/ekran=disarida/.test(q)) evs.push({ t: now - (12 * 60 + 47) * 1000, on: false, why: 'meal' });
  setState({
    onboarded: true, mode: 'aligner', goalH: 22, startedAt: start, events: evs,
    trayTotal: 24, tray: 9, trayDays: 7, trayStart: startOfDay(now) - (/plak=gun/.test(q) ? 7 : 4) * DAY,
    askedReview: true,
  });
  const t = q.match(/sekme=(\w+)/)?.[1] as Tab | undefined;
  if (t) fn.tab(t);
  if (/odeme=1/.test(q)) setTimeout(() => fn.pay(true), 400);
}
