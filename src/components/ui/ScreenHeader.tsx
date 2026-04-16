import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, textStyles } from '@/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
}

export const ScreenHeader = ({ title, subtitle, trailing }: ScreenHeaderProps) => (
  <View style={styles.container}>
    <View style={styles.left}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {trailing ? <View>{trailing}</View> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  title: {
    ...textStyles.title,
    fontSize: 28,
    lineHeight: 34,
    color: colors.primary,
  },
  subtitle: {
    ...textStyles.caption,
  },
});
