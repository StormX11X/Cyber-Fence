import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import type { DeviceStatus, RecommendationSeverity } from '@/types/network';
import { colors, radius, spacing } from '@/theme';

interface StatusPillProps {
  status: DeviceStatus | RecommendationSeverity;
}

const labelMap = {
  known: 'Known',
  unknown: 'Unknown',
  new: 'New',
  info: 'Tip',
  warning: 'Attention',
  danger: 'Critical',
};

const stylesByStatus = {
  known: { bg: '#E8F3EC', text: colors.success },
  unknown: { bg: '#FFF5EA', text: colors.warning },
  new: { bg: '#EDF3FF', text: colors.primarySoft },
  info: { bg: '#EDF3FF', text: colors.primarySoft },
  warning: { bg: '#FFF5EA', text: colors.warning },
  danger: { bg: '#FDECEC', text: colors.danger },
};

export const StatusPill = ({ status }: StatusPillProps) => {
  const palette = stylesByStatus[status];
  const pulse = useSharedValue(status === 'new' ? 1 : 0);

  useEffect(() => {
    if (status !== 'new') {
      pulse.value = withTiming(0, { duration: 180 });
      return;
    }

    pulse.value = withRepeat(withTiming(1, { duration: 1300 }), -1, true);
  }, [pulse, status]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(pulse.value, [0, 1], [1, 1.04]),
      },
    ],
    opacity: interpolate(pulse.value, [0, 1], [1, 0.92]),
  }));

  return (
    <Animated.View style={[styles.pill, { backgroundColor: palette.bg }, animatedStyle]}>
      <Text style={[styles.text, { color: palette.text }]}>{labelMap[status]}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});
