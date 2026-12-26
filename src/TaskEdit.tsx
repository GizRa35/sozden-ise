import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { fmtDue, L, locale } from './i18n';
import { ensurePerson, setState, uid, useStore, type Task } from './store';
import { C, F, ME_PEN, NOBODY_PEN } from './theme';
import { Btn, Chip, Page, RoundBtn, T, tap } from './ui';

export const newTask = (recId: string): Task => ({ id: uid(), recId, title: '', who: null, due: null, hasTime: false, done: false, quote: '', pos: 0, at: 0, added: null, notifId: null });

export function TaskEdit({ task, onClose }: { task: Task | null; onClose: () => void }) {
  return task ? <Inner key={task.id} task={task} onClose={onClose} /> : null;
}
function Inner({ task, onClose }: { task: Task; onClose: () => void }) {
  const people = useStore((s) => s.people);
  const exists = useStore((s) => s.tasks.some((t) => t.id === task.id));
  const [t, setT] = useState(task);
  const [name, setName] = useState('');
  const [month, setMonth] = useState(() => { const d = new Date(task.due ?? Date.now()); return new Date(d.getFullYear(), d.getMonth(), 1); });
  useEffect(() => setT(task), [task]);
  const up = (p: Partial<Task>) => setT((x) => ({ ...x, ...p }));
  const setDay = (d: Date) => { const h = t.due && t.hasTime ? new Date(t.due) : null; up({ due: new Date(d.getFullYear(), d.getMonth(), d.getDate(), h ? h.getHours() : 9, h ? h.getMinutes() : 0).getTime() }); };
  const shift = (min: number) => { const base = t.due ?? new Date().setHours(9, 0, 0, 0); up({ due: base + (t.hasTime ? min * 60000 : 0), hasTime: true }); };
  const addName = () => { if (name.trim()) { up({ who: ensurePerson(name) }); setName(''); } };
  const save = () => {
    const who = name.trim() ? ensurePerson(name) : t.who;
    // Takvime eklenmiş görev değişirse yeniden eklenebilsin
    const changed = t.title !== task.title || t.due !== task.due || who !== task.who;
    const next = { ...t, who, title: t.title.trim(), added: changed ? null : t.added };
    setState((s) => ({ tasks: exists ? s.tasks.map((x) => (x.id === t.id ? next : x)) : [...s.tasks, next] }));
    onClose();
  };
  const pad = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(pad).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
  const sel = t.due ? new Date(t.due) : null;
  const today = new Date();
  const same = (d: Date | null, n: number) => !!d && d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth() && d.getDate() === n;
  const move = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  return (
    <Page visible onClose={onClose} title={exists ? L('Görevi düzenle', 'Edit task', 'Aufgabe bearbeiten', 'Editar tarea', 'Modifier la tâche') : L('Yeni görev', 'New task', 'Neue Aufgabe', 'Nueva tarea', 'Nouvelle tâche')}
      footer={<><Btn label={L('Kaydet', 'Save', 'Sichern', 'Guardar', 'Enregistrer')} disabled={!t.title.trim()} onPress={save} />{exists ? <Btn kind="danger" label={L('Görevi sil', 'Delete task', 'Aufgabe löschen', 'Eliminar tarea', 'Supprimer la tâche')} style={{ minHeight: 44 }} onPress={() => { setState((s) => ({ tasks: s.tasks.filter((x) => x.id !== t.id) })); onClose(); }} /> : null}</>}>
      <View style={{ gap: 26 }}>
        <TextInput value={t.title} onChangeText={(title) => up({ title })} multiline placeholder={L('Ne yapılacak?', 'What needs doing?', 'Was ist zu tun?', '¿Qué hay que hacer?', 'Que faut-il faire ?')} placeholderTextColor={C.ink2} accessibilityLabel={L('Görev', 'Task', 'Aufgabe', 'Tarea', 'Tâche')} style={st.title} />
        <View style={{ gap: 10 }}>
          <T kind="h">{L('Kim yapacak?', 'Who will do it?', 'Wer macht es?', '¿Quién lo hará?', 'Qui s’en charge ?')}</T>
          <View style={st.wrap}>
            <Chip label={L('Ben', 'Me', 'Ich', 'Yo', 'Moi')} pen={ME_PEN} on={t.who === 'me'} onPress={() => up({ who: 'me' })} />
            {people.map((p) => <Chip key={p.id} label={p.name} pen={p.pen} on={t.who === p.id} onPress={() => up({ who: p.id })} />)}
            <Chip label={L('Belli değil', 'Nobody yet', 'Noch offen', 'Sin asignar', 'Personne')} pen={NOBODY_PEN} on={!t.who} onPress={() => up({ who: null })} />
          </View>
          <TextInput value={name} onChangeText={setName} onSubmitEditing={addName} returnKeyType="done" autoCapitalize="words" placeholder={L('Yeni kişi ekle', 'Add someone new', 'Neue Person', 'Añadir persona', 'Ajouter quelqu’un')} placeholderTextColor={C.ink2} style={st.input} />
        </View>
        <View style={{ gap: 10 }}>
          <T kind="h">{L('Ne zamana?', 'By when?', 'Bis wann?', '¿Para cuándo?', 'Pour quand ?')}</T>
          <View style={st.cal}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <RoundBtn icon="left" size={44} bg="transparent" label={L('Önceki ay', 'Previous month', 'Voriger Monat', 'Mes anterior', 'Mois précédent')} onPress={() => move(-1)} />
              <T kind="bold">{month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</T>
              <RoundBtn icon="chev" size={44} bg="transparent" label={L('Sonraki ay', 'Next month', 'Nächster Monat', 'Mes siguiente', 'Mois suivant')} onPress={() => move(1)} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <Text key={'g' + n} style={st.wd}>{new Date(2024, 0, n).toLocaleDateString(locale, { weekday: 'short' }).slice(0, 3)}</Text>)}
              {cells.map((n, i) => n ? (
                <Pressable key={i} onPress={() => { tap(); setDay(new Date(month.getFullYear(), month.getMonth(), n)); }} accessibilityRole="button" accessibilityLabel={`${n} ${month.toLocaleDateString(locale, { month: 'long' })}`} accessibilityState={{ selected: same(sel, n) }} style={st.cell}>
                  <View style={[st.day, same(sel, n) && { backgroundColor: C.ink }, same(today, n) && !same(sel, n) && { backgroundColor: C.yellow }]}><Text style={[st.dayTxt, same(sel, n) && { color: '#fff' }]}>{n}</Text></View>
                </Pressable>
              ) : <View key={i} style={st.cell} />)}
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T kind="bold" style={{ flex: 1 }}>{t.due ? fmtDue(t.due, t.hasTime) : L('Tarih yok', 'No date', 'Kein Datum', 'Sin fecha', 'Pas de date')}</T>
            {t.hasTime ? <><Chip label="−30" onPress={() => shift(-30)} /><Chip label="+30" onPress={() => shift(30)} /></> : <Chip icon="bell" label={L('Saat ekle', 'Add a time', 'Uhrzeit', 'Añadir hora', 'Ajouter l’heure')} onPress={() => shift(0)} />}
          </View>
          {t.due ? <Pressable hitSlop={10} accessibilityRole="button" onPress={() => up({ due: null, hasTime: false })}><T kind="small" style={{ textDecorationLine: 'underline' }}>{L('Tarihi kaldır', 'Remove date', 'Datum entfernen', 'Quitar fecha', 'Retirer la date')}</T></Pressable> : null}
        </View>
      </View>
    </Page>
  );
}
const st = StyleSheet.create({
  title: { fontFamily: F.black, fontSize: 25, lineHeight: 32, color: C.ink, padding: 16, backgroundColor: C.card, borderRadius: 16, minHeight: 84, textAlignVertical: 'top' },
  input: { fontFamily: F.body, fontSize: 16, color: C.ink, minHeight: 50, paddingHorizontal: 16, backgroundColor: C.card, borderRadius: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cal: { backgroundColor: C.card, borderRadius: 16, padding: 10 },
  wd: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: F.body, fontSize: 13, color: C.ink2, paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  dayTxt: { fontFamily: F.bold, fontSize: 16, color: C.ink },
});
