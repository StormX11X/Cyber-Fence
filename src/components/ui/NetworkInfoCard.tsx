import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import type { ScanSnapshot } from '@/types/network';
import { colors, spacing, textStyles, typography } from '@/theme';
import { formatDateLong } from '@/utils/date';

interface NetworkInfoCardProps {
  scan: ScanSnapshot;
}

const sourceLabelMap = {
  scanner: 'Local helper service',
  mock: 'Simulated fallback',
};

export const NetworkInfoCard = ({ scan }: NetworkInfoCardProps) => (
  <Card style={styles.card}>
    <Text style={styles.title}>Network Info</Text>
    <InfoRow label="Network" value={scan.networkName} />
    <InfoRow label="Subnet" value={scan.networkInfo?.subnet || 'Unavailable'} mono />
    <InfoRow label="Gateway" value={scan.networkInfo?.gatewayIp || 'Unavailable'} mono />
    <InfoRow label="Local IP" value={scan.networkInfo?.localIp || 'Unavailable'} mono />
    <InfoRow label="Scanned" value={formatDateLong(scan.scannedAt)} />
    <InfoRow label="Source" value={sourceLabelMap[scan.source]} />
  </Card>
);

const InfoRow = ({ label, value, mono }: { label: string; value: string; mono?: boolean }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={[styles.value, mono && { fontFamily: typography.mono }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
  },
  title: {
    ...textStyles.h3,
    marginBottom: spacing.xs,
    color: colors.primary,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 4,
  },
  label: {
    ...textStyles.caption,
    color: colors.textSecondary,
  },
  value: {
    ...textStyles.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'right',
    flexShrink: 1,
  },
});
