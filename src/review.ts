import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';

import { getState, setState } from './store';

/** Puan isteği: kullanıcının kendi kaydından ilk görevler çıktığı an, yalnızca bir kez */
export async function maybeAskReview(recId: string, delay = 2500) {
  const s = getState();
  const rec = s.recs.find((r) => r.id === recId);
  if (Platform.OS === 'web' || s.askedReview || !rec || rec.sample || rec.status !== 'done') return;
  if (s.tasks.filter((t) => t.recId === recId).length < 2) return;
  try {
    if (!(await StoreReview.hasAction())) return;
    setState({ askedReview: true });
    setTimeout(() => StoreReview.requestReview().catch(() => {}), delay);
  } catch {}
}
