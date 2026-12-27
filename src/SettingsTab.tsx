import { useEffect, useState } from 'react';
import { Alert, Linking, View } from 'react-native';

import type { AiState, SpeechState } from '../modules/soz-analiz';
import { deviceStatus } from './analyze';
import { planNotifs } from './calendar';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from './config';
import { LANGS } from './engine/text';
import { dropAudio } from './files';
import { L, LANG_NAMES } from './i18n';
import { meetingsOn } from './HomeTab';
import { restore, usePurchased } from './premium';
import { getState, setState, useStore } from './store';
import { Btn, Card, Chip, Row, T, Toggle } from './ui';

export function SettingsTab({ onPro }: { onPro: () => void }) {
  const s = useStore((x) => x);
  const pro = usePurchased();
  const [dev, setDev] = useState<{ speech: SpeechState; ai: AiState } | null>(null);
  useEffect(() => { deviceStatus(s.speech).then(setDev); }, [s.speech]);
  const ai = dev && {
    ready: L('Bu iPhone’da çalışıyor. Dolaylı söylenen işleri de anlar.', 'Works on this iPhone. It also understands indirect requests.', 'Läuft auf diesem iPhone und versteht auch Indirektes.', 'Funciona en este iPhone. También entiende peticiones indirectas.', 'Fonctionne sur cet iPhone. Comprend aussi les demandes indirectes.'),
    off: L('iPhone Ayarlar’dan Apple Intelligence’ı açarsan kullanılır.', 'Turn on Apple Intelligence in iPhone Settings to use it.', 'Schalte Apple Intelligence in den Einstellungen ein.', 'Activa Apple Intelligence en Ajustes para usarlo.', 'Active Apple Intelligence dans Réglages.'),
    downloading: L('Apple Intelligence hazırlanıyor. O zamana kadar temel ayıklama çalışır.', 'Apple Intelligence is getting ready. Basic detection works until then.', 'Apple Intelligence wird vorbereitet. Bis dahin läuft die einfache Erkennung.', 'Apple Intelligence se está preparando. Mientras, funciona la detección básica.', 'Apple Intelligence se prépare. La détection simple fonctionne en attendant.'),
    language: L('Seçtiğin dilde henüz yok, temel ayıklama kullanılır.', 'Not available in this language yet, basic detection is used.', 'In dieser Sprache noch nicht verfügbar.', 'Aún no disponible en este idioma.', 'Pas encore disponible dans cette langue.'),
    unsupported: L('Bu iPhone desteklemiyor, temel ayıklama kullanılır. İşleri net söylemek sonucu iyileştirir.', 'This iPhone doesn’t support it, basic detection is used. Saying tasks clearly helps.', 'Dieses iPhone unterstützt es nicht. Klare Sätze helfen.', 'Este iPhone no lo admite. Decir las tareas con claridad ayuda.', 'Cet iPhone ne le prend pas en charge. Des phrases claires aident.'),
  }[dev.ai];
  const wipe = () => Alert.alert(L('Her şey silinsin mi?', 'Delete everything?', 'Alles löschen?', '¿Borrar todo?', 'Tout supprimer ?'), L('Bütün kayıtlar, metinler, görevler ve kişiler telefondan silinir. Geri alınamaz.', 'All recordings, texts, tasks and people are removed. This can’t be undone.', 'Alle Aufnahmen, Texte, Aufgaben und Personen werden gelöscht. Das lässt sich nicht rückgängig machen.', 'Se borran todas las grabaciones, textos, tareas y personas. No se puede deshacer.', 'Tous les enregistrements, textes, tâches et personnes seront supprimés. Action irréversible.'), [
    { text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler'), style: 'cancel' },
    { text: L('Hepsini sil', 'Delete all', 'Alles löschen', 'Borrar todo', 'Tout supprimer'), style: 'destructive', onPress: () => { getState().recs.forEach((r) => dropAudio(r.file)); setState({ recs: [], tasks: [], people: [] }); planNotifs(false).catch(() => {}); } },
  ]);
  return (
    <View style={{ gap: 26 }}>
      {pro ? <Card><T kind="bold">{L('Pro açık. Analizler sınırsız, reklam yok.', 'Pro is on. Unlimited analyses, no ads.', 'Pro ist aktiv. Unbegrenzt, ohne Werbung.', 'Pro activo. Sin límite ni anuncios.', 'Pro actif. Illimité, sans pub.')}</T></Card> : <Btn kind="pen" label={L('Pro’ya geç: sınırsız analiz, reklamsız', 'Get Pro: unlimited, no ads', 'Pro holen: unbegrenzt, ohne Werbung', 'Hazte Pro: sin límite ni anuncios', 'Passer à Pro : illimité, sans pub')} onPress={onPro} />}
      <View style={{ gap: 10 }}>
        <T kind="h">{L('Konuşma dili', 'Spoken language', 'Gesprochene Sprache', 'Idioma hablado', 'Langue parlée')}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{LANGS.map((l) => <Chip key={l} label={LANG_NAMES[l]} on={s.speech === l} onPress={() => setState({ speech: l })} />)}</View>
      </View>
      <Card style={{ paddingVertical: 6 }}>
        <Row title={L('Akıllı ayıklama', 'Smart detection', 'Intelligente Erkennung', 'Detección inteligente', 'Détection intelligente')} sub={ai || undefined} right={dev?.ai === 'ready' ? <Toggle value={s.smart} onChange={(smart) => setState({ smart })} label={L('Akıllı ayıklama', 'Smart detection', 'Intelligente Erkennung', 'Detección inteligente', 'Détection intelligente')} /> : <View />} />
        <Row title={L('Toplantı başlarken hatırlat', 'Remind me when a meeting starts', 'Bei Besprechungsbeginn erinnern', 'Avisar al empezar una reunión', 'Prévenir au début des réunions')} sub={L('Takvimine telefonunda bakılır. Kilit ekranına “Kaydı başlat” düğmesi de ekleyebilirsin.', 'Your calendar is checked on your phone. You can also add a “Start recording” button to the Lock Screen.', 'Dein Kalender wird auf dem iPhone geprüft. Auch als Knopf auf dem Sperrbildschirm.', 'Tu calendario se mira en el teléfono. También puedes añadir un botón a la pantalla de bloqueo.', 'Ton calendrier est lu sur l’iPhone. Tu peux aussi ajouter un bouton à l’écran verrouillé.')} right={<Toggle value={s.meet} label={L('Toplantı hatırlatması', 'Meeting reminders', 'Besprechungserinnerung', 'Avisos de reunión', 'Rappels de réunion')} onChange={(v) => { if (v) meetingsOn(); else { setState({ meet: false, meetAsked: true }); planNotifs(false).catch(() => {}); } }} />} />
        <Row title={L('Zamanı gelince bildir', 'Notify when due', 'Bei Fälligkeit erinnern', 'Avisar cuando toque', 'Prévenir à l’échéance')} right={<Toggle value={s.notify} label={L('Bildirimler', 'Notifications', 'Mitteilungen', 'Avisos', 'Notifications')} onChange={(notify) => { setState({ notify }); planNotifs(notify).catch(() => {}); }} />} />
      </Card>
      <View style={{ gap: 10 }}>
        <T kind="h">{L('Görevler nereye eklensin?', 'Where should tasks go?', 'Wohin mit den Aufgaben?', '¿Dónde añadir las tareas?', 'Où ajouter les tâches ?')}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip icon="cal" label={L('Takvim', 'Calendar', 'Kalender', 'Calendario', 'Calendrier')} on={s.target === 'calendar'} onPress={() => setState({ target: 'calendar' })} />
          <Chip icon="bell" label={L('Anımsatıcılar', 'Reminders', 'Erinnerungen', 'Recordatorios', 'Rappels')} on={s.target === 'reminders'} onPress={() => setState({ target: 'reminders' })} />
        </View>
      </View>
      <Card style={{ paddingVertical: 6 }}>
        <Row title={L('Satın alımı geri yükle', 'Restore purchases', 'Käufe wiederherstellen', 'Restaurar compras', 'Restaurer les achats')} onPress={() => restore().then((ok) => Alert.alert(ok ? L('Pro geri yüklendi', 'Pro restored', 'Pro wiederhergestellt', 'Pro restaurado', 'Pro restauré') : L('Etkin satın alım bulunamadı', 'No active purchase found', 'Kein aktiver Kauf gefunden', 'No hay compras activas', 'Aucun achat actif')))} />
        <Row title={L('Destek', 'Support', 'Support', 'Ayuda', 'Assistance')} sub={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=S%C3%B6zden%20%C4%B0%C5%9Fe`)} />
        <Row title={L('Gizlilik politikası', 'Privacy policy', 'Datenschutz', 'Privacidad', 'Confidentialité')} onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Row title={L('Kullanım koşulları', 'Terms of use', 'Nutzungsbedingungen', 'Condiciones', 'Conditions')} onPress={() => Linking.openURL(TERMS_URL)} />
        <Row danger title={L('Bütün verilerimi sil', 'Delete all my data', 'Alle Daten löschen', 'Borrar todos mis datos', 'Supprimer mes données')} onPress={wipe} />
      </Card>
      <T kind="small">{L('Ses kayıtların ve metinlerin telefonundan çıkmaz. Hesap ya da sunucu yok.', 'Your recordings and texts never leave your phone. No account, no server.', 'Aufnahmen und Texte bleiben auf deinem iPhone. Kein Konto, kein Server.', 'Tus grabaciones y textos no salen del teléfono. Sin cuenta ni servidor.', 'Tes enregistrements et textes restent sur ton iPhone. Ni compte, ni serveur.')}</T>
    </View>
  );
}
