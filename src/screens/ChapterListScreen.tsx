import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createChapter, fetchChapters, updateChapter } from '../api/chapters';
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
import ScreenBackground from '../components/ScreenBackground';
import { ArrowLeftIcon, ChevronRightIcon, PlusIcon } from '../components/Icons';
import type { Chapter } from '../data/mockData';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'ChapterList'>;

const BLUE = '#0A5CE0';

const TILES = [
  require('../assets/images/chapter_tile1.png'),
  require('../assets/images/chapter_tile2.png'),
  require('../assets/images/chapter_tile3.png'),
  require('../assets/images/chapter_tile4.png'),
  require('../assets/images/chapter_tile5.png'),
  require('../assets/images/chapter_tile6.png'),
];


export default function ChapterListScreen({ navigation, route }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { subjectId, subjectName, classId: routeClassId } = route.params;
  const toast = useToast();
  const [chapters, setChapters] = useState<(Chapter & { iconUrl?: string })[]>([]);
  const [classId, setClassId] = useState('');
  const [classById, setClassById] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const isTeacher = getUser()?.user_type === 1;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const user = getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const list = await fetchChapters(user.id, subjectId, user.user_type, routeClassId);
      setChapters(
        list.map(c => ({ id: c.id, title: c.title, description: c.subTitle, iconUrl: c.iconUrl })),
      );
      if (list[0]?.classId) setClassId(list[0].classId);
      setClassById(Object.fromEntries(list.map(c => [c.id, c.classId])));
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load chapters', message: e?.message });
    } finally {
      setLoading(false);
    }
  }, [subjectId, routeClassId, toast]);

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
  const [subtitle, setSubtitle] = useState('');
  const [titleError, setTitleError] = useState(false);
  const countText = `${chapters.length} chapters`;

  const openEdit = (c: Chapter) => {
    setEditingId(c.id);
    setTitle(c.title);
    setSubtitle(c.description ?? '');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setTitleError(false);
  };

  const submitChapter = async () => {
    const name = title.trim();
    if (!name) {
      setTitleError(true);
      return;
    }
    if (saving) return;
    // Class of the existing chapters, else the logged-in user's class.
    const cls = (editingId && classById[editingId]) || routeClassId || classId || String(getUser()?.class_id ?? '');
    setSaving(true);
    try {
      if (editingId) {
        await updateChapter({
          chapterId: editingId,
          title: name,
          subTitle: subtitle.trim(),
          classId: cls,
          subjectId,
        });
      } else {
        await createChapter({ title: name, subTitle: subtitle.trim(), classId: cls, subjectId });
      }
      toast({ type: 'success', title: editingId ? 'Chapter updated' : 'Chapter created', message: name });
      closeModal();
      await load();
    } catch (e: any) {
      toast({
        type: 'error',
        title: editingId ? 'Could not update chapter' : 'Could not create chapter',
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
        <Text style={styles.headerTitle}>{subjectName}</Text>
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
            <Text style={styles.bannerTitle}>Explore your chapters</Text>
            <Text style={styles.bannerSub}>Learn one chapter at a time</Text>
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
          <Text style={styles.listTitle}>Chapter List</Text>
          <Text style={styles.listCount}>{countText}</Text>
        </View>

        {!loading && chapters.length === 0 && (
          <Text style={styles.listCount}>No chapters found for this subject.</Text>
        )}
        <View style={styles.list}>
          {loading &&
            [0, 1, 2, 3, 4].map(i => (
              <View key={i} style={[styles.card, i === 0 && styles.cardFirst]}>
                <Skeleton width={48} height={48} radius={12} />
                <View style={styles.cardBody}>
                  <Skeleton width="60%" height={14} />
                  <Skeleton width="40%" height={11} style={{ marginTop: 8 }} />
                </View>
              </View>
            ))}
          {!loading && chapters.map((c, i) => (
            <Pressable
              key={c.id}
              style={({ pressed }) => [
                styles.card,
                i === 0 && styles.cardFirst,
                pressed && { opacity: 0.88 },
              ]}
              onPress={() =>
                navigation.navigate('LessonList', {
                  subjectId,
                  subjectName,
                  chapterId: c.id,
                  chapterName: c.title,
                })
              }>
              <Image
                source={c.iconUrl ? { uri: c.iconUrl } : TILES[i % TILES.length]}
                style={styles.tile}
                resizeMode="contain"
              />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {c.title}
                </Text>
                {!!c.description && (
                  <Text style={styles.cardDesc} numberOfLines={1}>
                    {c.description}
                  </Text>
                )}
              </View>
              {isTeacher && (
                <Pressable hitSlop={8} style={styles.editBtn} onPress={() => openEdit(c)}>
                  <Ionicons name="create-outline" size={18} color={BLUE} />
                </Pressable>
              )}
              <ChevronRightIcon size={18} color="#5B7BB5" />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {getUser()?.user_type === 1 && (
        <View style={styles.createWrap}>
          <Pressable
            style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
            onPress={() => setModalOpen(true)}>
            <PlusIcon size={24} />
            <Text style={styles.createText}>Create Chapter</Text>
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
                <Text style={styles.modalTitle}>{editingId ? 'Edit Chapter' : 'Create Chapter'}</Text>
                <Text style={styles.modalSub}>
                  {editingId ? `Update chapter in ${subjectName}` : `Add a chapter to ${subjectName}`}
                </Text>
              </View>
              <Pressable style={styles.closeBtn} hitSlop={8} onPress={closeModal}>
                <Ionicons name="close" size={18} color={colors.white} />
              </Pressable>
            </LinearGradient>

            <View style={styles.modalBody}>
              <Text style={styles.label}>Chapter Title</Text>
              <TextInput
                style={[styles.input, titleError && styles.inputError]}
                value={title}
                onChangeText={v => {
                  setTitle(v);
                  if (titleError) setTitleError(false);
                }}
                placeholder="Enter chapter title"
                placeholderTextColor={t.text}
              />
              {titleError && <Text style={styles.errorText}>Chapter title is required</Text>}

              <Text style={[styles.label, { marginTop: 14 }]}>Subtitle</Text>
              <TextInput
                style={[styles.input, styles.inputMulti]}
                value={subtitle}
                onChangeText={setSubtitle}
                placeholder="Enter a short subtitle"
                placeholderTextColor={t.text}
                multiline
                textAlignVertical="top"
              />

              <View style={styles.modalActions}>
                <Pressable style={styles.cancelBtn} onPress={closeModal}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.9 }]}
                  onPress={submitChapter}>
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.createText}>{editingId ? 'Update Chapter' : 'Create Chapter'}</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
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
    cardFirst: { borderLeftWidth: 4, borderLeftColor: BLUE },
    tile: { width: 52, height: 52 },
    cardBody: { flex: 1, marginLeft: 12 },
    cardTitle: { fontSize: 14, fontWeight: '700', color: t.title },
    cardDesc: { marginTop: 2, fontSize: 12, color: t.text },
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
    inputMulti: { minHeight: 70 },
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
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: BLUE,
    },
  });
