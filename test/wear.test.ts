import assert from 'node:assert/strict';
import { dayInfo, lastDays, streak, today, wornIn } from '../src/wear.ts';
const H = 3600000, DAY = 86400000;
const base = new Date(2026, 11, 1).getTime(); // 1 Aralık 00:00
const s: any = { mode: 'aligner', goalH: 22, startedAt: base, events: [{ t: base, on: true }], trayStart: base, trayDays: 7, tray: 1, trayTotal: 20 };
// 1. gün: 08:00-08:30 ve 13:00-14:00 çıkarık → 1.5 sa dışarıda
s.events.push({ t: base + 8 * H, on: false }, { t: base + 8.5 * H, on: true }, { t: base + 13 * H, on: false }, { t: base + 14 * H, on: true });
// 2. gün: 3 sa dışarıda
s.events.push({ t: base + DAY + 12 * H, on: false }, { t: base + DAY + 15 * H, on: true });
const now = base + 2 * DAY + 10 * H;
const d1 = dayInfo(s, base, now);
assert.equal(d1.out, 1.5 * H); assert.equal(d1.worn, 22.5 * H); assert.equal(d1.met, true); assert.equal(d1.changes, 2);
const d2 = dayInfo(s, base + DAY, now);
assert.equal(d2.out, 3 * H); assert.equal(d2.met, false);
const t = today(s, now);
assert.equal(t.worn, 10 * H); assert.equal(t.met, null);
assert.equal(streak(s, now), 0);
assert.equal(lastDays(s, 3, now).length, 3);
assert.equal(wornIn(s, base, base + 9 * H, now), 8.5 * H);
// retainer: 22:00-07:00 tek güne sayılır (öğlen sınırı)
const r: any = { mode: 'retainer', goalH: 8, startedAt: base, events: [{ t: base + 22 * H, on: true }, { t: base + DAY + 7 * H, on: false }] };
const rn = base + DAY + 13 * H;
const days = lastDays(r, 2, rn);
assert.equal(days[0].worn, 9 * H); assert.equal(days[0].met, true);
assert.equal(streak(r, rn), 1);
console.log('wear: tüm denemeler geçti');
