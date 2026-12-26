import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { L } from './i18n';
import { messageFor, send } from './share';
import { ensurePerson, removePerson, renamePerson, useStore, type Person } from './store';
import { C, F } from './theme';
import { Btn, Card, Mark, Page, RoundBtn, T } from './ui';

export function PeopleTab() {
  const people = useStore((s) => s.people);
  const tasks = useStore((s) => s.tasks);
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<Person | null>(null);
  const add = () => { if (name.trim()) { ensurePerson(name); setName(''); } };
  return (
    <View style={{ gap: 18 }}>
      <T>{L('Buraya eklediğin adlar konuşmada daha kolay tanınır.', 'Names you add here are easier to recognise in a conversation.', 'Namen, die hier stehen, werden im Gespräch besser erkannt.', 'Los nombres que añadas aquí se reconocen mejor.', 'Les prénoms ajoutés ici sont mieux reconnus.')}</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TextInput value={name} onChangeText={setName} onSubmitEditing={add} autoCapitalize="words" returnKeyType="done" placeholder={L('Ad yaz', 'Type a name', 'Name eingeben', 'Escribe un nombre', 'Écris un prénom')} placeholderTextColor={C.ink2} style={{ flex: 1, minWidth: 0, minHeight: 52, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink }} />
        <RoundBtn icon="plus" size={52} bg={C.ink} color="#fff" label={L('Ekle', 'Add', 'Hinzufügen', 'Añadir', 'Ajouter')} onPress={add} />
      </View>
      {people.map((p) => {
        const open = tasks.filter((t) => t.who === p.id && !t.done);
        return (
          <Card key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 6, paddingLeft: 3 }}>
              <Mark pen={p.pen} style={{ fontSize: 19 }}>{p.name}</Mark>
              <T kind="small">{open.length ? L(`${open.length} açık görev`, `${open.length} open`, `${open.length} offen`, `Pendientes: ${open.length}`, `${open.length} en cours`) : L('Açık görevi yok', 'Nothing open', 'Nichts offen', 'Nada pendiente', 'Rien en cours')}</T>
            </View>
            {open.length ? <RoundBtn icon="send" bg={C.ink} color="#fff" label={L(`${p.name} kişisine gönder`, `Send to ${p.name}`, `An ${p.name} senden`, `Enviar a ${p.name}`, `Envoyer à ${p.name}`)} onPress={() => send(messageFor(p.name, open))} /> : null}
            <RoundBtn icon="pen" bg={C.paper} label={L('Düzenle', 'Edit', 'Bearbeiten', 'Editar', 'Modifier')} onPress={() => setEdit(p)} />
          </Card>
        );
      })}
      <Page visible={!!edit} onClose={() => setEdit(null)} title={L('Kişi', 'Person', 'Person', 'Persona', 'Personne')} footer={edit ? <><Btn label={L('Kaydet', 'Save', 'Sichern', 'Guardar', 'Enregistrer')} disabled={!edit.name.trim()} onPress={() => { renamePerson(edit.id, edit.name.trim()); setEdit(null); }} /><Btn kind="danger" label={L('Kişiyi sil', 'Remove person', 'Person entfernen', 'Eliminar persona', 'Supprimer')} onPress={() => Alert.alert(L('Kişi silinsin mi?', 'Remove this person?', 'Person entfernen?', '¿Eliminar persona?', 'Supprimer cette personne ?'), L('Görevleri kalır, sahibi boş olur.', 'Their tasks stay without an owner.', 'Die Aufgaben bleiben ohne Person.', 'Sus tareas se quedan sin asignar.', 'Ses tâches restent sans personne.'), [{ text: L('Vazgeç', 'Cancel', 'Abbrechen', 'Cancelar', 'Annuler'), style: 'cancel' }, { text: L('Sil', 'Remove', 'Entfernen', 'Eliminar', 'Supprimer'), style: 'destructive', onPress: () => { removePerson(edit.id); setEdit(null); } }])} /></> : null}>
        <TextInput value={edit?.name ?? ''} onChangeText={(n) => setEdit((e) => (e ? { ...e, name: n } : e))} accessibilityLabel={L('Ad', 'Name', 'Name', 'Nombre', 'Prénom')} style={{ minHeight: 60, backgroundColor: C.card, borderRadius: 16, padding: 16, fontFamily: F.black, fontSize: 24, color: C.ink }} />
      </Page>
    </View>
  );
}
