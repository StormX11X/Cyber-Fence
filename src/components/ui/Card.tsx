import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { motionDurations, motionEasing } from '@/motion/tokens';
import { colors, radius, shadows, spacing } from '@/theme';

interface CardProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
}

export const Card = ({ children, style }: CardProps) => (
  <Animated.View
    entering={FadeInDown.duration(motionDurations.medium).easing(motionEasing.standard).withInitialValues({
      opacity: 0,
      transform: [{ translateY: 10 }],
    })}
    layout={LinearTransition.duration(motionDurations.fast).easing(motionEasing.smooth)}
    style={[styles.card, style]}
  >
    {children}
  </Animated.View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: '#E6EDF5',
    ...shadows.card,
  },
});
