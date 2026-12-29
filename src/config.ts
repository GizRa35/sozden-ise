export const SKU_MONTH = 'smilo_aylik';
export const SKU_YEAR = 'smilo_yillik';
export const SKU_LIFE = 'smilo_omur';
export const SUB_SKUS = [SKU_MONTH, SKU_YEAR];
export const ALL_SKUS = [...SUB_SKUS, SKU_LIFE];

// Mağaza sürümü dışında her zaman Google'ın deneme reklamı gösterilir.
// Gerçek birimler AdMob'da Smilo için açılınca buraya yazılır; boşken mağaza sürümünde reklam istenmez.
const REAL = { rewarded: 'ca-app-pub-3152735988964853/1004524973', banner: 'ca-app-pub-3152735988964853/4164828759' };
const TEST = { rewarded: 'ca-app-pub-3940256099942544/1712485313', banner: 'ca-app-pub-3940256099942544/2435281174' };
const real = !__DEV__ && process.env.EXPO_PUBLIC_REKLAM === 'gercek';
export const REWARDED_ID = real ? REAL.rewarded : TEST.rewarded;
export const BANNER_ID = real ? REAL.banner : TEST.banner;

export const SUPPORT_EMAIL = 'gizem_kiraz35@hotmail.com';
export const PRIVACY_URL = 'https://gizra35.github.io/foodlens-legal/smilo-gizlilik.html';
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
