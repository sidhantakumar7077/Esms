import React, { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import ScreenBackground from '../components/ScreenBackground';
import {
  ArrowLeftIcon,
  EditIcon,
  EyeIcon,
  ExternalLinkIcon,
  SendIcon,
  TrashIcon,
} from '../components/Icons';
import { fetchLessonDetails, LessonDetails } from '../api/lessons';
import {
  addComment,
  deleteComment as apiDeleteComment,
  fetchComments,
  LessonComment,
  updateComment,
} from '../api/comments';
import { getUser } from '../api/session';
import { useToast } from '../components/Toast';
import Skeleton from '../components/Skeleton';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'HomeworkDetails'>;

const BLUE = '#0A5CE0';

type Comment = LessonComment;

/** Profile picture, falling back to initials when there is none or it fails to load. */
function Avatar({ comment }: { comment: Comment }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const [failed, setFailed] = useState(false);
  const teacher = comment.role === 'Teacher';
  return (
    <View style={[styles.avatar, teacher && { backgroundColor: t.bg('#D9F2E6') }]}>
      {comment.image && !failed ? (
        <Image
          source={{ uri: comment.image }}
          style={{ width: '100%', height: '100%', borderRadius: 10 }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Text style={[styles.avatarText, teacher && { color: '#1E8E5A' }]}>
          {initials(comment.author)}
        </Text>
      )}
    </View>
  );
}

const initials = (name: string) =>
  name
    .replace(/^(Mrs?|Ms|Dr)\.?\s+/i, '')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

const formatToday = () => {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

const formatNow = () => {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} · ${h % 12 || 12}:${m} ${
    h < 12 ? 'AM' : 'PM'
  }`;
};

export default function HomeworkDetailsScreen({ navigation, route }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { lessonId, subjectName, chapterName, lessonName } = route.params;
  const toast = useToast();
  const [kind, setKind] = useState<'Homework' | 'Classwork'>(route.params.kind ?? 'Homework');

  const [lesson, setLesson] = useState<LessonDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    const user = getUser();
    if (!user || !lessonId) return;
    const [details, comms] = await Promise.allSettled([
      fetchLessonDetails(user.id, lessonId),
      fetchComments(lessonId, user.user_type),
    ]);
    if (details.status === 'fulfilled') setLesson(details.value);
    else toast({ type: 'error', title: 'Could not load details', message: (details.reason as any)?.message });
    if (comms.status === 'fulfilled') setComments(comms.value);
    else toast({ type: 'error', title: 'Could not load comments', message: (comms.reason as any)?.message });
  }, [lessonId, toast]);

  // Reload whenever the screen regains focus, so content just created shows up.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadAll().finally(() => !cancelled && setLoading(false));
      return () => {
        cancelled = true;
      };
    }, [loadAll]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, [loadAll]);

  const content = lesson?.[kind === 'Homework' ? 'homework' : 'classwork'];
  const files = content?.attachments ?? [];
  const empty = !loading && !content?.description && files.length === 0;
  const dateText = content?.date || formatToday();
  const shownLesson = content?.lessonName || lessonName;
  const shownChapter = content?.chapterName || chapterName;
  const images = files.filter(f => f.kind === 'image');
  const docs = files.filter(f => f.kind !== 'image');
  const openFile = (url: string) =>
    Linking.openURL(url).catch(() =>
      toast({ type: 'error', title: 'Could not open file', message: 'No app can open this file.' }),
    );

  const thumbWidth = (width - 32 - 32 - 20) / 3;

  // Loaded from the API (see the focus effect above). Posting/editing/deleting is still local-only.
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [posting, setPosting] = useState(false);

  const postComment = async () => {
    const text = draft.trim();
    if (!text || posting) return;
    const user = getUser();
    if (!user || !lessonId) return;
    setPosting(true);
    try {
      if (editingId) {
        await updateComment(editingId, text);
        setEditingId(null);
      } else {
        await addComment({ lessonId, userType: user.user_type, userId: user.id, comment: text });
      }
      setDraft('');
      setComments(await fetchComments(lessonId, user.user_type));
    } catch (e: any) {
      // Keep the draft (and edit mode) so nothing typed is lost.
      toast({
        type: 'error',
        title: editingId ? 'Could not update comment' : 'Could not post comment',
        message: e?.message,
      });
    } finally {
      setPosting(false);
    }
  };

  const startEdit = (c: Comment) => {
    setEditingId(c.id);
    setDraft(c.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft('');
  };

  const deleteComment = (id: string) =>
    Alert.alert('Delete comment', 'Are you sure you want to delete this comment?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiDeleteComment(id);
            setComments(cs => cs.filter(c => c.id !== id));
            if (editingId === id) cancelEdit();
          } catch (e: any) {
            toast({ type: 'error', title: 'Could not delete comment', message: e?.message });
          }
        },
      },
    ]);

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={22} />
        </Pressable>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.headerTitle}>{kind} Details</Text>
          <Text style={styles.headerSub}>{subjectName}</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {(['Classwork', 'Homework'] as const).map(k => {
          const active = kind === k;
          return (
            <Pressable
              key={k}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setKind(k)}>
              <Ionicons
                name={k === 'Classwork' ? 'calendar-outline' : 'book-outline'}
                size={22}
                color={active ? colors.white : t.title}
              />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{k}</Text>
            </Pressable>
          );
        })}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled">
        {/* Summary */}
        <View style={styles.card}>
          <View style={styles.summaryTop}>
            <Image
              source={require('../assets/images/tile_book_hero.png')}
              style={styles.heroTile}
              resizeMode="contain"
            />
            <View style={styles.vDivider} />
            <View>
              <Text style={styles.summaryDate}>{dateText}</Text>
              {content?.isToday && (
                <View style={styles.todayBadge}>
                  <Text style={styles.todayText}>TODAY</Text>
                </View>
              )}
            </View>
          </View>
          {!!shownChapter && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Chapter</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {shownChapter}
              </Text>
            </View>
          )}
          {!!shownLesson && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Lesson</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {shownLesson}
              </Text>
            </View>
          )}
          {loading && (
            <View style={{ gap: 8, marginTop: 14, marginBottom: 6 }}>
              <Skeleton width="95%" height={12} />
              <Skeleton width="85%" height={12} />
              <Skeleton width="60%" height={12} />
            </View>
          )}
          {!loading && !empty && (
            <>
              <View style={styles.hDivider} />
              <Text style={styles.body}>{content?.description}</Text>
              {getUser()?.user_type === 1 && (
                <Pressable
                  style={({ pressed }) => [styles.openBtn, pressed && { opacity: 0.9 }]}
                  onPress={() =>
                    navigation.navigate('CreateHomework', {
                      subjectName,
                      lessonId: lessonId ?? '',
                      kind,
                      edit: {
                        title: content?.title,
                        description: content?.description ?? '',
                        link: content?.link,
                        attachments: files,
                      },
                    })
                  }>
                  <Ionicons name="create-outline" size={20} color={colors.white} />
                  <Text style={styles.openText}>Edit {kind}</Text>
                </Pressable>
              )}
            </>
          )}
        </View>

        {/* Nothing added yet: offer to create it instead of showing empty sections. */}
        {empty && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>No {kind.toLowerCase()} added yet</Text>
            {getUser()?.user_type === 1 && (
            <>
            <Text style={styles.hint}>Add {kind.toLowerCase()} for this lesson.</Text>
            <Pressable
              style={({ pressed }) => [
                styles.postBtn,
                { marginTop: 14, alignSelf: 'stretch', justifyContent: 'center', height: 50 },
                pressed && { opacity: 0.85 },
              ]}
              onPress={() =>
                navigation.navigate('CreateHomework', {
                  subjectName,
                  lessonId: lessonId ?? '',
                  kind,
                })
              }>
              <Text style={styles.openText}>Create {kind}</Text>
            </Pressable>
            </>
            )}
          </View>
        )}

        {!empty && (
        <>
        {/* Attachments */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Attachments</Text>
            <Text style={styles.cardCount}>{files.length} files</Text>
          </View>

          <View style={styles.thumbRow}>
            {images.map(f => (
              <Pressable key={f.id} style={{ width: thumbWidth }} onPress={() => openFile(f.url)}>
                <Image
                  source={{ uri: f.url }}
                  style={{ width: thumbWidth, height: thumbWidth * 0.96, borderRadius: 14 }}
                  resizeMode="cover"
                />
                <Text style={styles.thumbName} numberOfLines={1}>
                  {f.name}
                </Text>
              </Pressable>
            ))}
          </View>

          {docs.map((f, i) =>
            (
              <Pressable
                key={f.id}
                style={[styles.fileRow, i > 0 && styles.fileRowBorder]}
                onPress={() => openFile(f.url)}>
                <Image
                  source={
                    f.kind === 'pdf'
                      ? require('../assets/images/tile_pdf.png')
                      : require('../assets/images/tile_docx.png')
                  }
                  style={styles.fileTile}
                  resizeMode="contain"
                />
                <View style={styles.vDividerSm} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {f.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {[f.ext.toUpperCase(), f.size].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <View style={styles.eyeBtn}>
                  <EyeIcon size={22} color={t.accent} />
                </View>
              </Pressable>
            ),
          )}
          <Text style={styles.hint}>Tap any attachment to preview</Text>
        </View>

        {/* Link */}
        {!empty && !!content?.link && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Assignment Link</Text>
            <View style={styles.linkRow}>
              <Image
                source={require('../assets/images/tile_link.png')}
                style={styles.linkTile}
                resizeMode="contain"
              />
              <View style={styles.vDividerSm} />
              <View style={{ flex: 1 }}>
                <Text style={styles.linkSub} numberOfLines={2}>
                  {content.link}
                </Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [styles.openBtn, pressed && { opacity: 0.9 }]}
              onPress={() => openFile(content.link!)}>
              <Text style={styles.openText}>Open Assignment</Text>
              <ExternalLinkIcon size={20} />
            </Pressable>
          </View>
        )}

        {/* Comments */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Comments</Text>
            <Text style={styles.cardCount}>
              {comments.length} comment{comments.length === 1 ? '' : 's'}
            </Text>
          </View>

          {comments.map(c => (
            <View
              key={c.id}
              style={[
                styles.comment,
                c.role === 'Teacher' ? styles.commentTeacher : styles.commentStudent,
              ]}>
              <View style={styles.commentHead}>
                <Avatar comment={c} />
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.commentAuthor}>{c.author}</Text>
                    <View
                      style={[
                        styles.roleBadge,
                        c.role === 'Teacher'
                          ? { backgroundColor: t.bg('#D9F2E6') }
                          : { backgroundColor: t.bg('#DCE8FB') },
                      ]}>
                      <Text
                        style={[
                          styles.roleText,
                          { color: c.role === 'Teacher' ? '#1E8E5A' : BLUE },
                        ]}>
                        {c.role}
                      </Text>
                    </View>
                    {c.isMe && <Text style={styles.youText}>(You)</Text>}
                  </View>
                  <Text style={styles.commentDate}>{c.date}</Text>
                </View>
              </View>
              <Text style={styles.commentBody}>{c.text}</Text>
              {c.isMe && (
                <View style={styles.actionRow}>
                  <Pressable style={styles.actionBtn} onPress={() => startEdit(c)}>
                    <EditIcon size={16} color={BLUE} />
                    <Text style={[styles.actionText, { color: BLUE }]}>Edit</Text>
                  </Pressable>
                  <View style={styles.actionDivider} />
                  <Pressable style={styles.actionBtn} onPress={() => deleteComment(c.id)}>
                    <TrashIcon size={16} color="#E5484D" />
                    <Text style={[styles.actionText, { color: '#E5484D' }]}>Delete</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))}

          {editingId && (
            <View style={styles.editingRow}>
              <Text style={styles.editingText}>Editing comment</Text>
              <Pressable onPress={cancelEdit}>
                <Text style={[styles.actionText, { color: BLUE }]}>Cancel</Text>
              </Pressable>
            </View>
          )}
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Write your comment..."
            placeholderTextColor={t.text}
            multiline
            textAlignVertical="top"
          />
          <Pressable
            style={({ pressed }) => [
              styles.postBtn,
              !draft.trim() && { opacity: 0.5 },
              pressed && { opacity: 0.85 },
            ]}
            disabled={!draft.trim() || posting}
            onPress={postComment}>
            {posting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.openText}>{editingId ? 'Update Comment' : 'Post Comment'}</Text>
                <SendIcon size={18} />
              </>
            )}
          </Pressable>
        </View>
        </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  headerTitle: { fontSize: 15, fontWeight: '700', color: t.title },
  headerSub: { fontSize: 12, color: t.text, marginTop: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  card: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: t.bg('rgba(255,255,255,0.97)'),
    elevation: 3,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center' },
  heroTile: { width: 62, height: 52 },
  vDivider: { width: 1, height: 52, marginHorizontal: 14, backgroundColor: t.bg('#C9D3E3') },
  summaryDate: { fontSize: 13, color: t.title },
  todayBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: BLUE,
  },
  todayText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  tabs: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 4,
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: t.bg('#D5E1F2'),
    backgroundColor: t.bg('#E9EEF6'),
  },
  tab: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  tabActive: { backgroundColor: BLUE },
  tabText: { fontSize: 16, fontWeight: '700', color: t.title },
  tabTextActive: { color: colors.white },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  infoLabel: { width: 80, fontSize: 15, color: t.text },
  infoValue: { flex: 1, fontSize: 18, fontWeight: '800', color: t.title },
  hDivider: { height: 1, marginVertical: 10, backgroundColor: t.bg('#CBD5E4') },
  body: { fontSize: 13, lineHeight: 21, color: t.text },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: t.title },
  cardCount: { fontSize: 12, color: t.text },
  thumbRow: { flexDirection: 'row', gap: 10, marginTop: 14, marginBottom: 14 },
  thumbName: { marginTop: 4, fontSize: 11, color: t.title, textAlign: 'center' },
  fileRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  fileRowBorder: { borderTopWidth: 1, borderTopColor: t.bg('#CBD5E4') },
  fileTile: { width: 46, height: 38 },
  vDividerSm: { width: 1, height: 34, marginHorizontal: 12, backgroundColor: t.bg('#C9D3E3') },
  fileName: { fontSize: 13, fontWeight: '700', color: t.title },
  fileMeta: { marginTop: 1, fontSize: 11, color: t.text },
  eyeBtn: {
    width: 40,
    height: 34,
    borderRadius: 10,
    backgroundColor: t.bg('#E1ECFB'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 12,
    fontStyle: 'italic',
    color: t.text,
  },
  linkRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 14 },
  linkTile: { width: 46, height: 40 },
  linkSub: { marginTop: 1, fontSize: 12, color: t.text },
  openBtn: {
    height: 48,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: BLUE,
  },
  openText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  comment: { marginTop: 12, padding: 12, borderRadius: 12 },
  commentStudent: { backgroundColor: t.bg('#F3F6FC') },
  commentTeacher: {
    backgroundColor: t.bg('#EAF1FD'),
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
  },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: t.bg('#DCE8FB'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700', color: BLUE },
  nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  commentAuthor: { fontSize: 13, fontWeight: '700', color: t.title },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 8 },
  roleText: { fontSize: 10, fontWeight: '700' },
  youText: { fontSize: 11, color: t.text },
  commentDate: { marginTop: 1, fontSize: 11, color: t.text },
  commentBody: { marginTop: 10, fontSize: 13, lineHeight: 20, color: t.title },
  actionRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 12 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 12, fontWeight: '600' },
  actionDivider: { width: 1, height: 14, backgroundColor: t.bg('#C9D3E3') },
  editingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  editingText: { fontSize: 12, fontStyle: 'italic', color: t.text },
  input: {
    marginTop: 14,
    minHeight: 80,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bg('#C9D3E3'),
    fontSize: 13,
    color: t.title,
  },
  postBtn: {
    alignSelf: 'flex-end',
    marginTop: 12,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BLUE,
  },
});
