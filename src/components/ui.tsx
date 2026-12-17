import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const C = {
  bg: '#070B18',
  surface: '#111830',
  surface2: '#1A2342',
  border: '#26305A',
  text: '#F3F5FB',
  dim: '#9AA4C7',
  faint: '#5F6990',
  visited: '#FF9F5A',
  visited2: '#FF6B8B',
  planned: '#4FE3C1',
  flight: '#FFD166',
  train: '#8EA8FF',
  danger: '#FF5C7A',
  ocean1: '#13336A',
  ocean2: '#050F26',
  land: '#2B375E',
  landStroke: '#3C4979',
} as const;

/**
 * Alert that also works on web. With `onYes`, shows Cancel + a confirm button.
 */
export function confirm(title: string, message?: string, onYes?: () => void, yesLabel = 'OK') {
  if (Platform.OS === 'web') {
    if (onYes) {
      if (window.confirm([title, message].filter(Boolean).join('\n\n'))) onYes();
    } else window.alert([title, message].filter(Boolean).join('\n\n'));
    return;
  }
  Alert.alert(
    title,
    message,
    onYes
      ? [
          { text: 'Cancel', style: 'cancel' },
          { text: yesLabel, style: yesLabel === 'OK' ? 'default' : 'destructive', onPress: onYes },
        ]
      : undefined,
  );
}

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync();
};

export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const pad = padded ? { paddingHorizontal: 18 } : null;
  if (!scroll) return <View style={[styles.screen, pad, style]}>{children}</View>;
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[pad, { paddingBottom: insets.bottom + 110, gap: 14 }, style]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function T({
  children,
  v = 'body',
  style,
  numberOfLines,
}: {
  children: ReactNode;
  v?: 'hero' | 'title' | 'h2' | 'body' | 'dim' | 'small' | 'label';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text style={[styles.text, text[v], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  loading,
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: C.visited, secondary: C.surface2, ghost: 'transparent', danger: 'transparent' }[kind];
  const fg = { primary: '#1A0E05', secondary: C.text, ghost: C.dim, danger: C.danger }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        kind === 'secondary' && { borderWidth: 1, borderColor: C.border },
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.buttonText, { color: fg }]}>{icon ? `${icon}  ${title}` : title}</Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color = C.visited,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={[styles.chip, selected && { backgroundColor: color, borderColor: color }]}>
      <Text style={[styles.chipText, selected && { color: '#120A02' }]}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Wrap({ children, gap = 8 }: { children: ReactNode; gap?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
}

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children?: ReactNode }) {
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="h2">{title}</T>
        {action ? (
          <Pressable onPress={onAction} hitSlop={10}>
            <Text style={{ color: C.visited, fontWeight: '600', fontSize: 15 }}>{action}</Text>
          </Pressable>
        ) : null}
      </Row>
      {children}
    </View>
  );
}

export function Empty({ emoji, title, body, action, onAction }: { emoji: string; title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
      <Text style={{ fontSize: 38 }}>{emoji}</Text>
      <T v="h2" style={{ textAlign: 'center' }}>
        {title}
      </T>
      {body ? (
        <T v="dim" style={{ textAlign: 'center', maxWidth: 300 }}>
          {body}
        </T>
      ) : null}
      {action && onAction ? <Button title={action} onPress={onAction} style={{ marginTop: 8, alignSelf: 'stretch' }} /> : null}
    </Card>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <T v="label">{label}</T> : null}
      <TextInput placeholderTextColor={C.faint} style={[styles.input, style]} {...props} />
    </View>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => {
            tap();
            onChange(o.key);
          }}
          style={[styles.segment, value === o.key && styles.segmentOn]}>
          <Text style={[styles.segmentText, value === o.key && { color: C.text }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** 1–10 rating picker. */
export function RatingPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <Pressable
          key={n}
          onPress={() => {
            tap();
            onChange(n);
          }}
          style={[styles.rate, n <= value && { backgroundColor: ratingColor(value), borderColor: ratingColor(value) }]}>
          <Text style={[styles.rateText, n <= value && { color: '#120A02' }]}>{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ratingColor(r: number): string {
  if (r >= 8.5) return '#4FE3C1';
  if (r >= 7) return '#FFD166';
  if (r >= 5) return '#FF9F5A';
  return '#FF6B8B';
}

export function Score({ value, size = 40 }: { value: number; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: ratingColor(value),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ color: ratingColor(value), fontWeight: '800', fontSize: size * 0.36 }}>
        {Number.isInteger(value) ? value : value.toFixed(1)}
      </Text>
    </View>
  );
}

export function Avatar({ name, size = 36, color = C.surface2 }: { name: string; size?: number; color?: string }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border }}>
      <Text style={{ color: C.text, fontWeight: '700', fontSize: size * 0.38 }}>{initials || '🙂'}</Text>
    </View>
  );
}

export function Stat({ value, label, color = C.text }: { value: string | number; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'flex-start' }}>
      <Text style={{ color, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text style={{ color: C.dim, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 }}>{label}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={C.visited} />
    </View>
  );
}

const text = StyleSheet.create({
  hero: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.3 },
  h2: { fontSize: 19, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22 },
  dim: { fontSize: 15, lineHeight: 21, color: C.dim },
  small: { fontSize: 13, color: C.dim },
  label: { fontSize: 12, fontWeight: '700', color: C.dim, textTransform: 'uppercase', letterSpacing: 0.8 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  text: { color: C.text },
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
    gap: 6,
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.985 }] },
  button: { height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.surface2,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipText: { color: C.text, fontSize: 14, fontWeight: '600' },
  input: {
    backgroundColor: C.surface2,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: C.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  segmented: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: C.border },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentOn: { backgroundColor: C.surface2 },
  segmentText: { color: C.dim, fontWeight: '700', fontSize: 14 },
  rate: {
    flex: 1,
    aspectRatio: 0.8,
    borderRadius: 9,
    backgroundColor: C.surface2,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateText: { color: C.dim, fontWeight: '700', fontSize: 14 },
});
