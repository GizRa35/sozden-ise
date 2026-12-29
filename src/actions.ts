import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { liveEnd, liveStart } from '../modules/smilo-live';
import { dur, fmtTime, L } from './i18n';
import { askReviewOnce } from './review';
import { DAY, getState, setState, startOfDay, type Why } from './store';
import { since, today, trayChangeAt, wearing } from './wear';

const native = Platform.OS !== 'web';

/* ---------- Bildirimler ---------- */
if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}
export async function askNotifs(): Promise<boolean> {
  if (!native) return false;
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const r = await Notifications.requestPermissionsAsync();
    return r.granted;
  } catch { return false; }
}
const at = (date: Date | number) => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(date) }) as const;
async function schedule(title: string, body: string, when: number, id?: string): Promise<string | null> {
  if (!native || when <= Date.now() + 5000) return null;
  try {
    return await Notifications.scheduleNotificationAsync({ identifier: id, content: { title, body, data: { url: 'smilo://home' } }, trigger: at(when) });
  } catch { return null; }
}
async function cancel(id: string) { try { await Notifications.cancelScheduledNotificationAsync(id); } catch {} }

/** Plak çıkarılınca: sınır dolunca ve iki katında hatırlat */
async function planOut() {
  const s = getState();
  for (const id of s.outNotifs) await cancel(id);
  const ids: string[] = [];
  if (s.mode === 'aligner' && !wearing(s)) {
    const t = since(s);
    const m = s.outLimit;
    const a = await schedule(L('Plağın hâlâ çıkarık', 'Your aligners are still out', 'Deine Schienen sind noch draußen', 'Tus férulas siguen fuera', 'Tes gouttières sont toujours retirées', 'Seus alinhadores ainda estão fora'),
      L(`${m} dakikadır takmadın. Fırçalayıp tak, günlük hedefin kaçmasın.`, `It’s been ${m} minutes. Brush and pop them back in to stay on track.`, `Seit ${m} Minuten. Zähne putzen und wieder einsetzen.`, `Llevas ${m} minutos. Cepíllate y vuelve a ponértelas.`, `Cela fait ${m} minutes. Brosse-toi les dents et remets-les.`, `Já são ${m} minutos. Escove e coloque de volta.`), t + m * 60000, 'out1');
    const b = await schedule(L('Hedefin tehlikede', 'Your goal is at risk', 'Dein Ziel ist in Gefahr', 'Tu objetivo está en riesgo', 'Ton objectif est menacé', 'Sua meta está em risco'),
      L(`Plak ${m * 2} dakikadır çıkarık.`, `Aligners out for ${m * 2} minutes.`, `Schienen seit ${m * 2} Minuten draußen.`, `Férulas fuera ${m * 2} minutos.`, `Gouttières retirées depuis ${m * 2} minutes.`, `Alinhadores fora há ${m * 2} minutos.`), t + m * 2 * 60000, 'out2');
    if (a) ids.push(a);
    if (b) ids.push(b);
  }
  setState({ outNotifs: ids });
}

/** Plak değiştirme günü ve retainer gece hatırlatması */
export async function planDaily() {
  if (!native) return;
  const s = getState();
  await cancel('tray');
  await cancel('night');
  if (!s.onboarded) return;
  if (s.mode === 'aligner' && s.trayRemind && s.tray < s.trayTotal) {
    let when = trayChangeAt(s) + s.trayHour * 3600000;
    if (when < Date.now()) when = startOfDay(Date.now()) + DAY + s.trayHour * 3600000;
    await schedule(L('Yeni plak günü', 'New tray day', 'Neue Schiene heute', 'Día de férula nueva', 'Nouvelle gouttière', 'Dia de alinhador novo'),
      L(`${s.tray + 1}. plağa geçme zamanı. Geçince uygulamada işaretle.`, `Time to switch to tray ${s.tray + 1}. Mark it in the app when you do.`, `Zeit für Schiene ${s.tray + 1}. Markiere den Wechsel in der App.`, `Hora de pasar a la férula ${s.tray + 1}. Márcalo en la app.`, `C’est l’heure de la gouttière ${s.tray + 1}. Note-le dans l’app.`, `Hora do alinhador ${s.tray + 1}. Marque na app.`), when, 'tray');
  }
  if (s.mode === 'retainer' && s.nightRemind) {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: 'night',
        content: { title: L('Retainer zamanı', 'Retainer time', 'Zeit für den Retainer', 'Hora del retenedor', 'C’est l’heure de la contention', 'Hora da contenção'),
          body: L('Yatmadan önce retainer’ını tak, gülüşün yerinde kalsın.', 'Put your retainer in before bed to keep your smile in place.', 'Setz vor dem Schlafen deinen Retainer ein.', 'Ponte el retenedor antes de dormir.', 'Mets ta contention avant de dormir.', 'Coloque sua contenção antes de dormir.'), data: { url: 'smilo://home' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: s.nightHour, minute: 0 },
      });
    } catch {}
  }
}

/* ---------- Canlı sayaç ---------- */
export async function syncLive() {
  const s = getState();
  if (!native || !s.onboarded) return;
  const on = wearing(s);
  // Plakta: çıkarıldığında sayaç. Retainer'da: takılıyken sayaç.
  const show = s.live && (s.mode === 'aligner' ? !on : on);
  if (!show) { await liveEnd(); return; }
  const t = since(s);
  const d = today(s);
  if (s.mode === 'aligner') {
    await liveStart(t, L('Plak çıkarıldı', 'Aligners out', 'Schienen draußen', 'Férulas fuera', 'Gouttières retirées', 'Alinhadores fora'),
      L(`Bugün takılı: ${dur(d.worn)} · Çıkarma ${fmtTime(t)}`, `Worn today: ${dur(d.worn)} · Out at ${fmtTime(t)}`, `Heute getragen: ${dur(d.worn)} · Raus um ${fmtTime(t)}`, `Hoy: ${dur(d.worn)} · Fuera a las ${fmtTime(t)}`, `Portées aujourd’hui : ${dur(d.worn)} · Retirées à ${fmtTime(t)}`, `Hoje: ${dur(d.worn)} · Fora às ${fmtTime(t)}`),
      t + s.outLimit * 60000, false);
  } else {
    await liveStart(t, L('Retainer takılı', 'Retainer in', 'Retainer drin', 'Retenedor puesto', 'Contention en place', 'Contenção colocada'),
      L(`Hedef ${s.goalH} saat`, `Goal ${s.goalH} hours`, `Ziel ${s.goalH} Stunden`, `Meta ${s.goalH} horas`, `Objectif ${s.goalH} heures`, `Meta ${s.goalH} horas`), t + s.goalH * 3600000, true);
  }
}

/* ---------- Tak / çıkar ---------- */
export function toggle(why?: Why) {
  const s = getState();
  const on = !wearing(s);
  const before = today(s);
  setState({ events: [...s.events, { t: Date.now(), on, why: on ? undefined : why }] });
  if (native) Haptics.notificationAsync(on ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  planOut().catch(() => {});
  syncLive().catch(() => {});
  // Retainer: hedef bu takmayla doldu mu? (ilk başarı)
  const after = today(getState());
  if (before.met !== true && after.met === true) askReviewOnce();
}
/** Son kaydı geri al (yanlış dokunuş) */
export function undoLast() {
  const s = getState();
  if (!s.events.length) return;
  setState({ events: s.events.slice(0, -1) });
  planOut().catch(() => {});
  syncLive().catch(() => {});
}

/** Yeni plağa geçildi */
export function nextTray() {
  const s = getState();
  if (s.tray >= s.trayTotal) return;
  setState({ tray: s.tray + 1, trayStart: Date.now() });
  if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  planDaily().catch(() => {});
  askReviewOnce(2500);
}

/** Uygulama her açıldığında */
export async function refreshAll() {
  await planOut();
  await planDaily();
  await syncLive();
}
