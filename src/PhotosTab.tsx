import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Image, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { fmtDay, L } from './i18n';
import { Icon } from './icons';
import { usePurchased } from './premium';
import { getState, setState, uid, useStore, type Photo } from './store';
import { C, F } from './theme';
import { Btn, Card, Page, T, tap } from './ui';

/** Fotoğraflar belge klasöründe; iPhone güncellemede yol değiştiği için yalnızca ad saklanır */
const dir = () => { const d = new Directory(Paths.document, 'gulus'); if (!d.exists) d.create({ intermediates: true }); return d; };
export const photoUri = (p: Photo) => (Platform.OS === 'web' || /^(https?:|data:|\/)/.test(p.file) ? p.file : new File(dir(), p.file).uri);

export async function addPhoto(from: 'camera' | 'library'): Promise<boolean> {
  try {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [3, 4], cameraType: ImagePicker.CameraType.front };
    if (from === 'camera') {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) {
        Alert.alert(L('Kamera izni gerekli', 'Camera access needed', 'Kamerazugriff nötig', 'Se necesita la cámara', 'Accès à la caméra requis', 'Acesso à câmera necessário'),
          L('Ayarlar > Smilo > Kamera’dan izin verebilirsin.', 'You can allow it in Settings > Smilo > Camera.', 'Erlaube es unter Einstellungen > Smilo > Kamera.', 'Actívalo en Ajustes > Smilo > Cámara.', 'Autorise-le dans Réglages > Smilo > Appareil photo.', 'Permita em Ajustes > Smilo > Câmera.'));
        return false;
      }
    }
    const r = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled || !r.assets?.[0]) return false;
    const id = uid();
    let file = r.assets[0].uri;
    if (Platform.OS !== 'web') {
      const name = `${id}.jpg`;
      new File(r.assets[0].uri).copySync(new File(dir(), name));
      file = name;
    }
    const s = getState();
    setState({ photos: [...s.photos, { id, file, at: Date.now(), tray: s.mode === 'aligner' ? s.tray : null }] });
    return true;
  } catch { return false; }
}
function removePhoto(p: Photo) {
  setState((s) => ({ photos: s.photos.filter((x) => x.id !== p.id) }));
  if (Platform.OS !== 'web') { try { new File(dir(), p.file).delete(); } catch {} }
}

export function PhotosTab({ onPro }: { onPro: () => void }) {
  const photos = useStore((s) => s.photos);
  const mode = useStore((s) => s.mode);
  const pro = usePurchased();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<Photo | null>(null);
  const [cmp, setCmp] = useState(false);
  const w = (Math.min(width, 620) - 36 - 20) / 3;
  const sorted = [...photos].sort((a, b) => a.at - b.at);

  return (
    <View style={{ gap: 16 }}>
      <Card>
        <T kind="h">{L('Gülüş günlüğün', 'Your smile diary', 'Dein Lächeln-Tagebuch', 'Tu diario de sonrisa', 'Ton journal de sourire', 'Seu diário do sorriso')}</T>
        <T kind="small">{L('Her plak değişiminde aynı ışıkta bir fotoğraf çek. Değişimi en iyi böyle görürsün.', 'Take a photo in the same light at every tray change. It’s the best way to see the change.', 'Mach bei jedem Wechsel ein Foto im gleichen Licht.', 'Haz una foto con la misma luz en cada cambio.', 'Prends une photo dans la même lumière à chaque changement.', 'Tire uma foto na mesma luz a cada troca.')}</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn style={{ flex: 1 }} icon="camera" label={L('Fotoğraf çek', 'Take photo', 'Foto machen', 'Hacer foto', 'Prendre', 'Tirar foto')} onPress={() => addPhoto('camera')} />
          <Btn style={{ flex: 1 }} kind="soft" icon="photo" label={L('Galeriden', 'From library', 'Mediathek', 'Galería', 'Galerie', 'Galeria')} onPress={() => addPhoto('library')} />
        </View>
      </Card>

      {sorted.length >= 2 ? (
        <Btn kind="light" icon="compare" label={`${L('İlk ve son fotoğrafı karşılaştır', 'Compare first and latest', 'Erstes und letztes vergleichen', 'Comparar primera y última', 'Comparer première et dernière', 'Comparar primeira e última')}${pro ? '' : ' · Pro'}`}
          onPress={() => (pro ? setCmp(true) : onPro())} />
      ) : null}

      {sorted.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {[...sorted].reverse().map((p) => (
            <Pressable key={p.id} onPress={() => { tap(); setOpen(p); }} accessibilityRole="imagebutton" accessibilityLabel={fmtDay(p.at)} style={{ width: w, gap: 4 }}>
              <Image source={{ uri: photoUri(p) }} style={{ width: w, height: w * 4 / 3, borderRadius: 14, backgroundColor: C.mainSoft }} />
              <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }} numberOfLines={1} maxFontSizeMultiplier={1.2}>{p.tray ? L(`Plak ${p.tray}`, `Tray ${p.tray}`, `Schiene ${p.tray}`, `Férula ${p.tray}`, `Gouttière ${p.tray}`, `Alinhador ${p.tray}`) : fmtDay(p.at)}</Text>
              {p.tray ? <Text style={{ fontFamily: F.body, fontSize: 11, color: C.ink2 }} numberOfLines={1} maxFontSizeMultiplier={1.2}>{fmtDay(p.at)}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ alignItems: 'center', padding: 30, gap: 10 }}>
          <Icon name="camera" size={40} color={C.ink2} />
          <T kind="small" center>{mode === 'aligner' ? L('Henüz fotoğraf yok. İlk fotoğrafın tedavinin “önce” hâli olsun.', 'No photos yet. Make your first one the “before”.', 'Noch keine Fotos. Dein erstes ist das „Vorher“.', 'Aún no hay fotos. La primera será el “antes”.', 'Pas encore de photo. La première sera ton « avant ».', 'Nenhuma foto ainda. A primeira será o “antes”.') : L('Henüz fotoğraf yok.', 'No photos yet.', 'Noch keine Fotos.', 'Aún no hay fotos.', 'Pas encore de photo.', 'Nenhuma foto ainda.')}</T>
        </View>
      )}

      <Page visible={!!open} onClose={() => setOpen(null)} title={open ? fmtDay(open.at) : ''}
        footer={open ? <Btn kind="ghost" icon="trash" label={L('Fotoğrafı sil', 'Delete photo', 'Foto löschen', 'Borrar foto', 'Supprimer', 'Apagar foto')} onPress={() => {
          const p = open;
          Alert.alert(L('Silinsin mi?', 'Delete this photo?', 'Foto löschen?', '¿Borrar la foto?', 'Supprimer la photo ?', 'Apagar a foto?'), '', [
            { text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler', 'Cancelar'), style: 'cancel' },
            { text: L('Sil', 'Delete', 'Löschen', 'Borrar', 'Supprimer', 'Apagar'), style: 'destructive', onPress: () => { removePhoto(p); setOpen(null); } },
          ]);
        }} /> : null}>
        {open ? <Image source={{ uri: photoUri(open) }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 20 }} resizeMode="cover" /> : null}
      </Page>

      <Page visible={cmp} onClose={() => setCmp(false)} title={L('Önce ve şimdi', 'Before and now', 'Vorher und jetzt', 'Antes y ahora', 'Avant et maintenant', 'Antes e agora')}>
        {sorted.length >= 2 ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[sorted[0], sorted[sorted.length - 1]].map((p, i) => (
              <View key={p.id} style={{ flex: 1, gap: 6 }}>
                <Image source={{ uri: photoUri(p) }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 16 }} />
                <T kind="bold" center>{i ? L('Şimdi', 'Now', 'Jetzt', 'Ahora', 'Maintenant', 'Agora') : L('Önce', 'Before', 'Vorher', 'Antes', 'Avant', 'Antes')}</T>
                <T kind="small" center>{fmtDay(p.at)}</T>
              </View>
            ))}
          </View>
        ) : null}
      </Page>
    </View>
  );
}
