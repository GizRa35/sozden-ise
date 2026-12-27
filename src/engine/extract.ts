import { parseWhen } from './dates';
import { NAMES, NOT_NAMES } from './names';
import { capital, lower, sentences, tokenize, type Lang, type Sentence, type Token } from './text';

export type Who = { kind: 'me' } | { kind: 'name'; name: string } | null;
export type Extracted = { title: string; who: Who; due: number | null; hasTime: boolean; quote: string; pos: number; at: number };

/* ---------- Türkçe fiil çözümleme ---------- */
const V = '[aıoueiöü]';
// Sonu görev ekine benzeyip görev olmayan kelimeler
const TR_NOT = new Set(['basın', 'yasın', 'olacak', 'olacağım', 'olsun', 'gelecek', 'yiyecek', 'içecek', 'giyecek', 'yakacak', 'alacak', 'verecek', 'kesin', 'nesin', 'masın', 'değilsin', 'temalı', 'normalı', 'anlamalı', 'aralım', 'olalım', 'bakalım', 'görelim', 'diyelim', 'diyecek', 'diyeceğim', 'edecek']);
const TR_OK_ANYWAY = new Set(['alacak', 'verecek', 'edecek', 'içecek']); // cümle sonunda fiildir
const AOR: Record<string, string> = { arar: 'ara', yapar: 'yap', bakar: 'bak', yazar: 'yaz', gönderir: 'gönder', hazırlar: 'hazırla', atar: 'at', alır: 'al', verir: 'ver', eder: 'et', kontroleder: 'kontrol et', ayarlar: 'ayarla', iletir: 'ilet', halleder: 'hallet', çıkarır: 'çıkar', gider: 'git', sorar: 'sor', tamamlar: 'tamamla', paylaşır: 'paylaş', düzenler: 'düzenle', bulur: 'bul', açar: 'aç', getirir: 'getir', ekler: 'ekle', konuşur: 'konuş', görüşür: 'görüş', toplar: 'topla', kurar: 'kur', planlar: 'planla', öder: 'öde', bitirir: 'bitir', günceller: 'güncelle', çizer: 'çiz', okur: 'oku', imzalar: 'imzala', bildirir: 'bildir', ayırır: 'ayır', çeker: 'çek', yükler: 'yükle', takipeder: 'takip et' };
const soft = (s: string) => (s === 'ed' ? 'et' : s === 'gid' ? 'git' : s === 'halled' ? 'hallet' : s === 'güd' ? 'güt' : /(?:^|[^a-zçğıöşü])ed$/.test(s) ? s.slice(0, -1) + 't' : s);
type Verb = { stem: string; who: 'me' | 'we' | 'they' | 'you'; strong: boolean };
function trVerb(w: string, last: boolean): Verb | null {
  if (TR_NOT.has(w) && !(last && TR_OK_ANYWAY.has(w))) return null;
  const buf = (s: string) => (new RegExp(`${V}y$`).test(s) && s.length > 2 ? s.slice(0, -1) : s);
  let m = w.match(/^(.{2,}?)[ae]ca[kğ]$|^(.{2,}?)[ae]ce[kğ]$/);
  if (m) return { stem: soft(buf(m[1] ?? m[2])), who: 'they', strong: false };
  m = w.match(/^(.{2,}?)[ae]c[ae]klar$|^(.{2,}?)[ae]c[ae]kler$/);
  if (m) return { stem: soft(buf(m[1] ?? m[2])), who: 'they', strong: false };
  m = w.match(/^(.{2,}?)[ae]c[ae]ğ(ım|im|ız|iz)$/);
  if (m) return { stem: soft(buf(m[1])), who: /z$/.test(m[2]) ? 'we' : 'me', strong: true };
  m = w.match(/^(.{2,}?)[ae]c[ae]ks[ıi]n(?:[ıi]z)?$/);
  if (m) return { stem: soft(buf(m[1])), who: 'you', strong: true };
  m = w.match(/^(.{2,}?)(?:m[ae]l[ıi])(y[ıi]m|y[ıi]z|s[ıi]n)?$/);
  if (m && !/^(?:nor|te|ana)$/.test(m[1])) return { stem: m[1], who: !m[2] ? 'they' : /m$/.test(m[2]) ? 'me' : /z$/.test(m[2]) ? 'we' : 'you', strong: true };
  m = w.match(/^(.{2,}?)[ae]l[ıi]m$/);
  if (m && (m[1].length > 2 || last)) return { stem: soft(buf(m[1])), who: 'we', strong: true };
  m = w.match(/^(.{2,}?)s[ıiuü]n(?:l[ae]r)?$/);
  if (m && last) return { stem: m[1], who: 'they', strong: true };
  m = w.match(/^(.+?[ıiuüae]r)([ıiuü]m|[ıiuü]z)$/);
  if (m && AOR[m[1]] && last) return { stem: AOR[m[1]], who: /m$/.test(m[2]) ? 'me' : 'we', strong: true };
  return null;
}
// Yalın emir ("raporu gönder") yalnızca birine söylendiği belliyse görevdir
const STEMS = new Set([...Object.values(AOR).flatMap((x) => x.split(' ')).filter((x) => x !== 'et'), 'et', 'hazırla', 'başla', 'araştır', 'incele', 'değiştir', 'sil', 'kes', 'say', 'bas', 'dağıt', 'taşı', 'temizle', 'onayla', 'raporla', 'test', 'düzelt', 'yolla', 'hatırlat', 'oluştur', 'tasarla', 'getir', 'götür', 'topla', 'yönlendir', 'belirle', 'öğren', 'sipariş']);
const TR_NEED = /^(?:lazım|gerek|gerekiyor|gerekli|şart|gerekecek)$/;
const TR_FILL = ['tamam', 'tamamdır', 'yani', 'şey', 'işte', 'hani', 'evet', 'peki', 'o zaman', 'bir de', 'ayrıca', 'sonra', 'eee', 'ee', 'ıı', 'şimdi', 'ondan sonra', 'arkadaşlar', 'bence', 'aslında', 've', 'ama', 'da', 'de', 'lütfen', 'unutmayalım', 'unutma', 'unutmayın', 'not'];

function trTask(text: string, tk: Token[], named = false): { who: Verb['who']; strong: boolean; title: (s: string) => string } | null {
  const n = tk.length;
  const words = tk.map((t) => t.w);
  // -r mısın / -r misiniz: rica
  for (let i = 1; i < n; i++) if (/^m[ıiuü]s[ıiuü]n(?:[ıiuü]z)?$/.test(words[i]) && /[ıiuüae]r$/.test(words[i - 1])) {
    const st = AOR[words[i - 1]];
    return { who: 'you', strong: true, title: (s) => swap(s, `${tk[i - 1].raw} ${tk[i].raw}`, st ?? `${tk[i - 1].raw} ${tk[i].raw}`) };
  }
  // -ması lazım, -mak gerek, -memiz gerekiyor
  for (let i = 1; i < n; i++) if (TR_NEED.test(words[i])) {
    const m = words[i - 1].match(/^(.{2,}?)m(?:[ae]k|[ae]s[ıi]|[ae]l[ae]r[ıi]|[ae]m|[ae]m[ıi]z|[ae]n)$/);
    if (!m) continue;
    const who = /m[ae]m$/.test(words[i - 1]) ? 'me' : /m[ıi]z$/.test(words[i - 1]) ? 'we' : /m[ae]n$/.test(words[i - 1]) ? 'you' : /s[ıi]$/.test(words[i - 1]) ? 'they' : 'we';
    return { who, strong: true, title: (s) => swap(s, `${tk[i - 1].raw} ${tk[i].raw}`, m[1]) };
  }
  if (words.some((w) => /^unutm(?:a|ayal[ıi]m|ay[ıi]n|as[ıi]n)$/.test(w))) {
    const i = words.findIndex((w) => /m[ae]y[ıi]$/.test(w));
    if (i >= 0) return { who: 'you', strong: true, title: (s) => swap(s, tk[i].raw, words[i].replace(/m[ae]y[ıi]$/, '')).replace(/\s*unutm\S+\s*$/i, '') };
  }
  for (let i = n - 1; i >= Math.max(0, n - 4); i--) {
    // "hazırlayacak dosya": ardından isim geliyorsa sıfattır, yalnızca cümle sonundaki fiil sayılır
    const tail = words.slice(i + 1);
    const last = tail.every((x) => ['o', 'zaman', 'artık', 'tamam', 'mı', 'lütfen', 'bence', 'ben', 'sen', 'hemen', 'yani'].includes(x)) || /[,;]/.test(text.slice(tk[i].end, tk[i].end + 1));
    if (!last) continue;
    const v = trVerb(words[i], true);
    if (v) return { who: v.who, strong: v.strong, title: (s) => swap(s, tk[i].raw, v.stem) };
  }
  const lastW = words[n - 1];
  if (STEMS.has(lastW) && (words.includes('sen') || named)) return { who: 'you', strong: true, title: (s) => s };
  // "ben de faturayı keserim"
  const ao = words.includes('ben') && lastW.match(/^(.{2,}?)[ıiuüae]r[ıiuü]m$/);
  if (ao && !/^(?:isterim|bilirim|severim|sanarım|diler?im|ederim)$/.test(lastW)) {
    const st = /[^aeıioöuü][^aeıioöuüy]$/.test(ao[1]) && !/(?:lk|rk|rt|nç|rp|st)$/.test(ao[1]) ? ao[1] + (/[aıou][^aeıioöuü]*$/.test(ao[1]) ? 'a' : 'e') : ao[1];
    return { who: 'me', strong: true, title: (s) => swap(s, tk[n - 1].raw, soft(st)) };
  }
  return null;
}
const swap = (s: string, a: string, b: string) => { const i = s.lastIndexOf(a); return i < 0 ? s : s.slice(0, i) + b + s.slice(i + a.length); };

/* ---------- Diğer diller: kalıp + görev metni ---------- */
type Cue = { re: RegExp; who: 'me' | 'we' | 'they' | 'you' };
const W = (s: string) => new RegExp(`(?<![\\p{L}])(?:${s})(?![\\p{L}])`, 'iu');
const CUES: Record<Exclude<Lang, 'tr'>, Cue[]> = {
  en: [
    { re: W("i(?:'ll| will)(?! (?:be|have|say|think|see)\\b)|i(?:'m| am) going to|i (?:need|have) to|i should|i must|let me"), who: 'me' },
    { re: W("we(?:'ll| will)(?! (?:be|see)\\b)|we(?:'re| are) going to|we (?:need|have) to|we should|we must|let(?:'|’)?s"), who: 'we' },
    { re: W("(?:can|could|will|would) you(?: please)?|please|(?:don't|do not) forget to|remember to|make sure (?:to|you)|you (?:need|have) to|you should"), who: 'you' },
    { re: W("(?:is|are) going to|needs? to|has to|have to|should|must|(?:'ll|will)(?! be\\b)|is responsible for"), who: 'they' },
  ],
  de: [
    { re: W('ich (?:werde|muss|soll|sollte|kümmere mich um)'), who: 'me' },
    { re: W('wir (?:werden|müssen|sollten|sollen)|lasst uns|lass uns'), who: 'we' },
    { re: W('(?:kannst|könntest) du(?: bitte)?|(?:können|könnten) sie(?: bitte)?|bitte|nicht vergessen|vergiss nicht|denk daran|du (?:musst|sollst|solltest)'), who: 'you' },
    { re: W('muss|müssen|soll|sollte|sollen|wird|werden|kümmert sich um'), who: 'they' },
  ],
  es: [
    { re: W('(?:yo )?(?:voy a|tengo que|debo|me encargo de)'), who: 'me' },
    { re: W('vamos a|tenemos que|debemos|hay que'), who: 'we' },
    { re: W('(?:puedes|podrías|puede usted)|por favor|no olvides|no te olvides de|recuerda|tienes que|debes'), who: 'you' },
    { re: W('va a|van a|tiene que|tienen que|debe|deben|necesita|se encarga de'), who: 'they' },
  ],
  fr: [
    { re: W('je (?:vais|dois|m[\'’]occupe de)|il faut que je'), who: 'me' },
    { re: W('nous (?:allons|devons)|on (?:doit|va)|il faut'), who: 'we' },
    { re: W('(?:peux|pourrais)[- ]tu|(?:pouvez|pourriez)[- ]vous|s[\'’]il (?:te|vous) pla[iî]t|n[\'’]oublie[sz]? pas(?: de| d[\'’])?|tu dois|vous devez'), who: 'you' },
    { re: W('va|vont|doit|doivent|devrait|s[\'’]occupe de'), who: 'they' },
  ],
};
const ME: Record<Lang, string[]> = { tr: ['ben', 'bana', 'benim'], en: ['i', 'me', "i'll", "i'm"], de: ['ich'], es: ['yo'], fr: ['je', 'moi'] };
const FILL: Record<Lang, string[]> = {
  tr: TR_FILL,
  en: ['okay', 'ok', 'so', 'and', 'but', 'also', 'then', 'well', 'um', 'uh', 'yeah', 'yes', 'alright', 'right', 'great', 'now', 'please', 'to', 'that', 'you', 'us', 'maybe', 'we'],
  de: ['okay', 'ok', 'also', 'und', 'aber', 'dann', 'ja', 'gut', 'ähm', 'äh', 'bitte', 'noch', 'außerdem', 'dass'],
  es: ['bueno', 'vale', 'pues', 'y', 'pero', 'entonces', 'también', 'sí', 'eh', 'por favor', 'de', 'que', 'además'],
  fr: ['bon', 'alors', 'et', 'mais', 'donc', 'puis', 'oui', 'euh', 'aussi', 'ok', 'de', 'd', 'que', 'ensuite'],
};
// Soru ya da geçmiş/olumsuz anlatım: görev değildir
const NOT_TASK: Record<Lang, RegExp> = {
  tr: /teşekkür|(?:konuşuruz|görüşürüz|bakarız|düşünürüz|hallederiz)\s*[.!]?$|kolay gelsin|geçmiş olsun|hayırlı|(?:ne zaman|neden|niye|nasıl|kaç).*\?|(?:mı|mi|mu|mü)\s*(?:acaba)?\s*\?$|(?:gerek yok|lazım değil)/i,
  en: /^(?:what|when|why|how|who|where|did|does|is|are)\b.*\?|(?:don't|doesn't) (?:need|have) to/i,
  de: /^(?:was|wann|warum|wie|wer|wo)\b.*\?/i,
  es: /^¿?(?:qué|cuándo|por qué|cómo|quién|dónde)\b.*\?/i,
  fr: /^(?:qu|quand|pourquoi|comment|qui|où)\b.*\?/i,
};

/* ---------- Kişi bulma ---------- */
const NOT_CAP = /^(?:pazar|salı|çarşamba|perşembe|cuma|pazartesi|cumartesi|ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık|zoom|teams|google|excel|instagram|whatsapp|türkiye|istanbul|ankara|izmir|allah|atatürk)/;
type Person = { name: string; from: number; to: number };
function findPerson(tk: Token[], lang: Lang, known: string[], need: boolean, midCap = false): Person | null {
  const kn = new Map(known.map((k) => [lower(k, lang), k]));
  const cands: (Person & { score: number })[] = [];
  tk.forEach((t, i) => {
    const two = tk[i + 1] ? `${t.w} ${tk[i + 1].base}` : '';
    if (two && kn.has(two)) return void cands.push({ name: kn.get(two)!, from: i, to: i + 2, score: 5 });
    const nx = tk[i + 1]?.base ?? '';
    const title = lang === 'tr' && /^(?:bey|hanım|hoca|abi|abla)$/.test(nx);
    const listed = NAMES[lang].has(t.base) && !NOT_NAMES.has(t.base);
    const cap = /^\p{Lu}/u.test(t.raw);
    if (!kn.has(t.base) && !title && !(listed && (cap || i === 0 || nx === 'sen'))) return;
    if (title && !cap && !listed) return;
    // Türkçede ekli ad (Ahmet'e, Ayşe'yi) işin sahibi değil, muhatabıdır. "Ayşe'nin yapması lazım" hariç.
    let score = 3;
    if (lang === 'tr') {
      const suf = title ? tk[i + 1].suf || tk[i + 1].base.replace(/^(?:bey|hanım)/, '') : t.suf;
      if (suf && !(need && /^n?[ıiuü]n$/.test(suf)) && !/^(?:de|da)$/.test(suf)) return;
      if (/^(?:ile|için|ve)$/.test(tk[i + (title ? 2 : 1)]?.w ?? '')) score = 1;
    } else {
      const prev = tk[i - 1]?.w ?? '';
      if (/^(?:to|with|for|from|and|an|mit|für|von|a|con|para|de|à|avec|pour)$/.test(prev)) score = 0;
    }
    if (kn.has(t.base)) score += 1;
    if (i < 3) score += 1;
    cands.push({ name: kn.get(t.base) ?? capital(t.raw.split(/['’]/)[0], lang) + (title ? ' ' + capital(nx, lang) : ''), from: i, to: i + (title ? 2 : 1), score });
  });
  cands.sort((a, b) => b.score - a.score);
  if (cands[0] && cands[0].score > 1) return cands[0];
  // Dikte, cümle ortasında yalnızca özel adları büyük yazar: listede olmayan adlar (Rıfkı, Şükran)
  if (midCap && tk[0] && /^\p{Lu}\p{Ll}+$/u.test(tk[0].raw) && !tk[0].suf && tk[0].raw.length > 2 && !TR_START.test(tk[0].w) && !NOT_CAP.test(tk[0].w)) return { name: tk[0].raw, from: 0, to: 1 };
  return null;
}

export function cleanTitle(s: string, lang: Lang): string {
  let t = s.replace(/\s+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').trim();
  for (let k = 0; k < 6; k++) {
    const before = t;
    t = t.replace(/^[\s,.;:!?¿¡'’–-]+/, '').replace(/[\s,.;:!?'’–-]+$/, '').replace(/(?:,\s*|\s+)(?:please|bitte|por favor|lütfen|s['’]il (?:te|vous) pla[iî]t)$/i, '').replace(/^d['’](?=\p{L})/iu, '');
    for (const f of FILL[lang]) {
      const l = lower(t, lang);
      if (l.startsWith(f) && /^[\s,.;:]/.test(t.slice(f.length)) ) t = t.slice(f.length);
    }
    if (t === before) break;
  }
  return capital(t.replace(/,\s*,/g, ','), lang);
}
const cut = (s: string, spans: [number, number][]) => [...spans].sort((a, b) => b[0] - a[0]).reduce((x, [a, b]) => x.slice(0, a) + ' ' + x.slice(b), s);

/** Dikte motoru Türkçede nokta koymaz: cümleler çekimli fiilden sonra bölünür */
const TR_START = /^(?:ben|biz|sen|siz|o|bir|ayrıca|sonra|ama|bu|şimdi|tamam|peki|evet|lütfen|geçen|yarın|bugün|haftaya)$/;
const TR_PAST = /(?:[dt][ıiuü](?:k|m|l[ae]r)?|yor(?:um|uz|l[ae]r)?|m[ıiuü]ş(?:t[ıiuü])?)$/;
const TR_PAST_NOT = /^(?:şimdi|kendi|yedi|hadi|haydi|adı|tadı|yurdu|ordu|kedi|cumartesi|altı|gümüş|yemiş|kadı|artı|eksi|üstü|altındı)$/;
const TR_TAIL = /^(?:m[ıiuü]|m[ıiuü]s[ıiuü]n(?:[ıiuü]z)?|lazım|gerek\S*|diye|ki|değil|mi|zaman|kadar|için|gibi|artık|lütfen|tamam|hemen|bence)$/;
export function splitUnpunctuated(s: string, known: string[] = []): { text: string; start: number }[] {
  const tk = tokenize(s, 'tr');
  if (tk.length < 7) return [{ text: s, start: 0 }];
  const kn = new Set(known.map((k) => lower(k, 'tr')));
  const pts = [0];
  let since = 0;
  for (let i = 0; i < tk.length - 2; i++) {
    since++;
    const w = tk[i].w; const nx = tk[i + 1];
    if (since < 2 || TR_TAIL.test(nx.w)) continue;
    const start = TR_START.test(nx.w) || /^\p{Lu}/u.test(nx.raw) || kn.has(nx.base) || (NAMES.tr.has(nx.base) && !NOT_NAMES.has(nx.base));
    const v = trVerb(w, true);
    const need = TR_NEED.test(w) || /^m[ıiuü]s[ıiuü]n(?:[ıiuü]z)?$/.test(w);
    if (need || (start && STEMS.has(w)) || (v && (v.strong || start)) || (start && TR_PAST.test(w) && w.length > 3 && !TR_PAST_NOT.test(w))) { pts.push(nx.start); since = 0; }
  }
  // Fiili olmayan son parça öncekine aittir: "göndermesi lazım, 15 Ocak'a kadar"
  const verb = (a: number, b: number) => tk.some((t) => t.start >= a && t.start < b && (/^(?:olacak|olur|var|yok)$/.test(t.w) || trVerb(t.w, true) || TR_NEED.test(t.w) || STEMS.has(t.w) || (TR_PAST.test(t.w) && t.w.length > 3 && !TR_PAST_NOT.test(t.w)) || /^m[ıiuü]s[ıiuü]n/.test(t.w)));
  const keep = pts.filter((p, i) => i === 0 || verb(p, pts[i + 1] ?? s.length));
  keep.push(s.length);
  return keep.slice(0, -1).map((p, i) => ({ text: s.slice(p, keep[i + 1]).trimEnd(), start: p }));
}

/** "Ayşe. Cumaya kadar sunumu hazırlasın.": tek başına kalan ad sonraki cümleye bağlanır */
function joinNames(list: Sentence[], text: string, lang: Lang, known: string[]): Sentence[] {
  const kn = new Set(known.map((k) => lower(k, lang)));
  const out: Sentence[] = [];
  for (const s of list) {
    const prev = out[out.length - 1];
    const tk = prev ? tokenize(prev.text, lang) : [];
    const alone = tk.length > 0 && tk.length <= 2 && tk.every((t, i) => kn.has(t.base) || NAMES[lang].has(t.base) || (i > 0 && /^(?:bey|hanım|hoca|abi|abla)$/.test(t.base)));
    if (prev && alone && s.start - prev.end < 3) {
      // Uzunluk değişmesin diye aradaki nokta boşlukla değiştirilir (metindeki konumlar kaymaz)
      out[out.length - 1] = { ...prev, text: prev.text.replace(/[.!?…]+$/, (m) => ' '.repeat(m.length)) + text.slice(prev.end, s.start).replace(/\S/g, ' ') + s.text, end: s.end };
    } else out.push(s);
  }
  return out;
}

/** Kurallarla görev ayıklama: her iPhone'da, internetsiz çalışır. */
export function extractTasks(text: string, lang: Lang, known: string[] = [], now = new Date(), marks: { pos: number; at: number }[] = []): Extracted[] {
  const out: Extracted[] = [];
  for (const sen of joinNames(sentences(text, marks), text, lang, known)) {
    // Virgülle bağlanan iki ayrı iş: "Ayşe raporu yazsın, Mehmet de müşteriyi arasın"
    const pieces = lang === 'tr' ? splitUnpunctuated(sen.text, known).flatMap((u) => splitClauses(u.text, lang).map((c) => ({ text: c.text, start: c.start + u.start }))) : splitClauses(sen.text, lang);
    for (const part of pieces) {
      const s = part.text;
      if (NOT_TASK[lang].test(s)) continue;
      const tk = tokenize(s, lang);
      if (tk.length < 2) continue;
      let who: Cue['who'];
      let strong = true;
      let body = s;
      let person: Person | null;
      const when = parseWhen(s, lang, now);
      const spans: [number, number][] = [...(when?.spans ?? [])];
      const hasMe = tk.some((t) => ME[lang].includes(t.w));
      if (lang === 'tr') {
        const before = text.slice(0, sen.start + part.start).trimEnd();
        person = findPerson(tk, lang, known, true, !!before && !/[.!?…\n]$/.test(before));
        // Tarih çıkarılınca fiil sona gelir: "projeyi teslim edeceğiz ay sonunda"
        const rest = cut(s, when?.spans ?? []);
        const f = trTask(rest, tokenize(rest, lang), !!person);
        if (!f) continue;
        who = f.who; strong = f.strong;
        if (!strong && !person && !when) continue; // "yağmur yağacak"
        if (person) spans.push([tk[person.from].start, tk[person.to - 1].end]);
        for (const t of tk) if (t.w === 'ben' || t.w === 'biz' || t.w === 'sen') spans.push([t.start, t.end]);
        body = f.title(cut(s, spans));
        if (body.trim().split(/\s+/).length < 2 && !person && !when) continue;
      } else {
        const cue = CUES[lang].map((c) => ({ c, m: s.match(c.re) })).filter((x) => x.m).sort((a, b) => a.m!.index! - b.m!.index!)[0];
        if (!cue) continue;
        who = cue.c.who;
        person = findPerson(tk, lang, known, true);
        if (person && tk[person.from].start < cue.m!.index! + cue.m![0].length && tk[person.to - 1].end > cue.m!.index!) person = null;
        if (who === 'they' && !person && !when) continue;
        const at = cue.m!.index!;
        spans.push([at, at + cue.m![0].length]);
        if (person) spans.push([tk[person.from].start, tk[person.to - 1].end]);
        // Kişiden önceki giriş sözlerini ("and I think") at
        const lead = person && tk[person.from].start < at ? tk[person.from].start : at;
        const head = s.slice(0, lead);
        if (head.trim().split(/\s+/).length <= 4 && !(when && when.spans.some(([a]) => a < lead))) spans.push([0, lead]);
        body = cut(s, merge(spans));
        if (who === 'me' && person && tk[person.from].start < at === false) person = null;
      }
      const title = cleanTitle(body, lang);
      if (title.length < 3) continue;
      const w: Who = person ? { kind: 'name', name: person.name } : who === 'me' || (hasMe && who !== 'you' && who !== 'they') ? { kind: 'me' } : null;
      out.push({ title, who: w, due: when?.due ?? null, hasTime: !!when?.hasTime, quote: s, pos: sen.start + part.start, at: marks.filter((m) => m.pos <= sen.start + part.start).pop()?.at ?? sen.at });
    }
  }
  return dedupe(out, lang);
}
function merge(sp: [number, number][]) {
  const o: [number, number][] = [];
  for (const [a, b] of [...sp].sort((x, y) => x[0] - y[0])) { const l = o[o.length - 1]; if (l && a <= l[1]) l[1] = Math.max(l[1], b); else o.push([a, b]); }
  return o;
}
function splitClauses(s: string, lang: Lang): { text: string; start: number }[] {
  const cuts: number[] = [];
  for (const m of s.matchAll(/[,;]\s+|\s(?:and|und|y|et|ve)\s/giu)) {
    const a = s.slice(cuts[cuts.length - 1] ?? 0, m.index!);
    const b = s.slice(m.index! + m[0].length);
    const task = (x: string) => {
      const tk = tokenize(x, lang);
      return tk.length > 1 && (lang === 'tr' ? !!trTask(x, tk) : CUES[lang].some((c) => c.re.test(x)));
    };
    if (task(a) && task(b)) cuts.push(m.index! + m[0].length);
  }
  const pts = [0, ...cuts, s.length];
  return pts.slice(0, -1).map((p, i) => ({ text: s.slice(p, pts[i + 1]).replace(/[,;\s]+$/, '').replace(/\s(?:and|und|y|et|ve)$/iu, ''), start: p }));
}
export function dedupe(list: Extracted[], lang: Lang): Extracted[] {
  const key = (t: string) => new Set(tokenize(t, lang).map((x) => x.base.slice(0, 5)));
  const out: Extracted[] = [];
  for (const x of list) {
    const a = key(x.title);
    const same = out.find((y) => { const b = key(y.title); const n = [...a].filter((k) => b.has(k)).length; return n / Math.max(a.size, b.size) >= 0.8; });
    if (same) { same.due ??= x.due; same.who ??= x.who; if (x.due === same.due) same.hasTime ||= x.hasTime; } else out.push(x);
  }
  return out;
}

/** Apple Intelligence'ın döndürdüğü görevleri doğrular: metinde olmayan alıntı ya da kişi kabul edilmez. */
export type AiTask = { title: string; person: string; when: string; quote: string };
export function checkAi(list: AiTask[], text: string, offset: number, lang: Lang, known: string[], now = new Date(), marks: { pos: number; at: number }[] = []): Extracted[] {
  const L = lower(text, lang);
  const out: Extracted[] = [];
  for (const a of list) {
    const title = cleanTitle(a.title ?? '', lang);
    if (title.length < 3) continue;
    const q = lower((a.quote ?? '').trim().replace(/[.!?…]+$/, ''), lang);
    let pos = q ? L.indexOf(q) : -1;
    let quote = pos >= 0 ? text.slice(pos, pos + q.length) : '';
    if (pos < 0) {
      // Birebir geçmiyorsa en çok ortak kelimesi olan cümle; yeterince benzemiyorsa uydurmadır
      const want = new Set(tokenize(a.quote || a.title, lang).map((t) => t.base.slice(0, 5)));
      let best = 0;
      for (const s of sentences(text)) {
        const have = new Set(tokenize(s.text, lang).map((t) => t.base.slice(0, 5)));
        const n = [...want].filter((k) => have.has(k)).length / Math.max(1, want.size);
        if (n > best) { best = n; pos = s.start; quote = s.text; }
      }
      if (best < 0.5) continue;
    }
    const p = (a.person ?? '').trim();
    const pl = lower(p, lang);
    const me = ME[lang].includes(pl) || pl === 'me' || pl === 'ben';
    const real = p && !me && tokenize(L, lang).some((t) => t.base === tokenize(pl, lang)[0]?.base);
    const when = (a.when ? parseWhen(a.when, lang, now) : null) ?? parseWhen(quote, lang, now);
    let at = 0;
    for (const m of marks) { if (m.pos > offset + pos) break; at = m.at; }
    const name = known.find((k) => lower(k, lang) === pl) ?? p;
    out.push({ title, who: me ? { kind: 'me' } : real ? { kind: 'name', name: capital(name, lang) } : null, due: when?.due ?? null, hasTime: !!when?.hasTime, quote, pos: offset + pos, at });
  }
  // Model kişiyi ya da tarihi atladıysa kuralların bulduğuyla tamamla
  const key = (t: string) => new Set(tokenize(t, lang).map((x) => x.base.slice(0, 5)));
  for (const r of extractTasks(text, lang, known, now)) {
    const a = key(r.title);
    const m = out.find((o) => { const b = key(o.title); return [...a].filter((k) => b.has(k)).length / Math.max(1, Math.min(a.size, b.size)) >= 0.6; });
    if (!m) continue;
    if (r.who?.kind === 'name') m.who = r.who; else m.who ??= r.who;
    if (r.due && !m.due) { m.due = r.due; m.hasTime = r.hasTime; }
    m.quote = r.quote; m.pos = offset + r.pos;
    m.at = marks.filter((k) => k.pos <= m.pos).pop()?.at ?? m.at;
  }
  return dedupe(out, lang);
}
/** Uzun metni modelin sınırına sığan parçalara böler (cümle ortasından kesmez). */
export function chunks(text: string, max = 2400): { text: string; start: number }[] {
  const out: { text: string; start: number }[] = [];
  for (const s of sentences(text)) {
    const l = out[out.length - 1];
    if (l && s.end - l.start <= max) l.text = text.slice(l.start, s.end);
    else for (let a = s.start; a < s.end; a += max) out.push({ text: text.slice(a, Math.min(s.end, a + max)), start: a });
  }
  return out;
}
