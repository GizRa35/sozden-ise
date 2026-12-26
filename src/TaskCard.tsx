import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fmtDue, L } from './i18n';
import { Icon } from './icons';
import { patchTask, penOf, useStore, type Task } from './store';
import { C, F } from './theme';
import { cheer, Mark, tap } from './ui';

export function TaskCard({ t, onEdit, showWho = true }: { t: Task; onEdit: (t: Task) => void; showWho?: boolean }) {
  const people = useStore((s) => s.people);
  const name = t.who === 'me' ? L('Ben', 'Me', 'Ich', 'Yo', 'Moi') : (people.find((p) => p.id === t.who)?.name ?? L('Kim yapacak?', 'Who?', 'Wer?', '¿Quién?', 'Qui ?'));
  const late = !!t.due && !t.done && (t.hasTime ? t.due : new Date(t.due).setHours(23, 59)) < Date.now();
  return (
    <View style={st.card}>
      <Pressable onPress={() => { if (t.done) tap(); else cheer(); patchTask(t.id, { done: !t.done }); }} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: t.done }} accessibilityLabel={t.title} style={[st.box, t.done && { backgroundColor: C.ink }]}>
        {t.done ? <Icon name="check" size={18} color="#fff" stroke={3} /> : null}
      </Pressable>
      <Pressable onPress={() => { tap(); onEdit(t); }} accessibilityRole="button" accessibilityHint={L('Düzenler', 'Edits', 'Bearbeiten', 'Editar', 'Modifier')} style={{ flex: 1, gap: 7 }}>
        <Text style={[st.title, t.done && { textDecorationLine: 'line-through', color: C.ink2 }]} maxFontSizeMultiplier={1.5}>{t.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 6, paddingLeft: 3 }}>
          {showWho ? <Mark pen={penOf(t.who, people)}>{name}</Mark> : null}
          {t.due ? <Text style={[st.due, late && { color: C.red }]} maxFontSizeMultiplier={1.4}>{fmtDue(t.due, t.hasTime)}</Text> : null}
          {t.added ? <Icon name={t.added === 'calendar' ? 'cal' : 'bell'} size={16} color={C.ink2} /> : null}
        </View>
      </Pressable>
    </View>
  );
}
const st = StyleSheet.create({
  card: { flexDirection: 'row', gap: 13, backgroundColor: C.card, borderRadius: 16, padding: 15 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bold, fontSize: 17.5, lineHeight: 24, color: C.ink },
  due: { fontFamily: F.body, fontSize: 14.5, color: C.ink2 },
});
