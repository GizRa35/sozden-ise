import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, Text, TextInput, View } from 'react-native';

import { analyze, cancelAnalyze, useProgress } from './analyze';
import { addToPhone } from './calendar';
import { audioUri, dropAudio } from './files';
import { clock, fmtDay, L } from './i18n';
import { maybeAskReview } from './review';
import { messageFor, send, summary } from './share';
import { patchRec, penOf, setState, useStore, type Rec, type Task } from './store';
import { newTask, TaskEdit } from './TaskEdit';
import { TaskCard } from './TaskCard';
import { C, F } from './theme';
import { Btn, Chip, Page, RoundBtn, T, tap } from './ui';

export function Detail({ id, onClose, onLimit }: { id: string | null; onClose: () => void; onLimit: () => void }) {
  const rec = useStore((s) => s.recs.find((r) => r.id === id));
  return rec ? <Inner key={rec.id} rec={rec} onClose={onClose} onLimit={onLimit} /> : null;
}
export function removeRec(rec: Rec, after?: () => void) {
  Alert.alert(L('Kayıt silinsin mi?', 'Delete this recording?', 'Aufnahme löschen?', '¿Eliminar la grabación?', 'Supprimer cet enregistrement ?'), L('Ses, metin ve görevleri telefondan silinir. Takvime eklenenler kalır.', 'The audio, text and tasks are removed from your phone. Calendar entries stay.', 'Audio, Text und Aufgaben werden gelöscht. Kalendereinträge bleiben.', 'Se borran el audio, el texto y las tareas. Lo añadido al calendario se queda.', 'L’audio, le texte et les tâches sont supprimés. Les événements du calendrier restent.'), [
    { text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler'), style: 'cancel' },
    { text: L('Sil', 'Delete', 'Löschen', 'Eliminar', 'Supprimer'), style: 'destructive', onPress: () => { dropAudio(rec.file); setState((s) => ({ recs: s.recs.filter((r) => r.id !== rec.id), tasks: s.tasks.filter((t) => t.recId !== rec.id) })); after?.(); } },
  ]);
}
const ERR = (e?: string) => ({
  dil: L('Bu konuşma dili telefonda hazır değil. iPhone Ayarlar > Genel > Klavye bölümünden Dikte’yi açıp bu dili ekle ya da metni kendin yapıştır.', 'This spoken language isn’t ready on your phone. Turn on Dictation and add the language in Settings > General > Keyboard, or paste the text yourself.', 'Diese Sprache ist auf dem iPhone nicht bereit. Aktiviere Diktieren unter Einstellungen > Allgemein > Tastatur oder füge den Text ein.', 'Este idioma no está listo en el teléfono. Activa Dictado en Ajustes > General > Teclado o pega el texto.', 'Cette langue n’est pas prête sur l’iPhone. Active la dictée dans Réglages > Général > Clavier ou colle le texte.'),
  izin: L('Konuşma tanıma izni kapalı. Ayarlardan açabilirsin.', 'Speech recognition is turned off. You can turn it on in Settings.', 'Spracherkennung ist aus. Du kannst sie in den Einstellungen einschalten.', 'El reconocimiento de voz está desactivado. Actívalo en Ajustes.', 'La reconnaissance vocale est désactivée. Active-la dans Réglages.'),
  bos: L('Kayıtta anlaşılır bir konuşma bulunamadı. Konuşma dili ayarını kontrol et.', 'No clear speech was found. Check the spoken language setting.', 'Keine klare Sprache gefunden. Prüfe die Spracheinstellung.', 'No se encontró voz clara. Revisa el idioma hablado.', 'Aucune parole claire. Vérifie la langue parlée.'),
  dosya: L('Bu kaydın ses dosyası telefonda bulunamadı. Kaydı silip yeniden kaydetmen gerekiyor.', 'The audio file of this recording is missing. Please delete it and record again.', 'Die Audiodatei dieser Aufnahme fehlt. Bitte lösche sie und nimm neu auf.', 'Falta el archivo de audio. Bórrala y graba de nuevo.', 'Le fichier audio est introuvable. Supprime-le et enregistre à nouveau.'),
  iptal: L('Analizi durdurdun. Kayıt duruyor.', 'You stopped the analysis. The recording is safe.', 'Analyse gestoppt. Die Aufnahme ist noch da.', 'Detuviste el análisis. La grabación sigue aquí.', 'Analyse arrêtée. L’enregistrement est conservé.'),
}[e ?? ''] ?? L('Analiz tamamlanamadı. Kayıt duruyor, yeniden deneyebilirsin.', 'The analysis didn’t finish. The recording is safe, you can try again.', 'Die Analyse wurde nicht fertig. Versuche es noch einmal.', 'El análisis no terminó. Puedes intentarlo de nuevo.', 'L’analyse n’a pas abouti. Tu peux réessayer.'));

function Inner({ rec, onClose, onLimit }: { rec: Rec; onClose: () => void; onLimit: () => void }) {
  const all = useStore((s) => s.tasks);
  const people = useStore((s) => s.people);
  const target = useStore((s) => s.target);
  const prog = useProgress();
  const tasks = useMemo(() => all.filter((t) => t.recId === rec.id).sort((a, b) => a.pos - b.pos), [all, rec.id]);
  const [tab, setTab] = useState<'tasks' | 'text'>('tasks');
  const [edit, setEdit] = useState<Task | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(rec.title);
  const [paste, setPaste] = useState('');
  const mine = prog?.id === rec.id;
  const run = async () => { const r = await analyze(rec.id); if (r === 'limit') onLimit(); else if (r === 'ok') maybeAskReview(rec.id); };
  useEffect(() => { if (rec.status === 'waiting' && (rec.file || rec.text)) run(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pending = tasks.filter((t) => !t.added && !t.done && (target === 'reminders' || t.due));
  const noDate = tasks.filter((t) => !t.due && !t.done).length;
  const add = async () => {
    setBusy(true);
    try {
      const n = await addToPhone(pending);
      if (n === -1) Alert.alert(L('İzin gerekiyor', 'Permission needed', 'Berechtigung nötig', 'Se necesita permiso', 'Autorisation requise'), L('Ayarlardan takvim iznini aç.', 'Turn on calendar access in Settings.', 'Erlaube den Kalenderzugriff in den Einstellungen.', 'Activa el acceso al calendario en Ajustes.', 'Autorise l’accès au calendrier dans Réglages.'), [{ text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler') }, { text: L('Ayarlar', 'Settings', 'Einstellungen', 'Ajustes', 'Réglages'), onPress: () => Linking.openSettings() }]);
    } catch {
      Alert.alert(L('Eklenemedi', 'Couldn’t add', 'Nicht hinzugefügt', 'No se pudo añadir', 'Ajout impossible'), L('Biraz sonra yeniden dene.', 'Please try again in a moment.', 'Bitte versuche es gleich noch einmal.', 'Inténtalo de nuevo en un momento.', 'Réessaie dans un instant.'));
    }
    setBusy(false);
  };
  const share = () => {
    const owners = people.filter((p) => tasks.some((t) => t.who === p.id && !t.done));
    if (!owners.length) return void send(summary(rec.title, tasks));
    Alert.alert(L('Kime gönderilsin?', 'Send to whom?', 'An wen senden?', '¿A quién enviar?', 'Envoyer à qui ?'), undefined, [
      ...owners.slice(0, 6).map((p) => ({ text: p.name, onPress: () => { send(messageFor(p.name, tasks.filter((t) => t.who === p.id && !t.done))); } })),
      { text: L('Bütün liste', 'The whole list', 'Ganze Liste', 'La lista completa', 'Toute la liste'), onPress: () => { send(summary(rec.title, tasks)); } },
      { text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler'), style: 'cancel' as const },
    ]);
  };
  const done = rec.status === 'done' && !mine;
  return (
    <Page visible onClose={onClose} title={fmtDay(rec.createdAt)} right={<RoundBtn icon="trash" label={L('Kaydı sil', 'Delete recording', 'Aufnahme löschen', 'Eliminar grabación', 'Supprimer')} size={42} onPress={() => removeRec(rec, onClose)} />}
      footer={done && tasks.length ? (
        <>
          {pending.length ? <Btn kind="pen" icon={target === 'calendar' ? 'cal' : 'bell'} busy={busy} onPress={add} label={target === 'calendar' ? L(`${pending.length} görevi takvime ekle`, `Add ${pending.length} to Calendar`, `${pending.length} in den Kalender`, `Añadir ${pending.length} al calendario`, `Ajouter ${pending.length} au calendrier`) : L(`${pending.length} görevi Anımsatıcılar’a ekle`, `Add ${pending.length} to Reminders`, `${pending.length} zu Erinnerungen`, `Añadir ${pending.length} a Recordatorios`, `Ajouter ${pending.length} aux Rappels`)} /> : null}
          <Btn kind={pending.length ? 'light' : 'ink'} icon="send" label={L('Kişilere gönder', 'Send to people', 'An Personen senden', 'Enviar a las personas', 'Envoyer aux personnes')} onPress={share} />
        </>
      ) : null}>
      <View style={{ gap: 18 }}>
        <TextInput value={title} onChangeText={setTitle} onEndEditing={() => patchRec(rec.id, { title: title.trim() || rec.title })} accessibilityLabel={L('Kayıt adı', 'Recording name', 'Name der Aufnahme', 'Nombre', 'Nom')} style={{ fontFamily: F.black, fontSize: 27, letterSpacing: -0.5, color: C.ink, paddingVertical: 4 }} />
        {rec.file ? <Player file={rec.file} duration={rec.duration} /> : null}
        {mine ? <Working stage={prog.stage} p={prog.p} /> : null}
        {!mine && rec.status === 'error' ? (
          <View style={{ gap: 14 }}>
            <T>{ERR(rec.error)}</T>
            {rec.error === 'genel' && rec.why ? <T kind="small">{rec.why}</T> : null}
            <Btn label={L('Yeniden dene', 'Try again', 'Erneut versuchen', 'Reintentar', 'Réessayer')} onPress={run} />
            <TextInput value={paste} onChangeText={setPaste} multiline placeholder={L('Ya da konuşmanın metnini buraya yapıştır', 'Or paste the text here', 'Oder Text hier einfügen', 'O pega el texto aquí', 'Ou colle le texte ici')} placeholderTextColor={C.ink2} style={{ minHeight: 110, backgroundColor: C.card, borderRadius: 14, padding: 14, fontFamily: F.body, fontSize: 16, color: C.ink, textAlignVertical: 'top' }} />
            {paste.trim() ? <Btn kind="pen" label={L('Bu metinden görev çıkar', 'Find tasks in this text', 'Aufgaben in diesem Text finden', 'Sacar tareas de este texto', 'Trouver les tâches')} onPress={() => { patchRec(rec.id, { text: paste.trim(), marks: [] }); run(); }} /> : null}
          </View>
        ) : null}
        {!mine && rec.status === 'waiting' ? <View style={{ gap: 14 }}><T>{L('Kayıt hazır, henüz analiz edilmedi.', 'The recording is ready but not analysed yet.', 'Die Aufnahme ist noch nicht analysiert.', 'La grabación aún no se ha analizado.', 'L’enregistrement n’est pas encore analysé.')}</T><Btn kind="pen" icon="wave" label={L('Görevleri çıkar', 'Find the tasks', 'Aufgaben finden', 'Sacar las tareas', 'Trouver les tâches')} onPress={run} /></View> : null}
        {done ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip on={tab === 'tasks'} label={L(`Görevler ${tasks.length}`, `Tasks ${tasks.length}`, `Aufgaben ${tasks.length}`, `Tareas ${tasks.length}`, `Tâches ${tasks.length}`)} onPress={() => setTab('tasks')} />
              <Chip on={tab === 'text'} label={L('Konuşma metni', 'Transcript', 'Transkript', 'Transcripción', 'Transcription')} onPress={() => setTab('text')} />
            </View>
            {tab === 'tasks' ? (
              <View style={{ gap: 10 }}>
                {!tasks.length ? <T>{L('Bu konuşmada görev bulunamadı. “Ayşe cumaya kadar raporu göndersin” gibi net söylenen işler listelenir.', 'No tasks were found. Things said clearly, like “Sarah needs to send the report by Friday”, get listed.', 'Keine Aufgaben gefunden. Klar Gesagtes wie „Anna muss bis Freitag den Bericht schicken“ wird erkannt.', 'No se encontraron tareas. Se detectan frases claras como “Laura tiene que enviar el informe para el viernes”.', 'Aucune tâche trouvée. Les phrases claires comme « Camille doit envoyer le rapport d’ici vendredi » sont repérées.')}</T> : null}
                {tasks.map((t) => <TaskCard key={t.id} t={t} onEdit={setEdit} />)}
                <Btn kind="light" icon="plus" label={L('Görev ekle', 'Add a task', 'Aufgabe hinzufügen', 'Añadir tarea', 'Ajouter une tâche')} onPress={() => setEdit(newTask(rec.id))} />
                {noDate && target === 'calendar' ? <T kind="small">{L(`${noDate} görevin tarihi yok. Takvime eklemek için dokunup tarih seç.`, `${noDate} without a date. Tap one to pick a day for the calendar.`, `${noDate} ohne Datum. Tippe darauf, um einen Tag zu wählen.`, `${noDate} sin fecha. Toca una para elegir el día.`, `${noDate} sans date. Touche pour choisir un jour.`)}</T> : null}
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <Transcript text={rec.text} tasks={tasks} onPick={setEdit} />
                <Btn kind="light" icon="wave" label={L('Görevleri yeniden çıkar', 'Find the tasks again', 'Aufgaben neu finden', 'Volver a sacar las tareas', 'Retrouver les tâches')} onPress={() => Alert.alert(L('Görevler yeniden çıkarılsın mı?', 'Find the tasks again?', 'Aufgaben neu finden?', '¿Volver a sacar las tareas?', 'Retrouver les tâches ?'), L('Bu kayıttaki görevler ve yaptığın değişiklikler yenilenir. Hakkından düşmez.', 'Tasks in this recording and your edits are replaced. It doesn’t use a free analysis.', 'Aufgaben und Änderungen werden ersetzt. Kostet keine Analyse.', 'Se sustituyen las tareas y tus cambios. No gasta un análisis.', 'Les tâches et tes modifications sont remplacées. Cela n’utilise pas d’analyse.'), [{ text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler'), style: 'cancel' }, { text: L('Yeniden çıkar', 'Find again', 'Neu finden', 'Volver a sacar', 'Retrouver'), onPress: () => { setTab('tasks'); run(); } }])} />
              </View>
            )}
          </>
        ) : null}
      </View>
      <TaskEdit task={edit} onClose={() => setEdit(null)} />
    </Page>
  );
}

function Transcript({ text, tasks, onPick }: { text: string; tasks: Task[]; onPick: (t: Task) => void }) {
  const people = useStore((s) => s.people);
  const parts: { s: string; t?: Task }[] = [];
  let i = 0;
  for (const t of tasks) {
    if (!t.quote || t.pos < i || text.slice(t.pos, t.pos + t.quote.length) !== t.quote) continue;
    if (t.pos > i) parts.push({ s: text.slice(i, t.pos) });
    parts.push({ s: t.quote, t });
    i = t.pos + t.quote.length;
  }
  parts.push({ s: text.slice(i) });
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 18 }}>
      <Text style={{ fontFamily: F.read, fontSize: 19, lineHeight: 31, color: C.ink }} selectable maxFontSizeMultiplier={1.6}>
        {parts.map((p, k) => p.t ? <Text key={k} onPress={() => { tap(); onPick(p.t!); }} style={{ backgroundColor: penOf(p.t.who, people) }}>{p.s}</Text> : p.s)}
      </Text>
    </View>
  );
}
function Working({ stage, p }: { stage: 'model' | 'text' | 'tasks'; p: number }) {
  const label = stage === 'model' ? L('Dil dosyası indiriliyor (yalnızca ilk seferde)', 'Downloading the language file (first time only)', 'Sprachdatei wird geladen (nur beim ersten Mal)', 'Descargando el idioma (solo la primera vez)', 'Téléchargement de la langue (première fois)') : stage === 'text' ? L('Konuşma yazıya dökülüyor', 'Writing down the conversation', 'Gespräch wird aufgeschrieben', 'Pasando la conversación a texto', 'Transcription de la conversation') : L('Görevler, kişiler ve tarihler bulunuyor', 'Finding tasks, people and dates', 'Aufgaben, Personen und Termine werden gesucht', 'Buscando tareas, personas y fechas', 'Recherche des tâches, personnes et dates');
  return (
    <View style={{ gap: 14 }} accessibilityLiveRegion="polite">
      <T kind="h">{label}</T>
      <View style={{ height: 16, backgroundColor: C.card, borderRadius: 4, overflow: 'hidden' }}><View style={{ height: 16, width: `${Math.max(4, p * 100)}%`, backgroundColor: C.yellow }} /></View>
      <T kind="small">{L('Hepsi telefonunda oluyor. Bitene kadar uygulamayı açık tut.', 'It all happens on your phone. Keep the app open until it’s done.', 'Alles passiert auf deinem iPhone. Lass die App offen.', 'Todo ocurre en tu teléfono. Mantén la app abierta.', 'Tout se passe sur ton iPhone. Garde l’app ouverte.')}</T>
      <Btn kind="light" label={L('Durdur', 'Stop', 'Stoppen', 'Detener', 'Arrêter')} onPress={cancelAnalyze} />
    </View>
  );
}
function Player({ file, duration }: { file: string; duration: number }) {
  const player = useAudioPlayer(audioUri(file));
  const s = useAudioPlayerStatus(player);
  const total = s.duration || duration || 1;
  const [w, setW] = useState(1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <RoundBtn icon={s.playing ? 'pause' : 'play'} fill={s.playing ? undefined : '#fff'} bg={C.ink} color="#fff" size={46} label={s.playing ? L('Duraklat', 'Pause', 'Pause', 'Pausar', 'Pause') : L('Dinle', 'Play', 'Abspielen', 'Reproducir', 'Écouter')} onPress={() => { if (s.playing) player.pause(); else { if (s.didJustFinish || s.currentTime >= total - 0.2) player.seekTo(0); player.play(); } }} />
      <Pressable onLayout={(e) => setW(e.nativeEvent.layout.width)} onPress={(e) => player.seekTo((e.nativeEvent.locationX / w) * total)} hitSlop={14} accessibilityRole="adjustable" accessibilityLabel={L('Kayıtta konum', 'Position', 'Position', 'Posición', 'Position')} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' }}>
        <View style={{ height: 8, width: `${Math.min(100, (s.currentTime / total) * 100)}%`, backgroundColor: C.ink }} />
      </Pressable>
      <T kind="small" style={{ fontVariant: ['tabular-nums'] }}>{clock(s.playing || s.currentTime > 0 ? s.currentTime : total)}</T>
    </View>
  );
}
