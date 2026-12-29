import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import { askNotifs, refreshAll } from './actions';
import { L } from './i18n';
import { Icon } from './icons';
import { DAY, setState, startOfDay, type Mode } from './store';
import { C, F } from './theme';
import { Btn, Card, Seg, Stepper, T, tap } from './ui';

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>('aligner');
  const [total, setTotal] = useState(20);
  const [tray, setTray] = useState(1);
  const [days, setDays] = useState<'7' | '10' | '14'>('7');
  const [dayNo, setDayNo] = useState(1);
  const [goal, setGoal] = useState(22);
  const [rgoal, setRgoal] = useState(10);
  const al = mode === 'aligner';

  const finish = async () => {
    await askNotifs();
    const now = Date.now();
    setState({
      onboarded: true, mode, goalH: al ? goal : rgoal, startedAt: now,
      events: al ? [{ t: now, on: true }] : [],
      trayTotal: total, tray: Math.min(tray, total), trayDays: Number(days), trayStart: startOfDay(now) - (dayNo - 1) * DAY,
    });
    refreshAll().catch(() => {});
  };

  const wrap = (body: React.ReactNode, next: React.ReactNode) => (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 22, gap: 18, paddingBottom: 30, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{body}</ScrollView>
      <View style={{ padding: 18, gap: 8, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{next}</View>
    </View>
  );

  if (step === 0) {
    return wrap(
      <View style={{ alignItems: 'center', gap: 18, paddingTop: 40 }}>
        <Image source={require('../assets/icon.png')} style={{ width: 120, height: 120, borderRadius: 30 }} accessibilityIgnoresInvertColors />
        <Text style={{ fontFamily: F.black, fontSize: 40, color: C.ink, letterSpacing: -1 }}>Smilo</Text>
        <T kind="h" center>{L('Şeffaf plak ve retainer takibi', 'Clear aligner & retainer tracker', 'Aligner- und Retainer-Tracker', 'Control de alineadores y retenedor', 'Suivi de gouttières et contention', 'Controle de alinhadores e contenção')}</T>
        <View style={{ gap: 12, alignSelf: 'stretch', marginTop: 10 }}>
          {[
            ['clock', L('Tek dokunuşla takma süreni tut', 'Track wear time with one tap', 'Tragezeit mit einem Tipp', 'Registra el uso con un toque', 'Note le port d’un geste', 'Registre o uso com um toque')],
            ['bell', L('Plak çıkarık kalınca ve değişim gününde hatırlatma', 'Reminders when they’re out and on tray days', 'Erinnerung, wenn sie draußen sind', 'Avisos cuando están fuera y al cambiar', 'Rappels quand elles sont retirées', 'Lembretes quando estão fora e na troca')],
            ['lock', L('Kilit ekranında canlı sayaç', 'Live timer on your Lock Screen', 'Live-Timer auf dem Sperrbildschirm', 'Contador en la pantalla bloqueada', 'Minuteur sur l’écran verrouillé', 'Cronômetro na tela bloqueada')],
            ['camera', L('Gülüş fotoğraflarıyla ilerlemeni gör', 'See your progress in smile photos', 'Fortschritt in Fotos sehen', 'Mira tu progreso en fotos', 'Vois tes progrès en photos', 'Veja seu progresso em fotos')],
          ].map(([i, t]) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={i} size={20} color={C.ink} /></View>
              <T kind="bold" style={{ flex: 1 }}>{t}</T>
            </View>
          ))}
        </View>
      </View>,
      <Btn label={L('Başla', 'Get started', 'Los geht’s', 'Empezar', 'Commencer', 'Começar')} onPress={() => setStep(1)} />,
    );
  }

  if (step === 1) {
    const opt = (m: Mode, icon: string, title: string, sub: string) => (
      <Pressable onPress={() => { tap(); setMode(m); }} accessibilityRole="radio" accessibilityState={{ selected: mode === m }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 20, padding: 18, borderWidth: 2.5, borderColor: mode === m ? C.main : C.line }}>
        <View style={{ width: 50, height: 50, borderRadius: 15, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={26} color={C.ink} /></View>
        <View style={{ flex: 1, gap: 2 }}><T kind="bold">{title}</T><T kind="small">{sub}</T></View>
      </Pressable>
    );
    return wrap(
      <>
        <T kind="big">{L('Ne kullanıyorsun?', 'What do you wear?', 'Was trägst du?', '¿Qué usas?', 'Que portes-tu ?', 'O que você usa?')}</T>
        {opt('aligner', 'tooth', L('Şeffaf plak', 'Clear aligners', 'Aligner-Schienen', 'Alineadores', 'Gouttières', 'Alinhadores'), L('Invisalign ve benzerleri, günde 20-22 saat', 'Invisalign and similar, 20–22 hours a day', 'Invisalign o. Ä., 20–22 Std. am Tag', 'Invisalign y similares, 20–22 h al día', 'Invisalign et autres, 20–22 h par jour', 'Invisalign e similares, 20–22 h por dia'))}
        {opt('retainer', 'moon', L('Retainer (pekiştirici)', 'Retainer', 'Retainer', 'Retenedor', 'Contention', 'Contenção'), L('Tedavi sonrası, çoğu zaman geceleri', 'After treatment, usually at night', 'Nach der Behandlung, meist nachts', 'Tras el tratamiento, sobre todo de noche', 'Après le traitement, souvent la nuit', 'Após o tratamento, geralmente à noite'))}
      </>,
      <Btn label={L('Devam', 'Continue', 'Weiter', 'Continuar', 'Continuer', 'Continuar')} onPress={() => setStep(2)} />,
    );
  }

  if (step === 2) {
    const line = (label: string, ctl: React.ReactNode) => (
      <View style={{ gap: 10 }}><T kind="bold">{label}</T>{ctl}</View>
    );
    return wrap(
      <>
        <T kind="big">{al ? L('Tedavini tanıyalım', 'About your treatment', 'Zu deiner Behandlung', 'Sobre tu tratamiento', 'Ton traitement', 'Sobre seu tratamento') : L('Retainer hedefin', 'Your retainer goal', 'Dein Retainer-Ziel', 'Tu meta', 'Ton objectif', 'Sua meta')}</T>
        <Card style={{ gap: 18 }}>
          {al ? (
            <>
              {line(L('Toplam plak sayısı', 'Total number of trays', 'Anzahl Schienen', 'Total de férulas', 'Nombre de gouttières', 'Total de alinhadores'),
                <Stepper value={total} min={1} max={99} onChange={(v) => { setTotal(v); if (tray > v) setTray(v); }} label="total" />)}
              {line(L('Şu an kaçıncı plaktasın?', 'Which tray are you on?', 'Welche Schiene trägst du?', '¿En qué férula estás?', 'Quelle gouttière portes-tu ?', 'Em qual alinhador você está?'),
                <Stepper value={tray} min={1} max={total} onChange={setTray} label="tray" />)}
              {line(L('Her plak kaç gün?', 'Days per tray', 'Tage pro Schiene', 'Días por férula', 'Jours par gouttière', 'Dias por alinhador'),
                <Seg value={days} onChange={(v) => { setDays(v); if (dayNo > Number(v)) setDayNo(Number(v)); }} options={[['7', '7'], ['10', '10'], ['14', '14']]} />)}
              {line(L('Bu plağın kaçıncı günündesin?', 'Which day of this tray is it?', 'Welcher Tag dieser Schiene?', '¿Qué día de esta férula es?', 'Quel jour de cette gouttière ?', 'Qual dia deste alinhador?'),
                <Stepper value={dayNo} min={1} max={Number(days)} onChange={setDayNo} label="day" />)}
              {line(L('Günlük hedef (saat)', 'Daily goal (hours)', 'Tagesziel (Std.)', 'Meta diaria (horas)', 'Objectif quotidien (h)', 'Meta diária (horas)'),
                <Stepper value={goal} min={16} max={23} onChange={setGoal} label="goal" />)}
            </>
          ) : (
            line(L('Günde kaç saat takacaksın?', 'Hours per day', 'Stunden pro Tag', 'Horas al día', 'Heures par jour', 'Horas por dia'),
              <Stepper value={rgoal} min={4} max={23} onChange={setRgoal} label="goal" />)
          )}
        </Card>
        <T kind="small">{L('Bunları sonra Ayarlar’dan değiştirebilirsin. Doktorunun söylediği süreyi seç.', 'You can change these later in Settings. Follow what your orthodontist told you.', 'Du kannst das später ändern. Halte dich an deine Praxis.', 'Puedes cambiarlo luego. Sigue lo que dijo tu ortodoncista.', 'Modifiable plus tard. Suis l’avis de ton orthodontiste.', 'Você pode mudar depois. Siga o que seu ortodontista disse.')}</T>
      </>,
      <>
        <Btn label={L('Bildirimleri aç ve başla', 'Turn on reminders and start', 'Erinnerungen an und los', 'Activar avisos y empezar', 'Activer les rappels et commencer', 'Ativar lembretes e começar')} icon="bell" onPress={finish} />
        <Btn kind="ghost" label={L('Geri', 'Back', 'Zurück', 'Atrás', 'Retour', 'Voltar')} onPress={() => setStep(1)} />
      </>,
    );
  }
  return null;
}
