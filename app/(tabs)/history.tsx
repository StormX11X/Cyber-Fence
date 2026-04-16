import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HistoryRow } from '@/components/lists/HistoryRow';
import { EntranceView } from '@/components/motion/EntranceView';
import { ScreenTransition } from '@/components/motion/ScreenTransition';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useRequireFullAccess } from '@/hooks/useAccessGate';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing } from '@/theme';

export default function HistoryScreen() {
  const canUseFullFeatures = useRequireFullAccess();
  const scans = useCyberFenceStore((state) => state.scans);
  const insets = useSafeAreaInsets();

  if (!canUseFullFeatures) {
    return null;
  }

  if (!scans.length) {
    return (
      <View style={[styles.emptyContainer, { paddingTop: insets.top + spacing.lg }]}> 
        <EntranceView>
          <ScreenHeader title="History" subtitle="Track changes across scans" />
        </EntranceView>
        <EntranceView index={1}>
          <EmptyStateCard
            icon="timeline-clock-outline"
            title="No scan history yet"
            description="Once you run scans, this timeline will show how your network changes."
          />
        </EntranceView>
      </View>
    );
  }

  return (
    <ScreenTransition style={styles.flex}>
      <FlatList
        data={scans}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.xxl,
          },
        ]}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListHeaderComponent={
          <View>
            <EntranceView>
              <ScreenHeader title="History" subtitle="Snapshots stored on this device" />
            </EntranceView>
            <EntranceView index={1}>
              <SectionHeader title="Recent scans" subtitle="Compare device and health trends over time" />
            </EntranceView>
          </View>
        }
        renderItem={({ item, index }) => (
          <EntranceView index={index + 2} delayMs={42}>
            <HistoryRow scan={item} previous={scans[index + 1]} />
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
});
