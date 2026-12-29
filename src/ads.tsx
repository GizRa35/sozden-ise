import { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import mobileAds, { AdEventType, AdsConsent, BannerAd, BannerAdSize, MaxAdContentRating, RewardedAd, RewardedAdEventType } from 'react-native-google-mobile-ads';

import { BANNER_ID, REWARDED_ID } from './config';
import { usePurchased } from './premium';

let can = false;
const subs = new Set<() => void>();
const useCan = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => can, () => can);
export async function initAds() {
  if (!BANNER_ID && !REWARDED_ID) return;
  try {
    const info = await AdsConsent.gatherConsent(); // AB/İngiltere izin formu
    if (!info.canRequestAds) return;
    await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.PG });
    await mobileAds().initialize();
    can = true;
    subs.forEach((f) => f());
  } catch {}
}
/** İsteyen izler: ödül bir doktor raporu hakkıdır. Kişiselleştirilmez, takip izni istenmez. */
export function useRewarded(active: boolean, onReward: () => void) {
  const ok = useCan();
  const [ad] = useState(() => (REWARDED_ID ? RewardedAd.createForAdRequest(REWARDED_ID, { requestNonPersonalizedAdsOnly: true }) : null));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!active || !ok || !ad) return;
    const off = [
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => setReady(true)),
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, onReward),
      ad.addAdEventListener(AdEventType.CLOSED, () => setReady(false)),
      ad.addAdEventListener(AdEventType.ERROR, () => setReady(false)),
    ];
    ad.load();
    return () => off.forEach((u) => u());
  }, [ad, active, ok, onReward]);
  return { ready, show: () => { if (ready) ad?.show(); } };
}
export function Banner() {
  const ok = useCan();
  const pro = usePurchased();
  const [fail, setFail] = useState(false);
  if (!ok || pro || fail || !BANNER_ID) return null;
  return <View style={{ alignItems: 'center' }}><BannerAd unitId={BANNER_ID} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={{ requestNonPersonalizedAdsOnly: true }} onAdFailedToLoad={() => setFail(true)} /></View>;
}
