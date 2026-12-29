import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';

import { getState, setState } from './store';

/** Puan isteği: ilk başarı anında (hedefi tutan ilk gün ya da ilk plak değişimi), yalnızca bir kez */
export async function askReviewOnce(delay = 1800) {
  if (Platform.OS === 'web' || getState().askedReview) return;
  try {
    if (!(await StoreReview.hasAction())) return;
    setState({ askedReview: true });
    setTimeout(() => StoreReview.requestReview().catch(() => {}), delay);
  } catch {}
}
