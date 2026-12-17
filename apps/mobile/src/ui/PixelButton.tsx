import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { mono, palette } from '../theme/theme';

interface Props {
  label?: string;
  icon?: ReactNode;
  onPress?: () => void;
  active?: boolean;
  disabled?: boolean;
  accessibilityLabel: string;
  testID?: string;
  style?: ViewStyle;
  variant?: 'primary' | 'ghost';
}

export function PixelButton({ label, icon, onPress, active, disabled, accessibilityLabel, testID, style, variant = 'ghost' }: Props) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        active && styles.active,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon}
      {label ? <Text style={[styles.label, variant === 'primary' && styles.primaryLabel]}>{label}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: palette.halo,
    borderWidth: 2,
    borderColor: palette.goldDim,
  },
  primary: { backgroundColor: palette.gold, borderColor: palette.text },
  active: { borderColor: palette.gold, backgroundColor: '#2a2816' },
  pressed: { transform: [{ translateY: 2 }] },
  disabled: { opacity: 0.4 },
  label: { fontFamily: mono, color: palette.text, fontSize: 13, fontWeight: 'bold', letterSpacing: 1 },
  primaryLabel: { color: palette.void },
});
