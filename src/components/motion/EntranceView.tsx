import { PropsWithChildren, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motionDurations, motionEasing } from '@/motion/tokens';

interface EntranceViewProps extends PropsWithChildren {
  index?: number;
  delayMs?: number;
  translateY?: number;
  style?: StyleProp<ViewStyle>;
}

export const EntranceView = ({ children, index = 0, delayMs = 36, translateY = 12, style }: EntranceViewProps) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      index * delayMs,
      withTiming(1, {
        duration: motionDurations.medium,
        easing: motionEasing.standard,
      })
    );
  }, [delayMs, index, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(progress.value, [0, 1], [translateY, 0], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(progress.value, [0, 1], [0.99, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};
