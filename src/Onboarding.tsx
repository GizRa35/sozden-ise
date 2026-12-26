import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { LANGS } from './engine/text';
import { L, LANG_NAMES } from './i18n';
import { sampleRec } from './sample';
import { setState, useStore } from './store';
import { C, F, ME_PEN, PENS } from './theme';
import { Btn, Chip, Mark, T } from './ui';

export function Onboarding({ onSample }: { onSample: (id: string) => void }) {
  const [step, setStep] = useState(0);
  const speech = useStore((s) => s.speech);
  const H = ({ children, pen }: { children: string; pen: string }) => <Text style={{ backgroundColor: pen }}>{children}</Text>;
  const finish = (sample: boolean) => { setState({ onboarded: true }); if (sample) onSample(sampleRec().id); };
  return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'space-between', maxWidth: 560, width: '100%', alignSelf: 'center' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 26, paddingVertical: 20 }}>
        {step === 0 ? (
          <>
            <Text style={{ fontFamily: F.read, fontSize: 25, lineHeight: 41, color: C.ink }} maxFontSizeMultiplier={1.2}>
              {L('Satışlar iyi gitti. ', 'Sales went well. ', 'Der Verkauf lief gut. ', 'Las ventas fueron bien. ', 'Les ventes vont bien. ')}
              <H pen={PENS[0]}>{L('Ayşe cumaya kadar sunumu hazırlasın.', 'Sarah needs to prepare the slides by Friday.', 'Anna muss bis Freitag die Präsentation vorbereiten.', 'Laura tiene que preparar la presentación para el viernes.', 'Camille doit préparer la présentation d’ici vendredi.')}</H>{' '}
              <H pen={ME_PEN}>{L('Ben de bütçeyi güncelleyeceğim.', 'I’ll update the budget.', 'Ich werde das Budget aktualisieren.', 'Voy a actualizar el presupuesto.', 'Je vais mettre à jour le budget.')}</H>
            </Text>
            <T kind="big">{L('Toplantıda konuşulan iş, listede kalsın', 'What was agreed in the meeting ends up on a list', 'Was besprochen wurde, landet auf der Liste', 'Lo que se habló en la reunión queda en una lista', 'Ce qui est dit en réunion finit sur une liste')}</T>
            <T>{L('Kaydet, konuş, bitir. Sözden İşe yapılacakları bulur, kişiye ve tarihe bağlar.', 'Record, talk, finish. Sözden İşe finds what to do, who does it and by when.', 'Aufnehmen, reden, fertig. Sözden İşe findet Aufgaben, Personen und Termine.', 'Graba, habla y termina. Sözden İşe encuentra qué hacer, quién y cuándo.', 'Enregistre, parle, termine. Sözden İşe trouve quoi faire, qui et quand.')}</T>
          </>
        ) : (
          <>
            <T kind="big">{L('Toplantıda hangi dil konuşuluyor?', 'Which language do you speak in meetings?', 'Welche Sprache sprecht ihr?', '¿En qué idioma habláis?', 'Quelle langue parlez-vous ?')}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>{LANGS.map((l) => <Chip key={l} label={LANG_NAMES[l]} on={speech === l} onPress={() => setState({ speech: l })} />)}</View>
            <View style={{ gap: 10, paddingLeft: 3 }}>
              <Mark pen={PENS[2]} style={{ fontSize: 18 }}>{L('Ses telefonundan çıkmaz', 'Audio never leaves your phone', 'Audio bleibt auf dem iPhone', 'El audio no sale del teléfono', 'L’audio reste sur ton iPhone')}</Mark>
              <T>{L('Kayıt da analiz de telefonunda yapılır. Hesap açman gerekmez.', 'Recording and analysis both happen on your phone. No account needed.', 'Aufnahme und Analyse laufen auf dem iPhone. Kein Konto nötig.', 'La grabación y el análisis se hacen en tu teléfono. Sin cuenta.', 'L’enregistrement et l’analyse se font sur ton iPhone. Sans compte.')}</T>
              <Mark pen={PENS[1]} style={{ fontSize: 18, marginTop: 8 }}>{L('Önce haber ver', 'Tell people first', 'Sag vorher Bescheid', 'Avisa antes', 'Préviens d’abord')}</Mark>
              <T>{L('Toplantıyı kaydetmeden önce oradakilere söyle ve izinlerini al. Birçok yerde bu yasal bir zorunluluk.', 'Let everyone know and get their consent before you record. In many places the law requires it.', 'Informiere alle und hole ihre Zustimmung ein. Vielerorts ist das Pflicht.', 'Informa a todos y pide su consentimiento. En muchos lugares es obligatorio.', 'Informe tout le monde et demande leur accord. C’est souvent obligatoire.')}</T>
            </View>
          </>
        )}
      </ScrollView>
      <View style={{ gap: 10 }}>
        {step === 0 ? <Btn kind="pen" label={L('Devam', 'Continue', 'Weiter', 'Continuar', 'Continuer')} onPress={() => setStep(1)} /> : (
          <>
            <Btn kind="pen" label={L('Örnek toplantıyla dene', 'Try a sample meeting', 'Mit Beispiel testen', 'Probar con un ejemplo', 'Essayer un exemple')} onPress={() => finish(true)} />
            <Btn kind="light" label={L('Doğrudan başla', 'Go straight in', 'Direkt loslegen', 'Empezar ya', 'Commencer')} onPress={() => finish(false)} />
          </>
        )}
      </View>
    </View>
  );
}
