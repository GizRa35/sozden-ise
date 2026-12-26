import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { useRewarded } from './ads';
import { FREE_PER_MONTH, PRIVACY_URL, TERMS_URL } from './config';
import { L } from './i18n';
import { Icon } from './icons';
import { buy, getPlans, restore, type Plan } from './premium';
import { leftOf, setState, useStore } from './store';
import { C } from './theme';
import { Btn, Mark, Page, T, tap } from './ui';

function money(amount: number, like: string) {
  const n = amount.toFixed(2);
  return like.replace(/[\d.,\s]*\d/, /\d,\d{2}(?!\d)/.test(like) ? n.replace('.', ',') : n);
}
export function Paywall({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const left = useStore(leftOf);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onReward = useCallback(() => { setState((s) => ({ bonus: s.bonus + 1 })); onClose(); }, [onClose]);
  const ad = useRewarded(visible, onReward);
  const load = useCallback(() => { setPlans(null); getPlans().then((p) => { setPlans(p); setSel(p[0]?.sku ?? null); }); }, []);
  useEffect(() => { if (visible) load(); }, [visible, load]);
  const m = plans?.find((p) => p.kind === 'monthly');
  const y = plans?.find((p) => p.kind === 'yearly');
  const c = plans?.find((p) => p.sku === sel);
  const save = m && y && m.amount > 0 ? Math.round((1 - y.amount / (m.amount * 12)) * 100) : 0;
  const names = { monthly: L('Aylık', 'Monthly', 'Monatlich', 'Mensual', 'Mensuel'), yearly: L('Yıllık', 'Yearly', 'Jährlich', 'Anual', 'Annuel'), life: L('Ömür boyu', 'Lifetime', 'Für immer', 'Para siempre', 'À vie') };
  const sub = (p: Plan) => p.kind === 'yearly' ? L(`Ayda ${money(p.amount / 12, p.price)}`, `${money(p.amount / 12, p.price)} a month`, `${money(p.amount / 12, p.price)} im Monat`, `${money(p.amount / 12, p.price)} al mes`, `${money(p.amount / 12, p.price)} par mois`) : p.kind === 'life' ? L('Tek ödeme, abonelik yok', 'Pay once, no subscription', 'Einmal zahlen, kein Abo', 'Un solo pago', 'Un seul paiement') : L('İstediğin zaman iptal et', 'Cancel anytime', 'Jederzeit kündbar', 'Cancela cuando quieras', 'Annulable à tout moment');
  const per = c?.kind === 'yearly' ? L('yıl', 'year', 'Jahr', 'año', 'an') : L('ay', 'month', 'Monat', 'mes', 'mois');
  return (
    <Page visible={visible} onClose={onClose} title="Sözden İşe Pro">
      <View style={{ gap: 24 }}>
        <T kind="big">{left > 0 ? L('Her toplantıya yetsin', 'Be ready for every meeting', 'Bereit für jede Besprechung', 'Listo para cada reunión', 'Prêt pour chaque réunion') : L(`Bu ayki ${FREE_PER_MONTH} ücretsiz hakkın bitti`, `You’ve used your ${FREE_PER_MONTH} free analyses`, `Deine ${FREE_PER_MONTH} Gratis-Analysen sind weg`, `Usaste tus ${FREE_PER_MONTH} análisis gratis`, `Tes ${FREE_PER_MONTH} analyses gratuites sont utilisées`)}</T>
        <View style={{ gap: 12 }}>
          {[L('Sınırsız kayıt ve metin analizi', 'Unlimited recordings and texts', 'Unbegrenzt Aufnahmen und Texte', 'Grabaciones y textos sin límite', 'Enregistrements et textes illimités'), L('Hiç reklam yok', 'No ads at all', 'Keine Werbung', 'Sin anuncios', 'Aucune publicité')].map((x) => (
            <View key={x} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Icon name="check" size={22} stroke={3} /><T kind="bold" style={{ flex: 1 }}>{x}</T></View>
          ))}
        </View>
        <View style={{ gap: 10 }}>
          {plans === null ? <ActivityIndicator color={C.ink} /> : !plans.length ? (
            <><T>{L('App Store’a şu an ulaşılamıyor.', 'The App Store can’t be reached right now.', 'Der App Store ist gerade nicht erreichbar.', 'No se puede conectar con el App Store.', 'L’App Store est injoignable.')}</T><Btn kind="light" label={L('Yeniden dene', 'Try again', 'Erneut versuchen', 'Reintentar', 'Réessayer')} onPress={load} /></>
          ) : plans.map((p) => {
            const on = p.sku === sel;
            return (
              <Pressable key={p.sku} onPress={() => { tap(); setSel(p.sku); }} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[st.plan, on && { borderColor: C.ink }]}>
                <View style={[st.radio, on && { backgroundColor: C.ink }]}>{on ? <Icon name="check" size={14} color="#fff" stroke={3} /> : null}</View>
                <View style={{ flex: 1 }}><T kind="bold">{names[p.kind]}</T><T kind="small">{sub(p)}</T></View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}><T kind="bold">{p.price}</T>{p.kind === 'yearly' && save > 0 ? <Mark pen={C.yellow}>{L(`%${save} daha ucuz`, `${save}% less`, `${save} % günstiger`, `${save} % menos`, `${save} % de moins`)}</Mark> : null}</View>
              </Pressable>
            );
          })}
        </View>
        {c ? (
          <View style={{ gap: 10 }}>
            <Btn busy={busy} label={c.kind === 'life' ? L('Ömür boyu al', 'Buy lifetime', 'Für immer kaufen', 'Comprar para siempre', 'Acheter à vie') : L('Pro’ya geç', 'Get Pro', 'Pro holen', 'Hazte Pro', 'Passer à Pro')} onPress={async () => { setBusy(true); const ok = await buy(c); setBusy(false); if (ok) onClose(); }} />
            <T kind="small" style={{ textAlign: 'center' }}>{c.kind === 'life' ? L(`Bir kez ${c.price} ödersin.`, `You pay ${c.price} once.`, `Du zahlst einmal ${c.price}.`, `Pagas ${c.price} una vez.`, `Tu paies ${c.price} une fois.`) : L(`${c.price}/${per}. İptal etmezsen kendiliğinden yenilenir.`, `${c.price}/${per}. Renews automatically until cancelled.`, `${c.price}/${per}. Verlängert sich automatisch bis zur Kündigung.`, `${c.price}/${per}. Se renueva hasta que canceles.`, `${c.price}/${per}. Renouvelé automatiquement jusqu’à annulation.`)}</T>
          </View>
        ) : null}
        {ad.ready ? <Btn kind="light" icon="play" label={L('Reklam izle, 1 analiz hakkı kazan', 'Watch an ad, get 1 more analysis', 'Werbung ansehen, 1 Analyse erhalten', 'Mira un anuncio y gana 1 análisis', 'Regarde une pub, gagne 1 analyse')} onPress={ad.show} /> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 22 }}>
          {([[L('Geri yükle', 'Restore', 'Wiederherstellen', 'Restaurar', 'Restaurer'), () => restore().then((ok) => (ok ? onClose() : Alert.alert(L('Etkin satın alım bulunamadı', 'No active purchase found', 'Kein aktiver Kauf gefunden', 'No hay compras activas', 'Aucun achat actif'))))], [L('Koşullar', 'Terms', 'Bedingungen', 'Condiciones', 'Conditions'), () => Linking.openURL(TERMS_URL)], [L('Gizlilik', 'Privacy', 'Datenschutz', 'Privacidad', 'Confidentialité'), () => Linking.openURL(PRIVACY_URL)]] as [string, () => void][]).map(([a, fn]) => <Pressable key={a} onPress={fn} hitSlop={12} accessibilityRole="link"><T kind="small" style={{ textDecorationLine: 'underline' }}>{a}</T></Pressable>)}
        </View>
      </View>
    </Page>
  );
}
const st = StyleSheet.create({
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 2.5, borderColor: C.card },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
});
