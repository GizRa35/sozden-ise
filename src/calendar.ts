import * as Calendar from 'expo-calendar';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { L } from './i18n';
import { getState, patchTask, type Task } from './store';

const web = Platform.OS === 'web';
if (!web) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

export const whoName = (t: Task) => (t.who === 'me' || !t.who ? '' : (getState().people.find((p) => p.id === t.who)?.name ?? ''));
const label = (t: Task) => { const w = whoName(t); return w ? `${w}: ${t.title}` : t.title; };

/** Seçilen görevleri iPhone Takvim'e ya da Anımsatıcılar'a ekler. Dönüş: eklenen sayı, -1 = izin yok */
export async function addToPhone(tasks: Task[]): Promise<number> {
  if (web) return 0;
  const { target, recs, notify } = getState();
  let n = 0;
  if (target === 'reminders') {
    if (!(await Calendar.requestRemindersPermissions()).granted) return -1;
    const lists = await Calendar.getCalendars(Calendar.EntityTypes.REMINDER);
    const list = lists.find((c) => c.allowsModifications) ?? lists[0];
    if (!list) return 0;
    for (const t of tasks) {
      const due = t.due ? new Date(t.due) : undefined;
      await list.createReminder({ title: label(t), notes: note(t, recs), ...(due ? { dueDate: due, alarms: [{ absoluteDate: due.toISOString() }] } : {}) });
      patchTask(t.id, { added: 'reminders' });
      n++;
    }
  } else {
    // Yalnızca yazma izni: uygulama takvimdeki diğer kayıtları göremez
    if (!(await Calendar.requestCalendarPermissions(true)).granted) return -1;
    const cal = Calendar.getDefaultCalendarSync();
    for (const t of tasks) {
      if (!t.due) continue;
      const start = new Date(t.due);
      const allDay = !t.hasTime;
      await cal.createEvent({ title: label(t), notes: note(t, recs), startDate: start, endDate: new Date(t.due + (allDay ? 0 : 30 * 60000)), allDay, alarms: [{ relativeOffset: allDay ? 9 * 60 : -15 }] });
      patchTask(t.id, { added: 'calendar' });
      n++;
    }
  }
  if (notify) await planNotifs();
  return n;
}
const note = (t: Task, recs: { id: string; title: string }[]) => `“${t.quote}”\n${recs.find((r) => r.id === t.recId)?.title ?? ''} · Sözden İşe`;

/** Zamanı gelen görevler için telefon bildirimi. Tamamı telefonda planlanır. */
export async function planNotifs(ask = true): Promise<boolean> {
  if (web) return false;
  let ok = (await Notifications.getPermissionsAsync()).granted;
  if (!ok && ask && getState().notify) ok = (await Notifications.requestPermissionsAsync()).granted;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!ok || !getState().notify) return ok;
  // iPhone en çok 64 bildirim planlar
  const list = getState().tasks.filter((t) => !t.done && t.due && t.due > Date.now()).sort((a, b) => a.due! - b.due!).slice(0, 60);
  for (const t of list) {
    await Notifications.scheduleNotificationAsync({
      content: { title: label(t), body: whoName(t) ? L('Bugün bitmesi konuşulmuştu.', 'This was due today.', 'Das war für heute geplant.', 'Se acordó para hoy.', 'C’était prévu pour aujourd’hui.') : L('Zamanı geldi.', 'It’s time.', 'Es ist so weit.', 'Es la hora.', 'C’est l’heure.'), sound: true, data: { recId: t.recId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(t.due!) },
    });
  }
  return true;
}
export function onOpenTask(cb: (recId: string) => void) {
  if (web) return () => {};
  const h = (r: Notifications.NotificationResponse | null) => { const id = (r?.notification.request.content.data as { recId?: string } | undefined)?.recId; if (id) cb(id); };
  h(Notifications.getLastNotificationResponse());
  Notifications.clearLastNotificationResponse();
  const s = Notifications.addNotificationResponseReceivedListener(h);
  return () => s.remove();
}
