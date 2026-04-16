import { useEffect } from 'react';
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { InteractivePressable } from '@/components/motion/InteractivePressable';
import { DeviceTypeIcon } from '@/components/ui/DeviceTypeIcon';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import type { EnrichedDevice } from '@/types/network';
import { colors, spacing, textStyles, typography } from '@/theme';
import { fromNowShort } from '@/utils/date';

interface DeviceRowProps {
  device: EnrichedDevice;
  onPress: () => void;
}

const typeLabel: Record<EnrichedDevice['deviceType'], string> = {
  phone: 'Phone',
  tablet: 'Tablet',
  laptop: 'Computer',
  tv: 'TV',
  router: 'Router',
  printer: 'Printer',
  iot: 'Smart Home',
  unknown: 'Unknown',
};

export const DeviceRow = ({ device, onPress }: DeviceRowProps) => {
  const highlight = useSharedValue(device.status === 'new' ? 1 : 0);

  useEffect(() => {
    if (device.status !== 'new') {
      highlight.value = withTiming(0, { duration: 260 });
      return;
    }

    highlight.value = withRepeat(withTiming(1, { duration: 1600 }), -1, true);
  }, [device.status, highlight]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(highlight.value, [0, 1], [0, 0.38]),
    transform: [{ scale: interpolate(highlight.value, [0, 1], [1, 1.02]) }],
  }));

  return (
    <InteractivePressable onPress={onPress} style={styles.touchWrap} withHaptic pressedScale={0.985}>
      <Card style={styles.card}>
        {device.status === 'new' ? <Animated.View pointerEvents="none" style={[styles.newGlow, glowStyle]} /> : null}
        <View style={styles.topRow}>
          <View style={styles.identityRow}>
            <DeviceTypeIcon type={device.deviceType} />
            <View style={styles.nameBlock}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{device.displayName}</Text>
                {device.status === 'new' ? <Text style={styles.newBadge}>New</Text> : null}
              </View>
              <Text style={textStyles.caption}>{typeLabel[device.deviceType]}</Text>
            </View>
          </View>
          <StatusPill status={device.status} />
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>IP</Text>
          <Text style={styles.metaValue}>{device.ip}</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>MAC</Text>
          <Text style={styles.metaValue}>{device.mac ?? 'Unavailable'}</Text>
        </View>

        <View style={styles.bottomRow}>
          <Text style={textStyles.caption}>{device.vendor ?? 'Vendor unknown'}</Text>
          <View style={styles.bottomRight}>
            <Text style={styles.lastSeen}>Seen {fromNowShort(device.lastSeen)}</Text>
            <Feather name="chevron-right" size={18} color={colors.textSecondary} />
          </View>
        </View>
      </Card>
    </InteractivePressable>
  );
};

const styles = StyleSheet.create({
  touchWrap: {
    borderRadius: 18,
  },
  card: {
    gap: spacing.sm,
    overflow: 'hidden',
  },
  newGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(179, 209, 255, 0.24)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  nameBlock: {
    flexShrink: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    ...textStyles.h3,
  },
  newBadge: {
    ...textStyles.caption,
    color: colors.primary,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#EAF2FF',
    borderWidth: 1,
    borderColor: '#D1E1FC',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  metaLabel: {
    ...textStyles.caption,
  },
  metaValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontFamily: typography.mono,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  bottomRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lastSeen: {
    ...textStyles.caption,
    fontSize: 12,
  },
});
