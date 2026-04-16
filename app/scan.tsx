import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { EntranceView } from '@/components/motion/EntranceView';
import { Card } from '@/components/ui/Card';
import { NetworkInfoCard } from '@/components/ui/NetworkInfoCard';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useRequireFullAccess } from '@/hooks/useAccessGate';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import type { ScanSnapshot } from '@/types/network';
import { colors, radius, shadows, spacing, textStyles } from '@/theme';

const SCAN_STAGES = [
  'Scanning network…',
  'Discovering devices…',
  'Analyzing activity…',
  'Inspecting security posture…',
  'Preparing your results…',
];

export default function ScanScreen() {
  const canUseFullFeatures = useRequireFullAccess();
  const runScan = useCyberFenceStore((state) => state.runScan);
  const [stageIndex, setStageIndex] = useState(0);
  const [state, setState] = useState<'scanning' | 'complete' | 'error'>('scanning');
  const [result, setResult] = useState<ScanSnapshot | undefined>();

  const pulse = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const stageFade = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0.08)).current;

  useEffect(() => {
    const first = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );

    const second = Animated.loop(
      Animated.sequence([
        Animated.delay(650),
        Animated.timing(pulse2, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(pulse2, {
          toValue: 0,
          duration: 10,
          useNativeDriver: true,
        }),
      ])
    );

    first.start();
    second.start();
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 4200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();

    return () => {
      first.stop();
      second.stop();
      spinLoop.stop();
    };
  }, [pulse, pulse2, spin]);

  useEffect(() => {
    if (!canUseFullFeatures) return undefined;

    let active = true;

    const stageTimer = setInterval(() => {
      setStageIndex((current) => {
        if (current >= SCAN_STAGES.length - 1) return current;
        return current + 1;
      });
    }, 780);

    const run = async () => {
      const minDelay = new Promise((resolve) => setTimeout(resolve, 3000));
      const snapshot = await runScan();
      await minDelay;
      if (!active) return;

      if (!snapshot) {
        setState('error');
        clearInterval(stageTimer);
        return;
      }

      setResult(snapshot);
      setState('complete');
      clearInterval(stageTimer);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      Animated.timing(progress, {
        toValue: 1,
        duration: 420,
        useNativeDriver: false,
      }).start();
    };

    void run();

    return () => {
      active = false;
      clearInterval(stageTimer);
    };
  }, [canUseFullFeatures, progress, runScan]);

  if (!canUseFullFeatures) {
    return null;
  }

  useEffect(() => {
    if (state !== 'scanning') return;

    const target = Math.min(0.92, (stageIndex + 1) / SCAN_STAGES.length);
    Animated.sequence([
      Animated.timing(stageFade, {
        toValue: 0.25,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(stageFade, {
        toValue: 1,
        duration: 230,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(progress, {
      toValue: target,
      duration: 360,
      useNativeDriver: false,
    }).start();
  }, [progress, stageFade, stageIndex, state]);

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <EntranceView>
        <ScreenHeader
          title={state === 'complete' ? 'Your scan is complete' : 'Scanning your network'}
          subtitle={
            state === 'complete'
              ? 'Review what we found and continue to your results.'
              : 'We’re gathering information about connected devices.'
          }
        />
      </EntranceView>

      <EntranceView index={1}>
        <Card style={styles.scanCard}>
          <View style={styles.radarWrap}>
            <Animated.View
              style={[
                styles.sweep,
                {
                  transform: [
                    {
                      rotate: spin.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }),
                    },
                  ],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.ring,
                {
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.52] }) }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.ring,
                {
                  opacity: pulse2.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0] }),
                  transform: [{ scale: pulse2.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.52] }) }],
                },
              ]}
            />
            <View style={styles.radarCore}>
              <Text style={styles.radarText}>{state === 'complete' ? 'Done' : 'Scanning'}</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>

          <Animated.Text style={[styles.stageText, { opacity: stageFade }]}>
            {state === 'complete' ? 'Preparing your results…' : SCAN_STAGES[stageIndex]}
          </Animated.Text>
        </Card>
      </EntranceView>

      {state === 'scanning' ? (
        <EntranceView index={2}>
          <Card style={styles.stageListCard}>
            {SCAN_STAGES.map((stage, index) => (
              <View key={stage} style={styles.stageRow}>
                <View style={[styles.stageDot, index <= stageIndex && styles.stageDotActive]} />
                <Text style={[styles.stageLabel, index === stageIndex && styles.stageLabelActive]}>{stage}</Text>
              </View>
            ))}
          </Card>
        </EntranceView>
      ) : null}

      {state === 'complete' && result ? (
        <>
          <EntranceView index={3}>
            <Card style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Scan Summary</Text>
              <View style={styles.summaryRow}>
                <SummaryMetric label="Network" value={result.networkName} />
                <SummaryMetric label="Health" value={`${result.healthScore}`} />
              </View>
              <View style={styles.summaryRow}>
                <SummaryMetric label="Devices" value={`${result.summary.totalDevices}`} />
                <SummaryMetric label="Need review" value={`${result.summary.unknownDevices}`} />
              </View>
            </Card>
          </EntranceView>

          <EntranceView index={4}>
            <NetworkInfoCard scan={result} />
          </EntranceView>

          <EntranceView index={5}>
            <PrimaryButton label="Show Results" onPress={() => router.replace('/(tabs)/devices')} />
          </EntranceView>
          <EntranceView index={6}>
            <PrimaryButton label="Back to Dashboard" variant="secondary" onPress={() => router.replace('/(tabs)/home')} />
          </EntranceView>
        </>
      ) : null}

      {state === 'error' ? (
        <EntranceView index={3}>
          <Card>
            <Text style={styles.errorTitle}>Scan could not complete</Text>
            <Text style={textStyles.body}>We couldn’t finish this scan right now. Please try again.</Text>
            <View style={{ height: spacing.sm }} />
            <PrimaryButton label="Try Again" onPress={() => router.replace('/scan')} />
            <View style={{ height: spacing.xs }} />
            <PrimaryButton label="Back to Dashboard" variant="secondary" onPress={() => router.replace('/(tabs)/home')} />
          </Card>
        </EntranceView>
      ) : null}
    </Screen>
  );
}

const SummaryMetric = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.metricItem}>
    <Text style={styles.metricLabel}>{label}</Text>
    <Text style={styles.metricValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  scanCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  radarWrap: {
    width: 168,
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 134,
    height: 134,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: '#BFD2EE',
    backgroundColor: '#EAF2FD',
  },
  sweep: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: radius.round,
    borderTopColor: '#6B8FC2',
    borderTopWidth: 2,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    opacity: 0.7,
  },
  radarCore: {
    width: 108,
    height: 108,
    borderRadius: radius.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating,
  },
  radarText: {
    ...textStyles.body,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  progressTrack: {
    width: '100%',
    height: 9,
    borderRadius: radius.round,
    backgroundColor: '#E5ECF8',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.round,
    backgroundColor: colors.primary,
  },
  stageText: {
    ...textStyles.body,
    color: colors.primarySoft,
    textAlign: 'center',
  },
  stageListCard: {
    gap: spacing.sm,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stageDot: {
    width: 9,
    height: 9,
    borderRadius: radius.round,
    backgroundColor: '#D5DEE9',
  },
  stageDotActive: {
    backgroundColor: colors.primary,
  },
  stageLabel: {
    ...textStyles.body,
    color: colors.textSecondary,
  },
  stageLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  summaryCard: {
    gap: spacing.sm,
  },
  summaryTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricItem: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  metricLabel: {
    ...textStyles.caption,
    fontSize: 12,
  },
  metricValue: {
    ...textStyles.body,
    fontWeight: '700',
    marginTop: 2,
  },
  errorTitle: {
    ...textStyles.h3,
    marginBottom: spacing.xs,
  },
});
