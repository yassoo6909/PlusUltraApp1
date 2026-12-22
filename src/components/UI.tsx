import React, { ReactNode, useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserProfile } from '../context/AppContext';
import { c, s } from '../theme/colors';
import { Icon, IconName } from './Icon';

type Action = { label: string; onPress: () => void };
export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  style,
}: Action & {
  variant?: 'primary' | 'dark' | 'secondary' | 'quiet' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = {
    primary: c.accent,
    dark: c.bg,
    secondary: c.raised,
    quiet: 'transparent',
    danger: '#402126',
  }[variant];
  const color = { primary: c.ink, dark: c.text, secondary: c.text, quiet: c.muted, danger: c.red }[
    variant
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg },
        style,
        disabled ? { opacity: 0.45 } : pressed && styles.pressed,
      ]}
    >
      {icon && <Icon name={icon} color={color} size={18} />}
      <Text style={{ fontWeight: '700', fontSize: 16, color, flexShrink: 1, textAlign: 'center' }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Round({
  icon,
  label,
  onPress,
  color = c.text,
  background = c.surface,
}: Action & {
  icon: IconName;
  color?: string;
  background?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { backgroundColor: background }, pressed && styles.pressed]}
    >
      <Icon name={icon} color={color} size={21} />
    </Pressable>
  );
}

export function Link({
  label,
  onPress,
  icon,
  color = c.accent,
}: Action & { icon?: IconName; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.row, { minHeight: 44, gap: 5 }, pressed && styles.pressed]}
    >
      {icon && <Icon name={icon} size={17} color={color} />}
      <Text style={[s.action, { color, flexShrink: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function Title({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={[s.spread, { minHeight: 48 }]}>
      <Text accessibilityRole="header" style={[s.title, { flex: 1 }]}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Section({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={s.spread}>
      <Text accessibilityRole="header" style={[s.section, { flex: 1 }]}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Row({
  title,
  sub,
  icon,
  onPress,
  tail,
  color = c.text,
}: {
  title: string;
  sub?: string;
  icon?: IconName;
  onPress?: () => void;
  tail?: ReactNode;
  color?: string;
}) {
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [s.row, styles.item, pressed && styles.pressed]}
    >
      {icon && <Icon name={icon} size={21} color={color} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.body, { color, fontWeight: '500' }]}>{title}</Text>
        {!!sub && <Text style={s.muted}>{sub}</Text>}
      </View>
      {tail}
      {onPress && <Icon name="right" color={c.dim} size={15} />}
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={c.dim}
      selectionColor={c.accent}
      keyboardAppearance="dark"
      accessibilityLabel={props.placeholder}
      {...props}
      style={[s.field, props.style]}
    />
  );
}

export function Avatar({
  profile,
  size = 42,
  onPress,
}: {
  profile: UserProfile;
  size?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={size > 50 ? 'Modifier la photo' : 'Voir mon profil'}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
      ]}
    >
      {profile.avatarUri ? (
        <Image source={{ uri: profile.avatarUri }} style={StyleSheet.absoluteFill} />
      ) : (
        <Text style={{ fontWeight: '700', fontSize: size * 0.43, color: '#FFBC99' }}>
          {profile.displayName.charAt(0).toUpperCase()}
        </Text>
      )}
    </Pressable>
  );
}

export function Sheet({
  title,
  visible,
  close,
  children,
  footer,
  fixedContent,
}: {
  title: string;
  visible: boolean;
  close: () => void;
  children: ReactNode;
  footer?: ReactNode;
  fixedContent?: boolean;
}) {
  const inset = useSafeAreaInsets();
  // Keep the content stable while the native modal is fading out.
  const last = useRef({ title, children });
  useEffect(() => {
    if (visible) last.current = { title, children };
  }, [visible, title, children]);
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [close, visible]);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <View
          style={[
            styles.sheet,
            fixedContent && { height: '90%', maxHeight: 760, gap: 12 },
            { paddingBottom: Math.max(inset.bottom, 18) },
          ]}
          testID="pu-sheet"
          accessibilityViewIsModal
        >
          <Section right={<Round icon="close" label="Fermer" onPress={close} background={c.raised} />}>
            {visible ? title : last.current.title}
          </Section>
          {fixedContent ? (
            children
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 14, paddingBottom: 6 }}
            >
              {visible ? children : last.current.children}
            </ScrollView>
          )}
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Reveal({ children, detail = false }: { children: ReactNode; detail?: boolean }) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!live) return;
      if (reduced) {
        value.setValue(1);
        return;
      }
      Animated.timing(value, {
        toValue: 1,
        duration: detail ? 230 : 160,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    });
    return () => {
      live = false;
      value.stopAnimation();
    };
  }, [value, detail]);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }),
        transform: [
          { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [detail ? 14 : 4, 0] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 30,
    gap: 9,
    paddingVertical: 12,
    paddingHorizontal: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 22 },
  item: { minHeight: 56, paddingVertical: 13 },
  avatar: {
    backgroundColor: '#47291E',
    borderWidth: 1,
    borderColor: '#78462E',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pressed: { opacity: 0.65, transform: [{ scale: 0.98 }] },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end',
    backgroundColor: '#000a',
    paddingHorizontal: Platform.OS === 'web' ? 10 : 0,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    backgroundColor: c.surface,
    borderRadius: 28,
    borderBottomLeftRadius: Platform.OS === 'web' ? 28 : 0,
    borderBottomRightRadius: Platform.OS === 'web' ? 28 : 0,
    padding: 20,
    gap: 18,
  },
});
