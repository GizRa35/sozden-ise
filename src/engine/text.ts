export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr';
export const LANGS: Lang[] = ['tr', 'en', 'de', 'es', 'fr'];
export const LOCALE: Record<Lang, string> = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR' };

/** raw: metindeki hali · w: küçük harf · base: kesme işaretinden önceki kısım · suf: kesmeden sonraki ek */
export type Token = { raw: string; w: string; base: string; suf: string; start: number; end: number };
const WORD = /[\p{L}\p{N}]+(?:[:.][0-9]{2})?(?:['’][\p{L}\p{N}]+)*/gu;
export const lower = (s: string, lang: Lang) => s.toLocaleLowerCase(LOCALE[lang]);
export const capital = (s: string, lang: Lang) => (s ? s[0].toLocaleUpperCase(LOCALE[lang]) + s.slice(1) : s);

export function tokenize(text: string, lang: Lang): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(WORD)) {
    let raw = m[0];
    let start = m.index!;
    // Fransızca kısaltmalar (d'ici, l'offre, n'oublie): öndeki parça ayrı kelimedir
    if (lang === 'fr') {
      const el = raw.match(/^(?:[cdjlmnst]|qu)['’]/i);
      if (el) {
        const b = el[0].slice(0, -1);
        out.push({ raw: b, w: lower(b, lang), base: lower(b, lang), suf: '', start, end: start + b.length });
        start += el[0].length;
        raw = raw.slice(el[0].length);
      }
    }
    const w = lower(raw, lang).replace(/’/g, "'");
    const i = w.indexOf("'");
    out.push({ raw, w, base: i > 0 ? w.slice(0, i) : w, suf: i > 0 ? w.slice(i + 1) : '', start, end: start + raw.length });
  }
  return out;
}

export type Segment = { text: string; start: number; end: number };
export type Sentence = { text: string; start: number; end: number; at: number };

/** Ses parçalarını tek metne çevirir; noktalama yoksa uzun duraklamalar cümle sonu sayılır. */
export function joinSegments(segs: Segment[], pause = 0.75): { text: string; marks: { pos: number; at: number }[] } {
  let text = '';
  const marks: { pos: number; at: number }[] = [];
  let prevEnd = 0;
  for (const s of segs) {
    const t = s.text.trim();
    if (!t) continue;
    if (text) {
      const gap = s.start - prevEnd;
      const ended = /[.!?…]$/.test(text);
      // "Ayşe ... cumaya kadar": tek kelimeden sonra duraklamak cümle sonu değildir
      const words = (text.split(/[.!?…\n]/).pop() ?? '').trim().split(/\s+/).filter(Boolean).length;
      const short = !ended && (words < 3 || /^\p{Lu}/u.test(text.split(/\s+/).pop() ?? ''));
      if (short) text += ' ';
      else if (gap > 2.5) text += ended ? '\n' : '.\n';
      else if (gap > pause && !ended && !/[,;:]$/.test(text)) text += '. ';
      else if (!/^[.,!?;:…]/.test(t)) text += ' ';
    }
    marks.push({ pos: text.length, at: s.start });
    text += t;
    prevEnd = s.end;
  }
  return { text, marks };
}

export function sentences(text: string, marks: { pos: number; at: number }[] = []): Sentence[] {
  const out: Sentence[] = [];
  // Saat ve tarihlerdeki noktalar (14.30, 5.) cümleyi bölmez
  const re = /(?:[^.!?…\n]|(?<=\d)\.(?=\s?\d|\s\p{Ll}))+[.!?…]*/gu;
  for (const m of text.matchAll(re)) {
    const lead = m[0].length - m[0].trimStart().length;
    const t = m[0].trim();
    if (!/\p{L}/u.test(t)) continue;
    const start = m.index! + lead;
    let at = 0;
    for (const k of marks) {
      if (k.pos > start) break;
      at = k.at;
    }
    out.push({ text: t, start, end: start + t.length, at });
  }
  return out;
}
