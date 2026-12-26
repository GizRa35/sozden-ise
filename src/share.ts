import { Platform, Share } from 'react-native';

import { L, locale } from './i18n';
import { getState, type Task } from './store';

const line = (t: Task) => `• ${t.title}${t.due ? ` (${absolute(t)})` : ''}`;
// Mesaj başka gün okunabilir: "yarın" yerine tarihin kendisi yazılır
const absolute = (t: Task) => new Date(t.due!).toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', ...(t.hasTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
export function messageFor(name: string, tasks: Task[]) {
  const hi = L(`Merhaba ${name}, toplantıdan sana düşenler:`, `Hi ${name}, here’s what you took on in the meeting:`, `Hallo ${name}, das sind deine Aufgaben aus der Besprechung:`, `Hola ${name}, estas son tus tareas de la reunión:`, `Bonjour ${name}, voici tes tâches de la réunion :`);
  return `${hi}\n\n${tasks.map(line).join('\n')}`;
}
export function summary(title: string, tasks: Task[]) {
  const { people } = getState();
  const groups = new Map<string, Task[]>();
  for (const t of tasks) { const k = t.who === 'me' ? L('Ben', 'Me', 'Ich', 'Yo', 'Moi') : (people.find((p) => p.id === t.who)?.name ?? L('Sahibi belli değil', 'Unassigned', 'Nicht zugewiesen', 'Sin asignar', 'Non attribué')); groups.set(k, [...(groups.get(k) ?? []), t]); }
  return `${title}\n\n${[...groups].map(([k, v]) => `${k}\n${v.map(line).join('\n')}`).join('\n\n')}`;
}
export const send = (message: string) => (Platform.OS === 'web' ? Promise.resolve() : Share.share({ message }).then(() => {}, () => {}));
