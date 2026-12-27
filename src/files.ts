import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/** Ses dosyaları belge klasöründe tutulur; iPhone güncellemede klasör yolunu değiştirdiği için yalnızca ad saklanır */
const dir = () => { const d = new Directory(Paths.document, 'ses'); if (!d.exists) d.create({ intermediates: true }); return d; };
export function keepAudio(uri: string, id: string): string | null {
  if (Platform.OS === 'web') return null;
  const ext = uri.split('?')[0].match(/\.(\w{2,4})$/)?.[1] ?? 'm4a';
  const name = `${id}.${ext}`;
  // Bekletmeli sürüm şart: copy() arka planda sürerken aslı silinirse ses kaybolur
  const src = new File(uri);
  const dst = new File(dir(), name);
  try { src.moveSync(dst); } catch { src.copySync(dst); }
  if (!hasAudio(name)) throw new Error('ses dosyası taşınamadı');
  return name;
}
export function hasAudio(name: string): boolean {
  const f = new File(dir(), name);
  return f.exists && (f.size ?? 0) > 0;
}
export const audioUri = (name: string) => new File(dir(), name).uri;
export function dropAudio(name: string | null) {
  if (!name || Platform.OS === 'web') return;
  try { new File(dir(), name).delete(); } catch {}
}
