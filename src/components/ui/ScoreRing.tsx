import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { motionDurations, motionEasing } from '@/motion/tokens';
import { colors, textStyles } from '@/theme';

interface ScoreRingProps {
  score: number;
  size?: number;
}

const getStrokeColor = (score: number) => {
  if (score >= 80) return colors.success;
  if (score >= 60) return colors.warning;
  return colors.danger;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const ScoreRing = ({ score, size = 152 }: ScoreRingProps) => {
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetScore = Math.max(0, Math.min(100, score));
  const [displayScore, setDisplayScore] = useState(0);
  const progress = useSharedValue(0);
  const glowPulse = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(targetScore / 100, {
      duration: motionDurations.slow + 120,
      easing: motionEasing.settle,
    });
  }, [progress, targetScore]);

  useEffect(() => {
    glowPulse.value = 0;
    glowPulse.value = withRepeat(withTiming(1, { duration: 1600 }), -1, true);
  }, [glowPulse]);

  useAnimatedReaction(
    () => Math.round(progress.value * targetScore),
    (value, previous) => {
      if (value !== previous) {
        runOnJS(setDisplayScore)(value);
      }
    },
    [targetScore]
  );

  const animatedStrokeProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference - progress.value * circumference,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.12, 0.3], Extrapolation.CLAMP),
    transform: [
      {
        scale: interpolate(glowPulse.value, [0, 1], [0.98, 1.04], Extrapolation.CLAMP),
      },
    ],
  }));

  const strokeColor = useMemo(() => getStrokeColor(targetScore), [targetScore]);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View style={[styles.glow, { width: size - 22, height: size - 22, borderColor: strokeColor }, glowStyle]} />
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E9EEF6"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedStrokeProps}
          strokeLinecap="round"
          rotation="-90"
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={styles.labelContainer}>
        <Text style={styles.score}>{displayScore}</Text>
        <Text style={styles.caption}>Health score</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(190, 214, 245, 0.18)',
  },
  labelContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  score: {
    ...textStyles.title,
    fontSize: 38,
    lineHeight: 44,
    color: colors.primary,
  },
  caption: {
    ...textStyles.caption,
    marginTop: 2,
  },
});
