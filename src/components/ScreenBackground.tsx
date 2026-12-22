import React from 'react';
import { StyleSheet, ViewProps } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../theme/ThemeContext';

// Soft blue page background used by the content screens (light + dark).
export default function ScreenBackground({ style, children, ...rest }: ViewProps) {
  const t = useTheme();
  const colors = t.isDark
    ? ['#0E1830', '#0B1322', '#0D1729']
    : ['#DDEBFF', '#F3F8FF', '#E4EFFF'];
  return (
    <LinearGradient
      colors={colors}
      locations={[0, 0.45, 1]}
      style={[styles.fill, style]}
      {...rest}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
