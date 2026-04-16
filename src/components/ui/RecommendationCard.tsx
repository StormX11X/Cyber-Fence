import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import type { Recommendation } from '@/types/network';
import { spacing, textStyles } from '@/theme';

interface RecommendationCardProps {
  recommendation: Recommendation;
}

export const RecommendationCard = ({ recommendation }: RecommendationCardProps) => (
  <Card style={styles.card}>
    <StatusPill status={recommendation.severity} />
    <Text style={[textStyles.h3, styles.title]}>{recommendation.title}</Text>
    <Text style={textStyles.body}>{recommendation.description}</Text>
  </Card>
);

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  title: {
    marginTop: 2,
  },
});
