"""Almanca, İspanyolca, Fransızca ve Portekizce mağaza yazıları (ortak alanlar İngilizce dosyadan alınır)."""
import json

base = json.load(open('store/appstore-en.json'))
terms = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
L = {
'de-DE': dict(file='de', name="Smilo: Zahnschiene & Aligner", subtitle="Tragezeit-Timer und Retainer",
 keywords="zahnspange,unsichtbar,kieferorthopädie,zähne,22,stunden,tracker,wechsel,erinnerung,lächeln,foto",
 promo="Tragezeit mit einem Tipp erfassen, 22 Stunden am Tag schaffen und keinen Schienenwechsel verpassen.",
 desc="""Trägst du Aligner? Die Behandlung wirkt nur, wenn du sie 20 bis 22 Stunden am Tag trägst. Smilo zählt für dich mit.

Ein Tipp beim Herausnehmen, ein Tipp beim Einsetzen. Smilo zeigt die heutige Tragezeit, erinnert dich, wenn die Schienen zu lange draußen sind, und sagt dir, wann die nächste Schiene dran ist.

• Großer Rein/Raus-Knopf und Tagesziel-Ring
• Live-Timer auf dem Sperrbildschirm und in der Dynamic Island
• Erinnerung nach 15, 30, 45 oder 60 Minuten
• Erinnerung am Wechseltag und abends für den Retainer
• Schiene 9 von 24, Wechseldatum, voraussichtliches Ende
• Diagramm, 7-Tage-Durchschnitt, Serie
• Lächel-Fototagebuch, Vorher-jetzt-Vergleich (Pro)
• PDF-Bericht für die Praxis (Pro)
• Retainer-Modus nach der Behandlung

Kein Konto. Deine Daten und Fotos bleiben auf deinem Handy.

SMILO PRO: keine Werbung, unbegrenzte PDF-Berichte, Fotovergleich, 30-Tage-Diagramm, Themen Nacht und Kirsche. Monatlich, jährlich oder einmalig für immer.

Abos verlängern sich automatisch, wenn sie nicht mindestens 24 Stunden vor Ablauf gekündigt werden. Verwalten und kündigen in den App-Store-Einstellungen.

Smilo ist kein Medizinprodukt. Folge immer dem Rat deiner Praxis.

Support: gizem_kiraz35@hotmail.com
Nutzungsbedingungen: """ + terms),
'es-ES': dict(file='es', name="Smilo: Alineadores y Retenedor", subtitle="Tiempo de uso y recordatorios",
 keywords="ortodoncia,invisible,brackets,dientes,férula,22,horas,cambio,sonrisa,foto,temporizador,dental,noche",
 promo="Registra el uso de tus alineadores con un toque, llega a 22 horas al día y no te saltes ningún cambio.",
 desc="""¿Llevas alineadores? El tratamiento solo funciona si los usas de 20 a 22 horas al día. Smilo lleva la cuenta por ti.

Un toque al quitarlos para comer y otro al ponértelos. Smilo muestra el uso de hoy, te avisa si llevan demasiado tiempo fuera y te recuerda cuándo toca la siguiente férula.

• Gran botón de poner/quitar y anillo de meta diaria
• Contador en vivo en la pantalla bloqueada y en la Dynamic Island
• Aviso a los 15, 30, 45 o 60 minutos
• Recordatorio el día de cambio y cada noche para el retenedor
• Férula 9 de 24, fecha del cambio, fin estimado
• Gráfico, media de 7 días y racha
• Diario de fotos de sonrisa, comparación antes y ahora (Pro)
• Informe PDF para tu ortodoncista (Pro)
• Modo retenedor tras el tratamiento

Sin cuenta. Tus datos y fotos se quedan en tu teléfono.

SMILO PRO: sin anuncios, informes PDF ilimitados, comparación de fotos, gráfico de 30 días, temas Noche y Cereza. Mensual, anual o pago único para siempre.

Las suscripciones se renuevan automáticamente salvo que se cancelen al menos 24 horas antes del final del periodo. Gestiónalas en los ajustes de tu cuenta del App Store.

Smilo no es un dispositivo médico. Sigue siempre a tu ortodoncista.

Soporte: gizem_kiraz35@hotmail.com
Términos de uso: """ + terms),
'fr-FR': dict(file='fr', name="Smilo: Gouttières Aligneurs", subtitle="Suivi du port et contention",
 keywords="orthodontie,invisible,appareil,dentaire,dents,22,heures,rappel,changement,sourire,photo,minuteur",
 promo="Note le port de tes gouttières d’un geste, atteins 22 heures par jour et ne rate aucun changement.",
 desc="""Tu portes des gouttières ? Le traitement ne marche que si tu les portes 20 à 22 heures par jour. Smilo compte pour toi.

Un geste quand tu les retires pour manger, un autre quand tu les remets. Smilo affiche le port du jour, te prévient si elles restent retirées trop longtemps et te rappelle le jour de la gouttière suivante.

• Gros bouton mettre/retirer et anneau d’objectif quotidien
• Minuteur en direct sur l’écran verrouillé et la Dynamic Island
• Rappel après 15, 30, 45 ou 60 minutes
• Rappel le jour du changement et chaque soir pour la contention
• Gouttière 9 sur 24, date du changement, fin estimée
• Graphique, moyenne sur 7 jours et série
• Journal photo du sourire, comparaison avant/maintenant (Pro)
• Rapport PDF pour ton orthodontiste (Pro)
• Mode contention après le traitement

Pas de compte. Tes données et photos restent sur ton téléphone.

SMILO PRO : sans pub, rapports PDF illimités, comparaison photo, graphique sur 30 jours, thèmes Nuit et Cerise. Mensuel, annuel ou paiement unique à vie.

Les abonnements se renouvellent automatiquement sauf annulation au moins 24 heures avant la fin de la période. Gère-les dans les réglages de ton compte App Store.

Smilo n’est pas un dispositif médical. Suis toujours l’avis de ton orthodontiste.

Assistance : gizem_kiraz35@hotmail.com
Conditions d’utilisation : """ + terms),
'pt-BR': dict(file='pt', name="Smilo: Alinhadores e Contenção", subtitle="Tempo de uso e lembretes",
 keywords="ortodontia,invisível,aparelho,dentes,placa,22,horas,troca,sorriso,foto,timer,dental,noite",
 promo="Registre o uso dos alinhadores com um toque, chegue às 22 horas por dia e não perca nenhuma troca.",
 desc="""Usa alinhadores? O tratamento só funciona se você usar de 20 a 22 horas por dia. O Smilo conta por você.

Um toque ao tirar para comer, outro ao colocar de volta. O Smilo mostra o uso de hoje, avisa quando ficam fora por tempo demais e lembra o dia do próximo alinhador.

• Botão grande de colocar/tirar e anel da meta diária
• Cronômetro ao vivo na tela bloqueada e na Dynamic Island
• Aviso após 15, 30, 45 ou 60 minutos
• Lembrete no dia da troca e toda noite para a contenção
• Alinhador 9 de 24, data da troca, fim estimado
• Gráfico, média de 7 dias e sequência
• Diário de fotos do sorriso, comparação antes e agora (Pro)
• Relatório em PDF para seu ortodontista (Pro)
• Modo contenção após o tratamento

Sem conta. Seus dados e fotos ficam no seu celular.

SMILO PRO: sem anúncios, relatórios PDF ilimitados, comparação de fotos, gráfico de 30 dias, temas Noite e Cereja. Mensal, anual ou pagamento único vitalício.

As assinaturas renovam automaticamente, a menos que sejam canceladas pelo menos 24 horas antes do fim do período. Gerencie nos ajustes da sua conta da App Store.

O Smilo não é um dispositivo médico. Siga sempre seu ortodontista.

Suporte: gizem_kiraz35@hotmail.com
Termos de uso: """ + terms),
}
for loc, d in L.items():
    assert len(d['name']) <= 30 and len(d['subtitle']) <= 30 and len(d['keywords']) <= 100 and len(d['promo']) <= 170, loc
    tw = set(w.lower().strip(':&') for w in (d['name'] + ' ' + d['subtitle']).split())
    print(loc, len(d['name']), len(d['subtitle']), len(d['keywords']), 'tekrar:', [k for k in d['keywords'].split(',') if k.lower() in tw])
    out = dict(base, locale=loc, name=d['name'], subtitle=d['subtitle'], promotionalText=d['promo'], keywords=d['keywords'], description=d['desc'])
    json.dump(out, open(f"store/appstore-{d['file']}.json", 'w'), ensure_ascii=False, indent=2)
