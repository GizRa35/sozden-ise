import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { SchibstedGrotesk_500Medium } from '@expo-google-fonts/schibsted-grotesk/500Medium';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk/700Bold';
import { SchibstedGrotesk_800ExtraBold } from '@expo-google-fonts/schibsted-grotesk/800ExtraBold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Banner, initAds } from './src/ads';
import { onOpenTask, planNotifs } from './src/calendar';
import { runTour } from './src/deneme';
import { Detail } from './src/Detail';
import { addFile } from './src/addFile';
import { HomeTab } from './src/HomeTab';
import { L } from './src/i18n';
import { Icon } from './src/icons';
import { Onboarding } from './src/Onboarding';
import { Paywall } from './src/Paywall';
import { PeopleTab } from './src/PeopleTab';
import { initPurchases } from './src/premium';
import { Recorder } from './src/Recorder';
import { SettingsTab } from './src/SettingsTab';
import { getState, loadState, useStore } from './src/store';
import { TasksTab } from './src/TasksTab';
import { C, F } from './src/theme';
import { T, tap } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});
export type Tab = 'home' | 'tasks' | 'people' | 'settings';

export default function App() {
  const [fonts, err] = useFonts({ Newsreader_400Regular, SchibstedGrotesk_500Medium, SchibstedGrotesk_700Bold, SchibstedGrotesk_800ExtraBold });
  const [loaded, setLoaded] = useState(false);
  const ready = loaded && (fonts || !!err);
  const onboarded = useStore((s) => s.onboarded);
  const [tab, setTab] = useState<Tab>('home');
  const [open, setOpen] = useState<string | null>(null);
  const [rec, setRec] = useState(false);
  const [recName, setRecName] = useState<string | undefined>();
  const [pay, setPay] = useState(false);
  // iPhone aynı anda iki tam ekran pencere açmaz: biri kapanınca ötekini aç
  const swap = useCallback((fn: () => void) => setTimeout(fn, 480), []);

  // Bildirim ya da kilit ekranı düğmesi: açık pencereyi kapatıp kaydı başlat
  const startRec = useCallback((name?: string) => { setPay(false); setOpen(null); setRecName(name); setTab('home'); setTimeout(() => setRec(true), 600); }, []);
  const onUrl = useCallback((url?: string | null) => {
    if (!url || !getState().onboarded) return;
    if (/^sozdenise:\/\/kaydet/.test(url)) startRec();
    else if (url.startsWith('file:')) addFile(url).then((id) => { setRec(false); setTab('home'); setTimeout(() => setOpen(id), 600); }).catch(() => {});
  }, [startRec]);
  useEffect(() => {
    let off = () => {};
    (async () => {
      await loadState();
      setLoaded(true);
      initPurchases();
      if (getState().onboarded) initAds();
      planNotifs(false).catch(() => {});
      off = onOpenTask((id) => { if (getState().recs.some((r) => r.id === id)) setOpen(id); else setTab('tasks'); }, startRec);
      Linking.getInitialURL().then(onUrl).catch(() => {});
      if (process.env.EXPO_PUBLIC_DENEME === '1') runTour({ tab: setTab, open: setOpen, pay: setPay });
    })();
    const link = Linking.addEventListener('url', (e) => onUrl(e.url));
    // Uygulama her açıldığında takvimdeki yeni toplantılar da planlanır
    const app = AppState.addEventListener('change', (s) => { if (s === 'active' && getState().meet) planNotifs(false).catch(() => {}); });
    return () => { off(); link.remove(); app.remove(); };
  }, [onUrl, startRec]);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { if (loaded && onboarded) initAds(); }, [loaded, onboarded]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.paper }} />;

  const tabs: [Tab, string, string][] = [
    ['home', 'wave', L('Kayıtlar', 'Record', 'Aufnahmen', 'Grabar', 'Enregistrer')],
    ['tasks', 'tasks', L('Görevler', 'Tasks', 'Aufgaben', 'Tareas', 'Tâches')],
    ['people', 'users', L('Kişiler', 'People', 'Personen', 'Personas', 'Personnes')],
    ['settings', 'gear', L('Ayarlar', 'Settings', 'Optionen', 'Ajustes', 'Réglages')],
  ];
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
        {!onboarded ? <Onboarding onSample={(id) => swap(() => setOpen(id))} /> : (
          <>
            <ScrollView key={tab} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: 12, paddingBottom: 40, gap: 18, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
              {tab !== 'home' ? <T kind="big">{tabs.find((x) => x[0] === tab)![2]}</T> : null}
              {tab === 'home' ? <HomeTab onRecord={() => { setRecName(undefined); setRec(true); }} onOpen={setOpen} onPro={() => setPay(true)} /> : null}
              {tab === 'tasks' ? <TasksTab /> : null}
              {tab === 'people' ? <PeopleTab /> : null}
              {tab === 'settings' ? <SettingsTab onPro={() => setPay(true)} /> : null}
            </ScrollView>
            {tab === 'home' || tab === 'tasks' ? <Banner /> : null}
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 6 }}>
              {tabs.map(([k, icon, label]) => {
                const on = tab === k;
                return (
                  <Pressable key={k} onPress={() => { tap(); setTab(k); }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 52, justifyContent: 'center' }}>
                    <View style={{ paddingHorizontal: 14, paddingVertical: 3, borderRadius: 6, backgroundColor: on ? C.yellow : 'transparent' }}><Icon name={icon} size={23} color={on ? C.ink : C.ink2} /></View>
                    <Text style={{ fontFamily: on ? F.bold : F.body, fontSize: 12, color: on ? C.ink : C.ink2 }} maxFontSizeMultiplier={1.2}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </SafeAreaView>
      <Recorder visible={rec} name={recName} onClose={() => setRec(false)} onDone={(r) => { setRec(false); swap(() => setOpen(r.id)); }} />
      <Detail id={open} onClose={() => setOpen(null)} onLimit={() => { setOpen(null); swap(() => setPay(true)); }} />
      <Paywall visible={pay} onClose={() => setPay(false)} />
    </SafeAreaProvider>
  );
}
