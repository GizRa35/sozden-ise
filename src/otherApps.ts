// Diğer uygulamalarımız: yalnızca App Store'da yayında olanlar. en: null → yalnızca Türkçe arayüzde gösterilir.
import { Platform } from 'react-native';

const APPS = [
  { icon: '🌙', name: 'Ninni', tr: 'Bebek uyutma sesleri', en: 'Baby sleep sounds', url: 'https://apps.apple.com/app/id6847113771' },
  { icon: '🍒', name: 'Mola', tr: 'Tükenmişlik testi ve kısa molalar', en: 'Burnout test and short breaks', url: 'https://apps.apple.com/app/id6845005833' },
  { icon: '📡', name: 'Life Radar', tr: 'Deprem ve afet haberleri, acil durum çantası', en: 'Earthquake news and emergency kit', url: 'https://apps.apple.com/app/id6776658205' },
  { icon: '🍅', name: 'Pazar Fiyatı', tr: 'Pazar ve hal fiyatları', en: null, url: 'https://apps.apple.com/app/id6841845653' },
  { icon: '🧭', name: 'Yerel Rota', tr: 'Yerlilerin önerdiği gezilecek yerler', en: null, url: 'https://apps.apple.com/app/id6843954121' },
];

export const otherApps = (lang: string) =>
  Platform.OS === 'ios'
    ? APPS.filter((a) => lang === 'tr' || a.en).map((a) => ({ ...a, sub: (lang === 'tr' ? a.tr : a.en) as string }))
    : [];
