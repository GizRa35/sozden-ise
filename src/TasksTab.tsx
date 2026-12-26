import { useState } from 'react';
import { View } from 'react-native';

import { L } from './i18n';
import { penOf, useStore, type Task } from './store';
import { TaskCard } from './TaskCard';
import { newTask, TaskEdit } from './TaskEdit';
import { Btn, Chip, Mark, T } from './ui';

export function TasksTab() {
  const tasks = useStore((s) => s.tasks);
  const people = useStore((s) => s.people);
  const [by, setBy] = useState<'date' | 'who' | 'done'>('date');
  const [edit, setEdit] = useState<Task | null>(null);
  const open = tasks.filter((t) => !t.done).sort((a, b) => (a.due ?? 9e15) - (b.due ?? 9e15));
  const day = (n: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); };
  const groups: { k: string; pen?: string; list: Task[] }[] = by === 'done'
    ? [{ k: '', list: tasks.filter((t) => t.done) }]
    : by === 'date' ? [
      { k: L('Gecikti', 'Late', 'Überfällig', 'Atrasadas', 'En retard'), list: open.filter((t) => t.due && t.due < day(0)) },
      { k: L('Bugün', 'Today', 'Heute', 'Hoy', 'Aujourd’hui'), list: open.filter((t) => t.due && t.due >= day(0) && t.due < day(1)) },
      { k: L('Önümüzdeki 7 gün', 'Next 7 days', 'Nächste 7 Tage', 'Próximos 7 días', '7 prochains jours'), list: open.filter((t) => t.due && t.due >= day(1) && t.due < day(8)) },
      { k: L('Daha sonra', 'Later', 'Später', 'Más adelante', 'Plus tard'), list: open.filter((t) => t.due && t.due >= day(8)) },
      { k: L('Tarihi yok', 'No date', 'Ohne Datum', 'Sin fecha', 'Sans date'), list: open.filter((t) => !t.due) },
    ] : [
      { k: L('Ben', 'Me', 'Ich', 'Yo', 'Moi'), pen: penOf('me', people), list: open.filter((t) => t.who === 'me') },
      ...people.map((p) => ({ k: p.name, pen: p.pen, list: open.filter((t) => t.who === p.id) })),
      { k: L('Sahibi belli değil', 'Unassigned', 'Nicht zugewiesen', 'Sin asignar', 'Non attribué'), pen: penOf(null, people), list: open.filter((t) => !t.who) },
    ];
  const shown = groups.filter((g) => g.list.length);
  return (
    <View style={{ gap: 22 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip on={by === 'date'} label={L('Tarihe göre', 'By date', 'Nach Datum', 'Por fecha', 'Par date')} onPress={() => setBy('date')} />
        <Chip on={by === 'who'} label={L('Kişiye göre', 'By person', 'Nach Person', 'Por persona', 'Par personne')} onPress={() => setBy('who')} />
        <Chip on={by === 'done'} label={L('Bitenler', 'Done', 'Erledigt', 'Hechas', 'Terminées')} onPress={() => setBy('done')} />
      </View>
      {!shown.length ? <T>{by === 'done' ? L('Biten görevler burada birikir.', 'Finished tasks collect here.', 'Erledigtes sammelt sich hier.', 'Aquí se guardan las tareas hechas.', 'Les tâches terminées arrivent ici.') : L('Açık görev yok. Bir kayıt yapınca konuşulan işler burada listelenir.', 'No open tasks. Record a meeting and they show up here.', 'Keine offenen Aufgaben. Nimm ein Gespräch auf.', 'No hay tareas pendientes. Graba una reunión y aparecerán aquí.', 'Aucune tâche en cours. Enregistre une réunion.')}</T> : null}
      {shown.map((g) => (
        <View key={g.k} style={{ gap: 10 }}>
          {g.k ? g.pen ? <View style={{ paddingLeft: 3 }}><Mark pen={g.pen} style={{ fontSize: 19 }}>{g.k}</Mark></View> : <T kind="h">{g.k}</T> : null}
          {g.list.map((t) => <TaskCard key={t.id} t={t} onEdit={setEdit} showWho={by !== 'who'} />)}
        </View>
      ))}
      <Btn kind="light" icon="plus" label={L('Görev ekle', 'Add a task', 'Aufgabe hinzufügen', 'Añadir tarea', 'Ajouter une tâche')} onPress={() => setEdit(newTask(''))} />
      <TaskEdit task={edit} onClose={() => setEdit(null)} />
    </View>
  );
}
