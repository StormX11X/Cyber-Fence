import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, textStyles } from '@/theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  trailing?: string;
}

export const SectionHeader = ({ title, subtitle, trailing }: SectionHeaderProps) => (
  <View style={styles.container}>
    <View style={styles.left}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {trailing ? <Text style={styles.trailing}>{trailing}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  left: {
    flexShrink: 1,
  },
  title: {
    ...textStyles.h3,
    color: colors.primary,
    marginBottom: 2,
  },
  subtitle: {
    ...textStyles.caption,
  },
  trailing: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});
