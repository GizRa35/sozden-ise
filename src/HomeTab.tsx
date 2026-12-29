import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { nextTray, toggle, undoLast } from './actions';
import { clock, dur, fmtDay, fmtTime, L } from './i18n';
import { Icon } from './icons';
import { DAY, getState, setState, useStore, type Why } from './store';
import { C, F } from './theme';
import { Btn, Card, Ring, T, tap } from './ui';
import { since, streak, today, trayChangeAt, trayDayNo, trayDue, wearing } from './wear';

export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]);
  return n;
}

const WHY: [Why, string, string][] = [
  ['meal', 'meal', L('Yemek', 'Meal', 'Essen', 'Comida', 'Repas', 'Refeição')],
  ['drink', 'cup', L('İçecek', 'Drink', 'Getränk', 'Bebida', 'Boisson', 'Bebida')],
  ['clean', 'drop', L('Temizlik', 'Cleaning', 'Reinigung', 'Limpieza', 'Nettoyage', 'Limpeza')],
  ['other', 'dots', L('Diğer', 'Other', 'Andere', 'Otro', 'Autre', 'Outro')],
];

export function HomeTab({ onPhoto }: { onPhoto: () => void }) {
  const s = useStore((x) => x);
  const now = useNow(1000);
  const on = wearing(s);
  const t0 = since(s);
  const d = today(s, now);
  const st = streak(s, now);
  const al = s.mode === 'aligner';
  const goal = s.goalH * 3600000;
  const allowance = DAY - goal;
  const out = al && !on;
  const late = out && now - t0 > s.outLimit * 60000;
  const ringColor = out ? C.warn : C.main;
  const last = s.events[s.events.length - 1];
  const canUndo = !!last && now - last.t < 2 * 60000;

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 2 }}>
          <T kind="small">{fmtDay(now)}</T>
          <T kind="big">{al ? L('Bugünkü takma süren', 'Today’s wear time', 'Tragezeit heute', 'Uso de hoy', 'Port aujourd’hui', 'Uso de hoje') : L('Retainer takibi', 'Retainer tracking', 'Retainer-Tracking', 'Retenedor', 'Contention', 'Contenção')}</T>
        </View>
        <View accessible accessibilityLabel={L(`${st} günlük seri`, `${st} day streak`, `${st} Tage in Folge`, `Racha de ${st} días`, `Série de ${st} jours`, `Sequência de ${st} dias`)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.mainSoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
          <Icon name="fire" size={18} color={st ? C.warn : C.ink2} />
          <Text style={{ fontFamily: F.black, fontSize: 16, color: C.ink }}>{st}</Text>
        </View>
      </View>

      <Card style={{ alignItems: 'center', paddingVertical: 26, gap: 18 }}>
        <Ring size={240} value={al ? d.worn / goal : d.worn / goal} color={ringColor} track={C.mainSoft}>
          {out ? (
            <View style={{ alignItems: 'center', gap: 2 }}>
              <T kind="small" style={{ color: C.warn, fontFamily: F.bold }}>{L('Çıkarık', 'Out for', 'Draußen seit', 'Fuera', 'Retirées depuis', 'Fora há')}</T>
              <Text style={{ fontFamily: F.black, fontSize: 44, color: late ? C.warn : C.ink, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.1} accessibilityLiveRegion="none">{clock(now - t0)}</Text>
              <T kind="small">{L(`Bugün ${dur(d.worn)}`, `${dur(d.worn)} today`, `Heute ${dur(d.worn)}`, `Hoy ${dur(d.worn)}`, `${dur(d.worn)} aujourd’hui`, `Hoje ${dur(d.worn)}`)}</T>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Text style={{ fontFamily: F.black, fontSize: 40, color: C.ink, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.1}>{dur(d.worn)}</Text>
              <T kind="small">{L(`Hedef ${s.goalH} saat`, `Goal ${s.goalH} hours`, `Ziel ${s.goalH} Std.`, `Meta ${s.goalH} horas`, `Objectif ${s.goalH} h`, `Meta ${s.goalH} horas`)}</T>
              {!al && on ? <T kind="small" style={{ color: C.good, fontFamily: F.bold }}>{L('Takılı', 'In', 'Drin', 'Puesto', 'En place', 'Colocada')} · {clock(now - t0)}</T> : null}
            </View>
          )}
        </Ring>

        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {al ? (
            on
              ? <Btn icon="tooth" label={L('Plağı çıkardım', 'Aligners out', 'Schienen raus', 'Me las quité', 'Je les retire', 'Tirei os alinhadores')} kind="warn" onPress={() => toggle()} />
              : <Btn icon="check" label={L('Plağı taktım', 'Aligners in', 'Schienen rein', 'Me las puse', 'Je les remets', 'Coloquei os alinhadores')} onPress={() => toggle()} />
          ) : (
            on
              ? <Btn icon="check" label={L('Retainer’ı çıkardım', 'Retainer out', 'Retainer raus', 'Me lo quité', 'Je la retire', 'Tirei a contenção')} kind="soft" onPress={() => toggle()} />
              : <Btn icon="moon" label={L('Retainer’ı taktım', 'Retainer in', 'Retainer rein', 'Me lo puse', 'Je la mets', 'Coloquei a contenção')} onPress={() => toggle()} />
          )}
          {out && last && !last.on ? (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              {WHY.map(([k, icon, label]) => {
                const sel = last.why === k;
                return (
                  <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={label}
                    onPress={() => { tap(); setState((x) => ({ events: x.events.map((e, i) => (i === x.events.length - 1 ? { ...e, why: k } : e)) })); }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 38, borderRadius: 19, backgroundColor: sel ? C.ink : C.mainSoft }}>
                    <Icon name={icon} size={16} color={sel ? C.paper : C.ink} />
                    <Text style={{ fontFamily: F.bold, fontSize: 13, color: sel ? C.paper : C.ink }} maxFontSizeMultiplier={1.2}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {canUndo ? (
            <Pressable onPress={() => { tap(); undoLast(); }} accessibilityRole="button" style={{ alignSelf: 'center', padding: 8 }}>
              <Text style={{ fontFamily: F.bold, color: C.ink2, fontSize: 14 }}>{L(`Yanlış mı? ${fmtTime(last!.t)} kaydını geri al`, `Mistake? Undo ${fmtTime(last!.t)}`, `Versehen? ${fmtTime(last!.t)} rückgängig`, `¿Error? Deshacer ${fmtTime(last!.t)}`, `Erreur ? Annuler ${fmtTime(last!.t)}`, `Erro? Desfazer ${fmtTime(last!.t)}`)}</Text>
            </Pressable>
          ) : null}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat label={al ? L('Çıkarma', 'Times out', 'Mal raus', 'Veces fuera', 'Retraits', 'Retiradas') : L('Takma', 'Times in', 'Mal drin', 'Veces puesto', 'Poses', 'Vezes')} value={String(d.changes)} />
        <Stat label={al ? L('Dışarıda', 'Time out', 'Draußen', 'Fuera', 'Dehors', 'Fora') : L('Takılı', 'Worn', 'Getragen', 'Puesto', 'Portée', 'Usada')} value={dur(al ? d.out : d.worn)} />
        {al ? <Stat label={L('Kalan pay', 'Time left out', 'Rest-Puffer', 'Margen', 'Marge', 'Margem')} value={dur(Math.max(0, allowance - d.out))} warn={d.out > allowance} /> : <Stat label={L('Kalan', 'To goal', 'Bis Ziel', 'Faltan', 'Reste', 'Faltam')} value={dur(Math.max(0, goal - d.worn))} />}
      </View>

      {al ? <TrayCard now={now} onPhoto={onPhoto} /> : null}
    </View>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.card, borderRadius: 18, padding: 12, gap: 4, borderWidth: C.dark ? 0 : 1, borderColor: C.line }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={{ fontFamily: F.black, fontSize: 17, color: warn ? C.warn : C.ink }} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{value}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.ink2 }} numberOfLines={2} maxFontSizeMultiplier={1.2}>{label}</Text>
    </View>
  );
}

function TrayCard({ now, onPhoto }: { now: number; onPhoto: () => void }) {
  const s = getState();
  useStore((x) => x.tray + x.trayStart);
  const due = trayDue(s, now);
  const day = Math.min(trayDayNo(s, now), s.trayDays);
  const doneAll = s.tray >= s.trayTotal;
  return (
    <Card style={due ? { borderColor: C.main, borderWidth: 2 } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="tooth" size={24} color={C.ink} /></View>
        <View style={{ flex: 1 }}>
          <T kind="h">{L(`Plak ${s.tray} / ${s.trayTotal}`, `Tray ${s.tray} of ${s.trayTotal}`, `Schiene ${s.tray} von ${s.trayTotal}`, `Férula ${s.tray} de ${s.trayTotal}`, `Gouttière ${s.tray} sur ${s.trayTotal}`, `Alinhador ${s.tray} de ${s.trayTotal}`)}</T>
          <T kind="small">{doneAll ? L('Son plaktasın, az kaldı!', 'Last tray, almost there!', 'Letzte Schiene, fast geschafft!', '¡Última férula, casi listo!', 'Dernière gouttière, presque fini !', 'Último alinhador, quase lá!')
            : L(`${day}. gün / ${s.trayDays} · Değişim ${fmtDay(trayChangeAt(s))}`, `Day ${day} of ${s.trayDays} · Switch ${fmtDay(trayChangeAt(s))}`, `Tag ${day} von ${s.trayDays} · Wechsel ${fmtDay(trayChangeAt(s))}`, `Día ${day} de ${s.trayDays} · Cambio ${fmtDay(trayChangeAt(s))}`, `Jour ${day} sur ${s.trayDays} · Changement ${fmtDay(trayChangeAt(s))}`, `Dia ${day} de ${s.trayDays} · Troca ${fmtDay(trayChangeAt(s))}`)}</T>
        </View>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: C.mainSoft, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round((Math.max(0, s.tray - 1) + day / s.trayDays) / s.trayTotal * 100)}%`, height: 8, backgroundColor: C.main, borderRadius: 4 }} />
      </View>
      {due ? (
        <>
          <T kind="bold">{L(`Bugün ${s.tray + 1}. plağa geçme günü`, `Today you switch to tray ${s.tray + 1}`, `Heute kommt Schiene ${s.tray + 1}`, `Hoy pasas a la férula ${s.tray + 1}`, `Aujourd’hui : gouttière ${s.tray + 1}`, `Hoje é dia do alinhador ${s.tray + 1}`)}</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn style={{ flex: 1 }} icon="check" label={L('Geçtim', 'Switched', 'Gewechselt', 'Hecho', 'C’est fait', 'Troquei')} onPress={nextTray} />
            <Btn style={{ flex: 1 }} kind="soft" icon="camera" label={L('Fotoğraf çek', 'Take photo', 'Foto', 'Foto', 'Photo', 'Foto')} onPress={onPhoto} />
          </View>
        </>
      ) : null}
    </Card>
  );
}
