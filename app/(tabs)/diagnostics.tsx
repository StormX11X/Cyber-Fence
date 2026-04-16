import { StyleSheet, Text } from 'react-native';

import { EntranceView } from '@/components/motion/EntranceView';
import { Card } from '@/components/ui/Card';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { RecommendationCard } from '@/components/ui/RecommendationCard';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SpeedTestCard } from '@/components/ui/SpeedTestCard';
import { useRequireFullAccess } from '@/hooks/useAccessGate';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing, textStyles } from '@/theme';

export default function DiagnosticsScreen() {
  const canUseFullFeatures = useRequireFullAccess();
  const scan = useCyberFenceStore((state) => state.currentScan());

  if (!canUseFullFeatures) {
    return null;
  }

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <EntranceView>
        <ScreenHeader title="Diagnostics" subtitle="Plain-English recommendations for security and reliability" />
      </EntranceView>

      <EntranceView index={1}>
        <SpeedTestCard />
      </EntranceView>

      {!scan ? (
        <EntranceView index={2}>
          <EmptyStateCard
            icon="chart-timeline-variant-shimmer"
            title="No diagnostics yet"
            description="Run a scan first, and we’ll provide clear recommendations."
          />
        </EntranceView>
      ) : (
        <>
          <EntranceView index={2}>
            <SectionHeader title="Recommended actions" subtitle="Simple steps to improve your network" />
          </EntranceView>

          {scan.recommendations.length === 0 ? (
            <EntranceView index={3}>
              <EmptyStateCard
                icon="shield-check-outline"
                title="Everything looks healthy"
                description="No immediate action needed right now."
              />
            </EntranceView>
          ) : (
            scan.recommendations.map((recommendation, index) => (
              <EntranceView key={recommendation.id} index={index + 3}>
                <RecommendationCard recommendation={recommendation} />
              </EntranceView>
            ))
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  title: {
    ...textStyles.h3,
    marginBottom: spacing.xs,
    color: colors.primary,
  },
});
