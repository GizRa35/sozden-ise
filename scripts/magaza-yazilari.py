"""Mağaza yazılarını store/appstore-*.json dosyalarına yazar; karakter sınırlarını ve kelime tekrarını denetler."""
import json,re
M="gizem_kiraz35@hotmail.com";EULA="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
A={}
A['tr']=('tr','Sözden İşe: Sesli Not ve Görev','Toplantı Kaydı, Yazıya Dökme','Toplantıyı kaydet, kim ne zamana kadar ne yapacak listelensin. Ses telefonundan çıkmaz.',
'ses,kaydedici,tutanak,deşifre,hatırlatıcı,takvim,yapılacaklar,listesi,konuşma,metin,ekip,ajanda',
"""Toplantı bitti, kim ne yapacaktı? Sözden İşe konuşmayı kaydeder, içindeki işleri bulur, kişilere ve tarihlere bağlar.

"Ayşe cumaya kadar sunumu hazırlasın" dendiğinde listende şu yazar: Sunumu hazırla, Ayşe, Cuma.

NASIL ÇALIŞIR?
1. Kaydı başlat ve konuş. Ekran kilitliyken de kayıt sürer.
2. Bitir. Toplantı kaydı yazıya dökülür, görevler ayıklanır.
3. Kontrol et, düzelt, tek dokunuşla takvime ekle.

SESLİ NOTTAN GÖREV LİSTESİ
• Görevi, yapacak kişiyi ve son tarihi bulur
• "Yarın saat 3'te", "haftaya salı", "ay sonuna kadar" gibi sözleri tarihe çevirir
• Görevin hangi cümleden çıktığını metinde renkle işaretler
• Paylaş menüsünden Zoom kaydı, ses dosyası ya da yapıştırdığın metni de çözer

KAYDI UNUTMA
• Takvimindeki toplantı başlarken bildirim gelir, dokununca kayıt başlar
• Zoom, Teams ve Google Meet toplantılarını tanır
• Kilit ekranına tek dokunuşluk kayıt düğmesi ekle

GÖREV DAĞITIMI
• Her kişinin görevleri ayrı listede
• Kişiye kendi listesini mesajla gönder
• iPhone Takvim'e ya da Anımsatıcılar'a ekle
• Zamanı gelince bildirim al

SES TELEFONUNDAN ÇIKMAZ
Kayıt, yazıya dökme ve görev ayıklama telefonunda yapılır. Hesap açılmaz, sunucuya ses gönderilmez.

KONUŞMA DİLLERİ
Türkçe, İngilizce, Almanca, İspanyolca, Fransızca.

BİLMEN GEREKENLER
• En iyi sonuç, Apple Intelligence destekleyen iPhone'larda alınır. Diğerlerinde temel ayıklama çalışır; işleri kişinin adıyla ve net söylemek sonucu iyileştirir.
• Uygulama sesten kimin konuştuğunu ayırt etmez, konuşmada geçen adlara bakar.
• Toplantıyı kaydetmeden önce katılanlardan izin al.

ÜCRETSİZ VE PRO
Her ay 3 analiz ücretsiz. Pro ile analizler sınırsız, reklam yok. Aylık, yıllık ya da tek ödemeyle ömür boyu.

Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse kendiliğinden yenilenir. App Store hesabından yönetebilir ve iptal edebilirsin.

Destek: {M}
Kullanım koşulları: {E}""")
A['en']=('en-US','Sözden İşe: Voice Notes, Tasks','Meeting Recorder & Transcript','Record the meeting and get a list of who does what, by when. Audio never leaves your phone.',
'speech,to,text,action,items,minutes,dictation,todo,reminder,calendar,team,memo,assistant,organizer',
"""The meeting is over. Who was doing what? Sözden İşe records the conversation, finds the tasks in it, and links them to people and dates.

When someone says "Sarah needs to prepare the slides by Friday", your list shows: Prepare the slides, Sarah, Friday.

HOW IT WORKS
1. Start recording and talk. It keeps going while the screen is locked.
2. Finish. The meeting is transcribed and the action items are picked out.
3. Check, edit, and add them to your calendar in one tap.

FROM VOICE NOTES TO A TASK LIST
• Finds the task, the person and the deadline
• Turns "tomorrow at 3 pm" or "next Tuesday" into a real date
• Highlights the sentence each task came from
• Works with Zoom recordings, audio files and pasted text too

NEVER FORGET TO RECORD
• Get a notification when a meeting in your calendar starts, tap it to record
• Recognises Zoom, Teams and Google Meet meetings
• Add a one-tap record button to your Lock Screen

SHARE THE WORK
• A separate list for each person
• Send people their own tasks in a message
• Add to Calendar or Reminders
• Get notified when something is due

AUDIO STAYS ON YOUR PHONE
Recording, transcription and task detection happen on your iPhone. No account, and no audio is sent to a server.

SPOKEN LANGUAGES
English, Turkish, German, Spanish, French.

GOOD TO KNOW
• Results are best on iPhones that support Apple Intelligence. Others use basic detection, so say tasks clearly and use names.
• The app does not tell voices apart. It uses the names spoken in the conversation.
• Ask everyone for consent before you record.

FREE AND PRO
3 analyses a month are free. Pro is unlimited with no ads. Monthly, yearly, or lifetime with one payment.

Subscriptions renew automatically unless cancelled at least 24 hours before the period ends. Manage or cancel in your App Store account.

Support: {M}
Terms: {E}""")
A['de']=('de-DE','Sözden İşe: Sprachnotiz & ToDo','Meeting aufnehmen, Protokoll','Besprechung aufnehmen und sehen, wer was bis wann macht. Audio bleibt auf dem iPhone.',
'diktiergerät,transkription,aufgaben,besprechung,text,erinnerung,kalender,team,liste,sprache,memo',
"""Die Besprechung ist vorbei. Wer macht was? Sözden İşe nimmt das Gespräch auf, findet die Aufgaben und ordnet sie Personen und Terminen zu.

Aus „Anna muss bis Freitag die Präsentation vorbereiten“ wird: Die Präsentation vorbereiten, Anna, Freitag.

• Aufnahme läuft auch bei gesperrtem Display
• Erkennt Aufgabe, Person und Termin
• Markiert den Satz im Transkript
• Fügt Aufgaben zu Kalender oder Erinnerungen hinzu
• Schickt jeder Person ihre eigene Liste
• Erinnert zu Beginn von Zoom-, Teams- und Meet-Terminen im Kalender ans Aufnehmen
• Aufnahmeknopf für den Sperrbildschirm
• Funktioniert auch mit Audiodateien und Text

Aufnahme und Analyse laufen auf dem iPhone. Kein Konto, kein Audio auf einem Server.

Sprachen: Deutsch, Englisch, Türkisch, Spanisch, Französisch.

Gut zu wissen: Am besten klappt es auf iPhones mit Apple Intelligence. Andere nutzen eine einfache Erkennung. Die App unterscheidet keine Stimmen, sie achtet auf genannte Namen. Hole vor der Aufnahme die Zustimmung aller ein.

3 Analysen im Monat sind kostenlos. Pro ist unbegrenzt und ohne Werbung: monatlich, jährlich oder einmalig für immer.

Abos verlängern sich automatisch, wenn sie nicht mindestens 24 Stunden vor Ablauf gekündigt werden. Verwaltung im App-Store-Konto.

Support: {M}
Nutzungsbedingungen: {E}""")
A['es']=('es-ES','Sözden İşe: Notas de Voz','Grabar Reuniones y Tareas','Graba la reunión y mira quién hace qué y para cuándo. El audio no sale del teléfono.',
'transcribir,audio,texto,grabadora,acta,recordatorio,calendario,equipo,lista,pendientes,dictado',
"""La reunión terminó. ¿Quién hacía qué? Sözden İşe graba la conversación, encuentra las tareas y las une a personas y fechas.

De «Laura tiene que preparar la presentación para el viernes» sale: Preparar la presentación, Laura, viernes.

• Sigue grabando con la pantalla bloqueada
• Encuentra la tarea, la persona y la fecha
• Marca la frase en la transcripción
• Añade las tareas a Calendario o Recordatorios
• Envía a cada persona su propia lista
• Te avisa al empezar las reuniones de Zoom, Teams y Meet de tu calendario
• Botón de grabar en la pantalla de bloqueo
• También funciona con archivos de audio y texto

La grabación y el análisis se hacen en el iPhone. Sin cuenta y sin enviar audio a un servidor.

Idiomas: español, inglés, turco, alemán, francés.

Ten en cuenta: funciona mejor en iPhone con Apple Intelligence. Los demás usan una detección básica. La app no distingue voces, usa los nombres que se dicen. Pide permiso a todos antes de grabar.

3 análisis gratis al mes. Pro no tiene límite ni anuncios: mensual, anual o un solo pago para siempre.

La suscripción se renueva sola si no se cancela al menos 24 horas antes de que termine el periodo. Gestiónala en tu cuenta del App Store.

Ayuda: {M}
Condiciones: {E}""")
A['fr']=('fr-FR','Sözden İşe: Notes Vocales','Réunion, Tâches et Rappels','Enregistre la réunion et vois qui fait quoi, et pour quand. L’audio reste sur ton iPhone.',
'transcription,audio,texte,dictaphone,compte,rendu,calendrier,équipe,liste,enregistreur,dictée,mémo',
"""La réunion est finie. Qui devait faire quoi ? Sözden İşe enregistre la conversation, trouve les tâches et les relie aux personnes et aux dates.

« Camille doit préparer la présentation d’ici vendredi » devient : Préparer la présentation, Camille, vendredi.

• L’enregistrement continue écran verrouillé
• Trouve la tâche, la personne et l’échéance
• Surligne la phrase dans la transcription
• Ajoute les tâches au Calendrier ou aux Rappels
• Envoie à chacun sa propre liste
• Te prévient au début des réunions Zoom, Teams et Meet de ton calendrier
• Bouton d’enregistrement sur l’écran verrouillé
• Fonctionne aussi avec un fichier audio ou un texte

L’enregistrement et l’analyse se font sur l’iPhone. Sans compte, aucun audio envoyé à un serveur.

Langues : français, anglais, turc, allemand, espagnol.

À savoir : le résultat est meilleur sur les iPhone compatibles Apple Intelligence. Les autres utilisent une détection simple. L’app ne distingue pas les voix, elle utilise les prénoms prononcés. Demande l’accord de tous avant d’enregistrer.

3 analyses gratuites par mois. Pro est illimité et sans pub : mensuel, annuel ou à vie en un paiement.

L’abonnement se renouvelle automatiquement sauf annulation au moins 24 heures avant la fin de la période. Gestion dans ton compte App Store.

Assistance : {M}
Conditions : {E}""")
for k,(loc,n,s,promo,kw,desc) in A.items():
    d=dict(locale=loc,name=n,subtitle=s,promotionalText=promo,keywords=kw,description=desc.replace('{M}',M).replace('{E}',EULA),privacyPolicyUrl="https://gizra35.github.io/foodlens-legal/sozdenise-gizlilik.html",supportUrl="https://gizra35.github.io",marketingUrl="https://gizra35.github.io")
    w=lambda x:{y.lower() for y in re.findall(r'\w{3,}',x)}
    dup=(w(n)&w(s))|(w(kw)&(w(n)|w(s)))
    print(k,'başlık',len(n),'alt',len(s),'anahtar',len(kw),'tekrar',dup or 'yok')
    assert len(n)<=30 and len(s)<=30 and len(kw)<=100 and len(promo)<=170 and not dup
    if k=='tr': d.update(copyright='2026 Gizem Kiraz Kaya',primaryCategory='PRODUCTIVITY',secondaryCategory='BUSINESS',territories=[],review=dict(contactFirstName='Gizem',contactLastName='Kiraz Kaya',contactEmail=M,demoAccountRequired=False,notes='No login. To see results without recording, tap "Try a sample meeting" on first launch.\n\nSpeech is transcribed on device (SpeechAnalyzer, or SFSpeechRecognizer with requiresOnDeviceRecognition). Tasks are found with Foundation Models or built-in rules. No audio or text is sent to a server.\n\nThe audio background mode is only used to continue a recording the user started. Onboarding tells users to get consent before recording others.\n\nADS: optional rewarded ad and a banner, non-personalized, no tracking. PURCHASES: sozdenise_aylik, sozdenise_yillik, sozdenise_omur (Settings > Get Pro).'))
    json.dump(d,open(f'store/appstore-{k}.json','w'),ensure_ascii=False,indent=2)
