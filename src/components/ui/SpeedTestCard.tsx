import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { motionDurations, motionEasing } from '@/motion/tokens';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, radius, spacing, textStyles } from '@/theme';
import { formatTimestamp } from '@/utils/date';

interface SpeedTestCardProps {
  compact?: boolean;
}

const useAnimatedMetric = (target: number, decimals = 0) => {
  const value = useSharedValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    value.value = withTiming(target, {
      duration: motionDurations.slow + 120,
      easing: motionEasing.settle,
    });
  }, [target, value]);

  useAnimatedReaction(
    () => Number(value.value.toFixed(decimals)),
    (next, prev) => {
      if (next !== prev) {
        runOnJS(setDisplay)(next);
      }
    },
    [decimals]
  );

  return display;
};

const WaveBar = ({ phase, wave }: { phase: number; wave: SharedValue<number> }) => {
  const style = useAnimatedStyle(() => {
    const pulse = Math.abs(Math.sin((wave.value + phase) * Math.PI * 2));
    return {
      opacity: interpolate(wave.value, [0, 1], [0.45, 0.9], Extrapolation.CLAMP),
      transform: [{ scaleY: 0.4 + pulse * 0.6 }],
    };
  });

  return <Animated.View style={[styles.waveBar, style]} />;
};

export const SpeedTestCard = ({ compact = false }: SpeedTestCardProps) => {
  const speedTest = useCyberFenceStore((state) => state.speedTest);
  const runSpeedTest = useCyberFenceStore((state) => state.runSpeedTest);
  const previousStatus = useRef(speedTest.status);
  const progress = useSharedValue(speedTest.progress || 0);
  const wave = useSharedValue(0);

  const result = speedTest.result;
  const pingDisplay = useAnimatedMetric(result?.pingMs ?? 0);
  const downloadDisplay = useAnimatedMetric(result?.downloadMbps ?? 0, 1);
  const uploadDisplay = useAnimatedMetric(result?.uploadMbps ?? 0, 1);

  useEffect(() => {
    if (previousStatus.current !== 'complete' && speedTest.status === 'complete') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    previousStatus.current = speedTest.status;
  }, [speedTest.status]);

  useEffect(() => {
    progress.value = withTiming(speedTest.progress || 0, {
      duration: motionDurations.medium,
      easing: motionEasing.standard,
    });
  }, [progress, speedTest.progress]);

  useEffect(() => {
    if (speedTest.status !== 'running') {
      wave.value = withTiming(0, { duration: motionDurations.fast });
      return;
    }

    wave.value = 0;
    wave.value = withRepeat(withTiming(1, { duration: 1200 }), -1);
  }, [speedTest.status, wave]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0.08, progress.value) * 100}%`,
  }));

  const runningGlow = useAnimatedStyle(() => ({
    opacity: interpolate(wave.value, [0, 1], [0.08, 0.22], Extrapolation.CLAMP),
  }));

  return (
    <Card style={styles.card}>
      {speedTest.status === 'running' ? <Animated.View pointerEvents="none" style={[styles.runningGlow, runningGlow]} /> : null}

      <View style={styles.header}>
        <Text style={styles.title}>Network Speed Test</Text>
        {result ? <Text style={styles.timestamp}>{formatTimestamp(result.testedAt)}</Text> : null}
      </View>

      <View style={styles.metricsRow}>
        <Metric icon="timer-outline" label="Ping" value={result ? `${Math.round(pingDisplay)} ms` : '--'} />
        <Metric icon="download-outline" label="Download" value={result ? `${downloadDisplay.toFixed(1)} Mbps` : '--'} />
        <Metric icon="upload-outline" label="Upload" value={result ? `${uploadDisplay.toFixed(1)} Mbps` : '--'} />
      </View>

      {speedTest.status === 'running' ? (
        <View style={styles.progressWrap}>
          <View style={styles.runningRow}>
            <Text style={styles.stageLabel}>{speedTest.stageLabel || 'Running speed test...'}</Text>
            <View style={styles.waveGroup}>
              <WaveBar phase={0} wave={wave} />
              <WaveBar phase={0.2} wave={wave} />
              <WaveBar phase={0.4} wave={wave} />
            </View>
          </View>
          <View style={styles.progressBarTrack}>
            <Animated.View style={[styles.progressBarFill, progressStyle]} />
          </View>
        </View>
      ) : null}

      {result ? <Text style={styles.interpretation}>{result.interpretation}</Text> : null}

      {result?.source === 'simulated' || speedTest.warning ? (
        <Text style={styles.warning}>{speedTest.warning || 'Showing estimated values because live testing was unavailable.'}</Text>
      ) : null}

      <PrimaryButton
        label={speedTest.status === 'running' ? 'Testing…' : result && !compact ? 'Run Again' : 'Run Speed Test'}
        onPress={() => void runSpeedTest()}
        loading={speedTest.status === 'running'}
        variant={compact ? 'secondary' : 'primary'}
      />
    </Card>
  );
};

const Metric = ({ icon, label, value }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; value: string }) => (
  <View style={styles.metricItem}>
    <MaterialCommunityIcons name={icon} size={17} color={colors.primarySoft} />
    <Text style={styles.metricValue}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    overflow: 'hidden',
  },
  runningGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#EAF2FF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  title: {
    ...textStyles.h3,
    color: colors.primary,
  },
  timestamp: {
    ...textStyles.caption,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricItem: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    ...textStyles.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  metricLabel: {
    ...textStyles.caption,
    fontSize: 12,
  },
  progressWrap: {
    gap: spacing.xs,
  },
  runningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stageLabel: {
    ...textStyles.caption,
    color: colors.primarySoft,
    flexShrink: 1,
  },
  waveGroup: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 16,
  },
  waveBar: {
    width: 3,
    height: 14,
    borderRadius: 999,
    backgroundColor: colors.primary,
    transform: [{ scaleY: 0.6 }],
  },
  progressBarTrack: {
    height: 8,
    borderRadius: radius.round,
    backgroundColor: '#E7EDF8',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.round,
  },
  interpretation: {
    ...textStyles.body,
  },
  warning: {
    ...textStyles.caption,
    color: colors.warning,
  },
});
