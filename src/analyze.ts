import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSyncExternalStore } from 'react';

import { native, type AiState, type SpeechState } from '../modules/soz-analiz';
import { checkAi, chunks, dedupe, extractTasks, type Extracted } from './engine/extract';
import { joinSegments, LOCALE, type Lang } from './engine/text';
import { audioUri, hasAudio } from './files';
import { isPurchased } from './premium';
import { getState, leftOf, patchRec, setState, spend, toTasks } from './store';

const ENGLISH_NAME: Record<Lang, string> = { tr: 'Turkish', en: 'English', de: 'German', es: 'Spanish', fr: 'French' };

export type Progress = { id: string; stage: 'model' | 'text' | 'tasks'; p: number } | null;
let prog: Progress = null;
const subs = new Set<() => void>();
const setProg = (p: Progress) => { prog = p; subs.forEach((f) => f()); };
export const useProgress = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => prog, () => prog);

export async function deviceStatus(l: Lang): Promise<{ speech: SpeechState; ai: AiState }> {
  try { return native ? await native.status(LOCALE[l]) : { speech: 'none', ai: 'unsupported' }; } catch { return { speech: 'none', ai: 'unsupported' }; }
}

/** Metinden görevler: Apple Intelligence varsa o, yoksa ya da bir parçada takılırsa kurallar */
async function findTasks(text: string, marks: { pos: number; at: number }[], l: Lang, now: Date, onP: (p: number) => void): Promise<{ list: Extracted[]; smart: boolean }> {
  const names = getState().people.map((p) => p.name);
  const rules = () => extractTasks(text, l, names, now, marks);
  if (!native || !getState().smart || (await deviceStatus(l)).ai !== 'ready') return { list: rules(), smart: false };
  const parts = chunks(text);
  const list: Extracted[] = [];
  let ok = 0;
  for (let i = 0; i < parts.length; i++) {
    const { text: t, start } = parts[i];
    try {
      const raw = await native.extract(t, LOCALE[l], ENGLISH_NAME[l], names);
      list.push(...checkAi(raw, t, start, l, names, now, marks));
      ok++;
    } catch {
      list.push(...extractTasks(t, l, names, now).map((x) => ({ ...x, pos: x.pos + start, at: marks.filter((m) => m.pos <= x.pos + start).pop()?.at ?? 0 })));
    }
    onP((i + 1) / parts.length);
  }
  return { list: dedupe(list.sort((a, b) => a.pos - b.pos), l), smart: ok > 0 };
}

export type Outcome = 'ok' | 'limit' | 'busy' | 'error';
export async function analyze(id: string): Promise<Outcome> {
  if (prog) return 'busy';
  const rec = getState().recs.find((r) => r.id === id);
  if (!rec) return 'error';
  // Metni hazır kaydı yeniden taramak hak harcamaz
  const free = rec.sample || rec.status === 'done';
  if (!free && !isPurchased() && leftOf(getState()) <= 0) return 'limit';
  setProg({ id, stage: 'text', p: 0 });
  patchRec(id, { status: 'working', error: undefined });
  activateKeepAwakeAsync('analiz').catch(() => {});
  const sub = native?.addListener('onProgress', (e) => setProg({ id, stage: e.stage, p: e.progress }));
  try {
    let { text, marks } = rec;
    if (!text) {
      if (!native || !rec.file) throw new Error('dil');
      if (!hasAudio(rec.file)) throw new Error('kayıpdosya');
      const segs = await native.transcribe(audioUri(rec.file), LOCALE[rec.lang]);
      ({ text, marks } = joinSegments(segs));
      if (!text.trim()) throw new Error('bos');
      patchRec(id, { text, marks });
    }
    setProg({ id, stage: 'tasks', p: 0 });
    // "Yarın" kaydın yapıldığı güne göre hesaplanır
    const { list, smart } = await findTasks(text, marks, rec.lang, new Date(rec.createdAt), (p) => setProg({ id, stage: 'tasks', p }));
    const tasks = toTasks(id, list);
    setState((s) => ({ tasks: [...s.tasks.filter((t) => t.recId !== id), ...tasks] }));
    patchRec(id, { status: 'done', smart });
    if (!free && !isPurchased()) spend();
    return 'ok';
  } catch (e) {
    const m = String((e as Error)?.message ?? e);
    patchRec(id, { status: 'error', error: /kayıpdosya/.test(m) ? 'dosya' : /izin/.test(m) ? 'izin' : /\bdil\b/.test(m) ? 'dil' : /bos|No speech/i.test(m) ? 'bos' : /iptal|cancel/i.test(m) ? 'iptal' : 'genel', why: m.replace(/^.*Caused by:\s*/s, '').replace(/^→\s*/, '').slice(0, 220) });
    return 'error';
  } finally {
    sub?.remove();
    setProg(null);
    deactivateKeepAwake('analiz').catch(() => {});
  }
}
export const cancelAnalyze = () => { try { native?.cancel(); } catch {} };
