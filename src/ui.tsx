import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { L } from './i18n';
import { Icon } from './icons';
import { C, F } from './theme';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export const cheer = () => { if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };

export function T({ children, style, kind = 'body', numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; kind?: 'big' | 'h' | 'bold' | 'body' | 'small' | 'read'; numberOfLines?: number }) {
  return <Text style={[st[kind], style]} numberOfLines={numberOfLines} maxFontSizeMultiplier={1.5} accessibilityRole={kind === 'big' || kind === 'h' ? 'header' : undefined}>{children}</Text>;
}
export function Btn({ label, onPress, icon, kind = 'ink', style, busy, disabled }: { label: string; onPress: () => void; icon?: string; kind?: 'ink' | 'pen' | 'light' | 'danger'; style?: StyleProp<ViewStyle>; busy?: boolean; disabled?: boolean }) {
  const bg = { ink: C.ink, pen: C.yellow, light: C.card, danger: 'transparent' }[kind];
  const col = { ink: '#fff', pen: C.ink, light: C.ink, danger: C.red }[kind];
  const off = busy || disabled;
  return (
    <Pressable onPress={() => { if (off) return; tap(); onPress(); }} accessibilityRole="button" accessibilityState={{ busy, disabled }} style={({ pressed }) => [st.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed || busy ? 0.7 : 1 }, style]}>
      {icon ? <Icon name={icon} size={20} color={col} /> : null}
      <Text style={[st.btnTxt, { color: col }]} numberOfLines={2} maxFontSizeMultiplier={1.3}>{label}</Text>
    </Pressable>
  );
}
export function RoundBtn({ icon, label, onPress, size = 44, bg = C.card, color = C.ink, fill }: { icon: string; label: string; onPress: () => void; size?: number; bg?: string; color?: string; fill?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={size * 0.48} color={color} fill={fill} />
    </Pressable>
  );
}
export function Chip({ label, on, onPress, pen, icon }: { label: string; on?: boolean; onPress: () => void; pen?: string; icon?: string }) {
  const bg = on ? (pen ?? C.ink) : C.card;
  const col = on && !pen ? '#fff' : C.ink;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[st.chip, { backgroundColor: bg, borderColor: on ? bg : C.line }]}>
      {pen && !on ? <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: pen }} /> : null}
      {icon ? <Icon name={icon} size={16} color={col} /> : null}
      <Text style={[st.chipTxt, { color: col }]} maxFontSizeMultiplier={1.3}>{label}</Text>
    </Pressable>
  );
}
/** Fosforlu kalemle çizilmiş kısa metin: kişi adı ve sayı vurgusu */
export function Mark({ children, pen, style }: { children: ReactNode; pen: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={{ alignSelf: 'flex-start', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: -3, right: -3, top: '16%', bottom: '10%', backgroundColor: pen, borderRadius: 3, transform: [{ skewX: '-8deg' }] }} />
      <Text style={[{ fontFamily: F.bold, fontSize: 14, color: C.ink, paddingHorizontal: 3 }, style]} maxFontSizeMultiplier={1.4}>{children}</Text>
    </View>
  );
}
export function Row({ title, sub, right, onPress, danger }: { title: string; sub?: string; right?: ReactNode; onPress?: () => void; danger?: boolean }) {
  const body = (
    <>
      <View style={{ flex: 1, gap: 2 }}><T kind="bold" style={danger ? { color: C.red } : null}>{title}</T>{sub ? <T kind="small">{sub}</T> : null}</View>
      {right ?? (onPress ? <Icon name="chev" size={18} color={C.ink2} /> : null)}
    </>
  );
  return onPress ? <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" style={({ pressed }) => [st.row, pressed && { opacity: 0.6 }]}>{body}</Pressable> : <View style={st.row}>{body}</View>;
}
export const Toggle = ({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) => <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: C.ink, false: C.line }} thumbColor="#fff" />;
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[st.card, style]}>{children}</View>;

export function Page({ visible, onClose, title, children, right, footer, bg = C.paper, scroll = true }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode; right?: ReactNode; footer?: ReactNode; bg?: string; scroll?: boolean }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <StatusBar style="dark" />
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
          <View style={st.head}>
            <RoundBtn icon="close" label={L('Kapat', 'Close', 'Schließen', 'Cerrar', 'Fermer')} onPress={onClose} size={42} />
            <Text style={st.headTxt} numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityRole="header">{title}</Text>
            <View style={{ minWidth: 42, alignItems: 'flex-end' }}>{right}</View>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={st.scroll}>{children}</ScrollView> : children}
            {footer ? <View style={st.foot}>{footer}</View> : null}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
const st = StyleSheet.create({
  big: { fontFamily: F.black, fontSize: 32, lineHeight: 37, letterSpacing: -0.7, color: C.ink },
  h: { fontFamily: F.black, fontSize: 20, lineHeight: 26, color: C.ink },
  bold: { fontFamily: F.bold, fontSize: 16.5, lineHeight: 22, color: C.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  small: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink2 },
  read: { fontFamily: F.read, fontSize: 18.5, lineHeight: 29, color: C.ink },
  btn: { minHeight: 52, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontFamily: F.bold, fontSize: 16.5, textAlign: 'center', flexShrink: 1 },
  chip: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: 11, borderWidth: 1.5 },
  chipTxt: { fontFamily: F.bold, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, gap: 10 },
  headTxt: { flex: 1, textAlign: 'center', fontFamily: F.bold, fontSize: 17, color: C.ink },
  scroll: { padding: 18, paddingBottom: 48, width: '100%', maxWidth: 620, alignSelf: 'center' },
  foot: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10, gap: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.paper, width: '100%', maxWidth: 620, alignSelf: 'center' },
});
