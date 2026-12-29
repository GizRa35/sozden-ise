import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { dur, fmtDate, fmtDay, L } from './i18n';
import { getState } from './store';
import { avgWorn, lastDays, streak } from './wear';

const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Doktor için PDF: son n günün takma süresi. Dönüş: paylaşıldı mı */
export async function shareReport(n: number): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const s = getState();
  const days = lastDays(s, n).filter((d) => d.tracked > 0);
  const al = s.mode === 'aligner';
  const avg = avgWorn(s);
  const met = days.filter((d) => d.met === true).length;
  const rows = days.reverse().map((d) => `<tr><td>${esc(fmtDay(d.start))}</td><td>${esc(dur(d.worn))}</td><td>${al ? esc(dur(d.out)) : ''}</td><td>${al ? d.changes : ''}</td><td class="${d.met === true ? 'ok' : d.met === false ? 'no' : ''}">${d.met === true ? '✓' : d.met === false ? '✗' : '–'}</td></tr>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,Helvetica,Arial;color:#0E3B32;padding:28px}
h1{font-size:24px;margin:0 0 4px}p{margin:2px 0;color:#587A71}
.k{display:flex;gap:12px;margin:18px 0}.k div{flex:1;background:#F2FAF6;border-radius:12px;padding:12px}.k b{display:block;font-size:20px;color:#0E3B32}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid #D5EAE1}th{color:#587A71;font-weight:600}
.ok{color:#22B585;font-weight:700}.no{color:#F0624F;font-weight:700}small{color:#587A71}
</style></head><body>
<h1>${esc(L('Smilo takma raporu', 'Smilo wear report', 'Smilo Tragebericht', 'Informe de uso Smilo', 'Rapport de port Smilo', 'Relatório de uso Smilo'))}</h1>
<p>${esc(al ? L('Şeffaf plak', 'Clear aligners', 'Aligner', 'Alineadores', 'Gouttières', 'Alinhadores') : L('Retainer', 'Retainer', 'Retainer', 'Retenedor', 'Contention', 'Contenção'))} · ${esc(L(`Hedef ${s.goalH} saat/gün`, `Goal ${s.goalH} h/day`, `Ziel ${s.goalH} Std./Tag`, `Meta ${s.goalH} h/día`, `Objectif ${s.goalH} h/jour`, `Meta ${s.goalH} h/dia`))}${al ? ` · ${esc(L(`Plak ${s.tray}/${s.trayTotal}`, `Tray ${s.tray}/${s.trayTotal}`, `Schiene ${s.tray}/${s.trayTotal}`, `Férula ${s.tray}/${s.trayTotal}`, `Gouttière ${s.tray}/${s.trayTotal}`, `Alinhador ${s.tray}/${s.trayTotal}`))}` : ''}</p>
<p>${esc(fmtDate(Date.now()))}</p>
<div class="k"><div>${esc(L('7 gün ortalaması', '7-day average', 'Ø 7 Tage', 'Media 7 días', 'Moyenne 7 j', 'Média 7 dias'))}<b>${avg === null ? '–' : esc(dur(avg))}</b></div>
<div>${esc(L('Hedefi tutan gün', 'Days on goal', 'Tage im Ziel', 'Días en meta', 'Jours réussis', 'Dias na meta'))}<b>${met} / ${days.length}</b></div>
<div>${esc(L('Seri', 'Streak', 'Serie', 'Racha', 'Série', 'Sequência'))}<b>${streak(s)}</b></div></div>
<table><tr><th>${esc(L('Gün', 'Day', 'Tag', 'Día', 'Jour', 'Dia'))}</th><th>${esc(L('Takılı', 'Worn', 'Getragen', 'Puesto', 'Porté', 'Usado'))}</th><th>${al ? esc(L('Dışarıda', 'Out', 'Draußen', 'Fuera', 'Retiré', 'Fora')) : ''}</th><th>${al ? esc(L('Çıkarma', 'Removals', 'Raus', 'Retiradas', 'Retraits', 'Retiradas')) : ''}</th><th>${esc(L('Hedef', 'Goal', 'Ziel', 'Meta', 'Objectif', 'Meta'))}</th></tr>${rows}</table>
<p style="margin-top:18px"><small>${esc(L('Kullanıcının kendi kayıtlarıdır, tıbbi ölçüm değildir.', 'Self-reported by the user, not a medical measurement.', 'Eigene Angaben, keine medizinische Messung.', 'Datos del usuario, no es una medición médica.', 'Données saisies par l’utilisateur, pas une mesure médicale.', 'Dados do usuário, não é medição médica.'))}</small></p>
</body></html>`;
  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Smilo' });
    return true;
  } catch { return false; }
}
