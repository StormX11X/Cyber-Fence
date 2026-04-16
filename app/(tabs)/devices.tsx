import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeviceRow } from '@/components/lists/DeviceRow';
import { EntranceView } from '@/components/motion/EntranceView';
import { RefreshPulse } from '@/components/motion/RefreshPulse';
import { ScreenTransition } from '@/components/motion/ScreenTransition';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useRequireFullAccess } from '@/hooks/useAccessGate';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing, textStyles } from '@/theme';

export default function DevicesScreen() {
  const canUseFullFeatures = useRequireFullAccess();
  const scan = useCyberFenceStore((state) => state.currentScan());
  const runScan = useCyberFenceStore((state) => state.runScan);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  if (!canUseFullFeatures) {
    return null;
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await runScan();
    setRefreshing(false);
  };

  if (!scan) {
    return (
      <View style={[styles.emptyContainer, { paddingTop: insets.top + spacing.lg }]}> 
        <EntranceView>
          <ScreenHeader title="Devices" subtitle="No scan data yet" />
        </EntranceView>
        <EntranceView index={1}>
          <EmptyStateCard
            icon="wifi-alert"
            title="No devices yet"
            description="Run a scan from Home to discover devices on your Wi-Fi."
          />
        </EntranceView>
      </View>
    );
  }

  return (
    <ScreenTransition style={styles.flex}>
      <FlatList
        data={scan.devices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.xxl,
          },
        ]}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor="transparent"
            colors={['transparent']}
          />
        }
        ListHeaderComponent={
          <View>
            <RefreshPulse refreshing={refreshing} label="Refreshing device list..." />
            <EntranceView>
              <ScreenHeader
                title="Devices"
                subtitle="Review connected devices and trust the ones you recognize"
                trailing={<Text style={styles.headerCount}>{scan.devices.length} found</Text>}
              />
            </EntranceView>
            <EntranceView index={1}>
              <SectionHeader title="Connected devices" subtitle="Tap a device for details" />
            </EntranceView>
          </View>
        }
        renderItem={({ item, index }) => (
          <EntranceView index={index + 2} delayMs={40}>
            <DeviceRow
              device={item}
              onPress={() => {
                router.push(`/device/${encodeURIComponent(item.id)}`);
              }}
            />
          </EntranceView>
        )}
      />
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  headerCount: {
    ...textStyles.caption,
    color: colors.primarySoft,
  },
});
