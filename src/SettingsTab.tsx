import * as StoreReview from 'expo-store-review';
import { Alert, Linking, Platform, Pressable, Text, View } from 'react-native';

import { planDaily, refreshAll, syncLive } from './actions';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from './config';
import { L, lang } from './i18n';
import { Icon } from './icons';
import { otherApps } from './otherApps';
import { usePurchased } from './premium';
import { getState, setState, useStore, type Mode } from './store';
import { C, F, THEMES, type ThemeName } from './theme';
import { Btn, Card, Line, Row, Seg, Stepper, T, Toggle, tap } from './ui';

export function SettingsTab({ onPro }: { onPro: () => void }) {
  const s = useStore((x) => x);
  const pro = usePurchased();
  const al = s.mode === 'aligner';
  const set = (p: Parameters<typeof setState>[0], daily = false) => { setState(p); if (daily) planDaily().catch(() => {}); };

  const switchMode = (m: Mode) => {
    if (m === s.mode) return;
    Alert.alert(
      m === 'retainer' ? L('Retainer’a geçilsin mi?', 'Switch to retainer?', 'Zum Retainer wechseln?', '¿Pasar al retenedor?', 'Passer à la contention ?', 'Mudar para contenção?') : L('Şeffaf plağa geçilsin mi?', 'Switch to aligners?', 'Zu Alignern wechseln?', '¿Pasar a alineadores?', 'Passer aux gouttières ?', 'Mudar para alinhadores?'),
      L('Geçmiş kayıtların kalır.', 'Your history stays.', 'Dein Verlauf bleibt.', 'Tu historial se queda.', 'Ton historique est conservé.', 'Seu histórico continua.'),
      [{ text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler', 'Cancelar'), style: 'cancel' },
        { text: L('Geç', 'Switch', 'Wechseln', 'Cambiar', 'Changer', 'Mudar'), onPress: () => {
          setState((x) => ({ mode: m, goalH: m === 'retainer' ? 10 : 22, events: [...x.events, { t: Date.now(), on: m === 'aligner' }] }));
          refreshAll().catch(() => {});
        } }],
    );
  };

  return (
    <View style={{ gap: 16 }}>
      {!pro ? (
        <Pressable onPress={() => { tap(); onPro(); }} accessibilityRole="button" style={{ backgroundColor: C.main, borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' }}><Icon name="star" size={24} color={C.mainInk} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.black, fontSize: 18, color: C.mainInk }}>Smilo Pro</Text>
            <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mainInk, opacity: 0.9 }}>{L('Reklamsız, PDF rapor, fotoğraf karşılaştırma', 'No ads, PDF reports, photo comparison', 'Ohne Werbung, PDF, Fotovergleich', 'Sin anuncios, PDF, comparar fotos', 'Sans pub, PDF, comparaison photo', 'Sem anúncios, PDF, comparar fotos')}</Text>
          </View>
          <Icon name="chev" size={20} color={C.mainInk} />
        </Pressable>
      ) : null}

      <Card>
        <T kind="h">{L('Tedavi', 'Treatment', 'Behandlung', 'Tratamiento', 'Traitement', 'Tratamento')}</T>
        <Seg value={s.mode} onChange={switchMode} options={[['aligner', L('Şeffaf plak', 'Aligners', 'Aligner', 'Alineadores', 'Gouttières', 'Alinhadores')], ['retainer', L('Retainer', 'Retainer', 'Retainer', 'Retenedor', 'Contention', 'Contenção')]]} />
        <Row title={L('Günlük hedef', 'Daily goal', 'Tagesziel', 'Meta diaria', 'Objectif', 'Meta diária')} sub={L('saat', 'hours', 'Stunden', 'horas', 'heures', 'horas')}
          right={<Stepper value={s.goalH} min={al ? 16 : 4} max={23} onChange={(v) => set({ goalH: v })} label="goal" />} />
        {al ? (
          <>
            <Line />
            <Row title={L('Toplam plak', 'Total trays', 'Schienen gesamt', 'Total de férulas', 'Total gouttières', 'Total de alinhadores')} right={<Stepper value={s.trayTotal} min={1} max={99} onChange={(v) => set({ trayTotal: v, tray: Math.min(s.tray, v) }, true)} label="total" />} />
            <Row title={L('Şu anki plak', 'Current tray', 'Aktuelle Schiene', 'Férula actual', 'Gouttière actuelle', 'Alinhador atual')} right={<Stepper value={s.tray} min={1} max={s.trayTotal} onChange={(v) => set({ tray: v }, true)} label="tray" />} />
            <View style={{ gap: 8, paddingVertical: 6 }}>
              <T kind="bold">{L('Her plak kaç gün', 'Days per tray', 'Tage pro Schiene', 'Días por férula', 'Jours par gouttière', 'Dias por alinhador')}</T>
              <Seg value={String(s.trayDays) as '7' | '10' | '14'} onChange={(v) => set({ trayDays: Number(v) }, true)} options={[['7', '7'], ['10', '10'], ['14', '14']]} />
            </View>
          </>
        ) : null}
      </Card>

      <Card>
        <T kind="h">{L('Hatırlatmalar', 'Reminders', 'Erinnerungen', 'Recordatorios', 'Rappels', 'Lembretes')}</T>
        {al ? (
          <>
            <View style={{ gap: 8, paddingVertical: 6 }}>
              <T kind="bold">{L('Plak çıkarık kalınca uyar', 'Remind me when they’re out for', 'Erinnern, wenn draußen seit', 'Avisarme si están fuera', 'Me rappeler après', 'Avisar quando fora há')}</T>
              <Seg value={String(s.outLimit) as '15' | '30' | '45' | '60'} onChange={(v) => set({ outLimit: Number(v) })} options={[['15', L('15 dk', '15 min', '15 Min.', '15 min', '15 min', '15 min')], ['30', L('30 dk', '30 min', '30 Min.', '30 min', '30 min', '30 min')], ['45', L('45 dk', '45 min', '45 Min.', '45 min', '45 min', '45 min')], ['60', L('1 sa', '1 h', '1 Std.', '1 h', '1 h', '1 h')]]} />
            </View>
            <Line />
            <Row title={L('Plak değiştirme günü', 'Tray change day', 'Schienenwechsel', 'Día de cambio', 'Jour de changement', 'Dia da troca')} right={<Toggle value={s.trayRemind} onChange={(v) => set({ trayRemind: v }, true)} label="tray" />} />
            {s.trayRemind ? <Row title={L('Saat', 'Time', 'Uhrzeit', 'Hora', 'Heure', 'Hora')} right={<Stepper value={s.trayHour} min={6} max={23} unit=":00" onChange={(v) => set({ trayHour: v }, true)} label="hour" />} /> : null}
          </>
        ) : (
          <>
            <Row title={L('Her akşam retainer hatırlatması', 'Nightly retainer reminder', 'Abendliche Erinnerung', 'Aviso cada noche', 'Rappel chaque soir', 'Lembrete toda noite')} right={<Toggle value={s.nightRemind} onChange={(v) => set({ nightRemind: v }, true)} label="night" />} />
            {s.nightRemind ? <Row title={L('Saat', 'Time', 'Uhrzeit', 'Hora', 'Heure', 'Hora')} right={<Stepper value={s.nightHour} min={17} max={23} unit=":00" onChange={(v) => set({ nightHour: v }, true)} label="hour" />} /> : null}
          </>
        )}
        {Platform.OS === 'ios' ? (
          <>
            <Line />
            <Row title={L('Kilit ekranında canlı sayaç', 'Live timer on Lock Screen', 'Live-Timer auf Sperrbildschirm', 'Contador en pantalla bloqueada', 'Minuteur écran verrouillé', 'Cronômetro na tela bloqueada')}
              sub={al ? L('Plak çıkarıkken görünür', 'Shows while aligners are out', 'Sichtbar, solange draußen', 'Visible mientras están fuera', 'Visible quand retirées', 'Aparece enquanto estão fora') : L('Retainer takılıyken görünür', 'Shows while retainer is in', 'Sichtbar, solange drin', 'Visible mientras lo llevas', 'Visible quand portée', 'Aparece enquanto está colocada')}
              right={<Toggle value={s.live} onChange={(v) => { setState({ live: v }); syncLive().catch(() => {}); }} label="live" />} />
            <T kind="small">{L('İpucu: Kilit ekranına uzun bas, Özelleştir’e dokun ve Smilo “Tak / Çıkar” düğmesini ekle.', 'Tip: long-press your Lock Screen, tap Customize and add the Smilo “In / Out” button.', 'Tipp: Sperrbildschirm lange drücken, Anpassen, Smilo „Rein / Raus“ hinzufügen.', 'Consejo: mantén pulsada la pantalla bloqueada, Personalizar y añade el botón de Smilo.', 'Astuce : appui long sur l’écran verrouillé, Personnaliser, puis ajoute le bouton Smilo.', 'Dica: toque e segure a tela bloqueada, Personalizar e adicione o botão do Smilo.')}</T>
          </>
        ) : null}
      </Card>

      <Card>
        <T kind="h">{L('Görünüm', 'Look', 'Design', 'Aspecto', 'Apparence', 'Aparência')}</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {(Object.keys(THEMES) as ThemeName[]).map((k) => {
            const t = THEMES[k];
            const lock = k !== 'nane' && !pro;
            const name = { nane: L('Nane', 'Mint', 'Minze', 'Menta', 'Menthe', 'Menta'), gece: L('Gece', 'Night', 'Nacht', 'Noche', 'Nuit', 'Noite'), kiraz: L('Kiraz', 'Cherry', 'Kirsche', 'Cereza', 'Cerise', 'Cereja') }[k];
            return (
              <Pressable key={k} onPress={() => { tap(); if (lock) onPro(); else setState({ theme: k }); }} accessibilityRole="radio" accessibilityState={{ selected: s.theme === k }} accessibilityLabel={name}
                style={{ flex: 1, borderRadius: 18, padding: 10, gap: 8, alignItems: 'center', backgroundColor: t.paper, borderWidth: 2.5, borderColor: s.theme === k ? C.main : C.line }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 7, borderColor: t.main, backgroundColor: t.card }} />
                <Text style={{ fontFamily: F.bold, fontSize: 13, color: t.ink }}>{name}{k === 'kiraz' ? ' 🍒' : ''}</Text>
                {lock ? <Icon name="lock" size={14} color={t.ink2} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={{ gap: 0 }}>
        <Row icon="star" title={L('Smilo’ya puan ver', 'Rate Smilo', 'Smilo bewerten', 'Valorar Smilo', 'Noter Smilo', 'Avaliar o Smilo')} onPress={() => StoreReview.requestReview().catch(() => {})} />
        <Line />
        <Row icon="mail" title={L('Bize yaz', 'Contact us', 'Kontakt', 'Escríbenos', 'Nous écrire', 'Fale conosco')} sub={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Smilo`)} />
        <Line />
        <Row icon="lock" title={L('Gizlilik', 'Privacy', 'Datenschutz', 'Privacidad', 'Confidentialité', 'Privacidade')} sub={L('Kayıtların yalnızca telefonunda', 'Your data stays on your phone', 'Daten bleiben auf dem Handy', 'Tus datos se quedan en el teléfono', 'Tes données restent sur ton téléphone', 'Seus dados ficam no celular')} onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Line />
        <Row icon="file" title={L('Kullanım koşulları', 'Terms of use', 'Nutzungsbedingungen', 'Términos de uso', 'Conditions d’utilisation', 'Termos de uso')} onPress={() => Linking.openURL(TERMS_URL)} />
      </Card>

      {otherApps(lang).length ? (
        <Card style={{ gap: 0 }}>
          <T kind="h" style={{ marginBottom: 4 }}>{L('Diğer uygulamalarımız', 'More apps from us', 'Weitere Apps', 'Más apps nuestras', 'Nos autres apps', 'Outros apps nossos')}</T>
          {otherApps(lang).map((a, i) => (
            <View key={a.name}>
              {i ? <Line /> : null}
              <Row title={`${a.icon}  ${a.name}`} sub={a.sub} onPress={() => Linking.openURL(a.url)} />
            </View>
          ))}
        </Card>
      ) : null}

      <Btn kind="ghost" icon="trash" label={L('Tüm kayıtları sil', 'Delete all data', 'Alle Daten löschen', 'Borrar todos los datos', 'Tout effacer', 'Apagar todos os dados')} onPress={() => {
        Alert.alert(L('Her şey silinsin mi?', 'Delete everything?', 'Alles löschen?', '¿Borrar todo?', 'Tout effacer ?', 'Apagar tudo?'), L('Takma geçmişin ve ayarların silinir. Pro üyeliğin kalır.', 'Your wear history and settings will be deleted. Pro stays.', 'Verlauf und Einstellungen werden gelöscht. Pro bleibt.', 'Se borran tu historial y ajustes. Pro se mantiene.', 'Historique et réglages effacés. Pro reste.', 'Histórico e ajustes serão apagados. O Pro continua.'), [
          { text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler', 'Cancelar'), style: 'cancel' },
          { text: L('Sil', 'Delete', 'Löschen', 'Borrar', 'Effacer', 'Apagar'), style: 'destructive', onPress: () => {
            const keep = getState().purchasedCache;
            setState({ onboarded: false, events: [], photos: [], purchasedCache: keep, theme: 'nane' });
            refreshAll().catch(() => {});
          } },
        ]);
      }} />
      <T kind="small" center>Smilo · {L('Tıbbi cihaz değildir, doktorunun önerisine uy.', 'Not a medical device. Follow your orthodontist’s advice.', 'Kein Medizinprodukt. Folge deiner Praxis.', 'No es un dispositivo médico. Sigue a tu ortodoncista.', 'Pas un dispositif médical. Suis ton orthodontiste.', 'Não é um dispositivo médico. Siga seu ortodontista.')}</T>
    </View>
  );
}
