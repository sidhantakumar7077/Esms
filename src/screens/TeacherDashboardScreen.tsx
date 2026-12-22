import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Skeleton from '../components/Skeleton';
import { fetchDashboard, ApiSubject } from '../api/dashboard';
import { getUser } from '../api/session';
import { fetchNotifications } from '../api/notifications';
import { useToast } from '../components/Toast';
import {
  Alert,
  Image,
  ImageSourcePropType,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { HomeStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { ChevronRightIcon } from '../components/Icons';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Theme, useTheme, useThemeToggle } from '../theme/ThemeContext';

const BLUE = '#0A5CE0';
const CARD_BORDER = '#B9D4F5';

type QuickItem = {
  id: string;
  label: string;
  icon: ImageSourcePropType;
  tab?: 'Notice' | 'Fees';
  screen?: 'Attendance' | 'Holidays' | 'Examinations';
};

const QUICK_ACCESS: QuickItem[] = [
  { id: 'notice', label: 'Notice', icon: require('../assets/images/quick_notice.png'), tab: 'Notice' },
  { id: 'fees', label: 'Fees', icon: require('../assets/images/quick_fees.png'), tab: 'Fees' },
  { id: 'attendance', label: 'Attendance', icon: require('../assets/images/quick_attendance.png'), screen: 'Attendance' },
  { id: 'holidays', label: 'Holidays', icon: require('../assets/images/quick_planner.png'), screen: 'Holidays' },
  { id: 'exams', label: 'Exams', icon: require('../assets/images/quick_notice.png'), screen: 'Examinations' },
];

const DEFAULT_SUBJECT_IMAGE = require('../assets/images/subject_english.png');

function SubjectCard({
  subject,
  teacher,
  onPress,
}: {
  subject: ApiSubject;
  teacher: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const [failed, setFailed] = useState(false);
  return (
    <Pressable
      style={({ pressed }) => [styles.subject, pressed && { opacity: 0.85 }]}
      onPress={onPress}>
      <Image
        source={subject.image?.trim() && !failed ? { uri: subject.image.trim() } : DEFAULT_SUBJECT_IMAGE}
        onError={() => setFailed(true)}
        style={styles.subjectIcon} resizeMode="contain" />
      <View style={styles.subjectText}>
        <Text style={styles.subjectName} numberOfLines={1}>
          {subject.name}
        </Text>
        {teacher ? (
          <>
            {!!subject.className && (
              <Text style={styles.subjectSub} numberOfLines={1}>
                {subject.className}
              </Text>
            )}
            {!!subject.sectionName && (
              <Text style={styles.subjectSub} numberOfLines={1}>
                Section {subject.sectionName}
              </Text>
            )}
          </>
        ) : (
          <Text style={styles.subjectSub}>Homework & Classwork</Text>
        )}
      </View>
      <ChevronRightIcon size={18} color={t.accent} />
    </Pressable>
  );
}

export default function TeacherDashboardScreen() {
  const t = useTheme();
  const toggleTheme = useThemeToggle();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const toast = useToast();
  const user = getUser();
  const isTeacher = user?.user_type === 1;

  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Keep the bell badge in step with the server whenever the dashboard is shown.
  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return;
      fetchNotifications({ userId: user.id, page: 1 })
        .then(r => setUnreadCount(r.unreadCount))
        .catch(() => {});
    }, [user?.id]),
  );

  const loadSubjects = useCallback(async (isRefresh = false) => {
    // Teachers get all their assigned subjects; students need their class and section.
    if (!user || (!isTeacher && (!user.class_id || !user.section_id))) {
      setSubjects([]);
      setLoading(false);
      return;
    }
    // Pull-to-refresh shows its own spinner; the skeleton is for the first load.
    if (!isRefresh) setLoading(true);
    try {
      setSubjects(
        await fetchDashboard({
          classId: user.class_id,
          sectionId: user.section_id,
          userType: user.user_type,
          userId: user.id,
        }),
      );
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load subjects', message: e?.message });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSubjects(true);
    setRefreshing(false);
  }, [loadSubjects]);

  useEffect(() => {
    loadSubjects();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onQuickPress = (q: QuickItem) => {
    if (q.screen) {
      navigation.navigate(q.screen);
    } else if (q.tab) {
      // Bubbles up to the parent tab navigator.
      (navigation as any).navigate(q.tab);
    } else {
      Alert.alert(q.label.replace('\n', ' '), 'Coming soon.');
    }
  };

  const bannerWidth = width - 32;
  const bannerHeight = (bannerWidth * 244) / 851;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.themeBtn}
            hitSlop={8}
            onPress={() => navigation.navigate('Notifications')}
            accessibilityRole="button"
            accessibilityLabel="Notifications">
            <Ionicons name="notifications-outline" size={22} color={t.accent} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            style={styles.themeBtn}
            hitSlop={8}
            onPress={toggleTheme}
            accessibilityRole="button"
            accessibilityLabel={t.isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Ionicons name={t.isDark ? 'sunny-outline' : 'moon-outline'} size={22} color={t.accent} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[BLUE]}
            tintColor={BLUE}
          />
        }>
        <Image
          source={require('../assets/images/banner.png')}
          style={{ width: bannerWidth, height: bannerHeight, borderRadius: 18 }}
          resizeMode="cover"
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Subjects</Text>
          <Text style={styles.sectionCount}>{subjects.length} subjects</Text>
        </View>

        <View style={styles.grid}>
          {loading &&
            [0, 1, 2, 3, 4, 5].map(i => (
              <View key={i} style={styles.subject}>
                <Skeleton width={44} height={44} radius={10} />
                <View style={styles.subjectText}>
                  <Skeleton width="80%" height={12} />
                  <Skeleton width="60%" height={10} style={{ marginTop: 8 }} />
                </View>
              </View>
            ))}
          {!loading && subjects.map(s => (
            <SubjectCard
              key={s.key}
              subject={s}
              teacher={isTeacher}
              onPress={() =>
                navigation.navigate('ChapterList', {
                  subjectId: s.subject_id,
                  subjectName: s.name,
                  classId: s.classId,
                })
              }
            />
          ))}
        </View>

        <View style={styles.quickCard}>
          <Text style={styles.quickTitle}>Quick Access</Text>
          <View style={styles.quickRow}>
            {QUICK_ACCESS.filter(q => !(isTeacher && q.id === 'fees')).map((q, i) => (
              <React.Fragment key={q.id}>
                {i > 0 && <View style={styles.quickDivider} />}
                <Pressable
                  style={({ pressed }) => [styles.quickItem, pressed && { opacity: 0.7 }]}
                  onPress={() => onQuickPress(q)}
                  accessibilityRole="button"
                  accessibilityLabel={q.label.replace('\n', ' ')}>
                  <Image source={q.icon} style={styles.quickIcon} resizeMode="contain" />
                  <Text
                    style={styles.quickLabel}
                    numberOfLines={q.label.includes('\n') ? 2 : 1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}>
                    {q.label}
                  </Text>
                </Pressable>
              </React.Fragment>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.page },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 22,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg('#EAF3FF'),
    borderWidth: 1,
    borderColor: t.bg('#C9D3E3'),
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5484D',
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  headerTitle: { fontSize: 15, fontWeight: '700', color: t.title },
  content: { paddingHorizontal: 16, paddingBottom: 24 },
  pickerCard: {
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: t.bg(CARD_BORDER),
    backgroundColor: t.bg('#EAF3FF'),
  },
  pickerTitle: { fontSize: 14, fontWeight: '700', color: t.title, marginBottom: 12 },
  pickerRow: { flexDirection: 'row', gap: 12 },
  pickerHint: { marginTop: 10, fontSize: 11, color: t.text },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: t.title },
  sectionCount: { fontSize: 12, color: t.text },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  subject: {
    width: '48.5%',
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: t.bg(CARD_BORDER),
    backgroundColor: t.surface,
    elevation: 2,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  subjectIcon: { width: 44, height: 44 },
  subjectText: { flex: 1, marginLeft: 8 },
  subjectName: { fontSize: 12, fontWeight: '700', color: t.title },
  subjectSub: { marginTop: 2, fontSize: 11, color: t.text },
  quickCard: {
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: t.bg(CARD_BORDER),
    backgroundColor: t.surface,
  },
  quickTitle: { fontSize: 15, fontWeight: '700', color: t.title, marginBottom: 12 },
  quickRow: { flexDirection: 'row', alignItems: 'stretch' },
  quickItem: { flex: 1, alignItems: 'center', paddingHorizontal: 1 },
  quickDivider: { width: StyleSheet.hairlineWidth, backgroundColor: t.bg('#DDE6F3') },
  quickIcon: { width: 36, height: 36 },
  quickLabel: { marginTop: 6, fontSize: 10.5, color: t.title, textAlign: 'center' },
});
