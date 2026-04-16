import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { EntranceView } from '@/components/motion/EntranceView';
import { RefreshPulse } from '@/components/motion/RefreshPulse';
import { Card } from '@/components/ui/Card';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { MetricCard } from '@/components/ui/MetricCard';
import { NetworkInfoCard } from '@/components/ui/NetworkInfoCard';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SpeedTestCard } from '@/components/ui/SpeedTestCard';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing, textStyles } from '@/theme';
import { fromNowShort } from '@/utils/date';

export default function HomeScreen() {
  const scan = useCyberFenceStore((state) => state.currentScan());
  const runScan = useCyberFenceStore((state) => state.runScan);
  const scanWarning = useCyberFenceStore((state) => state.scanWarning);
  const scanError = useCyberFenceStore((state) => state.scanError);
  const lastScanSource = useCyberFenceStore((state) => state.lastScanSource);
  const allowMockFallback = useCyberFenceStore((state) => state.allowMockFallback);
  const refreshNetworkContext = useCyberFenceStore((state) => state.refreshNetworkContext);
  const networkContext = useCyberFenceStore((state) => state.networkContext);
  const currentNetwork = useCyberFenceStore((state) => state.currentProtectedNetwork());
  const [refreshing, setRefreshing] = useState(false);
  const drift = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    void refreshNetworkContext();
  }, [refreshNetworkContext]);

  useEffect(() => {
    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 4400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 4400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 2800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    driftLoop.start();
    pulseLoop.start();
    return () => {
      driftLoop.stop();
      pulseLoop.stop();
    };
  }, [drift, pulse]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([runScan(), refreshNetworkContext()]);
    setRefreshing(false);
  };

  const resolvedNetworkName = (
    [
      networkContext.detectedNetwork?.ssid,
      networkContext.detectedNetwork?.networkName,
      scan?.networkName,
      currentNetwork?.networkName,
    ].find((entry) => Boolean(entry && entry.trim())) || 'Home Network'
  ).trim();

  const renderHeroCard = (mode: 'basic' | 'full') => (
    <Card style={styles.heroCard}>
      <View pointerEvents="none" style={styles.heroBackdrop}>
        <Animated.View
          style={[
            styles.heroOrbA,
            {
              transform: [
                {
                  translateX: drift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-8, 14],
                  }),
                },
                {
                  translateY: drift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, -14],
                  }),
                },
              ],
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.34, 0.62],
              }),
            },
          ]}
        />
        <Animated.View
          style={[
            styles.heroOrbB,
            {
              transform: [
                {
                  translateX: drift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, -16],
                  }),
                },
                {
                  translateY: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-8, 12],
                  }),
                },
              ],
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.2, 0.5],
              }),
            },
          ]}
        />
      </View>

      <Text style={styles.heroEyebrow}>Cyber Fence</Text>
      <Text style={styles.heroTitle}>{mode === 'basic' ? 'Basic Access Active' : 'Live Network Overview'}</Text>
      <Text style={styles.heroBody}>
        {mode === 'basic'
          ? 'You still get speed and high-level safety visibility while elevated controls stay protected.'
          : lastScanSource === 'scanner'
            ? 'Live scanner data is active. Pull-to-refresh for updated device and network health signals.'
            : 'Bring scanner online to run live refreshes and keep this snapshot current.'}
      </Text>
      <View style={styles.heroPills}>
        <View style={[styles.heroPill, styles.heroPillBlue]}>
          <Text style={styles.heroPillText}>{resolvedNetworkName}</Text>
        </View>
        <View style={[styles.heroPill, lastScanSource === 'scanner' ? styles.heroPillGreen : styles.heroPillAmber]}>
          <Text style={styles.heroPillText}>{lastScanSource === 'scanner' ? 'Live feed' : 'Snapshot mode'}</Text>
        </View>
      </View>
    </Card>
  );

  if (networkContext.accessLevel === 'basic') {
    return (
      <Screen
        scroll
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor="transparent"
            colors={['transparent']}
          />
        }
        contentContainerStyle={styles.container}
      >
        <RefreshPulse refreshing={refreshing} />
        <EntranceView>
          <ScreenHeader
            title={resolvedNetworkName}
            subtitle={currentNetwork ? `${currentNetwork.networkName} is protected` : 'This network is protected'}
          />
        </EntranceView>
        <EntranceView index={1}>{renderHeroCard('basic')}</EntranceView>

        <EntranceView index={2}>
          <Card style={styles.basicCard}>
            <Text style={styles.basicTitle}>You’re using basic access on this network</Text>
            <Text style={textStyles.body}>
              This network is already managed by Cyber Fence. Household approval is required for scans, diagnostics, and device inventory.
            </Text>
          </Card>
        </EntranceView>

        <EntranceView index={3}>
          <Card>
            <Text style={styles.sectionTitle}>Available in basic mode</Text>
            <Text style={textStyles.body}>Current network label, speed test, and a limited health summary stay available.</Text>
            <View style={styles.basicActions}>
              <PrimaryButton label="Request Access" onPress={() => router.push('/protected/already-managed')} />
              <PrimaryButton label="Enter Invite Code" variant="secondary" onPress={() => router.push('/protected/already-managed')} />
            </View>
          </Card>
        </EntranceView>

        {scan ? (
          <EntranceView index={4}>
            <Card>
              <Text style={styles.sectionTitle}>Limited network summary</Text>
              <Text style={textStyles.body}>{scan.diagnosis}</Text>
            </Card>
          </EntranceView>
        ) : (
          <EntranceView index={4}>
            <Card>
              <Text style={styles.sectionTitle}>Limited network summary</Text>
              <Text style={textStyles.body}>Run a speed test while you wait for household approval.</Text>
            </Card>
          </EntranceView>
        )}

        <EntranceView index={5}>
          <SpeedTestCard compact />
        </EntranceView>
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor="transparent"
          colors={['transparent']}
        />
      }
      contentContainerStyle={styles.container}
    >
      <RefreshPulse refreshing={refreshing} />
      <EntranceView>
        <ScreenHeader
          title={resolvedNetworkName}
          subtitle={scan ? `${scan.networkName} • Last scan ${fromNowShort(scan.scannedAt)}` : 'Ready to scan your network'}
        />
      </EntranceView>
      <EntranceView index={1}>{renderHeroCard('full')}</EntranceView>

      {scan ? (
        <EntranceView index={2}>
          <Card style={styles.sourceCard}>
            <Text style={styles.sourceTitle}>
              Scan source: {lastScanSource === 'scanner' ? 'Live scanner' : lastScanSource === 'mock' ? 'Simulated fallback' : 'Unknown'}
            </Text>
            {lastScanSource === 'mock' ? (
              <Text style={textStyles.caption}>
                Simulated fallback is {allowMockFallback ? 'enabled' : 'disabled'}. Use Settings to validate scanner connection.
              </Text>
            ) : null}
          </Card>
        </EntranceView>
      ) : null}

      {currentNetwork ? (
        <EntranceView index={3}>
          <Card style={styles.protectedBadgeCard}>
            <Text style={styles.protectedBadgeTitle}>Protected Household</Text>
            <Text style={textStyles.body}>
              {networkContext.membershipRole === 'admin' ? 'You manage this protected network.' : 'You are linked to this protected network.'}
            </Text>
          </Card>
        </EntranceView>
      ) : null}

      {scan ? (
        <>
          <EntranceView index={4}>
            <Card style={styles.healthCard}>
              <ScoreRing score={scan.healthScore} />
              <View style={styles.healthTextBlock}>
                <Text style={styles.healthTitle}>Network health</Text>
                <Text style={styles.healthDiagnosis}>{scan.diagnosis}</Text>
              </View>
            </Card>
          </EntranceView>

          <EntranceView index={5}>
            <View style={styles.metricsRow}>
              <MetricCard label="Total devices" value={scan.summary.totalDevices} />
              <MetricCard label="Known" value={scan.summary.knownDevices} />
            </View>
          </EntranceView>
          <EntranceView index={6}>
            <View style={styles.metricsRow}>
              <MetricCard label="Need review" value={scan.summary.unknownDevices} />
              <MetricCard label="Potential issues" value={scan.summary.potentialIssues} />
            </View>
          </EntranceView>

          <EntranceView index={7}>
            <SectionHeader title="Diagnosis" subtitle="Clear next steps for your home network" />
          </EntranceView>
          <EntranceView index={8}>
            <Card>
              <Text style={styles.diagnosisBody}>{scan.diagnosis}</Text>
              <PrimaryButton label="Review Devices" variant="secondary" onPress={() => router.push('/(tabs)/devices')} />
            </Card>
          </EntranceView>

          <EntranceView index={9}>
            <NetworkInfoCard scan={scan} />
          </EntranceView>
        </>
      ) : (
        <EntranceView index={4}>
          <EmptyStateCard
            icon="radar"
            title="Ready to inspect your Wi-Fi"
            description="Run your first scan to see connected devices, health score, and practical recommendations."
          />
        </EntranceView>
      )}

      {scanWarning ? (
        <EntranceView index={10}>
          <Card style={styles.warningCard}>
            <Text style={styles.warningTitle}>Using fallback data</Text>
            <Text style={textStyles.body}>{scanWarning}</Text>
          </Card>
        </EntranceView>
      ) : null}

      {scanError ? (
        <EntranceView index={11}>
          <Card style={styles.errorCard}>
            <Text style={styles.errorTitle}>Live scan failed</Text>
            <Text style={textStyles.body}>{scanError}</Text>
            {scan ? <Text style={textStyles.caption}>Showing last successful scan from {fromNowShort(scan.scannedAt)}.</Text> : null}
            <PrimaryButton label="Open Scanner Settings" variant="secondary" onPress={() => router.push('/(tabs)/settings')} />
          </Card>
        </EntranceView>
      ) : null}

      <EntranceView index={12}>
        <SpeedTestCard compact />
      </EntranceView>

      <EntranceView index={13}>
        <PrimaryButton label="Run Fresh Scan" onPress={() => router.push('/scan')} />
      </EntranceView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  heroCard: {
    gap: spacing.sm,
    borderColor: '#D7E3F6',
    backgroundColor: '#F7FBFF',
    overflow: 'hidden',
  },
  heroBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  heroOrbA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: '#D7E8FF',
    top: -132,
    right: -34,
  },
  heroOrbB: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 999,
    backgroundColor: '#DBF3F0',
    bottom: -96,
    left: -50,
  },
  heroEyebrow: {
    ...textStyles.caption,
    color: '#35517B',
    fontWeight: '700',
    letterSpacing: 0.25,
  },
  heroTitle: {
    ...textStyles.title,
    fontSize: 26,
    lineHeight: 30,
    color: colors.primary,
  },
  heroBody: {
    ...textStyles.body,
    color: '#3C4F70',
  },
  heroPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  heroPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroPillBlue: {
    backgroundColor: '#E8F0FF',
    borderColor: '#CCE0FF',
  },
  heroPillGreen: {
    backgroundColor: '#E8F8F4',
    borderColor: '#C8ECE2',
  },
  heroPillAmber: {
    backgroundColor: '#FFF3E4',
    borderColor: '#F4DDC1',
  },
  heroPillText: {
    ...textStyles.caption,
    color: '#1E365A',
    fontWeight: '700',
  },
  protectedBadgeCard: {
    gap: spacing.xs,
    borderColor: '#CEE2FF',
    backgroundColor: '#F2F8FF',
  },
  protectedBadgeTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  sourceCard: {
    gap: spacing.xs,
    borderColor: '#D0E4FF',
    backgroundColor: '#F1F7FF',
  },
  sourceTitle: {
    ...textStyles.h3,
    fontSize: 16,
    color: colors.primary,
  },
  healthCard: {
    alignItems: 'center',
    gap: spacing.md,
    borderColor: '#D4E6FF',
    backgroundColor: '#F1F8FF',
  },
  healthTextBlock: {
    alignItems: 'center',
    maxWidth: 300,
    gap: 4,
  },
  healthTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  healthDiagnosis: {
    ...textStyles.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  diagnosisBody: {
    ...textStyles.body,
    marginBottom: spacing.sm,
  },
  warningCard: {
    borderColor: '#F6D6AA',
    backgroundColor: '#FFF8EE',
    gap: spacing.xs,
  },
  warningTitle: {
    ...textStyles.h3,
    color: colors.warning,
  },
  errorCard: {
    gap: spacing.xs,
    borderColor: '#F1C3C3',
    backgroundColor: '#FFF5F5',
  },
  errorTitle: {
    ...textStyles.h3,
    color: colors.danger,
  },
  basicCard: {
    gap: spacing.sm,
    borderColor: '#D0E1FA',
    backgroundColor: '#F2F8FF',
  },
  basicTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  sectionTitle: {
    ...textStyles.h3,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  basicActions: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
});
