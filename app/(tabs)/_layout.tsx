import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, typography } from '@/theme';

export default function TabsLayout() {
  const accessLevel = useCyberFenceStore((state) => state.networkContext.accessLevel);
  const canUseFullFeatures = accessLevel === 'full';

  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#72809A',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E6EBF2',
          borderTopWidth: 1,
          height: 80,
          paddingBottom: 10,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontFamily: typography.body,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => <TabIcon name="home" color={color} size={size} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="devices"
        options={{
          title: 'Devices',
          href: canUseFullFeatures ? undefined : null,
          tabBarIcon: ({ color, size, focused }) => <TabIcon name="cpu" color={color} size={size} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="diagnostics"
        options={{
          title: 'Diagnostics',
          href: canUseFullFeatures ? undefined : null,
          tabBarIcon: ({ color, size, focused }) => <TabIcon name="activity" color={color} size={size} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          href: canUseFullFeatures ? undefined : null,
          tabBarIcon: ({ color, size, focused }) => <TabIcon name="clock" color={color} size={size} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size, focused }) => <TabIcon name="settings" color={color} size={size} focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const TabIcon = ({
  name,
  color,
  size,
  focused,
}: {
  name: keyof typeof Feather.glyphMap;
  color: string;
  size: number;
  focused: boolean;
}) => {
  const focus = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    focus.value = withTiming(focused ? 1 : 0, { duration: 220 });
  }, [focus, focused]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(focus.value, [0, 1], [1, 1.08]) }],
    opacity: interpolate(focus.value, [0, 1], [0.82, 1]),
  }));

  return (
    <Animated.View style={style}>
      <Feather name={name} color={color} size={size} />
    </Animated.View>
  );
};
