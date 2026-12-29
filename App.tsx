import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { refreshAll, toggle } from './src/actions';
import { Banner, initAds } from './src/ads';
import { runTour } from './src/deneme';
import { HistoryTab } from './src/HistoryTab';
import { HomeTab } from './src/HomeTab';
import { L } from './src/i18n';
import { Icon } from './src/icons';
import { Onboarding } from './src/Onboarding';
import { Paywall } from './src/Paywall';
import { addPhoto, PhotosTab } from './src/PhotosTab';
import { initPurchases } from './src/premium';
import { askReviewOnce } from './src/review';
import { SettingsTab } from './src/SettingsTab';
import { getState, loadState, useStore } from './src/store';
import { applyTheme, C, F } from './src/theme';
import { tap } from './src/ui';
import { lastDays } from './src/wear';

SplashScreen.preventAutoHideAsync().catch(() => {});
export type Tab = 'home' | 'history' | 'photos' | 'settings';

let lastLink = 0;
export default function App() {
  const [fonts, err] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const [loaded, setLoaded] = useState(false);
  const ready = loaded && (fonts || !!err);
  const onboarded = useStore((s) => s.onboarded);
  const theme = useStore((s) => s.theme);
  const [tab, setTab] = useState<Tab>('home');
  const [pay, setPay] = useState(false);
  applyTheme(theme);

  // Kilit ekranı düğmesi ve canlı sayaç: smilo://toggle
  const onUrl = useCallback((url?: string | null) => {
    if (!url || !getState().onboarded) return;
    if (/^smilo:\/\/toggle/.test(url) && Date.now() - lastLink > 2500) { lastLink = Date.now(); setTab('home'); toggle(); }
  }, []);
  useEffect(() => {
    (async () => {
      await loadState();
      applyTheme(getState().theme);
      setLoaded(true);
      initPurchases();
      if (getState().onboarded) {
        initAds();
        refreshAll().catch(() => {});
        // İlk başarı: dün hedef tuttuysa puan iste (bir kez)
        const days = lastDays(getState(), 2);
        if (days[0]?.met === true) askReviewOnce(3000);
      }
      Linking.getInitialURL().then(onUrl).catch(() => {});
      if (process.env.EXPO_PUBLIC_DENEME === '1') runTour({ tab: setTab, pay: setPay });
    })();
    const link = Linking.addEventListener('url', (e) => onUrl(e.url));
    const app = AppState.addEventListener('change', (st) => { if (st === 'active' && getState().onboarded) refreshAll().catch(() => {}); });
    return () => { link.remove(); app.remove(); };
  }, [onUrl]);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { if (loaded && onboarded) initAds(); }, [loaded, onboarded]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.paper }} />;

  const tabs: [Tab, string, string][] = [
    ['home', 'tooth', L('Bugün', 'Today', 'Heute', 'Hoy', 'Aujourd’hui', 'Hoje')],
    ['history', 'chart', L('Geçmiş', 'History', 'Verlauf', 'Historial', 'Historique', 'Histórico')],
    ['photos', 'camera', L('Fotoğraflar', 'Photos', 'Fotos', 'Fotos', 'Photos', 'Fotos')],
    ['settings', 'gear', L('Ayarlar', 'Settings', 'Optionen', 'Ajustes', 'Réglages', 'Ajustes')],
  ];
  return (
    <SafeAreaProvider key={theme}>
      <StatusBar style={C.dark ? 'light' : 'dark'} />
      <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
        {!onboarded ? <Onboarding /> : (
          <>
            <ScrollView key={tab} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: 12, paddingBottom: 40, gap: 18, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
              {tab !== 'home' ? <Text style={{ fontFamily: F.black, fontSize: 28, color: C.ink, letterSpacing: -0.5 }} accessibilityRole="header">{tabs.find((x) => x[0] === tab)![2]}</Text> : null}
              {tab === 'home' ? <HomeTab onPhoto={() => { addPhoto('camera').then((ok) => { if (ok) setTab('photos'); }); }} /> : null}
              {tab === 'history' ? <HistoryTab onPro={() => setPay(true)} /> : null}
              {tab === 'photos' ? <PhotosTab onPro={() => setPay(true)} /> : null}
              {tab === 'settings' ? <SettingsTab onPro={() => setPay(true)} /> : null}
            </ScrollView>
            {tab === 'home' || tab === 'history' ? <Banner /> : null}
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 6, backgroundColor: C.paper }}>
              {tabs.map(([k, icon, label]) => {
                const on = tab === k;
                return (
                  <Pressable key={k} onPress={() => { tap(); setTab(k); }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 52, justifyContent: 'center' }}>
                    <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14, backgroundColor: on ? C.mainSoft : 'transparent' }}><Icon name={icon} size={23} color={on ? C.ink : C.ink2} /></View>
                    <Text style={{ fontFamily: on ? F.bold : F.body, fontSize: 12, color: on ? C.ink : C.ink2 }} maxFontSizeMultiplier={1.2}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </SafeAreaView>
      <Paywall visible={pay} onClose={() => setPay(false)} />
    </SafeAreaProvider>
  );
}
