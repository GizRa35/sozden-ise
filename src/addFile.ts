import { native } from '../modules/soz-analiz';
import { keepAudio } from './files';
import { getState, setState, uid, type Rec } from './store';

/** Seçilen ya da Paylaş menüsünden gelen ses/görüntü dosyasını kayıtlara ekler. Görüntüden yalnızca ses alınır. */
export async function addFile(uri: string, name?: string): Promise<string> {
  const id = uid();
  const video = /\.(?:mp4|mov|m4v)$/i.test((name ?? uri).split('?')[0]);
  const src = video && native ? await native.toAudio(uri) : uri;
  let title = name ?? uri.split('/').pop() ?? '';
  try { title = decodeURIComponent(title); } catch {}
  const r: Rec = { id, title: title.replace(/\.\w+$/, ''), createdAt: Date.now(), duration: 0, file: keepAudio(src, id), lang: getState().speech, status: 'waiting', text: '', marks: [], smart: false };
  setState((s) => ({ recs: [r, ...s.recs] }));
  return id;
}
