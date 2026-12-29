import { getLocales } from 'expo-localization';

export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr' | 'pt';
export const LANGS: Lang[] = ['tr', 'en', 'de', 'es', 'fr', 'pt'];
const LOCALE: Record<Lang, string> = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', pt: 'pt-BR' };

export let lang: Lang = 'en';
try {
  const c = getLocales()[0]?.languageCode as Lang;
  if (LANGS.includes(c)) lang = c;
} catch {}
if (typeof location !== 'undefined' && typeof location.search === 'string') {
  const q = location.search.match(/dil=(\w\w)/)?.[1] as Lang;
  if (q && LANGS.includes(q)) lang = q; // yalnızca web önizlemesi (mağaza görselleri)
}
/** Metin kullanıldığı yerde altı dilde yazılır: Türkçe, İngilizce, Almanca, İspanyolca, Fransızca, Portekizce */
export const L = (tr: string, en: string, de: string, es: string, fr: string, pt: string) => ({ tr, en, de, es, fr, pt })[lang];
export const locale = LOCALE[lang];

/** 5 sa 12 dk / 47 dk */
export function dur(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const H = L('sa', 'h', 'Std.', 'h', 'h', 'h');
  const M = L('dk', 'min', 'Min.', 'min', 'min', 'min');
  if (!h) return `${mm} ${M}`;
  return mm ? `${h} ${H} ${mm} ${M}` : `${h} ${H}`;
}
/** 1:05:09 biçiminde canlı sayaç */
export function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  return `${h ? h + ':' : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
}
export const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
export const fmtDay = (ms: number) => new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
export const fmtWeekday = (ms: number) => new Date(ms).toLocaleDateString(locale, { weekday: 'short' });
export const fmtDate = (ms: number) => new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
