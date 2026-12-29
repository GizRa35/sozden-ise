import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

type Native = {
  supported(): boolean;
  start(sinceMs: number, title: string, sub: string, warnMs: number, wearing: boolean): Promise<void>;
  end(): Promise<void>;
};
const M = Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('SmiloLive') : null;

/** Kilit ekranı ve Dynamic Island canlı sayacı (iOS 16.2+) */
export const liveSupported = () => { try { return !!M && M.supported(); } catch { return false; } };
export async function liveStart(sinceMs: number, title: string, sub: string, warnMs: number, wearing: boolean) {
  try { await M?.start(sinceMs, title, sub, warnMs, wearing); } catch {}
}
export async function liveEnd() { try { await M?.end(); } catch {} }
