import type { Tab } from '../App';
import { analyze, deviceStatus } from './analyze';
import { File, Paths } from 'expo-file-system';
import { addFile } from './addFile';
import { sampleRec } from './sample';
import { getState, setState } from './store';

/** Yalnızca deneme derlemesinde (EXPO_PUBLIC_DENEME=1): ekranlar kendi kendine gezer, görüntüsü alınır */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function runTour(t: { tab: (x: Tab) => void; open: (id: string | null) => void; pay: (v: boolean) => void }) {
  if (typeof document !== 'undefined') return;
  console.log('DENEME durum', JSON.stringify(await deviceStatus('tr')), JSON.stringify(await deviceStatus('en')));
  await wait(6000);
  setState({ onboarded: true });
  // Baştan sona: gerçek ses dosyası → kayıt klasörü → yazıya dökme → görevler
  const ses = new File(Paths.document, 'deneme.m4a');
  const not = (o: object) => { const f = new File(Paths.document, 'deneme-sonuc.json'); if (!f.exists) f.create(); f.write(JSON.stringify(o)); };
  if (ses.exists) {
    try {
      setState({ speech: 'tr' });
      const id = await addFile(ses.uri);
      const out = await analyze(id);
      const s = getState();
      const k = s.recs.find((x) => x.id === id);
      not({ out, hata: k?.error, neden: k?.why, metin: k?.text, gorevler: s.tasks.filter((x) => x.recId === id).map((x) => [x.title, x.who === 'me' ? 'ben' : s.people.find((p) => p.id === x.who)?.name, x.due && new Date(x.due).toString(), x.hasTime]) });
      t.open(id); await wait(15000); t.open(null); await wait(1500);
    } catch (e) { not({ istisna: String(e) }); }
  } else not({ dosya: 'yok' });
  const r = sampleRec();
  await analyze(r.id);
  console.log('DENEME gorev', getState().tasks.length);
  await wait(6000); t.open(r.id); await wait(8000); t.open(null); await wait(1000);
  for (const x of ['tasks', 'people', 'settings'] as Tab[]) { t.tab(x); await wait(7000); }
  t.pay(true); await wait(8000); t.pay(false);
}
