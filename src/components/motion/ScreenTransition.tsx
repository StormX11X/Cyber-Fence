import { PropsWithChildren, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motionDurations, motionEasing } from '@/motion/tokens';

interface ScreenTransitionProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
}

export const ScreenTransition = ({ children, style }: ScreenTransitionProps) => {
  const isFocused = useIsFocused();
  const progress = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(isFocused ? 1 : 0, {
      duration: isFocused ? motionDurations.medium : motionDurations.fast,
      easing: motionEasing.standard,
    });
  }, [isFocused, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.94, 1]),
    transform: [
      {
        translateY: interpolate(progress.value, [0, 1], [12, 0]),
      },
    ],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};
