import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, View } from 'react-native';

import { PRIVACY_URL, TERMS_URL } from './config';
import { L } from './i18n';
import { Icon } from './icons';
import { buy, getPlans, restore, type Plan } from './premium';
import { C, F } from './theme';
import { Btn, Page, T, tap } from './ui';

function money(amount: number, like: string) {
  const n = amount.toFixed(2);
  return like.replace(/[\d.,\s]*\d/, /\d,\d{2}(?!\d)/.test(like) ? n.replace('.', ',') : n);
}
export function Paywall({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { setPlans(null); getPlans().then((p) => { setPlans(p); setSel(p[0]?.sku ?? null); }); }, []);
  useEffect(() => { if (visible) load(); }, [visible, load]);
  const m = plans?.find((p) => p.kind === 'monthly');
  const y = plans?.find((p) => p.kind === 'yearly');
  const c = plans?.find((p) => p.sku === sel);
  const save = m && y && m.amount > 0 ? Math.round((1 - y.amount / (m.amount * 12)) * 100) : 0;
  const names = { monthly: L('Aylık', 'Monthly', 'Monatlich', 'Mensual', 'Mensuel', 'Mensal'), yearly: L('Yıllık', 'Yearly', 'Jährlich', 'Anual', 'Annuel', 'Anual'), life: L('Ömür boyu', 'Lifetime', 'Für immer', 'Para siempre', 'À vie', 'Vitalício') };
  const sub = (p: Plan) => p.kind === 'yearly' ? L(`Ayda ${money(p.amount / 12, p.price)}`, `${money(p.amount / 12, p.price)} a month`, `${money(p.amount / 12, p.price)} im Monat`, `${money(p.amount / 12, p.price)} al mes`, `${money(p.amount / 12, p.price)} par mois`, `${money(p.amount / 12, p.price)} por mês`)
    : p.kind === 'life' ? L('Tek ödeme, abonelik yok', 'Pay once, no subscription', 'Einmal zahlen, kein Abo', 'Un solo pago', 'Un seul paiement', 'Pagamento único')
    : L('İstediğin zaman iptal et', 'Cancel anytime', 'Jederzeit kündbar', 'Cancela cuando quieras', 'Annulable à tout moment', 'Cancele quando quiser');
  const per = c?.kind === 'yearly' ? L('yıl', 'year', 'Jahr', 'año', 'an', 'ano') : L('ay', 'month', 'Monat', 'mes', 'mois', 'mês');
  const perks = [
    L('Hiç reklam yok', 'No ads at all', 'Keine Werbung', 'Sin anuncios', 'Aucune publicité', 'Sem anúncios'),
    L('Doktoruna sınırsız PDF rapor', 'Unlimited PDF reports for your orthodontist', 'Unbegrenzte PDF-Berichte für die Praxis', 'Informes PDF ilimitados', 'Rapports PDF illimités', 'Relatórios PDF ilimitados'),
    L('Önce ve şimdi fotoğraf karşılaştırma', 'Before and now photo comparison', 'Vorher-jetzt-Fotovergleich', 'Comparar fotos antes y ahora', 'Comparaison photo avant/maintenant', 'Comparar fotos antes e agora'),
    L('30 günlük grafik ve tüm geçmiş', '30-day chart and full history', '30-Tage-Diagramm und ganzer Verlauf', 'Gráfico de 30 días e historial', 'Graphique 30 jours et historique', 'Gráfico de 30 dias e histórico'),
    L('Gece ve Kiraz görünümleri', 'Night and Cherry themes', 'Themen Nacht und Kirsche', 'Temas Noche y Cereza', 'Thèmes Nuit et Cerise', 'Temas Noite e Cereja'),
  ];
  return (
    <Page visible={visible} onClose={onClose} title="Smilo Pro">
      <View style={{ gap: 22 }}>
        <T kind="big">{L('Gülüşüne giden yolu kolaylaştır', 'Make the road to your smile easier', 'Dein Weg zum Lächeln, leichter', 'Haz más fácil el camino a tu sonrisa', 'Facilite le chemin vers ton sourire', 'Facilite o caminho até seu sorriso')}</T>
        <View style={{ gap: 12 }}>
          {perks.map((x) => (
            <View key={x} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={16} color={C.ink} stroke={3} /></View>
              <T kind="bold" style={{ flex: 1 }}>{x}</T>
            </View>
          ))}
        </View>
        <View style={{ gap: 10 }}>
          {plans === null ? <ActivityIndicator color={C.ink} /> : !plans.length ? (
            <><T>{L('App Store’a şu an ulaşılamıyor.', 'The App Store can’t be reached right now.', 'Der App Store ist gerade nicht erreichbar.', 'No se puede conectar con el App Store.', 'L’App Store est injoignable.', 'Não foi possível acessar a App Store.')}</T><Btn kind="light" label={L('Yeniden dene', 'Try again', 'Erneut versuchen', 'Reintentar', 'Réessayer', 'Tentar de novo')} onPress={load} /></>
          ) : plans.map((p) => {
            const on = p.sku === sel;
            return (
              <Pressable key={p.sku} onPress={() => { tap(); setSel(p.sku); }} accessibilityRole="radio" accessibilityState={{ selected: on }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, padding: 16, borderWidth: 2.5, borderColor: on ? C.main : C.line }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? C.main : C.ink2, backgroundColor: on ? C.main : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={14} color="#fff" stroke={3} /> : null}</View>
                <View style={{ flex: 1 }}><T kind="bold">{names[p.kind]}</T><T kind="small">{sub(p)}</T></View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <T kind="bold">{p.price}</T>
                  {p.kind === 'yearly' && save > 0 ? <View style={{ backgroundColor: C.main, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}><Text style={{ fontFamily: F.bold, fontSize: 12, color: C.mainInk }}>{L(`%${save} daha ucuz`, `Save ${save}%`, `${save} % günstiger`, `Ahorra ${save} %`, `-${save} %`, `Economize ${save}%`)}</Text></View> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        {c ? (
          <View style={{ gap: 10 }}>
            <Btn busy={busy} label={c.kind === 'life' ? L('Ömür boyu al', 'Buy lifetime', 'Für immer kaufen', 'Comprar para siempre', 'Acheter à vie', 'Comprar vitalício') : L('Pro’ya geç', 'Get Pro', 'Pro holen', 'Hazte Pro', 'Passer à Pro', 'Assinar o Pro')}
              onPress={async () => { setBusy(true); const ok = await buy(c); setBusy(false); if (ok) onClose(); }} />
            <T kind="small" center>{c.kind === 'life' ? L(`Bir kez ${c.price} ödersin.`, `You pay ${c.price} once.`, `Du zahlst einmal ${c.price}.`, `Pagas ${c.price} una vez.`, `Tu paies ${c.price} une fois.`, `Você paga ${c.price} uma vez.`)
              : L(`${c.price}/${per}. İptal etmezsen kendiliğinden yenilenir.`, `${c.price}/${per}. Renews automatically until cancelled.`, `${c.price}/${per}. Verlängert sich automatisch bis zur Kündigung.`, `${c.price}/${per}. Se renueva hasta que canceles.`, `${c.price}/${per}. Renouvelé automatiquement jusqu’à annulation.`, `${c.price}/${per}. Renova automaticamente até você cancelar.`)}</T>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 22 }}>
          {([
            [L('Geri yükle', 'Restore', 'Wiederherstellen', 'Restaurar', 'Restaurer', 'Restaurar'), () => restore().then((ok) => (ok ? onClose() : Alert.alert(L('Etkin satın alım bulunamadı', 'No active purchase found', 'Kein aktiver Kauf gefunden', 'No hay compras activas', 'Aucun achat actif', 'Nenhuma compra ativa'))))],
            [L('Koşullar', 'Terms', 'Bedingungen', 'Condiciones', 'Conditions', 'Termos'), () => Linking.openURL(TERMS_URL)],
            [L('Gizlilik', 'Privacy', 'Datenschutz', 'Privacidad', 'Confidentialité', 'Privacidade'), () => Linking.openURL(PRIVACY_URL)],
          ] as [string, () => void][]).map(([a, fn]) => <Pressable key={a} onPress={fn} hitSlop={12} accessibilityRole="link"><T kind="small" style={{ textDecorationLine: 'underline' }}>{a}</T></Pressable>)}
        </View>
      </View>
    </Page>
  );
}
