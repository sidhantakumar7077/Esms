import React, { useMemo } from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../components/AppText';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

export default function PlaceholderScreen({ title }: { title: string }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{title}</Text>
      <Text style={styles.sub}>Coming soon</Text>
    </View>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.page,
  },
  text: { fontSize: 17, fontWeight: '700', color: t.title },
  sub: { marginTop: 6, color: t.text },
});
