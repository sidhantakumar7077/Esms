import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../components/AppText';
import ScreenBackground from '../components/ScreenBackground';
import Skeleton from '../components/Skeleton';
import { ArrowLeftIcon } from '../components/Icons';
import { useToast } from '../components/Toast';
import {
  canFetchExams,
  ExamItem,
  ExamPaper,
  ExamResults,
  fetchExamList,
  fetchExamResults,
  fetchExamSubjects,
} from '../api/exams';
import { getUser } from '../api/session';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'Examinations'>;

const BLUE = '#0A5CE0';
const rankText = (r: string) => (r && r !== '0' ? r : '—');
const TONES = [
  { fg: '#0A8BD6', bg: '#D3F0FA' },
  { fg: '#12B5A0', bg: '#D3F5EE' },
  { fg: '#7B3FE4', bg: '#E6DEFF' },
];

export default function ExaminationsScreen({ navigation }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [tab, setTab] = useState<'schedule' | 'result'>('schedule');
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [results, setResults] = useState<ExamResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [papers, setPapers] = useState<Record<string, ExamPaper[] | 'loading'>>({});

  const load = useCallback(async () => {
    const user = getUser();
    if (!canFetchExams(user)) {
      setExams([]);
      setResults(null);
      return;
    }
    try {
      const [list, res] = await Promise.all([fetchExamList(user), fetchExamResults(user)]);
      setExams(list);
      setResults(res);
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load examinations', message: e?.message });
    }
  }, [toast]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPapers({});
    await load();
    setRefreshing(false);
  }, [load]);

  const toggleSchedule = async (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    const user = getUser();
    if (!canFetchExams(user) || papers[id]) return;
    setPapers(p => ({ ...p, [id]: 'loading' }));
    try {
      const list = await fetchExamSubjects(user, id);
      setPapers(p => ({ ...p, [id]: list }));
    } catch (e: any) {
      setPapers(p => {
        const { [id]: _drop, ...rest } = p;
        return rest;
      });
      toast({ type: 'error', title: 'Could not load schedule', message: e?.message });
    }
  };

  const download = (what: string, exam: string) =>
    toast({ type: 'info', title: what, message: `${what} for ${exam} will be available soon.` });

  const resultList = results?.exams ?? [];

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Examinations</Text>
          <Text style={styles.headerSub}>Schedules & results</Text>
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
            <Text style={styles.bannerTitle}>
              {tab === 'schedule' ? 'Examinations' : 'Explore your exams'}
            </Text>
            <Text style={styles.bannerSub}>Stay ready for every assessment</Text>
            {tab === 'result' && !loading && (
              <View style={styles.pill}>
                <Text style={styles.pillText}>{results?.totalExams ?? 0} exams</Text>
              </View>
            )}
          </View>
          <Ionicons name="school" size={64} color="rgba(255,255,255,0.9)" />
        </LinearGradient>

        <View style={styles.tabs}>
          {(['schedule', 'result'] as const).map(k => (
            <Pressable key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
              <Text style={[styles.tabText, tab === k && { color: colors.white }]}>
                {k === 'schedule' ? 'Exam Schedule' : 'Exam Result'}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <View style={{ marginTop: 16, gap: 12 }}>
            {[0, 1, 2].map(i => (
              <Skeleton key={i} height={110} radius={14} />
            ))}
          </View>
        ) : tab === 'schedule' ? (
          <>
            <View style={styles.listHead}>
              <Text style={styles.sectionTitle}>Exam List</Text>
              <Text style={styles.count}>{exams.length} exams</Text>
            </View>
            {exams.map((e, i) => {
              const tone = TONES[i % TONES.length];
              const open = openId === e.id;
              const p = papers[e.id];
              return (
                <View key={e.id} style={[styles.examCard, { borderLeftColor: t.fg(tone.fg) }]}>
                  <View style={styles.examTop}>
                    <View style={[styles.examIcon, { backgroundColor: t.bg(tone.bg) }]}>
                      <Ionicons name="calendar-outline" size={26} color={t.fg(tone.fg)} />
                    </View>
                    <Text style={styles.examName}>{e.name}</Text>
                    <Pressable style={styles.scheduleBtn} onPress={() => toggleSchedule(e.id)}>
                      <Text style={styles.scheduleText}>Schedule</Text>
                      <Ionicons name={open ? 'chevron-up' : 'arrow-forward'} size={16} color={BLUE} />
                    </Pressable>
                  </View>
                  {open && (
                    <View style={styles.paperList}>
                      {p === 'loading' || !p ? (
                        <ActivityIndicator color={BLUE} style={{ margin: 8 }} />
                      ) : p.length === 0 ? (
                        <Text style={styles.paperTime}>No schedule published yet.</Text>
                      ) : (
                        p.map((x, j) => (
                          <View key={`${x.subject}-${j}`} style={styles.paperRow}>
                            {!!x.date && <Text style={styles.paperDate}>{x.date}</Text>}
                            <Text style={styles.paperSubject}>{x.subject}</Text>
                            {!!x.time && <Text style={styles.paperTime}>{x.time}</Text>}
                          </View>
                        ))
                      )}
                    </View>
                  )}
                  <View style={styles.actions}>
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: t.bg('#DCE8FA') }]}
                      onPress={() => download('Admit Card', e.name)}>
                      <Ionicons name="download-outline" size={20} color={BLUE} />
                      <Text style={styles.actionText}>Admit Card</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: t.bg('#D6F7EC') }]}
                      onPress={() => download('Marksheet', e.name)}>
                      <Ionicons name="download-outline" size={20} color={t.fg('#12A66B')} />
                      <Text style={styles.actionText}>Marksheet</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
            {exams.length === 0 && <Text style={styles.footnote}>No exams found.</Text>}
          </>
        ) : (
          <>
            <View style={styles.perf}>
              <View style={styles.perfHead}>
                <Text style={styles.perfTitle}>Overall Performance</Text>
                <View style={styles.perfPill}>
                  <Text style={styles.perfPillText}>{results?.totalExams ?? 0} exams</Text>
                </View>
              </View>
              <View style={styles.perfRow}>
                <View style={styles.perfCell}>
                  <Text style={styles.perfLabel}>Total Marks</Text>
                  <Text style={styles.perfValue}>
                    {results?.totalMarks || 0} / {results?.grandTotal || 0}
                  </Text>
                </View>
                <View style={styles.perfDivider} />
                <View style={styles.perfCell}>
                  <Text style={styles.perfLabel}>Average Percentage</Text>
                  <Text style={styles.perfValue}>{results?.percentage || '0'}%</Text>
                </View>
                <View style={styles.perfDivider} />
                <View style={styles.perfCell}>
                  <Text style={styles.perfLabel}>Rank</Text>
                  <Text style={styles.perfValue}>
                    {rankText(resultList.length === 1 ? resultList[0].rank : '')}
                  </Text>
                </View>
              </View>
            </View>

            {resultList.map((r, i) => (
              <View key={`${r.id}-${i}`} style={{ marginTop: 14 }}>
                <View style={styles.resultHead}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{String(i + 1).padStart(2, '0')}</Text>
                  </View>
                  <Text style={styles.resultName}>{r.name}</Text>
                </View>
                <View style={styles.resultRule} />
                <View style={styles.table}>
                  <View style={styles.tableHead}>
                    <Text style={[styles.th, { flex: 1.4 }]}>Subject</Text>
                    <Text style={[styles.th, { flex: 1.2, textAlign: 'center' }]}>Marks Obtained</Text>
                    <Text style={[styles.th, { flex: 0.8, textAlign: 'right' }]}>Grade</Text>
                  </View>
                  {r.marks.map(m => (
                    <View key={m.subject} style={styles.tr}>
                      <Text style={[styles.td, { flex: 1.4 }]}>{m.subject}</Text>
                      <Text style={[styles.tdMarks, { flex: 1.2 }]}>{m.marks}</Text>
                      <Text style={[styles.td, { flex: 0.8, textAlign: 'right' }]}>{m.grade}</Text>
                    </View>
                  ))}
                  <View style={styles.tableFoot}>
                    <Text style={styles.footText} numberOfLines={2}>
                      Total: {r.total}/{r.max} · {r.percentage}%{r.result ? ` · ${r.result}` : ''}
                    </Text>
                    <Pressable style={styles.markBtn} onPress={() => download('Marksheet', r.name)}>
                      <Ionicons name="download-outline" size={20} color={BLUE} />
                      <Text style={styles.markText}>Marksheet</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
            {resultList.length === 0 && <Text style={styles.footnote}>No results published yet.</Text>}
          </>
        )}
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
    banner: { minHeight: 100, borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 16 },
    bannerTitle: { fontSize: 21, fontWeight: '800', color: colors.white },
    bannerSub: { marginTop: 4, fontSize: 12.5, color: colors.white },
    pill: { alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.25)' },
    pillText: { fontSize: 12.5, fontWeight: '700', color: colors.white },
    tabs: {
      flexDirection: 'row',
      marginTop: 14,
      padding: 4,
      borderRadius: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.bg('#DCE7F5'),
    },
    tab: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tabActive: { backgroundColor: BLUE },
    tabText: { fontSize: 14, fontWeight: '700', color: t.title },
    listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 10 },
    sectionTitle: { fontSize: 19, fontWeight: '700', color: t.title },
    count: { fontSize: 12.5, color: t.text },
    examCard: {
      marginBottom: 12,
      padding: 10,
      borderRadius: 14,
      borderLeftWidth: 5,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.bg('#DCE7F5'),
      elevation: 2,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.1,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    examTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    examIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    examName: { flex: 1, fontSize: 15, fontWeight: '600', color: t.title },
    scheduleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      height: 38,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: BLUE,
    },
    scheduleText: { fontSize: 13, fontWeight: '700', color: BLUE },
    paperList: { marginTop: 10, paddingHorizontal: 4 },
    paperRow: { flexDirection: 'row', paddingVertical: 6, borderTopWidth: 1, borderTopColor: t.bg('#E6EDF7') },
    paperDate: { width: 64, fontSize: 12.5, fontWeight: '700', color: t.title },
    paperSubject: { flex: 1, fontSize: 12.5, color: t.title },
    paperTime: { fontSize: 12, color: t.text },
    actions: { flexDirection: 'row', gap: 10, marginTop: 10 },
    actionBtn: { flex: 1, height: 40, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    actionText: { fontSize: 13.5, fontWeight: '600', color: t.title },
    perf: { marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: t.bg('#DCE9FA') },
    perfHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    perfTitle: { fontSize: 17, fontWeight: '800', color: t.title },
    perfPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: t.bg('#C5DAF7') },
    perfPillText: { fontSize: 12, color: t.title },
    perfRow: { flexDirection: 'row', marginTop: 8 },
    perfCell: { flex: 1, paddingHorizontal: 6 },
    perfDivider: { width: 1, backgroundColor: t.bg('#B9CBE6') },
    perfLabel: { fontSize: 11.5, color: t.text },
    perfValue: { marginTop: 2, fontSize: 17, fontWeight: '800', color: t.title },
    resultHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, backgroundColor: BLUE },
    badgeText: { fontSize: 14, fontWeight: '800', color: colors.white },
    resultName: { flex: 1, fontSize: 16, fontWeight: '800', color: t.title },
    resultRule: { height: 2, marginTop: 6, marginBottom: 8, backgroundColor: BLUE },
    table: { padding: 8, borderRadius: 12, backgroundColor: t.surface, borderWidth: 1, borderColor: t.bg('#DCE7F5') },
    tableHead: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: t.bg('#E3EDFB') },
    th: { fontSize: 13, fontWeight: '700', color: t.title },
    tr: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 5 },
    td: { fontSize: 13.5, color: t.title },
    tdMarks: { fontSize: 15, fontWeight: '800', color: BLUE, textAlign: 'center' },
    tableFoot: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 6,
      paddingTop: 8,
      paddingHorizontal: 4,
      borderTopWidth: 1,
      borderTopColor: t.bg('#E6EDF7'),
    },
    footText: { fontSize: 12.5, color: t.title },
    markBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    markText: { fontSize: 14, fontWeight: '700', color: BLUE },
    footnote: { marginTop: 14, textAlign: 'center', fontSize: 11.5, color: t.text },
  });
