import type { Tab } from '../App';
import { analyze, deviceStatus } from './analyze';
import { sampleRec } from './sample';
import { getState, setState } from './store';

/** Yalnızca deneme derlemesinde (EXPO_PUBLIC_DENEME=1): ekranlar kendi kendine gezer, görüntüsü alınır */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function runTour(t: { tab: (x: Tab) => void; open: (id: string | null) => void; pay: (v: boolean) => void }) {
  if (typeof document !== 'undefined') return;
  console.log('DENEME durum', JSON.stringify(await deviceStatus('tr')), JSON.stringify(await deviceStatus('en')));
  await wait(6000);
  setState({ onboarded: true });
  const r = sampleRec();
  await analyze(r.id);
  console.log('DENEME gorev', getState().tasks.length);
  await wait(6000); t.open(r.id); await wait(8000); t.open(null); await wait(1000);
  for (const x of ['tasks', 'people', 'settings'] as Tab[]) { t.tab(x); await wait(7000); }
  t.pay(true); await wait(8000); t.pay(false);
}
