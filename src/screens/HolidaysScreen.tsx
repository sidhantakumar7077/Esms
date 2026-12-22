import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../components/AppText';
import ScreenBackground from '../components/ScreenBackground';
import Skeleton from '../components/Skeleton';
import { useToast } from '../components/Toast';
import { fetchHolidays, HolidayList } from '../api/holidays';
import { getUser } from '../api/session';
import { ArrowLeftIcon } from '../components/Icons';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'Holidays'>;

const TONES = [
  { fg: '#0A5CE0', bg: '#D6E6FF' },
  { fg: '#F2A21B', bg: '#FFEFD0' },
  { fg: '#7B3FE4', bg: '#E6DEFF' },
  { fg: '#12A66B', bg: '#D3F5E4' },
  { fg: '#0A8BD6', bg: '#D3F0FA' },
  { fg: '#E01D68', bg: '#FFDCE8' },
];

/** "24 November 2026" -> { day: '24', month: 'NOV' } */
function splitDate(date: string) {
  const [d = '', m = ''] = date.split(' ');
  return { day: d.padStart(2, '0'), month: m.slice(0, 3).toUpperCase() };
}

export default function HolidaysScreen({ navigation }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [data, setData] = useState<HolidayList | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const user = getUser();
    if (!user?.session_id) {
      setData(null);
      return;
    }
    try {
      setData(await fetchHolidays(user));
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load holidays', message: e?.message });
    }
  }, [toast]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const list = data?.holidays ?? [];
  const session = data?.session || '—';

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Holidays</Text>
          <Text style={styles.headerSub}>School holiday calendar</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <LinearGradient
          colors={['#0A5CE0', '#1493E6', '#12D3C2']}
          start={{ x: 0, y: 0.3 }}
          end={{ x: 1, y: 0.7 }}
          style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Plan your holidays</Text>
            <Text style={styles.bannerSub}>Stay updated with school holidays</Text>
          </View>
          <Ionicons name="calendar" size={64} color="rgba(255,255,255,0.9)" />
        </LinearGradient>

        <View style={styles.yearField}>
          <Text style={styles.yearLabel}>Academic Year</Text>
          <Text style={styles.yearValue}>{session}</Text>
        </View>

        <View style={styles.listHead}>
          <Text style={styles.sectionTitle}>Holiday List</Text>
          <Text style={styles.count}>{loading ? '' : `${data?.total ?? 0} holidays`}</Text>
        </View>

        {loading &&
          [0, 1, 2, 3].map(i => <Skeleton key={i} height={76} radius={14} style={{ marginBottom: 10 }} />)}

        {!loading &&
          list.map((h, i) => {
            const tone = TONES[i % TONES.length];
            const { day, month } = splitDate(h.date);
            return (
              <View key={`${h.id}-${h.date}`} style={styles.card}>
                <View style={[styles.dateTile, { backgroundColor: t.bg(tone.bg) }]}>
                  <Text style={[styles.dateDay, { color: t.fg(tone.fg) }]}>{day}</Text>
                  <Text style={[styles.dateMonth, { color: t.fg(tone.fg) }]}>{month}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={2}>{h.title}</Text>
                  <Text style={styles.weekday}>{h.dayName} · {h.year}</Text>
                  {!!h.description && (
                    <Text style={styles.desc} numberOfLines={2}>{h.description}</Text>
                  )}
                </View>
                {!!h.attachment && (
                  <Pressable hitSlop={8} onPress={() => Linking.openURL(h.attachment)}>
                    <Ionicons name="attach" size={24} color={t.fg(tone.fg)} />
                  </Pressable>
                )}
              </View>
            );
          })}
        {!loading && list.length === 0 && <Text style={styles.empty}>No holidays found.</Text>}
      </ScrollView>
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 20, paddingVertical: 14 },
    headerTitle: { fontSize: 19, fontWeight: '700', color: t.title },
    headerSub: { fontSize: 12, color: t.text },
    content: { paddingHorizontal: 16, paddingBottom: 24 },
    banner: {
      minHeight: 100,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 18,
      paddingVertical: 16,
    },
    bannerTitle: { fontSize: 21, fontWeight: '800', color: colors.white },
    bannerSub: { marginTop: 4, fontSize: 12.5, color: colors.white },
    yearField: {
      marginTop: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      height: 52,
      borderRadius: 14,
      backgroundColor: t.surface,
      elevation: 2,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.12,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    yearLabel: { fontSize: 15, fontWeight: '700', color: t.title },
    yearValue: { fontSize: 15, color: t.title },
    desc: { marginTop: 2, fontSize: 12, color: t.text },
    listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 10 },
    sectionTitle: { fontSize: 19, fontWeight: '700', color: t.title },
    count: { fontSize: 12.5, color: t.text },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 10,
      marginBottom: 10,
      borderRadius: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.bg('#DCE7F5'),
      elevation: 2,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.1,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    dateTile: { width: 58, height: 58, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    dateDay: { fontSize: 20, fontWeight: '800', lineHeight: 24 },
    dateMonth: { fontSize: 12, fontWeight: '700' },
    name: { fontSize: 15, fontWeight: '700', color: t.title },
    weekday: { marginTop: 2, fontSize: 12.5, color: t.text },
    empty: { textAlign: 'center', marginTop: 20, fontSize: 13, color: t.text },
  });
