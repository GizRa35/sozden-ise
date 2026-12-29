import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { L } from './i18n';
import { Icon } from './icons';
import { C, F } from './theme';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

type Kind = 'big' | 'h' | 'bold' | 'body' | 'small';
const SIZE: Record<Kind, [number, string, number]> = { big: [28, F.black, 34], h: [19, F.black, 25], bold: [16, F.bold, 22], body: [15, F.body, 21], small: [13, F.body, 18] };
export function T({ children, style, kind = 'body', numberOfLines, center }: { children: ReactNode; style?: StyleProp<TextStyle>; kind?: Kind; numberOfLines?: number; center?: boolean }) {
  const [fs, ff, lh] = SIZE[kind];
  return (
    <Text style={[{ fontSize: fs, fontFamily: ff, lineHeight: lh, color: kind === 'small' ? C.ink2 : C.ink, letterSpacing: kind === 'big' ? -0.5 : 0, textAlign: center ? 'center' : undefined }, style]} numberOfLines={numberOfLines} maxFontSizeMultiplier={1.5} accessibilityRole={kind === 'big' || kind === 'h' ? 'header' : undefined}>
      {children}
    </Text>
  );
}

export function Btn({ label, onPress, icon, kind = 'main', style, disabled, busy }: { label: string; onPress: () => void; icon?: string; kind?: 'main' | 'soft' | 'light' | 'warn' | 'ghost'; style?: StyleProp<ViewStyle>; disabled?: boolean; busy?: boolean }) {
  const bg = { main: C.main, soft: C.mainSoft, light: C.card, warn: C.warn, ghost: 'transparent' }[kind];
  const col = { main: C.mainInk, soft: C.ink, light: C.ink, warn: '#fff', ghost: C.ink2 }[kind];
  const off = disabled || busy;
  return (
    <Pressable onPress={() => { if (off) return; tap(); onPress(); }} accessibilityRole="button" accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => [{ minHeight: 54, borderRadius: 18, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: bg, borderWidth: kind === 'light' ? 1 : 0, borderColor: C.line, opacity: disabled ? 0.4 : pressed || busy ? 0.75 : 1 }, style]}>
      {icon ? <Icon name={icon} size={20} color={col} /> : null}
      <Text style={{ fontFamily: F.bold, fontSize: 16, color: col, textAlign: 'center' }} numberOfLines={2} maxFontSizeMultiplier={1.3}>{label}</Text>
    </Pressable>
  );
}

export function RoundBtn({ icon, label, onPress, size = 44, bg, color }: { icon: string; label: string; onPress: () => void; size?: number; bg?: string; color?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} hitSlop={6} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? C.card, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={size * 0.48} color={color ?? C.ink} />
    </Pressable>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ backgroundColor: C.card, borderRadius: 22, padding: 18, gap: 10, borderWidth: C.dark ? 0 : 1, borderColor: C.line }, style]}>{children}</View>
);

export function Row({ title, sub, right, onPress, icon, danger }: { title: string; sub?: string; right?: ReactNode; onPress?: () => void; icon?: string; danger?: boolean }) {
  const body = (
    <>
      {icon ? <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={C.ink} /></View> : null}
      <View style={{ flex: 1, gap: 2 }}><T kind="bold" style={danger ? { color: C.warn } : null}>{title}</T>{sub ? <T kind="small">{sub}</T> : null}</View>
      {right ?? (onPress ? <Icon name="chev" size={18} color={C.ink2} /> : null)}
    </>
  );
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 52 };
  return onPress ? <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" style={({ pressed }) => [st, pressed && { opacity: 0.6 }]}>{body}</Pressable> : <View style={st}>{body}</View>;
}
export const Line = () => <View style={{ height: 1, backgroundColor: C.line }} />;

export const Toggle = ({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) => (
  <Switch value={value} onValueChange={(v) => { tap(); onChange(v); }} accessibilityLabel={label} trackColor={{ true: C.main, false: C.line }} thumbColor="#fff" />
);

/** − 22 + */
export function Stepper({ value, onChange, min, max, step = 1, unit, label }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit?: string; label: string }) {
  const b = (d: number, icon: string, name: string) => (
    <RoundBtn icon={icon} label={`${label}: ${name}`} size={38} bg={C.mainSoft} onPress={() => onChange(Math.min(max, Math.max(min, value + d)))} />
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={label}>
      {b(-step, 'minus', L('azalt', 'less', 'weniger', 'menos', 'moins', 'menos'))}
      <Text style={{ fontFamily: F.black, fontSize: 17, color: C.ink, minWidth: 54, textAlign: 'center' }} maxFontSizeMultiplier={1.3}>{value}{unit ? ` ${unit}` : ''}</Text>
      {b(step, 'plus', L('artır', 'more', 'mehr', 'más', 'plus', 'mais'))}
    </View>
  );
}

/** İki-dört seçenekli düğme grubu */
export function Seg<K extends string>({ value, options, onChange }: { value: K; options: [K, string][]; onChange: (k: K) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.mainSoft, borderRadius: 16, padding: 4, gap: 4 }} accessibilityRole="radiogroup">
      {options.map(([k, label]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => { tap(); onChange(k); }} accessibilityRole="radio" accessibilityState={{ selected: on }}
            style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: on ? C.card : 'transparent' }}>
            <Text style={{ fontFamily: on ? F.bold : F.body, fontSize: 14, color: C.ink, textAlign: 'center' }} numberOfLines={2} maxFontSizeMultiplier={1.3}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Günlük hedef halkası */
export function Ring({ size, value, color, track, stroke = 18, children }: { size: number; value: number; color: string; track: string; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
}

export function Page({ visible, onClose, title, children, footer, scroll = true }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode; footer?: ReactNode; scroll?: boolean }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <StatusBar style={C.dark ? 'light' : 'dark'} />
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, gap: 10 }}>
            <RoundBtn icon="close" label={L('Kapat', 'Close', 'Schließen', 'Cerrar', 'Fermer', 'Fechar')} onPress={onClose} size={42} />
            <Text style={{ flex: 1, fontFamily: F.black, fontSize: 18, color: C.ink, textAlign: 'center' }} numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityRole="header">{title}</Text>
            <View style={{ width: 42 }} />
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 40, width: '100%', maxWidth: 620, alignSelf: 'center' }}>{children}</ScrollView> : children}
            {footer ? <View style={{ padding: 16, paddingTop: 8, gap: 8, width: '100%', maxWidth: 620, alignSelf: 'center' }}>{footer}</View> : null}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
