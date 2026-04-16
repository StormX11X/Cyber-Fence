import * as Haptics from 'expo-haptics';
import { ReactNode } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motionDurations, motionEasing } from '@/motion/tokens';

interface InteractivePressableProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
  withHaptic?: boolean;
}

export const InteractivePressable = ({
  children,
  style,
  onPressIn,
  onPressOut,
  pressedScale = 0.97,
  withHaptic = false,
  ...rest
}: InteractivePressableProps) => {
  const pressedProgress = useSharedValue(0);

  const animateTo = (value: number) => {
    pressedProgress.value = withTiming(value, {
      duration: value ? motionDurations.instant : motionDurations.fast,
      easing: motionEasing.standard,
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pressedProgress.value, [0, 1], [1, 0.96]),
    transform: [
      {
        translateY: interpolate(pressedProgress.value, [0, 1], [0, 1]),
      },
      {
        scale: interpolate(pressedProgress.value, [0, 1], [1, pressedScale]),
      },
    ],
  }));

  return (
    <Pressable
      {...rest}
      onPressIn={(event) => {
        animateTo(1);
        if (withHaptic) {
          void Haptics.selectionAsync().catch(() => undefined);
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateTo(0);
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
};
