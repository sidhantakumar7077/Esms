import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import Skeleton from '../components/Skeleton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../components/AppText';
import ScreenBackground from '../components/ScreenBackground';
import { ArrowLeftIcon } from '../components/Icons';
import { useToast } from '../components/Toast';
import { canFetchAttendance, fetchAttendanceByMonth, MonthDetail } from '../api/attendance';
import { getUser } from '../api/session';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<HomeStackParamList, 'AttendanceMonth'>;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const PRESENT = '#27AB00';
const ABSENT = '#E53935';
const LATE = '#F6D600';
const HALF = '#FB8C00';

const statusColor = (st?: string) => {
  if (!st) return undefined;
  if (st.includes('half')) return HALF;
  if (st.includes('late')) return LATE;
  if (st.includes('absent')) return ABSENT;
  if (st.includes('present')) return PRESENT;
  return undefined;
};

const pad = (n: number) => String(n).padStart(2, '0');

export default function AttendanceMonthScreen({ navigation, route }: Props) {
  const [month, setMonth] = useState(route.params.month);
  const [yearNum, setYearNum] = useState(Number(route.params.year));
  const year = String(yearNum);
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [detail, setDetail] = useState<MonthDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const shiftMonth = (delta: number) => {
    const d = new Date(yearNum, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYearNum(d.getFullYear());
  };

  const load = useCallback(async () => {
    const user = getUser();
    if (!canFetchAttendance(user)) return;
    try {
      setDetail(await fetchAttendanceByMonth(user, month, year));
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load attendance', message: e?.message });
    }
  }, [month, year, toast]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // date (YYYY-MM-DD) -> lowercase event type
  const byDate = useMemo(() => {
    const m: Record<string, string> = {};
    detail?.days.forEach(d => {
      m[d.date.slice(0, 10)] = d.type.toLowerCase();
    });
    return m;
  }, [detail]);

  const daysInMonth = new Date(yearNum, month, 0).getDate();
  const prevDays = new Date(yearNum, month - 1, 0).getDate();
  const firstWeekday =new Date(yearNum, month - 1, 1).getDay();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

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
        <View style={styles.dateCard}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateBadgeText}>{today.getDate()}</Text>
          </View>
          <View>
            <Text style={styles.dateWeekday}>{DAY_NAMES[today.getDay()]}</Text>
            <Text style={styles.dateMonth}>
              {MONTHS[today.getMonth()]} {today.getFullYear()}
            </Text>
          </View>
        </View>

        <View style={styles.calendar}>
          <View style={styles.monthNav}>
            <Pressable hitSlop={12} onPress={() => shiftMonth(-1)}>
              <Text style={styles.navArrow}>◀</Text>
            </Pressable>
            <Text style={styles.monthTitle}>
              {MONTHS[month - 1]} {year}
            </Text>
            <Pressable hitSlop={12} onPress={() => shiftMonth(1)}>
              <Text style={styles.navArrow}>▶</Text>
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map(d => (
              <Text key={d} style={styles.weekday}>
                {d}
              </Text>
            ))}
          </View>

          {loading ? (
            [0, 1, 2, 3, 4].map(ri => (
              <View key={ri} style={styles.weekRow}>
                {WEEKDAYS.map(d => (
                  <View key={d} style={styles.cell}>
                    <Skeleton width={34} height={34} radius={17} />
                  </View>
                ))}
              </View>
            ))
          ) : (
            rows.map((row, ri) => (
              <View key={ri} style={styles.weekRow}>
                {row.map((day, ci) => {
                  if (day === null) {
                    // faded days from the previous / next month
                    const idx = ri * 7 + ci;
                    const faded =
                      idx < firstWeekday
                        ? prevDays - (firstWeekday - idx - 1)
                        : idx - firstWeekday - daysInMonth + 1;
                    return (
                      <View key={ci} style={styles.cell}>
                        <View style={styles.dayCircle}>
                          <Text style={[styles.dayText, { color: '#C9B6E4' }]}>{faded}</Text>
                        </View>
                      </View>
                    );
                  }
                  const key = `${year}-${pad(month)}-${pad(day)}`;
                  const bg = statusColor(byDate[key]);
                  return (
                    <View key={ci} style={styles.cell}>
                      <View
                        style={[
                          styles.dayCircle,
                          bg ? { backgroundColor: bg } : key === todayKey && styles.today,
                        ]}>
                        <Text
                          style={[
                            styles.dayText,
                            bg ? { color: bg === LATE ? '#000' : '#fff' } : null,
                            !bg && key === todayKey && { color: '#1CA7B5' },
                          ]}>
                          {day}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ))
          )}
        </View>

        <View style={styles.summary}>
          <View style={[styles.summaryHead, { backgroundColor: PRESENT }]}>
            <Text style={styles.summaryHeadText}>Presence</Text>
          </View>
          <View style={[styles.summaryHead, { backgroundColor: ABSENT }]}>
            <Text style={styles.summaryHeadText}>Absent</Text>
          </View>
        </View>
        <View style={styles.summary}>
          <View style={styles.summaryVal}>
            <Text style={styles.summaryValText}>{detail ? detail.present : 'NA'}</Text>
          </View>
          <View style={styles.summaryVal}>
            <Text style={styles.summaryValText}>{detail ? detail.absent : 'NA'}</Text>
          </View>
        </View>

        <Text style={styles.colorTitle}>Color Summary</Text>
        <View style={styles.legend}>
          {[
            ['Present', PRESENT],
            ['Late', LATE],
            ['Absent', ABSENT],
            ['Half Day', HALF],
          ].map(([label, color]) => (
            <View key={label} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={styles.legendText}>{label}</Text>
            </View>
          ))}
        </View>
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
    dateCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: '#2B2B2B',
      borderRadius: 12,
      padding: 14,
      marginBottom: 16,
    },
    dateBadge: {
      width: 44,
      height: 44,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: '#fff',
      alignItems: 'center',
      justifyContent: 'center',
    },
    dateBadgeText: { color: '#fff', fontSize: 20, fontWeight: '700' },
    dateWeekday: { color: '#fff', fontSize: 18, fontWeight: '600' },
    dateMonth: { color: '#ddd', fontSize: 14 },
    calendar: {
      backgroundColor: t.surface,
      borderRadius: 16,
      padding: 4,
      marginTop: 4,
    },
    monthNav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    monthTitle: { fontSize: 13, fontWeight: '400', color: '#000' },
    navArrow: { fontSize: 9, color: '#1CA7B5' },
    weekRow: { flexDirection: 'row' },
    weekday: {
      flex: 1,
      textAlign: 'center',
      fontSize: 12,
      fontWeight: '700',
      color: t.text,
      paddingVertical: 8,
    },
    cell: { flex: 1, alignItems: 'center', paddingVertical: 4 },
    dayCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },
    today: { borderWidth: 1.5, borderColor: t.accent },
    dayText: { fontSize: 14, fontWeight: '600', color: t.title },
    summary: { flexDirection: 'row', marginTop: 16 },
    summaryHead: { flex: 1, alignItems: 'center', paddingVertical: 10 },
    summaryHeadText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    summaryVal: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 12,
      backgroundColor: t.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: '#bbb',
    },
    summaryValText: { fontSize: 14, color: t.title },
    colorTitle: { marginTop: 20, fontSize: 14, fontWeight: '700', color: t.title },
    legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, marginTop: 12 },
    legendItem: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 },
    dot: { width: 14, height: 14, borderRadius: 7 },
    legendText: { fontSize: 13, fontWeight: '600', color: t.title },
  });
