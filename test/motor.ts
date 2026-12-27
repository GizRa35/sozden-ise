import { extractTasks, checkAi } from '../src/engine/extract';
import { parseWhen } from '../src/engine/dates';
import type { Lang } from '../src/engine/text';
const now = new Date(2026, 11, 30, 10, 0); // Çarşamba
const f = (n: number | null) => (n === null ? '-' : new Date(n).toLocaleString('sv').slice(0, 16));
let bad = 0;
const when = (l: Lang, s: string, want: string) => { const r = parseWhen(s, l, now); const g = r ? f(r.due) : '-'; if (g !== want) { bad++; console.log('TARİH HATA', l, s, '→', g, 'beklenen', want); } };
when('tr', 'cumaya kadar bitsin', '2027-01-01 09:00'); when('tr', 'yarın saat 3te', '2026-12-31 15:00'); when('tr', "yarın saat 15:30'da", '2026-12-31 15:30');
when('tr', 'haftaya salı', '2027-01-05 09:00'); when('tr', 'haftaya bakarız', '2027-01-04 09:00'); when('tr', '3 gün içinde', '2027-01-02 09:00'); when('tr', 'iki hafta sonra', '2027-01-13 09:00');
when('tr', "15 Ocak'a kadar", '2027-01-15 09:00'); when('tr', "ayın 5'inde", '2027-01-05 09:00'); when('tr', 'pazartesi sabah 10.30', '2027-01-04 09:00'.replace('09:00', '10:30')); when('tr', 'ay sonuna kadar', '2026-12-31 09:00');
when('tr', 'pazartesiye', '2027-01-04 09:00'); when('tr', 'pazar günü', '2027-01-03 09:00'); when('tr', 'saat iki buçukta', '2026-12-30 14:30'); when('tr', 'perşembe öğleden sonra', '2026-12-31 14:00'); when('tr', 'yarın akşam sekizde', '2026-12-31 18:00');
when('tr', 'bütçe tablosu', '-'); when('tr', 'pazarlama ekibi', '-'); when('tr', 'müşteri aradı', '-'); when('tr', 'iki saat sonra', '2026-12-30 12:00');
when('en', 'by Friday', '2027-01-01 09:00'); when('en', 'next Tuesday at 3 pm', '2027-01-05 15:00'); when('en', 'in two weeks', '2027-01-13 09:00'); when('en', 'January 15th', '2027-01-15 09:00'); when('en', 'tomorrow morning', '2026-12-31 09:00'); when('en', 'maybe we may', '-');
when('de', 'bis Freitag', '2027-01-01 09:00'); when('de', 'morgen um 14 Uhr', '2026-12-31 14:00'); when('de', 'in drei Tagen', '2027-01-02 09:00'); when('de', 'nächste Woche', '2027-01-04 09:00');
when('es', 'mañana por la mañana', '2026-12-31 09:00'); when('es', 'para el viernes a las 4', '2027-01-01 16:00'); when('es', 'el 15 de enero', '2027-01-15 09:00');
when('fr', "d'ici vendredi", '2027-01-01 09:00'); when('fr', 'demain à 14h30', '2026-12-31 14:30'); when('fr', 'dans deux semaines', '2027-01-13 09:00');
const T: [Lang, string][] = [
  ['tr', "Ayşe Cuma'ya kadar sunumu hazırlasın Mehmet yarın saat 3:00'te müşteriyi arayacak ben bütçeyi güncelleyeceğim"],
  ['tr', "arkadaşlar hoş geldiniz geçen hafta satışlar iyi gitti Ayşe sen cumaya kadar raporu hazırla sonra Mehmet müşteriyle görüşsün fiyat listesini de güncellememiz lazım Elif'in sözleşmeyi pazartesiye kadar göndermesi gerekiyor depoyu temizleyelim yarın hava güzel olacak"],
  ['tr', "Herkese günaydın. Geçen hafta satışlar iyi gitti. Ayşe cumaya kadar sunumu hazırlasın. Mehmet Bey de yarın saat 3'te müşteriyi arayacak. Ben bütçe tablosunu güncelleyeceğim. Hava bugün çok güzel. Elif'in sözleşmeyi avukata göndermesi lazım, 15 Ocak'a kadar. Bir de web sitesindeki fiyatları düzeltmemiz gerekiyor. Burak, haftaya salı için toplantı odasını ayarlar mısın? Ahmet'e teşekkür ederim. Sence yetişir mi? Yarın yağmur yağacak galiba. Zeynep raporu yazsın, Can da kontrol etsin. Faturaları ödemeyi unutmayalım."],
  ['tr', 'tamam arkadaşlar o zaman ayşe sen cumaya kadar sunumu hazırla. mehmet müşteriyle yarın görüşecek. ben de faturayı keserim. stokları kontrol etmemiz lazım. Selin Hanım teklifi pazartesiye kadar göndersin. depoyu kim sayacak. toplantıyı perşembeye alalım. Olsun bakalım. Bu ürün yeni müşteri getirecek. Projeyi teslim edeceğiz ay sonunda.'],
  ['en', "Good morning everyone. Sales went well last week. Sarah needs to prepare the slides by Friday. Tom will call the client tomorrow at 3 pm. I'll update the budget. Can you send the contract to Mike, please? We should fix the prices on the website next week. The weather will be nice. What should we do about it?"],
  ['de', 'Guten Morgen. Anna muss bis Freitag die Präsentation vorbereiten. Ich werde morgen den Kunden anrufen. Kannst du bitte den Vertrag schicken? Das Wetter ist schön.'],
  ['es', 'Buenos días. Laura tiene que preparar la presentación para el viernes. Voy a llamar al cliente mañana a las 4. Hay que revisar el presupuesto. Hace buen tiempo.'],
  ['fr', "Bonjour à tous. Camille doit préparer la présentation d'ici vendredi. Je vais appeler le client demain à 14h. Il faut revoir le budget. N'oublie pas d'envoyer le contrat."],
];
for (const [l, t] of T) { console.log('==', l); for (const x of extractTasks(t, l, ['Can'], now)) console.log(`  ${x.title}  | ${x.who ? (x.who.kind === 'me' ? 'BEN' : x.who.name) : '-'} | ${f(x.due)}`); }
console.log(checkAi([{ title: 'Uzaya git', person: 'Elon', when: '', quote: 'roket fırlatılacak' }, { title: 'Sunumu hazırla', person: 'Ayşe', when: 'cumaya kadar', quote: 'Ayşe cumaya kadar sunumu hazırlasın' }], T[0][1], 0, 'tr', [], now).map((x) => [x.title, x.who, f(x.due)]));
console.log(bad ? `${bad} tarih hatası` : 'tarihler tamam');
