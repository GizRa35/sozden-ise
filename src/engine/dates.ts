import { tokenize, type Lang, type Token } from './text';

export type Found = { due: number; hasTime: boolean; spans: [number, number][] };

type Pack = {
  days: string[][]; // Pazar = 0
  months: string[][];
  rel: [string, number][]; // ifade → gün
  nextWeek: string[]; // "haftaya", "next week"
  next: string[]; // gün adının yanında "gelecek hafta" anlamı veren sözler
  weekend: string[];
  monthEnd: string[];
  units: { day: string[]; week: string[]; month: string[]; hour: string[] };
  after: string[]; // sayı + birim + SONRA
  before: string[]; // IN + sayı + birim
  clock: string[]; // saat kaçta: "saat", "at", "um", "a las", "à"
  parts: [string, number][]; // günün bölümü → varsayılan saat
  nums: string[]; // 1'den başlayarak
  glue: string[]; // tarihle birlikte atılacak kelimeler
};
const P: Record<Lang, Pack> = {
  tr: {
    days: [['pazar'], ['pazartesi'], ['salı'], ['çarşamba'], ['perşembe'], ['cuma'], ['cumartesi']],
    months: [['ocak'], ['şubat'], ['mart'], ['nisan'], ['mayıs'], ['haziran'], ['temmuz'], ['ağustos'], ['eylül'], ['ekim'], ['kasım'], ['aralık']],
    rel: [['öbür gün', 2], ['ertesi gün', 1], ['bugün', 0], ['yarın', 1], ['bu akşam', 0], ['bu sabah', 0], ['bu gece', 0]],
    nextWeek: ['haftaya', 'gelecek hafta', 'önümüzdeki hafta', 'öbür hafta'], next: ['haftaya', 'gelecek hafta', 'önümüzdeki hafta', 'öbür hafta'],
    weekend: ['hafta sonu', 'haftasonu'], monthEnd: ['ay sonu', 'ayın sonu'],
    units: { day: ['gün'], week: ['hafta'], month: ['ay'], hour: ['saat'] }, after: ['sonra', 'içinde', 'içerisinde'], before: [],
    clock: ['saat'], parts: [['öğleden sonra', 14], ['öğleden önce', 11], ['sabah', 9], ['öğlen', 12], ['öğle', 12], ['akşam', 18], ['gece', 21]],
    nums: ['bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'],
    glue: ['kadar', 'günü', 'gününe', 'için', 'en', 'geç', 'olan', 'itibarıyla', 'önce', 'bu'],
  },
  en: {
    days: [['sunday'], ['monday'], ['tuesday'], ['wednesday'], ['thursday'], ['friday'], ['saturday']],
    months: [['january'], ['february'], ['march'], ['april'], ['may'], ['june'], ['july'], ['august'], ['september'], ['october'], ['november'], ['december']],
    rel: [['the day after tomorrow', 2], ['day after tomorrow', 2], ['tomorrow', 1], ['today', 0], ['tonight', 0], ['this evening', 0], ['this afternoon', 0], ['end of day', 0]],
    nextWeek: ['next week'], next: ['next'], weekend: ['the weekend', 'this weekend', 'weekend'], monthEnd: ['the end of the month', 'end of the month', 'end of month', 'month end'],
    units: { day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'], hour: ['hour', 'hours'] }, after: ['from now', 'later'], before: ['in', 'within'],
    clock: ['at'], parts: [['morning', 9], ['noon', 12], ['afternoon', 14], ['evening', 18], ['tonight', 20], ['end of day', 17]],
    nums: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
    glue: ['by', 'on', 'before', 'until', 'the', 'this', 'in', 'of', 'at', 'latest'],
  },
  de: {
    days: [['sonntag'], ['montag'], ['dienstag'], ['mittwoch'], ['donnerstag'], ['freitag'], ['samstag', 'sonnabend']],
    months: [['januar', 'jänner'], ['februar'], ['märz'], ['april'], ['mai'], ['juni'], ['juli'], ['august'], ['september'], ['oktober'], ['november'], ['dezember']],
    rel: [['übermorgen', 2], ['morgen', 1], ['heute', 0]],
    nextWeek: ['nächste woche', 'nächster woche', 'kommende woche'], next: ['nächsten', 'nächster', 'nächste woche'], weekend: ['wochenende'], monthEnd: ['ende des monats', 'monatsende'],
    units: { day: ['tag', 'tage', 'tagen'], week: ['woche', 'wochen'], month: ['monat', 'monate', 'monaten'], hour: ['stunde', 'stunden'] }, after: [], before: ['in', 'innerhalb von'],
    clock: ['um'], parts: [['vormittag', 10], ['mittag', 12], ['nachmittag', 14], ['abend', 18], ['früh', 9]],
    nums: ['ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'],
    glue: ['bis', 'am', 'zum', 'spätestens', 'vor', 'den', 'dem', 'uhr', 'diesen'],
  },
  es: {
    days: [['domingo'], ['lunes'], ['martes'], ['miércoles'], ['jueves'], ['viernes'], ['sábado']],
    months: [['enero'], ['febrero'], ['marzo'], ['abril'], ['mayo'], ['junio'], ['julio'], ['agosto'], ['septiembre', 'setiembre'], ['octubre'], ['noviembre'], ['diciembre']],
    rel: [['pasado mañana', 2], ['mañana', 1], ['hoy', 0], ['esta tarde', 0], ['esta noche', 0]],
    nextWeek: ['la semana que viene', 'la próxima semana', 'próxima semana', 'semana que viene'], next: ['próximo'], weekend: ['fin de semana'], monthEnd: ['fin de mes', 'final de mes', 'finales de mes'],
    units: { day: ['día', 'días'], week: ['semana', 'semanas'], month: ['mes', 'meses'], hour: ['hora', 'horas'] }, after: [], before: ['en', 'dentro de'],
    clock: ['a las', 'a la'], parts: [['por la mañana', 9], ['de la mañana', 9], ['mediodía', 12], ['por la tarde', 16], ['de la tarde', 16], ['esta tarde', 16], ['por la noche', 20], ['esta noche', 20]],
    nums: ['una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'],
    glue: ['para', 'antes', 'del', 'de', 'el', 'la', 'hasta', 'este'],
  },
  fr: {
    days: [['dimanche'], ['lundi'], ['mardi'], ['mercredi'], ['jeudi'], ['vendredi'], ['samedi']],
    months: [['janvier'], ['février'], ['mars'], ['avril'], ['mai'], ['juin'], ['juillet'], ['août'], ['septembre'], ['octobre'], ['novembre'], ['décembre']],
    rel: [['après demain', 2], ['demain', 1], ['aujourd hui', 0], ["aujourd'hui", 0], ['ce soir', 0], ['cet après midi', 0]],
    nextWeek: ['la semaine prochaine', 'semaine prochaine'], next: ['prochain', 'de la semaine prochaine'], weekend: ['week end', 'weekend'], monthEnd: ['fin du mois', 'fin de mois'],
    units: { day: ['jour', 'jours'], week: ['semaine', 'semaines'], month: ['mois'], hour: ['heure', 'heures'] }, after: [], before: ['dans', 'sous', 'd ici'],
    clock: ['à'], parts: [['matin', 9], ['midi', 12], ['après midi', 14], ['soir', 18]],
    nums: ['une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'],
    glue: ['d', 'ici', 'avant', 'pour', 'le', 'la', 'au', 'plus', 'tard', 'ce', 'jusqu', 'heures', 'heure', 'h'],
  },
};
// Tarih kelimelerine gelen ekler: cumaya, salıya, pazartesiye, yarına, ayın 15'ine, martta...
const TR_SUF = /^(?:y[ae]|[ae]|n[ae]|d[ae]n?|t[ae]n?|[ıiuü]n?|s[ıi]n?[ae]?|n?[ıiuü]n|l[ae]r[ıi]?|k[iı]|ye|ya|[ıiuü]na|[ıiuü]nda)$/;
const DEFAULT_HOUR = 9;

export function parseWhen(text: string, lang: Lang, now = new Date()): Found | null {
  const p = P[lang];
  const tk = tokenize(text, lang);
  const used = new Set<number>();
  const is = (t: Token | undefined, word: string) => {
    if (!t) return false;
    if (t.base === word || t.w === word) return true;
    if (lang === 'tr' && word.length > 2 && t.base.startsWith(word)) return TR_SUF.test(t.base.slice(word.length));
    return false;
  };
  const seq = (i: number, phrase: string) => {
    const ws = phrase.split(' ');
    return ws.every((w, k) => is(tk[i + k], w)) ? ws.length : 0;
  };
  const find = (list: string[]): [number, number] | null => {
    for (const ph of list) for (let i = 0; i < tk.length; i++) { const n = seq(i, ph); if (n) return [i, n]; }
    return null;
  };
  const mark = (i: number, n: number) => { for (let k = 0; k < n; k++) used.add(i + k); };
  const numAt = (i: number): [number, number] | null => {
    if (!tk[i]) return null;
    if (/^\d{1,2}(?:st|nd|rd|th|er)?$/.test(tk[i].base) || (lang === 'tr' && /^\d{1,2}(?:[td][ea]n?|y?[ea])$/.test(tk[i].base))) return [parseInt(tk[i].base, 10), 1];
    for (let n = p.nums.length; n >= 1; n--) { const l = seqNum(i, p.nums[n - 1]); if (l) return [n, l]; }
    if (['a', 'an', 'eine', 'einem', 'einer', 'un'].includes(tk[i].base)) return [1, 1];
    return null;
  };
  // Türkçede "üçte", "beşe": sayı kelimesine ek gelir (dört → dörde)
  const seqNum = (i: number, ph: string) => {
    const ws = ph.split(' ');
    const ok = ws.every((w, k) => {
      const b = tk[i + k]?.base;
      if (!b) return false;
      return b === w || (lang === 'tr' && k === ws.length - 1 && ((b.startsWith(w) && TR_SUF.test(b.slice(w.length))) || (w === 'dört' && /^dörd[eü]/.test(b))));
    });
    return ok ? ws.length : 0;
  };

  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  let hit = false;
  let time: number | null = null; // dakika
  let instant: number | null = null;
  const set = (x: Date) => { d.setTime(x.getTime()); hit = true; };
  const addDays = (n: number) => { const x = new Date(now); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + n); return x; };

  // 1) "3 gün sonra", "in two weeks", "iki saat içinde"
  outer: for (let i = 0; i < tk.length; i++) {
    const n = numAt(i);
    if (!n) continue;
    const u = i + n[1];
    for (const [unit, words] of Object.entries(p.units)) {
      const uw = words.find((w) => is(tk[u], w));
      if (!uw) continue;
      const aft = p.after.map((a) => seq(u + 1, a)).find((x) => x) ?? 0;
      const bef = p.before.map((b) => (i - b.split(' ').length >= 0 && seq(i - b.split(' ').length, b)) || 0).find((x) => x) ?? 0;
      if (!aft && !bef) continue;
      if (unit === 'hour') { instant = now.getTime() + n[0] * 3600000; hit = true; }
      else if (unit === 'month') { const x = addDays(0); x.setMonth(x.getMonth() + n[0]); set(x); }
      else set(addDays(n[0] * (unit === 'week' ? 7 : 1)));
      mark(i - bef, bef + n[1] + 1 + aft);
      break outer;
    }
  }
  // 2) "15 Ocak", "January 15", "15 de enero"
  if (!hit) {
    for (let i = 0; i < tk.length && !hit; i++) {
      const m = p.months.findIndex((ms) => ms.some((w) => is(tk[i], w)));
      if (m < 0) continue;
      let day = 0; let from = i; let len = 1;
      const isDay = (t?: Token) => !!t && /^\d{1,2}(?:st|nd|rd|th|er)?$/.test(t.base);
      if (isDay(tk[i - 1])) { day = parseInt(tk[i - 1].base, 10); from = i - 1; len = 2; }
      else if (tk[i - 1]?.base === 'de' && isDay(tk[i - 2])) { day = parseInt(tk[i - 2].base, 10); from = i - 2; len = 3; }
      else if (lang === 'en' && isDay(tk[i + 1])) { day = parseInt(tk[i + 1].base, 10); len = 2; }
      if (!day || day > 31) continue;
      const x = new Date(now.getFullYear(), m, day);
      if (x < addDays(0)) x.setFullYear(x.getFullYear() + 1);
      set(x); mark(from, len);
    }
  }
  // "ayın 15'i"
  if (!hit && lang === 'tr') {
    const i = tk.findIndex((t, k) => t.base === 'ayın' && /^\d{1,2}$/.test(tk[k + 1]?.base ?? ''));
    if (i >= 0) {
      const x = new Date(now.getFullYear(), now.getMonth(), parseInt(tk[i + 1].base, 10));
      if (x < addDays(0)) x.setMonth(x.getMonth() + 1);
      set(x); mark(i, 2);
    }
  }
  // 3) Gün adı, varsa "haftaya / next" ile
  if (!hit) {
    for (let i = 0; i < tk.length && !hit; i++) {
      const w = p.days.findIndex((ds) => ds.some((x) => tk[i].base === x || (lang === 'tr' ? is(tk[i], x) : tk[i].base === x + 's' && lang !== 'fr' && lang !== 'es')));
      if (w < 0) continue;
      let next = 0; let at = 0;
      for (const n of p.next) {
        const l = n.split(' ').length;
        if (i - l >= 0 && seq(i - l, n)) { next = l; at = i - l; break; }
        if (seq(i + 1, n)) { next = l; at = i + 1; break; }
      }
      const today = now.getDay();
      let diff = (w - today + 7) % 7;
      if (next) { const mon = (today + 6) % 7; diff = 7 - mon + ((w + 6) % 7); mark(at, next); }
      else if (diff === 0) diff = 7;
      set(addDays(diff)); mark(i, 1);
    }
  }
  // 4) bugün, yarın, haftaya, hafta sonu, ay sonu
  if (!hit) {
    for (const [ph, n] of p.rel) {
      const f = find([ph]);
      if (!f) continue;
      // "por la mañana" sabah demektir, yarın değil; "morgen" gün adı yoksa yarındır
      if (lang === 'es' && ph === 'mañana' && tk[f[0] - 1]?.base === 'la') continue;
      set(addDays(n)); mark(...f);
      break;
    }
  }
  if (!hit) { const f = find(p.weekend); if (f) { set(addDays((6 - now.getDay() + 7) % 7 || 7)); mark(...f); } }
  if (!hit) { const f = find(p.monthEnd); if (f) { set(new Date(now.getFullYear(), now.getMonth() + 1, 0)); mark(...f); } }
  if (!hit) { const f = find(p.nextWeek); if (f) { set(addDays(7 - ((now.getDay() + 6) % 7))); mark(...f); } }

  // 5) Saat
  let part: number | null = null;
  for (const [ph, h] of p.parts) {
    const f = find([ph]);
    if (f && (hit || ph.includes(' ')) ) { part = h; mark(...f); break; }
  }
  if (instant === null) {
    for (let i = 0; i < tk.length; i++) {
      if (used.has(i)) continue;
      const hm = tk[i].base.match(/^(\d{1,2})[:.](\d{2})$/) ?? (lang === 'fr' ? tk[i].base.match(/^(\d{1,2})h(\d{2})?$/) : null);
      const pre = p.clock.map((c) => { const l = c.split(' ').length; return i - l >= 0 && seq(i - l, c) ? l : 0; }).find((x) => x) ?? 0;
      let h = -1; let m = 0; let len = 1;
      if (hm) { h = Number(hm[1]); m = Number(hm[2] ?? 0); }
      else {
        const ap = tk[i].base.match(/^(\d{1,2})(am|pm)$/);
        const n = numAt(i);
        const nx = tk[i + (n?.[1] ?? 1)]?.base ?? '';
        if (ap) { h = (Number(ap[1]) % 12) + (ap[2] === 'pm' ? 12 : 0); }
        else if (n && (pre || (lang === 'de' && nx === 'uhr') || (lang === 'fr' && (nx === 'heures' || nx === 'h')) || (lang === 'en' && (nx === 'am' || nx === 'pm' || nx === "o'clock")))) {
          h = n[0]; len = n[1];
          if (nx === 'pm') h = (h % 12) + 12;
          if (nx === 'uhr' || nx === 'heures' || nx === 'h' || nx === 'am' || nx === 'pm') len += 1;
          // "iki buçuk"
          if (lang === 'tr' && tk[i + len]?.base.startsWith('buçu')) { m = 30; len += 1; }
        }
      }
      if (h < 0 || h > 23 || m > 59) continue;
      if (!/am$/.test(tk[i + len - 1]?.base ?? '')) {
        if (part !== null && part >= 12 && h < 12) h += 12;
        else if (part === null && h >= 1 && h <= 7) h += 12; // iş saati: "saat 3" = 15.00
      }
      time = h * 60 + m;
      mark(i - pre, pre + len);
      if (!hit) { set(addDays(0)); if (d.getTime() + time * 60000 < now.getTime()) set(addDays(1)); }
      break;
    }
  }
  if (!hit) return null;

  // Tarihe yapışık "kadar", "by", "bis zum" gibi kelimeleri de kapsa
  for (let pass = 0; pass < 3; pass++) {
    for (const i of [...used]) for (const k of [i - 1, i + 1]) if (tk[k] && !used.has(k) && p.glue.includes(tk[k].base)) {
      // "için", "önce", "the" gibi kelimeler yalnızca tarihin doğal tarafındaysa alınır
      const right = k > i;
      if (lang === 'tr' ? (right ? tk[k].base !== 'bu' && tk[k].base !== 'en' : ['bu', 'en'].includes(tk[k].base) && !tk[k].raw.includes("'")) : !right || ['latest', 'uhr'].includes(tk[k].base)) used.add(k);
    }
  }
  const mins = time ?? (part !== null ? part * 60 : DEFAULT_HOUR * 60);
  const due = instant ?? new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(mins / 60), mins % 60).getTime();
  const spans: [number, number][] = [];
  for (const i of [...used].sort((a, b) => a - b)) {
    const last = spans[spans.length - 1];
    if (last && /^[\s,.]*$/.test(text.slice(last[1], tk[i].start))) last[1] = tk[i].end;
    else spans.push([tk[i].start, tk[i].end]);
  }
  return { due, hasTime: instant !== null || time !== null || part !== null, spans };
}
