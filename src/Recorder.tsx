import { AudioQuality, IOSOutputFormat, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState, type RecordingOptions } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform, View } from 'react-native';

import { keepAudio } from './files';
import { clock, fmtDay, fmtTime, L } from './i18n';
import { getState, setState, uid, type Rec } from './store';
import { C, F } from './theme';
import { Btn, Page, T, cheer } from './ui';

// Konuşma için yeterli, dosyası küçük: saatte yaklaşık 22 MB
const OPT: RecordingOptions = {
  directory: 'document', extension: '.m4a', sampleRate: 24000, numberOfChannels: 1, bitRate: 48000, isMeteringEnabled: true,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.HIGH },
  web: { mimeType: 'audio/webm', bitsPerSecond: 48000 },
};
const BARS = 44;

export function Recorder({ visible, name, onClose, onDone }: { visible: boolean; name?: string; onClose: () => void; onDone: (rec: Rec) => void }) {
  return visible ? <Inner name={name} onClose={onClose} onDone={onDone} /> : null;
}
function Inner({ name, onClose, onDone }: { name?: string; onClose: () => void; onDone: (rec: Rec) => void }) {
  const rec = useAudioRecorder(OPT);
  const s = useAudioRecorderState(rec, 90);
  const [phase, setPhase] = useState<'start' | 'on' | 'paused' | 'saving' | 'denied'>('start');
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.04));
  const len = useRef(0);
  const started = useRef(Date.now());
  if (s.durationMillis > 0) len.current = s.durationMillis;

  useEffect(() => {
    let dead = false;
    (async () => {
      const { granted } = await requestRecordingPermissionsAsync();
      if (dead) return;
      if (!granted) return setPhase('denied');
      try {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, allowsBackgroundRecording: true, interruptionMode: 'doNotMix' });
        await rec.prepareToRecordAsync();
        if (dead) return;
        rec.record();
        started.current = Date.now();
        setPhase('on');
        activateKeepAwakeAsync('kayit').catch(() => {});
      } catch {
        if (!dead) setPhase('denied');
      }
    })();
    return () => { dead = true; deactivateKeepAwake('kayit').catch(() => {}); };
  }, [rec]);
  useEffect(() => {
    if (phase !== 'on') return;
    // -50 dB sessiz, 0 dB en yüksek
    const v = Math.max(0.04, Math.min(1, ((s.metering ?? -50) + 50) / 45));
    setLevels((l) => [...l.slice(1), v]);
  }, [s.durationMillis, s.metering, phase]);

  const finish = useCallback(async () => {
    setPhase('saving');
    try {
      await rec.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const id = uid();
      const at = started.current;
      const r: Rec = { id, title: name || L(`Kayıt, ${fmtDay(at)} ${fmtTime(at)}`, `Recording, ${fmtDay(at)} ${fmtTime(at)}`, `Aufnahme, ${fmtDay(at)} ${fmtTime(at)}`, `Grabación, ${fmtDay(at)} ${fmtTime(at)}`, `Enregistrement, ${fmtDay(at)} ${fmtTime(at)}`), createdAt: at, duration: len.current / 1000, file: rec.uri ? keepAudio(rec.uri, id) : null, lang: getState().speech, status: 'waiting', text: '', marks: [], smart: false };
      setState((x) => ({ recs: [r, ...x.recs] }));
      cheer();
      onDone(r);
    } catch {
      Alert.alert(L('Kayıt saklanamadı', 'The recording couldn’t be saved', 'Aufnahme konnte nicht gesichert werden', 'No se pudo guardar la grabación', 'L’enregistrement n’a pas pu être conservé'), L('Telefonda boş yer olduğundan emin ol.', 'Check that your phone has free space.', 'Prüfe den freien Speicher.', 'Comprueba el espacio libre.', 'Vérifie l’espace libre.'));
      onClose();
    }
  }, [rec, name, onDone, onClose]);
  const drop = () => {
    const go = async () => { try { await rec.stop(); } catch {} setAudioModeAsync({ allowsRecording: false }).catch(() => {}); onClose(); };
    if (phase === 'denied' || len.current < 2000 || Platform.OS === 'web') return void go();
    Alert.alert(L('Kayıt silinsin mi?', 'Discard this recording?', 'Aufnahme verwerfen?', '¿Descartar la grabación?', 'Supprimer cet enregistrement ?'), undefined, [
      { text: L('Kayda dön', 'Keep recording', 'Weiter aufnehmen', 'Seguir grabando', 'Continuer'), style: 'cancel' },
      { text: L('Sil', 'Discard', 'Verwerfen', 'Descartar', 'Supprimer'), style: 'destructive', onPress: go },
    ]);
  };
  const paused = phase === 'paused';
  return (
    <Page visible onClose={drop} title={phase === 'on' ? L('Dinliyorum', 'Listening', 'Ich höre zu', 'Escuchando', 'J’écoute') : paused ? L('Duraklatıldı', 'Paused', 'Pausiert', 'En pausa', 'En pause') : ''} scroll={false}>
      {phase === 'denied' ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 16 }}>
          <T kind="big">{L('Mikrofon izni gerekiyor', 'Microphone access is needed', 'Mikrofonzugriff nötig', 'Se necesita el micrófono', 'Accès au micro requis')}</T>
          <T>{L('Ayarlardan Sözden İşe için mikrofonu aç, sonra yeniden dene.', 'Turn on the microphone for Sözden İşe in Settings, then try again.', 'Schalte das Mikrofon für Sözden İşe in den Einstellungen ein.', 'Activa el micrófono para Sözden İşe en Ajustes.', 'Active le micro pour Sözden İşe dans Réglages.')}</T>
          <Btn label={L('Ayarları aç', 'Open Settings', 'Einstellungen öffnen', 'Abrir Ajustes', 'Ouvrir Réglages')} onPress={() => Linking.openSettings()} />
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'space-between', padding: 22 }}>
          <View style={{ flex: 1, justifyContent: 'center', gap: 34 }}>
            <T style={{ fontFamily: F.black, fontSize: 76, lineHeight: 84, letterSpacing: -3, textAlign: 'center', fontVariant: ['tabular-nums'], color: paused ? C.ink2 : C.ink }}>{clock(len.current / 1000)}</T>
            <View accessible={false} style={{ height: 130, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3.5 }}>
              {levels.map((v, i) => <View key={i} style={{ width: 4, borderRadius: 2, height: 6 + v * 120, backgroundColor: paused ? C.line : i > BARS - 5 ? C.rec : C.ink }} />)}
            </View>
            <T kind="small" style={{ textAlign: 'center' }}>{L('Ekranı kilitleyebilirsin, kayıt sürer. İş verirken kişinin adını söylemek yeter.', 'You can lock the screen, recording goes on. Just say the person’s name with the task.', 'Du kannst das Display sperren, die Aufnahme läuft weiter. Nenne bei Aufgaben den Namen.', 'Puedes bloquear la pantalla, la grabación sigue. Di el nombre de la persona con cada tarea.', 'Tu peux verrouiller l’écran, l’enregistrement continue. Dis le prénom avec la tâche.')}</T>
          </View>
          <View style={{ gap: 12 }}>
            <Btn kind="pen" icon="check" label={L('Bitir ve görevleri çıkar', 'Finish and find the tasks', 'Beenden und Aufgaben finden', 'Terminar y sacar las tareas', 'Terminer et trouver les tâches')} busy={phase === 'saving'} disabled={phase === 'start'} onPress={finish} style={{ minHeight: 62 }} />
            <Btn kind="light" icon={paused ? 'mic' : 'pause'} label={paused ? L('Devam et', 'Resume', 'Fortsetzen', 'Continuar', 'Reprendre') : L('Duraklat', 'Pause', 'Pause', 'Pausar', 'Pause')} disabled={phase === 'start' || phase === 'saving'} onPress={() => { if (paused) { rec.record(); setPhase('on'); } else { rec.pause(); setPhase('paused'); } }} />
          </View>
        </View>
      )}
    </Page>
  );
}
