import { getLocales } from 'expo-localization';

import { LANGS, LOCALE, type Lang } from './engine/text';

export let lang: Lang = 'en';
try {
  const c = getLocales()[0]?.languageCode as Lang;
  if (LANGS.includes(c)) lang = c;
} catch {}
if (typeof location !== 'undefined' && typeof location.search === 'string') {
  const q = location.search.match(/dil=(\w\w)/)?.[1] as Lang;
  if (q && LANGS.includes(q)) lang = q; // yalnızca web önizlemesi
}
/** Metin kullanıldığı yerde beş dilde yazılır: Türkçe, İngilizce, Almanca, İspanyolca, Fransızca */
export const L = (tr: string, en: string, de: string, es: string, fr: string) => ({ tr, en, de, es, fr })[lang];
export const locale = LOCALE[lang];
export const LANG_NAMES: Record<Lang, string> = { tr: 'Türkçe', en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français' };

const startOf = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
export function fmtDue(ms: number, hasTime: boolean): string {
  const diff = Math.round((startOf(ms) - startOf(Date.now())) / 86400000);
  const d = new Date(ms);
  const day = diff === 0 ? L('Bugün', 'Today', 'Heute', 'Hoy', 'Aujourd’hui') : diff === 1 ? L('Yarın', 'Tomorrow', 'Morgen', 'Mañana', 'Demain') : diff === -1 ? L('Dün', 'Yesterday', 'Gestern', 'Ayer', 'Hier') : d.toLocaleDateString(locale, { day: 'numeric', month: 'short', weekday: 'short' });
  return hasTime ? `${day} ${fmtTime(ms)}` : day;
}
export const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
export const fmtDay = (ms: number) => new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
export const clock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return `${h ? h + ':' : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
};
