import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/** Ses dosyaları belge klasöründe tutulur; iPhone güncellemede klasör yolunu değiştirdiği için yalnızca ad saklanır */
const dir = () => { const d = new Directory(Paths.document, 'ses'); if (!d.exists) d.create({ intermediates: true }); return d; };
export function keepAudio(uri: string, id: string): string | null {
  if (Platform.OS === 'web') return null;
  const ext = uri.split('?')[0].match(/\.(\w{2,4})$/)?.[1] ?? 'm4a';
  const name = `${id}.${ext}`;
  new File(uri).copy(new File(dir(), name));
  try { new File(uri).delete(); } catch {}
  return name;
}
export const audioUri = (name: string) => new File(dir(), name).uri;
export function dropAudio(name: string | null) {
  if (!name || Platform.OS === 'web') return;
  try { new File(dir(), name).delete(); } catch {}
}
