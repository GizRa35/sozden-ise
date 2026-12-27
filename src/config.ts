export const SKU_MONTH = 'sozdenise_aylik';
export const SKU_YEAR = 'sozdenise_yillik';
export const SKU_LIFE = 'sozdenise_omur';
export const SUB_SKUS = [SKU_MONTH, SKU_YEAR];
export const ALL_SKUS = [...SUB_SKUS, SKU_LIFE];

// Mağaza sürümü dışında her zaman Google'ın deneme reklamı gösterilir.
const REAL = { rewarded: 'ca-app-pub-3152735988964853/6049361300', banner: 'ca-app-pub-3152735988964853/4927851322' };
const TEST = { rewarded: 'ca-app-pub-3940256099942544/1712485313', banner: 'ca-app-pub-3940256099942544/2435281174' };
const real = !__DEV__ && process.env.EXPO_PUBLIC_REKLAM === 'gercek';
/** Mağaza sürümünde birim kimliği boşsa reklam hiç istenmez (deneme reklamı mağazaya çıkmaz) */
export const REWARDED_ID = real ? REAL.rewarded : TEST.rewarded;
export const BANNER_ID = real ? REAL.banner : TEST.banner;

export const FREE_PER_MONTH = 3;
export const SUPPORT_EMAIL = 'gizem_kiraz35@hotmail.com';
export const PRIVACY_URL = 'https://gizra35.github.io/foodlens-legal/sozdenise-gizlilik.html';
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
