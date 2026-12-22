import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createLesson, fetchLessons, updateLesson } from '../api/lessons';
import { getUser } from '../api/session';
import { useToast } from '../components/Toast';
import Skeleton from '../components/Skeleton';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../components/AppText';
import DatePickerModal from '../components/DatePickerModal';
import Dropdown from '../components/Dropdown';
import ScreenBackground from '../components/ScreenBackground';
import { ArrowLeftIcon, BookIcon, ChevronRightIcon, PlusIcon } from '../components/Icons';
import type { LessonStatus } from '../data/mockData';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'LessonList'>;

const BLUE = '#0A5CE0';

type ListLesson = {
  id: string;
  title: string;
  date: string;
  status?: LessonStatus;
  iconUrl?: string;
};

const TILE_TONES = [
  { fg: '#1E6BFF', bg: '#DCEAFF' },
  { fg: '#12B56A', bg: '#D3F5E4' },
  { fg: '#F2791B', bg: '#FFE8D4' },
  { fg: '#7B3FE4', bg: '#EADFFF' },
  { fg: '#E5484D', bg: '#FFDCE0' },
  { fg: '#F2B705', bg: '#FFF3C4' },
  { fg: '#12B5A0', bg: '#D3F5EE' },
  { fg: '#5B72E4', bg: '#DEE4FF' },
];

const STATUS: Record<LessonStatus, { fg: string; bg: string; icon: string }> = {
  Completed: { fg: '#16A34A', bg: '#DDF6E5', icon: 'checkmark' },
  'In Progress': { fg: '#1E6BFF', bg: '#DCEAFF', icon: 'ellipse-outline' },
  Planned: { fg: '#D9822B', bg: '#FFEBCF', icon: 'calendar-outline' },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const pad = (n: number) => String(n).padStart(2, '0');
const formatField = (d: Date) => `${pad(d.getDate())} / ${pad(d.getMonth() + 1)} / ${d.getFullYear()}`;
// The create API only supports 0 (Planned) and 1 (Completed).
const STATUSES: LessonStatus[] = ['Planned', 'Completed'];
// The update API supports 0 Planned, 1 In Progress, 2 Completed.
const EDIT_STATUSES: LessonStatus[] = ['Planned', 'In Progress', 'Completed'];
const EDIT_STATUS_CODE: Record<LessonStatus, 0 | 1 | 2> = { Planned: 0, 'In Progress': 1, Completed: 2 };

/** Parses the API's "16 Nov 2026" display date. */
function parseApiDate(s: string): Date | null {
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec((s ?? '').trim());
  if (m) {
    const mi = MONTHS.findIndex(x => x.toLowerCase() === m[2].toLowerCase());
    if (mi >= 0) return new Date(Number(m[3]), mi, Number(m[1]));
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export default function LessonListScreen({ navigation, route }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { subjectId, subjectName, chapterId, chapterName } = route.params;
  const toast = useToast();
  // Lessons come from the API (which returns no status field).
  const [lessons, setLessons] = useState<ListLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const user = getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLessons(await fetchLessons(user.id, chapterId));
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load lessons', message: e?.message });
    } finally {
      setLoading(false);
    }
  }, [chapterId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState(false);
  const [date, setDate] = useState<Date | null>(null);
  const [dateError, setDateError] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [status, setStatus] = useState<LessonStatus>('Planned');
  const countText = `${lessons.length} lessons`;

  const [editingId, setEditingId] = useState<string | null>(null);
  const isTeacher = getUser()?.user_type === 1;

  const openEdit = (l: ListLesson) => {
    setEditingId(l.id);
    setTitle(l.title);
    setDate(parseApiDate(l.date));
    setStatus(l.status ?? 'Planned');
    setModalOpen(true);
  };

  const openModal = () => {
    // Suggest the next lesson name, e.g. "Lesson 1.8".
    setTitle(`Lesson 1.${lessons.length}`);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setTitle('');
    setTitleError(false);
    setDate(null);
    setDateError(false);
    setStatus('Planned');
  };

  const submitLesson = async () => {
    const name = title.trim();
    if (!name || !date) {
      setTitleError(!name);
      setDateError(!date);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const dateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      if (editingId) {
        await updateLesson({
          lessonId: editingId,
          chapterId,
          title: name,
          date: dateStr,
          status: EDIT_STATUS_CODE[status],
        });
      } else {
        await createLesson({
          title: name,
          date: dateStr,
          status: status === 'Completed' ? 1 : 0,
          chapterId,
        });
      }
      toast({ type: 'success', title: editingId ? 'Lesson updated' : 'Lesson created', message: name });
      closeModal();
      await load();
    } catch (e: any) {
      toast({
        type: 'error',
        title: editingId ? 'Could not update lesson' : 'Could not create lesson',
        message: e?.message,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable style={styles.backBtn} hitSlop={8} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={22} color={t.title} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {chapterName}
          </Text>
          <Text style={styles.headerSub}>{subjectName} • Chapter</Text>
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
          <View style={styles.bannerBody}>
            <Text style={styles.bannerTitle}>Explore your lessons</Text>
            <Text style={styles.bannerSub}>Learn one lesson at a time</Text>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{countText}</Text>
            </View>
          </View>
          <Image
            source={require('../assets/images/chapter_hero.png')}
            style={styles.bannerImg}
            resizeMode="contain"
          />
        </LinearGradient>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Lesson List</Text>
          <Text style={styles.listCount}>{countText}</Text>
        </View>

        {!loading && lessons.length === 0 && (
          <Text style={styles.listCount}>No lessons found for this chapter.</Text>
        )}
        <View style={styles.list}>
          {loading &&
            [0, 1, 2, 3, 4].map(i => (
              <View key={i} style={styles.card}>
                <Skeleton width={48} height={48} radius={12} />
                <View style={styles.cardBody}>
                  <Skeleton width="60%" height={14} />
                  <Skeleton width="40%" height={11} style={{ marginTop: 8 }} />
                </View>
              </View>
            ))}
          {!loading && lessons.map((l, i) => {
            const tone = TILE_TONES[i % TILE_TONES.length];
            const st = l.status ? STATUS[l.status] : undefined;
            return (
              <Pressable
                key={l.id}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.88 }]}
                onPress={() =>
                  navigation.navigate('HomeworkDetails', {
                    lessonId: l.id,
                    subjectName,
                    kind: 'Classwork',
                    chapterName,
                    lessonName: l.title,
                  })
                }>
                <View style={[styles.tile, { backgroundColor: t.bg(tone.bg) }]}>
                  {l.iconUrl ? (
                    <Image source={{ uri: l.iconUrl }} style={styles.tileImg} resizeMode="contain" />
                  ) : (
                    <BookIcon size={26} color={t.fg(tone.fg)} />
                  )}
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {l.title}
                  </Text>
                  <View style={styles.dateRow}>
                    <Ionicons name="calendar-outline" size={14} color={t.text} />
                    <Text style={styles.date}>{l.date}</Text>
                  </View>
                </View>
                {st && (
                  <View style={[styles.status, { backgroundColor: t.bg(st.bg) }]}>
                    <Ionicons name={st.icon as any} size={14} color={t.fg(st.fg)} />
                    <Text style={[styles.statusText, { color: t.fg(st.fg) }]}>{l.status}</Text>
                  </View>
                )}
                {isTeacher && (
                  <Pressable hitSlop={8} style={styles.editBtn} onPress={() => openEdit(l)}>
                    <Ionicons name="create-outline" size={18} color={BLUE} />
                  </Pressable>
                )}
                <ChevronRightIcon size={18} color="#5B7BB5" />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {getUser()?.user_type === 1 && (
        <View style={styles.createWrap}>
          <Pressable
            style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
            onPress={openModal}>
            <PlusIcon size={24} />
            <Text style={styles.createText}>Create Lesson</Text>
          </Pressable>
        </View>
      )}

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={closeModal}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modal}>
            <LinearGradient
              colors={['#0A5CE0', '#1493E6', '#12D3C2']}
              start={{ x: 0, y: 0.3 }}
              end={{ x: 1, y: 0.7 }}
              style={styles.modalHeader}>
              <Image
                source={require('../assets/images/chapter_hero.png')}
                style={styles.modalIcon}
                resizeMode="contain"
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {chapterName}
                </Text>
                <Text style={styles.modalSub}>{editingId ? 'Edit Lesson' : 'Create Lesson'}</Text>
              </View>
              <Pressable style={styles.closeBtn} hitSlop={8} onPress={closeModal}>
                <Ionicons name="close" size={18} color={colors.white} />
              </Pressable>
            </LinearGradient>

            <View style={styles.modalBody}>
              <Text style={styles.label}>
                Lesson Name <Text style={styles.req}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, titleError && styles.inputError]}
                value={title}
                onChangeText={v => {
                  setTitle(v);
                  if (titleError) setTitleError(false);
                }}
                placeholder="Enter lesson name"
                placeholderTextColor={t.text}
              />
              {titleError && <Text style={styles.errorText}>Lesson name is required</Text>}

              <Text style={[styles.label, { marginTop: 14 }]}>
                Lesson Date <Text style={styles.req}>*</Text>
              </Text>
              <Pressable
                style={[styles.input, styles.dateField, dateError && styles.inputError]}
                onPress={() => setDateOpen(true)}>
                <Ionicons name="calendar-outline" size={20} color={t.text} />
                <Text style={[styles.dateValue, !date && { color: t.text }]}>
                  {date ? formatField(date) : 'DD / MM / YYYY'}
                </Text>
              </Pressable>
              {dateError && <Text style={styles.errorText}>Lesson date is required</Text>}

              <Text style={[styles.label, { marginTop: 14 }]}>
                Status <Text style={styles.req}>*</Text>
              </Text>
              <View style={styles.statusWrap}>
                <Dropdown
                  value={status}
                  options={editingId ? EDIT_STATUSES : STATUSES}
                  title="Select status"
                  onChange={v => setStatus(v as LessonStatus)}
                />
              </View>

              <View style={styles.modalActions}>
                <Pressable style={styles.cancelBtn} onPress={closeModal}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.9 }]}
                  onPress={submitLesson}>
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      {!editingId && <PlusIcon size={20} />}
                      <Text style={styles.createText}>{editingId ? 'Update Lesson' : 'Create Lesson'}</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
          <DatePickerModal
            visible={dateOpen}
            value={date}
            onClose={() => setDateOpen(false)}
            onSelect={d => {
              setDate(d);
              setDateError(false);
              setDateOpen(false);
            }}
          />
        </KeyboardAvoidingView>
      </Modal>
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.surface,
      elevation: 2,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.15,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    headerTitle: { fontSize: 20, fontWeight: '700', color: t.title },
    headerSub: { marginTop: 2, fontSize: 13, color: t.text },
    content: { paddingHorizontal: 16, paddingBottom: 16 },
    banner: {
      height: 122,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 18,
      overflow: 'hidden',
    },
    bannerBody: { flex: 1 },
    bannerTitle: { fontSize: 18, fontWeight: '800', color: colors.white },
    bannerSub: { marginTop: 4, fontSize: 12, color: colors.white },
    pill: {
      alignSelf: 'flex-start',
      marginTop: 10,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.22)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.45)',
    },
    pillText: { fontSize: 11, fontWeight: '600', color: colors.white },
    bannerImg: { width: 120, height: 100, marginRight: 8 },
    listHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      marginTop: 20,
      marginBottom: 10,
    },
    listTitle: { fontSize: 19, fontWeight: '700', color: t.title },
    listCount: { fontSize: 12, color: t.text },
    list: { gap: 10 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingLeft: 12,
      paddingRight: 14,
      borderRadius: 14,
      backgroundColor: t.surface,
      elevation: 3,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.14,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
    tileImg: { width: 44, height: 44 },
    tile: {
      width: 52,
      height: 52,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardBody: { flex: 1, marginLeft: 12 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: t.title },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
    date: { fontSize: 12, color: t.text },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 14,
      marginRight: 10,
    },
    statusText: { fontSize: 11, fontWeight: '700' },
    createWrap: { paddingHorizontal: 16, paddingVertical: 12 },
    createBtn: {
      height: 52,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: BLUE,
      elevation: 4,
      shadowColor: BLUE,
      shadowOpacity: 0.3,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
    },
    createText: { color: colors.white, fontSize: 15, fontWeight: '700' },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    modal: { width: '100%', borderRadius: 18, overflow: 'hidden', backgroundColor: t.surface },
    modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
    modalIcon: { width: 48, height: 40 },
    modalTitle: { fontSize: 17, fontWeight: '800', color: colors.white },
    modalSub: { marginTop: 2, fontSize: 12, color: colors.white },
    editBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 4,
    },
    closeBtn: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.25)',
    },
    modalBody: { padding: 16 },
    label: { fontSize: 13, fontWeight: '700', color: t.title, marginBottom: 6 },
    input: {
      borderWidth: 1,
      borderColor: t.bg('#C9D3E3'),
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 13,
      color: t.title,
    },
    statusWrap: { height: 48, flexDirection: 'row' },
    req: { color: '#E5484D' },
    dateField: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
    dateValue: { fontSize: 14, color: t.title },
    inputError: { borderColor: '#E5484D' },
    errorText: { marginTop: 4, fontSize: 11, color: '#E5484D' },
    modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
    cancelBtn: {
      flex: 1,
      height: 46,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: t.bg('#C9D3E3'),
    },
    cancelText: { fontSize: 14, fontWeight: '700', color: t.title },
    submitBtn: {
      flex: 1.3,
      height: 46,
      borderRadius: 10,
      flexDirection: 'row',
      gap: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: BLUE,
    },
  });
