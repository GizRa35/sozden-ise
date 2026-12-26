import { lang, L } from './i18n';
import { getState, setState, uid, type Rec } from './store';

/** Kullanıcı kayıt yapmadan sonucu görebilsin diye örnek toplantı metni (gerçek motorla çözülür) */
export function sampleRec(): Rec {
  const old = getState().recs.find((r) => r.sample);
  if (old) return old;
  const lines = L(
    "Herkese günaydın, geçen haftaki satışlar beklediğimizden iyi gitti. Ayşe cumaya kadar sunumu hazırlasın. Müşteri fiyat listesini de sordu. Mehmet yarın saat 3'te müşteriyi arayacak. Ben bütçe tablosunu güncelleyeceğim. Yeni ofis konusunu sonra konuşuruz. Elif'in sözleşmeyi avukata göndermesi lazım, pazartesiye kadar. Bir de web sitesindeki fiyatları düzeltmemiz gerekiyor.",
    "Good morning everyone, sales went better than we expected last week. Sarah needs to prepare the slides by Friday. The client also asked about the price list. Tom will call the client tomorrow at 3 pm. I'll update the budget sheet. The new office can wait. Emma has to send the contract to the lawyer by Monday. We should fix the prices on the website.",
    'Guten Morgen zusammen, der Verkauf lief letzte Woche besser als erwartet. Anna muss bis Freitag die Präsentation vorbereiten. Der Kunde hat auch nach der Preisliste gefragt. Jonas soll morgen um 15 Uhr den Kunden anrufen. Ich werde die Budgettabelle aktualisieren. Laura muss bis Montag den Vertrag zum Anwalt schicken. Wir müssen die Preise auf der Website korrigieren.',
    'Buenos días a todos, las ventas fueron mejor de lo esperado. Laura tiene que preparar la presentación para el viernes. El cliente también preguntó por la lista de precios. Carlos va a llamar al cliente mañana a las 3. Voy a actualizar el presupuesto. Elena tiene que enviar el contrato al abogado antes del lunes. Hay que corregir los precios de la página web.',
    "Bonjour à tous, les ventes ont été meilleures que prévu la semaine dernière. Camille doit préparer la présentation d'ici vendredi. Le client a aussi demandé la liste des prix. Thomas doit appeler le client demain à 15h. Je vais mettre à jour le budget. Julie doit envoyer le contrat à l'avocat avant lundi. Il faut corriger les prix sur le site.",
  );
  const rec: Rec = { id: uid(), title: L('Örnek: Pazartesi toplantısı', 'Sample: Monday meeting', 'Beispiel: Montagsrunde', 'Ejemplo: reunión del lunes', 'Exemple : réunion du lundi'), createdAt: Date.now(), duration: 0, file: null, lang, status: 'waiting', text: lines, marks: [], smart: false, sample: true };
  setState((s) => ({ recs: [rec, ...s.recs] }));
  return rec;
}
