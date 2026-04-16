import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import type { ScanSnapshot } from '@/types/network';
import { formatTimestamp } from '@/utils/date';
import { colors, spacing, textStyles } from '@/theme';

interface HistoryRowProps {
  scan: ScanSnapshot;
  previous?: ScanSnapshot;
}

const deltaText = (current: number, previous = 0) => {
  const delta = current - previous;
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `${delta}`;
  return '0';
};

export const HistoryRow = ({ scan, previous }: HistoryRowProps) => (
  <Card style={styles.card}>
    <View style={styles.rowTop}>
      <Text style={styles.timestamp}>{formatTimestamp(scan.scannedAt)}</Text>
      <Text style={styles.score}>{scan.healthScore}</Text>
    </View>

    <View style={styles.sourceRow}>
      <Text style={textStyles.caption}>{scan.networkName}</Text>
      <StatusPill status={scan.summary.unknownDevices > 0 ? 'warning' : 'info'} />
    </View>

    <View style={styles.statsGrid}>
      <Stat title="Devices" value={`${scan.summary.totalDevices}`} />
      <Stat title="Unknown" value={`${scan.summary.unknownDevices}`} />
      <Stat title="Health" value={deltaText(scan.healthScore, previous?.healthScore)} />
      <Stat title="Change" value={deltaText(scan.summary.totalDevices, previous?.summary.totalDevices)} />
    </View>
  </Card>
);

const Stat = ({ title, value }: { title: string; value: string }) => (
  <View style={styles.statItem}>
    <Text style={styles.statLabel}>{title}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timestamp: {
    ...textStyles.h3,
  },
  score: {
    ...textStyles.title,
    fontSize: 30,
    lineHeight: 38,
    color: colors.primary,
  },
  sourceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statItem: {
    width: '47%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
  },
  statLabel: {
    ...textStyles.caption,
    fontSize: 12,
  },
  statValue: {
    ...textStyles.body,
    fontWeight: '700',
    marginTop: 2,
  },
});
