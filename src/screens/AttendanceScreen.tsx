import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Skeleton from '../components/Skeleton';
import { canFetchAttendance, fetchAttendanceByYear } from '../api/attendance';
import { getUser } from '../api/session';
import { useToast } from '../components/Toast';
import { Image, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../components/AppText';
import ScreenBackground from '../components/ScreenBackground';
import Dropdown from '../components/Dropdown';
import { ArrowLeftIcon } from '../components/Icons';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'Attendance'>;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const NOW = new Date();
const YEARS = [NOW.getFullYear(), NOW.getFullYear() - 1, NOW.getFullYear() - 2].map(String);


function MonthCard({
  month,
  days,
  current,
  onPress,
}: {
  month: string;
  days: number | null;
  current: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, current && styles.cardCurrent, pressed && { opacity: 0.8 }]}>
      <Image
        source={require('../assets/images/att_check.png')}
        style={styles.check}
        resizeMode="contain"
      />
      <View style={styles.cardDivider} />
      <View style={styles.cardBody}>
        <Text style={styles.month} numberOfLines={1}>
          {month}
        </Text>
        <Text style={styles.days}>{days === null ? '—' : days}</Text>
        <Text style={styles.daysLabel}>Present days</Text>
      </View>
    </Pressable>
  );
}

export default function AttendanceScreen({ navigation }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [year, setYear] = useState(String(NOW.getFullYear()));
  const [data, setData] = useState<(number | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const user = getUser();
    if (!canFetchAttendance(user)) {
      setData([]);
      return;
    }
    try {
      const rows = await fetchAttendanceByYear(user, year);
      // Months with no present and no absent days have no attendance entered.
      setData(
        MONTHS.map(m => {
          const r = rows.find(x => x.month.toLowerCase() === m.toLowerCase());
          return r && (r.present > 0 || r.absent > 0) ? r.present : null;
        }),
      );
    } catch (e: any) {
      setData([]);
      toast({ type: 'error', title: 'Could not load attendance', message: e?.message });
    }
  }, [year, toast]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    load().finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);
  const currentMonth = year === String(NOW.getFullYear()) ? NOW.getMonth() : -1;

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <Text style={styles.headerTitle}>Attendance</Text>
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
          <Text style={styles.bannerText}>Your yearly{'\n'}attendance</Text>
          <Image
            source={require('../assets/images/att_hero.png')}
            style={styles.bannerImg}
            resizeMode="contain"
          />
        </LinearGradient>

        <View style={styles.yearWrap}>
          <Dropdown
            title="Select year"
            value={year}
            options={YEARS}
            onChange={setYear}
            label="Year"
            leading={
              <Image
                source={require('../assets/images/att_calendar.png')}
                style={styles.yearIcon}
                resizeMode="contain"
              />
            }
          />
        </View>

        <Text style={styles.sectionTitle}>Monthly Presence</Text>
        <Text style={styles.sectionSub}>Present days recorded for each month.</Text>

        {loading ? (
          <View style={styles.grid}>
            {MONTHS.map(m => (
              <Skeleton key={m} width="48.5%" height={72} radius={12} />
            ))}
          </View>
        ) : (
          <View style={styles.grid}>
            {MONTHS.map((m, i) => (
              <MonthCard
                key={m}
                month={m}
                days={data[i] ?? null}
                current={i === currentMonth}
                onPress={() => navigation.navigate('AttendanceMonth', { month: i + 1, year })}
              />
            ))}
          </View>
        )}

        <Text style={styles.footnote}>— No attendance entered</Text>
      </ScrollView>
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 18,
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    headerTitle: { fontSize: 19, fontWeight: '700', color: t.title },
    content: { paddingHorizontal: 16, paddingBottom: 24 },
    banner: {
      height: 112,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingLeft: 18,
      overflow: 'hidden',
    },
    bannerText: { flex: 1, fontSize: 22, lineHeight: 26, fontWeight: '800', color: colors.white },
    bannerImg: { width: 175, height: 92, marginRight: 8 },
    yearWrap: {
      marginTop: 14,
      borderRadius: 14,
      overflow: 'hidden',
      elevation: 2,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.12,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      flexDirection: 'row',
    },
    yearIcon: { width: 26, height: 26 },
    sectionTitle: { marginTop: 18, fontSize: 19, fontWeight: '700', color: t.title },
    sectionSub: { marginTop: 2, marginBottom: 12, fontSize: 12, color: t.text },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 10,
    },
    card: {
      width: '48.5%',
      minHeight: 72,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: t.bg('#C9DBF3'),
      backgroundColor: t.surface,
    },
    cardCurrent: { borderColor: t.accent, backgroundColor: t.bg('#EAF3FF') },
    check: { width: 26, height: 26 },
    cardDivider: { width: 1, alignSelf: 'stretch', marginHorizontal: 10, backgroundColor: t.bg('#C9D3E3') },
    cardBody: { flex: 1 },
    month: { fontSize: 13, fontWeight: '700', color: t.title },
    days: { fontSize: 17, fontWeight: '700', color: t.title, lineHeight: 22 },
    daysLabel: { fontSize: 10.5, color: t.text },
    footnote: { marginTop: 14, fontSize: 12, color: t.text },
  });
