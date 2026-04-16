import { Easing } from 'react-native-reanimated';

export const motionDurations = {
  instant: 120,
  fast: 200,
  medium: 320,
  slow: 520,
};

export const motionEasing = {
  standard: Easing.bezier(0.2, 0.8, 0.2, 1),
  settle: Easing.bezier(0.22, 1, 0.36, 1),
  smooth: Easing.inOut(Easing.quad),
};

export const motionSpring = {
  damping: 16,
  stiffness: 180,
  mass: 0.9,
};
