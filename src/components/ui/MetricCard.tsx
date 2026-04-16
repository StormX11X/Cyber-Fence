import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/Card';
import { colors, textStyles } from '@/theme';

interface MetricCardProps {
  label: string;
  value: number;
}

export const MetricCard = ({ label, value }: MetricCardProps) => (
  <Card style={styles.card}>
    <Text style={styles.value}>{value}</Text>
    <Text style={styles.label}>{label}</Text>
  </Card>
);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 94,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  value: {
    ...textStyles.h3,
    fontSize: 27,
    lineHeight: 33,
    marginBottom: 6,
    color: colors.primary,
  },
  label: {
    ...textStyles.caption,
    color: colors.textSecondary,
  },
});
