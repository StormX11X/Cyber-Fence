import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import type { DeviceType } from '@/types/network';
import { colors, radius } from '@/theme';

interface DeviceTypeIconProps {
  type: DeviceType;
  size?: number;
}

const iconByType: Record<DeviceType, { name: keyof typeof MaterialCommunityIcons.glyphMap; bg: string; color: string }> = {
  phone: { name: 'cellphone', bg: '#EAF1FF', color: colors.primarySoft },
  tablet: { name: 'tablet', bg: '#EAF1FF', color: colors.primarySoft },
  laptop: { name: 'laptop', bg: '#E9F5FF', color: '#2C5A8E' },
  tv: { name: 'television-classic', bg: '#EEF3F9', color: '#365072' },
  router: { name: 'router-wireless', bg: '#E7F4EB', color: colors.success },
  printer: { name: 'printer', bg: '#FFF5E7', color: colors.warning },
  iot: { name: 'lightbulb-on-outline', bg: '#F2F3FF', color: '#4A5FA8' },
  unknown: { name: 'help-network-outline', bg: '#EEF2F7', color: '#5B6B84' },
};

export const DeviceTypeIcon = ({ type, size = 18 }: DeviceTypeIconProps) => {
  const icon = iconByType[type] ?? iconByType.unknown;
  return (
    <View style={[styles.wrap, { backgroundColor: icon.bg }]}> 
      <MaterialCommunityIcons name={icon.name} size={size} color={icon.color} />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
