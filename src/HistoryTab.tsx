import { useState } from 'react';
import { Text, View } from 'react-native';

import { useRewarded } from './ads';
import { useNow } from './HomeTab';
import { dur, fmtDay, fmtWeekday, L } from './i18n';
import { Icon } from './icons';
import { usePurchased } from './premium';
import { shareReport } from './report';
import { setState, useStore } from './store';
import { C, F } from './theme';
import { Btn, Card, Line, Seg, T } from './ui';
import { avgWorn, lastDays, streak } from './wear';

export function HistoryTab({ onPro }: { onPro: () => void }) {
  const s = useStore((x) => x);
  const now = useNow(30000);
  const pro = usePurchased();
  const [range, setRange] = useState<'7' | '30'>('7');
  const [busy, setBusy] = useState(false);
  const n = range === '30' && pro ? 30 : 7;
  const days = lastDays(s, n, now);
  const goal = s.goalH * 3600000;
  const avg = avgWorn(s, now);
  const st = streak(s, now);
  const met = lastDays(s, 30, now).filter((d) => d.met === true).length;
  const max = Math.max(goal * 1.1, ...days.map((d) => d.worn));
  const credits = s.reportCredits;
  const rewarded = useRewarded(!pro && credits === 0, () => setState((x) => ({ reportCredits: x.reportCredits + 1 })));

  const report = async (days: 30 | 90) => {
    setBusy(true);
    try {
      const ok = await shareReport(days);
      if (ok && !pro) setState((x) => ({ reportCredits: Math.max(0, x.reportCredits - 1) }));
    } finally { setBusy(false); }
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Big label={L('7 gün ortalaması', '7-day average', 'Ø 7 Tage', 'Media 7 días', 'Moyenne 7 j', 'Média 7 dias')} value={avg === null ? '–' : dur(avg)} />
        <Big label={L('Seri', 'Streak', 'Serie', 'Racha', 'Série', 'Sequência')} value={L(`${st} gün`, `${st} days`, `${st} Tage`, `${st} días`, `${st} j`, `${st} dias`)} />
        <Big label={L('Hedef tutan gün (30)', 'Goal days (30)', 'Zieltage (30)', 'Días con meta (30)', 'Jours réussis (30)', 'Dias na meta (30)')} value={String(met)} />
      </View>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T kind="h">{L('Günlük takma süresi', 'Daily wear time', 'Tägliche Tragezeit', 'Uso diario', 'Port quotidien', 'Uso diário')}</T>
        </View>
        <Seg value={range} onChange={(v) => (v === '30' && !pro ? onPro() : setRange(v))}
          options={[['7', L('7 gün', '7 days', '7 Tage', '7 días', '7 jours', '7 dias')], ['30', `${L('30 gün', '30 days', '30 Tage', '30 días', '30 jours', '30 dias')}${pro ? '' : ' · Pro'}`]]} />
        <View style={{ height: 170, flexDirection: 'row', alignItems: 'flex-end', gap: n > 7 ? 3 : 10, paddingTop: 10 }} accessible
          accessibilityLabel={days.map((d) => `${fmtDay(d.start)}: ${dur(d.worn)}`).join(', ')}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + (goal / max) * 140, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.ink2 }} />
          {days.map((d) => {
            const h = Math.max(4, (d.worn / max) * 140);
            const col = d.met === true ? C.main : d.met === false ? C.warn : C.ink2;
            return (
              <View key={d.start} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={{ width: '100%', height: h, borderRadius: n > 7 ? 3 : 8, backgroundColor: d.tracked ? col : C.line, opacity: d.done ? 1 : 0.55 }} />
                <Text style={{ fontFamily: F.body, fontSize: 10, color: C.ink2, height: 16 }} numberOfLines={1} maxFontSizeMultiplier={1}>{n > 7 ? (new Date(d.start).getDate() % 5 === 0 ? new Date(d.start).getDate() : '') : fmtWeekday(d.start)}</Text>
              </View>
            );
          })}
        </View>
        <T kind="small">{L(`Kesik çizgi: ${s.goalH} saat hedefin`, `Dashed line: your ${s.goalH}-hour goal`, `Gestrichelt: dein Ziel von ${s.goalH} Std.`, `Línea discontinua: tu meta de ${s.goalH} h`, `Pointillés : ton objectif de ${s.goalH} h`, `Linha tracejada: sua meta de ${s.goalH} h`)}</T>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="file" size={22} color={C.ink} /></View>
          <View style={{ flex: 1 }}>
            <T kind="bold">{L('Doktorun için rapor', 'Report for your orthodontist', 'Bericht für die Praxis', 'Informe para tu ortodoncista', 'Rapport pour ton orthodontiste', 'Relatório para seu ortodontista')}</T>
            <T kind="small">{L('Son 30 günün takma süresi, PDF olarak paylaş.', 'Last 30 days of wear time as a PDF.', 'Tragezeit der letzten 30 Tage als PDF.', 'Uso de los últimos 30 días en PDF.', 'Port des 30 derniers jours en PDF.', 'Uso dos últimos 30 dias em PDF.')}</T>
          </View>
        </View>
        {pro || credits > 0 ? (
          <Btn icon="share" label={L('PDF raporu paylaş', 'Share PDF report', 'PDF-Bericht teilen', 'Compartir PDF', 'Partager le PDF', 'Compartilhar PDF')} busy={busy} onPress={() => report(30)} />
        ) : (
          <View style={{ gap: 8 }}>
            <Btn icon="star" label={L('Pro ile sınırsız rapor', 'Unlimited reports with Pro', 'Unbegrenzt mit Pro', 'Informes ilimitados con Pro', 'Rapports illimités avec Pro', 'Relatórios ilimitados com Pro')} onPress={onPro} />
            {rewarded.ready ? <Btn kind="soft" icon="play" label={L('Reklam izle, bir rapor al', 'Watch an ad for one report', 'Werbung ansehen, ein Bericht', 'Mira un anuncio, un informe', 'Regarde une pub, un rapport', 'Veja um anúncio, um relatório')} onPress={rewarded.show} /> : null}
          </View>
        )}
      </Card>

      <Card style={{ gap: 0 }}>
        <T kind="h" style={{ marginBottom: 6 }}>{L('Günler', 'Days', 'Tage', 'Días', 'Jours', 'Dias')}</T>
        {[...lastDays(s, pro ? 30 : 7, now)].reverse().filter((d) => d.tracked > 0).map((d, i) => (
          <View key={d.start}>
            {i ? <Line /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 10 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: d.met === true ? C.main : d.met === false ? C.warn : C.line }} />
              <T kind="bold" style={{ flex: 1 }}>{fmtDay(d.start)}</T>
              <T kind="small">{s.mode === 'aligner' ? L(`${d.changes} kez · dışarıda ${dur(d.out)}`, `${d.changes}× · out ${dur(d.out)}`, `${d.changes}× · raus ${dur(d.out)}`, `${d.changes}× · fuera ${dur(d.out)}`, `${d.changes}× · dehors ${dur(d.out)}`, `${d.changes}× · fora ${dur(d.out)}`) : ''}</T>
              <T kind="bold">{dur(d.worn)}</T>
            </View>
          </View>
        ))}
        {!pro ? <Btn kind="ghost" label={L('Tüm geçmiş Pro’da', 'Full history with Pro', 'Ganzer Verlauf mit Pro', 'Historial completo con Pro', 'Historique complet avec Pro', 'Histórico completo no Pro')} onPress={onPro} /> : null}
      </Card>
    </View>
  );
}

function Big({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.card, borderRadius: 18, padding: 12, gap: 4, borderWidth: C.dark ? 0 : 1, borderColor: C.line }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={{ fontFamily: F.black, fontSize: 18, color: C.ink }} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{value}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.ink2 }} numberOfLines={2} maxFontSizeMultiplier={1.2}>{label}</Text>
    </View>
  );
}
