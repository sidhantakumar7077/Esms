import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './AppText';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { colors } from '../theme/colors';
import { Theme, useTheme } from '../theme/ThemeContext';

const ACTIVE = '#0A5CE0';
const INACTIVE = '#56627C';

const TABS: Record<string, { label: string; icon: string; activeIcon: string }> = {
  Home: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  Fees: { label: 'Fees', icon: 'wallet-outline', activeIcon: 'wallet' },
  AttendanceTab: { label: 'Attendance', icon: 'calendar-number-outline', activeIcon: 'calendar-number' },
  Notice: { label: 'Notices', icon: 'document-text-outline', activeIcon: 'document-text' },
  Profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export default function BottomTabBar({ state, navigation }: BottomTabBarProps) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const tab = TABS[route.name];
        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (event.defaultPrevented) {
            return;
          }
          if (route.name === 'Home') {
            // Always land on the dashboard (pops any nested screens).
            navigation.navigate('Home', { screen: 'Dashboard' } as never);
          } else if (!focused) {
            navigation.navigate(route.name as never);
          }
        };
        return (
          <Pressable
            key={route.key}
            style={styles.item}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={tab.label}>
            <Ionicons
              name={(focused ? tab.activeIcon : tab.icon) as any}
              size={28}
              color={focused ? ACTIVE : INACTIVE}
            />
            <Text style={[styles.label, focused && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: t.surface,
    borderTopWidth: 1.5,
    borderTopColor: t.bg('#CFE2FA'),
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  label: { fontSize: 11, fontWeight: '500', color: t.title },
  labelActive: { color: t.fg('#0A5CE0'), fontWeight: '700' },
});
