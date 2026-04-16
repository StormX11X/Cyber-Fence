import { useEffect } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Card } from '@/components/ui/Card';
import { colors, radius, spacing, textStyles } from '@/theme';

interface EmptyStateCardProps {
  title: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

export const EmptyStateCard = ({ title, description, icon }: EmptyStateCardProps) => {
  const float = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(withTiming(1, { duration: 1700 }), -1, true);
  }, [float]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(float.value, [0, 1], [2, -3]) }],
    opacity: interpolate(float.value, [0, 1], [0.84, 1]),
  }));

  return (
    <Card style={styles.card}>
      <Animated.View style={[styles.iconWrap, iconStyle]}>
        <MaterialCommunityIcons name={icon} size={22} color={colors.primarySoft} />
      </Animated.View>
      <Text style={styles.title}>{title}</Text>
      <Text style={textStyles.body}>{description}</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF3FF',
    borderWidth: 1,
    borderColor: '#D7E4FB',
  },
  title: {
    ...textStyles.h3,
    color: colors.primary,
  },
});
