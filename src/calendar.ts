import * as Calendar from 'expo-calendar';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { L } from './i18n';
import { pickMeetings } from './engine/meetings';
import { getState, patchTask, setState, type Task } from './store';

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
  if (!ok && ask) ok = (await Notifications.requestPermissionsAsync()).granted;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!ok) return false;
  if (getState().meet) await planMeetings().catch(() => {});
  if (!getState().notify) return true;
  // iPhone en çok 64 bildirim planlar: 40 görev, 20 toplantı
  const list = getState().tasks.filter((t) => !t.done && t.due && t.due > Date.now()).sort((a, b) => a.due! - b.due!).slice(0, 40);
  for (const t of list) {
    await Notifications.scheduleNotificationAsync({
      content: { title: label(t), body: whoName(t) ? L('Bugün bitmesi konuşulmuştu.', 'This was due today.', 'Das war für heute geplant.', 'Se acordó para hoy.', 'C’était prévu pour aujourd’hui.') : L('Zamanı geldi.', 'It’s time.', 'Es ist so weit.', 'Es la hora.', 'C’est l’heure.'), sound: true, data: { recId: t.recId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(t.due!) },
    });
  }
  return true;
}
/** Takvimdeki toplantılar başlarken "kaydı başlat" bildirimi. Takvim yalnızca telefonda okunur. */
async function planMeetings() {
  const from = new Date();
  const cals = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
  const events = await Calendar.listEvents(cals, from, new Date(from.getTime() + 14 * 86400000));
  for (const m of pickMeetings(events.map((e) => ({ title: e.title, notes: e.notes, location: e.location, url: e.url, allDay: e.allDay, start: new Date(e.startDate as string | Date).getTime() })), from.getTime())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: L(`Başlıyor: ${m.title}`, `Starting: ${m.title}`, `Beginnt: ${m.title}`, `Empieza: ${m.title}`, `Ça commence : ${m.title}`), body: L('Dokun, kayıt başlasın.', 'Tap to start recording.', 'Tippe, um aufzunehmen.', 'Toca para empezar a grabar.', 'Touche pour enregistrer.'), sound: true, interruptionLevel: 'active', data: { record: m.title } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(m.start) },
    });
  }
}
/** Toplantı hatırlatmasını açar; izin verilmezse false döner */
export async function enableMeetings(): Promise<boolean> {
  if (web) return false;
  if (!(await Calendar.requestCalendarPermissions(false)).granted) return false;
  setState({ meet: true, meetAsked: true });
  return planNotifs(true);
}
export function onOpenTask(cb: (recId: string) => void, onRecord: (title: string) => void) {
  if (web) return () => {};
  const h = (r: Notifications.NotificationResponse | null) => { const d = r?.notification.request.content.data as { recId?: string; record?: string } | undefined; if (d?.record) onRecord(d.record); else if (d && 'recId' in d) cb(d.recId ?? ''); };
  h(Notifications.getLastNotificationResponse());
  Notifications.clearLastNotificationResponse();
  const s = Notifications.addNotificationResponseReceivedListener(h);
  return () => s.remove();
}
