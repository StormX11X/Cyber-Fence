import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, textStyles } from '@/theme';

interface RefreshPulseProps {
  refreshing: boolean;
  label?: string;
}

export const RefreshPulse = ({ refreshing, label = 'Refreshing network...' }: RefreshPulseProps) => {
  const active = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    active.value = withTiming(refreshing ? 1 : 0, {
      duration: refreshing ? 240 : 180,
    });

    if (refreshing) {
      spin.value = 0;
      spin.value = withRepeat(
        withTiming(1, {
          duration: 1100,
          easing: Easing.linear,
        }),
        -1
      );
      return;
    }

    spin.value = withTiming(0, { duration: 180 });
  }, [active, refreshing, spin]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: active.value,
    transform: [
      {
        translateY: interpolate(active.value, [0, 1], [-8, 0], Extrapolation.CLAMP),
      },
    ],
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(spin.value, [0, 1], [0, 360], Extrapolation.CLAMP)}deg`,
      },
      {
        scale: interpolate(active.value, [0, 1], [0.9, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.container, containerStyle]}>
      <View style={styles.pill}>
        <Animated.View style={[styles.spinner, spinnerStyle]} />
        <Text style={styles.label}>{label}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 10,
  },
  pill: {
    borderRadius: radius.round,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#EEF4FF',
    borderWidth: 1,
    borderColor: '#D2E0F8',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spinner: {
    width: 14,
    height: 14,
    borderRadius: radius.round,
    borderWidth: 2,
    borderColor: '#B8CBEC',
    borderTopColor: colors.primary,
  },
  label: {
    ...textStyles.caption,
    color: colors.primarySoft,
    fontWeight: '600',
  },
});
