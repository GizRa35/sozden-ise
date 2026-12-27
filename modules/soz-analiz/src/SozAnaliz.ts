import { requireOptionalNativeModule, type EventSubscription } from 'expo';

export type RawSegment = { text: string; start: number; end: number };
export type RawTask = { title: string; person: string; when: string; quote: string };
export type AiState = 'ready' | 'off' | 'downloading' | 'unsupported' | 'language';
export type SpeechState = 'ready' | 'none';
type Native = {
  status(locale: string): Promise<{ speech: SpeechState; ai: AiState }>;
  transcribe(uri: string, locale: string): Promise<RawSegment[]>;
  cancel(): void;
  toAudio(uri: string): Promise<string>;
  extract(text: string, locale: string, language: string, people: string[]): Promise<RawTask[]>;
  addListener(name: 'onProgress', cb: (e: { progress: number; stage: 'model' | 'text' }) => void): EventSubscription;
};
export const native = requireOptionalNativeModule<Native>('SozAnaliz');
