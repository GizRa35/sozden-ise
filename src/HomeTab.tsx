import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FREE_PER_MONTH } from './config';
import { addFile } from './addFile';
import { enableMeetings } from './calendar';
import { clock, fmtDay, L } from './i18n';
import { Icon } from './icons';
import { usePurchased } from './premium';
import { sampleRec } from './sample';
import { leftOf, penOf, setState, getState, uid, useStore, type Rec } from './store';
import { C, F } from './theme';
import { Btn, Card, Page, T, tap } from './ui';

export async function meetingsOn() {
  const ok = await enableMeetings().catch(() => false);
  if (!ok) Alert.alert(L('İzin gerekiyor', 'Permission needed', 'Berechtigung nötig', 'Se necesita permiso', 'Autorisation requise'), L('Ayarlardan takvim ve bildirim iznini aç.', 'Turn on calendar and notification access in Settings.', 'Erlaube Kalender und Mitteilungen in den Einstellungen.', 'Activa el calendario y los avisos en Ajustes.', 'Autorise le calendrier et les notifications dans Réglages.'), [{ text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler') }, { text: L('Ayarlar', 'Settings', 'Einstellungen', 'Ajustes', 'Réglages'), onPress: () => Linking.openSettings() }]);
}
export function HomeTab({ onRecord, onOpen, onPro }: { onRecord: () => void; onOpen: (id: string) => void; onPro: () => void }) {
  const recs = useStore((s) => s.recs);
  const tasks = useStore((s) => s.tasks);
  const people = useStore((s) => s.people);
  const left = useStore(leftOf);
  const pro = usePurchased();
  const ask = useStore((s) => !s.meet && !s.meetAsked);
  const [text, setText] = useState<string | null>(null);
  const make = (p: Partial<Rec>) => {
    const r: Rec = { id: uid(), title: '', createdAt: Date.now(), duration: 0, file: null, lang: getState().speech, status: 'waiting', text: '', marks: [], smart: false, ...p };
    setState((s) => ({ recs: [r, ...s.recs] }));
    onOpen(r.id);
  };
  const pickFile = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['audio/*', 'video/mp4', 'video/quicktime'], copyToCacheDirectory: true });
      if (!r.canceled && r.assets[0]) onOpen(await addFile(r.assets[0].uri, r.assets[0].name));
    } catch {
      Alert.alert(L('Bu dosyadan ses alınamadı', 'No audio could be read from this file', 'Aus dieser Datei konnte kein Ton gelesen werden', 'No se pudo leer el audio de este archivo', 'Impossible de lire l’audio de ce fichier'));
    }
  };
  return (
    <View style={{ gap: 26 }}>
      <Pressable onPress={() => { tap(); onRecord(); }} accessibilityRole="button" style={({ pressed }) => [st.hero, pressed && { opacity: 0.9 }]}>
        <Text style={st.heroTxt} maxFontSizeMultiplier={1.3}>{L('Sen konuş, görevler yazılsın', 'You talk, the tasks get written', 'Du redest, die Aufgaben schreiben sich', 'Tú habla, las tareas se escriben', 'Tu parles, les tâches s’écrivent')}</Text>
        <View style={st.heroBtn}><Icon name="mic" size={24} color={C.ink} /><Text style={st.heroBtnTxt} maxFontSizeMultiplier={1.3}>{L('Kaydı başlat', 'Start recording', 'Aufnahme starten', 'Empezar a grabar', 'Enregistrer')}</Text></View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: -12 }}>
        <Btn kind="light" icon="file" label={L('Ses dosyası', 'Audio file', 'Audiodatei', 'Archivo de audio', 'Fichier audio')} onPress={pickFile} style={{ flex: 1 }} />
        <Btn kind="light" icon="text" label={L('Metinden', 'From text', 'Aus Text', 'Desde texto', 'Un texte')} onPress={async () => setText(await Clipboard.getStringAsync().catch(() => ''))} style={{ flex: 1 }} />
      </View>
      {!pro ? (
        <Pressable onPress={() => { tap(); onPro(); }} accessibilityRole="button" style={{ marginTop: -10 }}>
          <T kind="small" style={{ textAlign: 'center' }}>{left > 0 ? L(`Bu ay ${left} ücretsiz analiz hakkın var.`, `You have ${left} free analyses this month.`, `Diesen Monat hast du ${left} kostenlose Analysen.`, `Te quedan ${left} análisis gratis este mes.`, `Il te reste ${left} analyses gratuites ce mois-ci.`) : L(`Bu ayki ${FREE_PER_MONTH} ücretsiz analiz bitti.`, `Your ${FREE_PER_MONTH} free analyses this month are used.`, `Deine ${FREE_PER_MONTH} kostenlosen Analysen sind verbraucht.`, `Ya usaste los ${FREE_PER_MONTH} análisis gratis del mes.`, `Tes ${FREE_PER_MONTH} analyses gratuites du mois sont utilisées.`)}{' '}<Text style={{ fontFamily: F.bold, color: C.ink, textDecorationLine: 'underline' }}>{L('Sınırsız yap', 'Go unlimited', 'Unbegrenzt', 'Sin límite', 'Illimité')}</Text></T>
        </Pressable>
      ) : null}
      {ask ? (
        <Card style={{ gap: 12 }}>
          <T kind="bold">{L('Toplantı başlarken hatırlatayım mı?', 'Remind you when a meeting starts?', 'Erinnern, wenn eine Besprechung beginnt?', '¿Te aviso cuando empiece una reunión?', 'Te prévenir quand une réunion commence ?')}</T>
          <T kind="small">{L('Takvimindeki toplantı saatinde bildirim gelir, dokununca kayıt başlar. Zoom, Teams ve Meet toplantılarını tanır.', 'You get a notification at the meeting time, and one tap starts recording. It recognises Zoom, Teams and Meet meetings.', 'Zur Besprechungszeit kommt eine Mitteilung, ein Tipp startet die Aufnahme. Erkennt Zoom, Teams und Meet.', 'Recibes un aviso a la hora de la reunión y con un toque empiezas a grabar. Reconoce Zoom, Teams y Meet.', 'Une notification arrive à l’heure de la réunion, un geste lance l’enregistrement. Reconnaît Zoom, Teams et Meet.')}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn label={L('Hatırlat', 'Remind me', 'Erinnern', 'Avísame', 'Me prévenir')} style={{ flex: 1 }} onPress={() => meetingsOn()} />
            <Btn kind="light" label={L('Gerek yok', 'No thanks', 'Nein danke', 'No, gracias', 'Non merci')} style={{ flex: 1, backgroundColor: C.paper }} onPress={() => setState({ meetAsked: true })} />
          </View>
        </Card>
      ) : null}
      <View style={{ gap: 10 }}>
        <T kind="h">{L('Kayıtlar', 'Recordings', 'Aufnahmen', 'Grabaciones', 'Enregistrements')}</T>
        {!recs.length ? (
          <View style={{ gap: 14 }}>
            <T>{L('Henüz kayıt yok. Nasıl çalıştığını görmek için hazır bir toplantıyı aç.', 'Nothing here yet. Open a sample meeting to see how it works.', 'Noch nichts da. Öffne ein Beispiel, um zu sehen, wie es geht.', 'Aún no hay nada. Abre una reunión de ejemplo.', 'Rien pour l’instant. Ouvre une réunion d’exemple.')}</T>
            <Btn label={L('Örnek toplantıyı aç', 'Open the sample meeting', 'Beispiel öffnen', 'Abrir el ejemplo', 'Ouvrir l’exemple')} onPress={() => onOpen(sampleRec().id)} />
          </View>
        ) : recs.map((r) => {
          const ts = tasks.filter((t) => t.recId === r.id);
          const open = ts.filter((t) => !t.done).length;
          return (
            <Pressable key={r.id} onPress={() => { tap(); onOpen(r.id); }} accessibilityRole="button" style={({ pressed }) => [st.rec, pressed && { opacity: 0.6 }]}>
              <View style={{ flex: 1, gap: 4 }}>
                <T kind="bold" numberOfLines={2}>{r.title}</T>
                <T kind="small">{fmtDay(r.createdAt)}{r.duration ? `, ${clock(r.duration)}` : ''}{'  '}{r.status === 'done' ? (open ? L(`${open} açık görev`, `${open} open`, `${open} offen`, `${open} pendientes`, `${open} en cours`) : ts.length ? L('Hepsi bitti', 'All done', 'Alles erledigt', 'Todo hecho', 'Tout est fait') : L('Görev yok', 'No tasks', 'Keine Aufgaben', 'Sin tareas', 'Aucune tâche')) : r.status === 'error' ? L('Tamamlanmadı', 'Not finished', 'Nicht fertig', 'Sin terminar', 'Inachevé') : L('Analiz bekliyor', 'Waiting', 'Wartet', 'En espera', 'En attente')}</T>
              </View>
              {/* Görev başına, sahibinin renginde bir kalem izi */}
              <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }}>{ts.slice(0, 8).map((t, i) => <View key={t.id} style={{ width: 7, height: 14 + ((i * 7) % 16), borderRadius: 2, backgroundColor: penOf(t.who, people), opacity: t.done ? 0.35 : 1 }} />)}</View>
            </Pressable>
          );
        })}
      </View>
      <Page visible={text !== null} onClose={() => setText(null)} title={L('Metinden görev çıkar', 'Tasks from text', 'Aufgaben aus Text', 'Tareas desde texto', 'Tâches depuis un texte')} footer={<Btn kind="pen" disabled={(text ?? '').trim().length < 8} label={L('Görevleri çıkar', 'Find the tasks', 'Aufgaben finden', 'Sacar las tareas', 'Trouver les tâches')} onPress={() => { const v = text!.trim(); setText(null); setTimeout(() => make({ title: v.split(/[\n.!?]/)[0].slice(0, 42), text: v }), 450); }} />}>
        <TextInput value={text ?? ''} onChangeText={setText} multiline autoFocus placeholder={L('Toplantı notunu ya da mesajı buraya yaz', 'Type or paste meeting notes here', 'Notizen hier eingeben', 'Escribe o pega las notas aquí', 'Écris ou colle tes notes ici')} placeholderTextColor={C.ink2} style={{ minHeight: 280, backgroundColor: C.card, borderRadius: 16, padding: 16, fontFamily: F.read, fontSize: 18, lineHeight: 27, color: C.ink, textAlignVertical: 'top' }} />
      </Page>
    </View>
  );
}
const st = StyleSheet.create({
  hero: { backgroundColor: C.ink, borderRadius: 22, padding: 22, gap: 30 },
  heroTxt: { fontFamily: F.black, fontSize: 33, lineHeight: 38, letterSpacing: -0.8, color: '#fff' },
  heroBtn: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.yellow, borderRadius: 14, minHeight: 60 },
  heroBtnTxt: { fontFamily: F.black, fontSize: 19, color: C.ink },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 16, padding: 16 },
});
