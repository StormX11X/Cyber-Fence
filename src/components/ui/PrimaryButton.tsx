import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { InteractivePressable } from '@/components/motion/InteractivePressable';
import { colors, radius, shadows, spacing, textStyles } from '@/theme';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
}

export const PrimaryButton = ({ label, onPress, loading, variant = 'primary', disabled }: PrimaryButtonProps) => (
  <InteractivePressable
    onPress={onPress}
    disabled={disabled || loading}
    style={[
      styles.base,
      variant === 'primary' && styles.primary,
      variant === 'secondary' && styles.secondary,
      variant === 'ghost' && styles.ghost,
      (disabled || loading) && styles.disabled,
    ]}
    withHaptic
  >
    {loading ? (
      <ActivityIndicator color={variant === 'primary' ? '#FFFFFF' : colors.primary} />
    ) : (
      <Text
        style={[
          textStyles.body,
          styles.label,
          variant === 'primary' ? styles.primaryLabel : styles.secondaryLabel,
        ]}
      >
        {label}
      </Text>
    )}
  </InteractivePressable>
);

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primary: {
    backgroundColor: colors.primary,
    ...shadows.card,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  primaryLabel: {
    color: '#FFFFFF',
  },
  secondaryLabel: {
    color: colors.primary,
  },
  disabled: {
    opacity: 0.65,
  },
});
