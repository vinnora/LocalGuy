import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R, type IconName } from '../theme';
import { cat } from '../store/categories';
import { initials } from '../lib/format';
import type { CategoryId, User } from '../store/types';

// ---------- Text ----------

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'eyebrow';

const tv: Record<Variant, TextStyle> = {
  display: { fontFamily: F.display, fontSize: 34, lineHeight: 38, color: C.ink, letterSpacing: -0.5 },
  title: { fontFamily: F.display, fontSize: 24, lineHeight: 29, color: C.ink },
  heading: { fontFamily: F.semibold, fontSize: 17, lineHeight: 22, color: C.ink },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.ink },
  label: { fontFamily: F.semibold, fontSize: 14, lineHeight: 18, color: C.ink },
  caption: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
  eyebrow: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: C.muted },
};

export function T({ v = 'body', style, ...p }: TextProps & { v?: Variant }) {
  return <Text {...p} style={[tv[v], style]} />;
}

// ---------- Button ----------

type BtnVariant = 'primary' | 'dark' | 'ghost' | 'soft';

export function Button({
  title,
  onPress,
  v = 'primary',
  icon,
  disabled,
  loading,
  small,
  style,
}: {
  title: string;
  onPress?: () => void;
  v?: BtnVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = {
    primary: { bg: C.tomato, fg: C.white, border: C.tomato },
    dark: { bg: C.ink, fg: C.paper, border: C.ink },
    ghost: { bg: 'transparent', fg: C.ink, border: C.line },
    soft: { bg: C.mossSoft, fg: C.moss, border: C.mossSoft },
  }[v];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading) }}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 18} color={palette.fg} />}
          <Text style={[s.btnText, small && { fontSize: 13 }, { color: palette.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, color = C.ink, bg = 'transparent', size = 22, label }: { icon: IconName; onPress?: () => void; color?: string; bg?: string; size?: number; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={label} accessibilityRole="button" style={({ pressed }) => [s.iconBtn, { backgroundColor: bg, opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

// ---------- Avatar & badges ----------

export function Avatar({ user, size = 40 }: { user?: Pick<User, 'name' | 'avatar' | 'id'>; size?: number }) {
  const dim = { width: size, height: size, borderRadius: size / 2 };
  if (user?.avatar) return <Image source={{ uri: user.avatar }} style={dim} />;
  const palette = [C.moss, '#2F4E8C', '#A5342A', '#3F3A8C', '#7A5512', '#8C2F6B', '#2F5A60', '#9A4A1F'];
  const code = (user?.id ?? '?').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return (
    <View style={[dim, { backgroundColor: palette[code % palette.length], alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: C.white, fontFamily: F.semibold, fontSize: size * 0.38 }}>{initials(user?.name ?? '?')}</Text>
    </View>
  );
}

export function Verified({ size = 14 }: { size?: number }) {
  return <Ionicons name="checkmark-circle" size={size} color={C.moss} accessibilityLabel="OTP verified" />;
}

export function CategoryPill({ id, small }: { id: CategoryId; small?: boolean }) {
  const c = cat(id);
  return (
    <View style={[s.pill, { backgroundColor: c.bg }, small && { paddingHorizontal: 8, paddingVertical: 3 }]}>
      <Ionicons name={c.icon} size={small ? 12 : 13} color={c.fg} />
      <Text style={[s.pillText, { color: c.fg }, small && { fontSize: 11 }]}>{small ? c.short : c.label}</Text>
    </View>
  );
}

export function Chip({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.chip, on ? s.chipOn : s.chipOff]}>
      {icon && <Ionicons name={icon} size={15} color={on ? C.paper : C.muted} />}
      <Text style={[s.chipText, { color: on ? C.paper : C.ink }]}>{label}</Text>
    </Pressable>
  );
}

// ---------- Layout ----------

export function Header({ title, back = true, right, sub }: { title: string; back?: boolean; right?: ReactNode; sub?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.header, { paddingTop: insets.top + 6 }]}>
      {back && <IconButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      <View style={{ flex: 1, marginLeft: back ? 4 : 0 }}>
        <Text style={s.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        {sub && (
          <Text style={tv.caption} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.92 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function Field({ label, hint, error, style, ...p }: TextInputProps & { label?: string; hint?: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {label && <T v="label">{label}</T>}
      <TextInput placeholderTextColor={C.faint} {...p} style={[s.input, p.multiline && { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' }, error ? { borderColor: C.tomato } : null, style]} />
      {error ? <Text style={s.error}>{error}</Text> : hint ? <T v="caption">{hint}</T> : null}
    </View>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Ionicons name={icon} size={26} color="#8A5A00" />
      </View>
      <T v="title" style={{ textAlign: 'center', fontSize: 20 }}>
        {title}
      </T>
      {body && (
        <T v="caption" style={{ textAlign: 'center', maxWidth: 280 }}>
          {body}
        </T>
      )}
      {action && <View style={{ marginTop: 8 }}>{action}</View>}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line }} />;
}

export const s = StyleSheet.create({
  btn: { height: 50, borderRadius: R.pill, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1 },
  btnSmall: { height: 38, paddingHorizontal: 14 },
  btnText: { fontFamily: F.semibold, fontSize: 15 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' },
  pillText: { fontFamily: F.semibold, fontSize: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1 },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipOff: { backgroundColor: C.card, borderColor: C.line },
  chipText: { fontFamily: F.semibold, fontSize: 13 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  headerTitle: { fontFamily: F.display, fontSize: 21, color: C.ink },
  card: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line },
  input: { minHeight: 50, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15, color: C.ink },
  error: { fontFamily: F.medium, fontSize: 12, color: C.tomatoDeep },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24, borderRadius: R.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.sunSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
});
