/**
 * Üç görünüm. Nane ücretsiz, Gece ve Kiraz Pro.
 * C nesnesi yerinde değişir; tema değişince uygulama kökü yeniden çizilir (App.tsx key={theme}).
 */
export type ThemeName = 'nane' | 'gece' | 'kiraz';
type Palette = {
  paper: string; card: string; ink: string; ink2: string; line: string;
  main: string; mainSoft: string; mainInk: string; warn: string; warnSoft: string; good: string; dark: boolean;
};
export const THEMES: Record<ThemeName, Palette> = {
  // Beyaz ve nane yeşili, temiz klinik havası
  nane: { paper: '#F2FAF6', card: '#FFFFFF', ink: '#0E3B32', ink2: '#587A71', line: '#D5EAE1', main: '#22B585', mainSoft: '#D9F3E8', mainInk: '#FFFFFF', warn: '#F0624F', warnSoft: '#FDE3DE', good: '#22B585', dark: false },
  // Lacivert zemin, parlayan halka
  gece: { paper: '#0D1530', card: '#16204A', ink: '#EEF2FF', ink2: '#9AA6D6', line: '#26326A', main: '#5EE6C4', mainSoft: '#1D3560', mainInk: '#0D1530', warn: '#FF7A8A', warnSoft: '#3A2245', good: '#5EE6C4', dark: true },
  // Krem ve yumuşak pembe, küçük kiraz
  kiraz: { paper: '#FFF7F2', card: '#FFFFFF', ink: '#4A1B2C', ink2: '#93636F', line: '#F3DCD8', main: '#E2456A', mainSoft: '#FCE1E6', mainInk: '#FFFFFF', warn: '#D9772B', warnSoft: '#FBE7D6', good: '#3BAA7E', dark: false },
};
export const C: Palette = { ...THEMES.nane };
export function applyTheme(t: ThemeName) {
  Object.assign(C, THEMES[t] ?? THEMES.nane);
}
export const F = {
  body: 'PlusJakartaSans_500Medium', bold: 'PlusJakartaSans_700Bold', black: 'PlusJakartaSans_800ExtraBold',
};
