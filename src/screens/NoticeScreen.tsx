import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, RefreshControl } from 'react-native';
import Skeleton from '../components/Skeleton';
import { fetchNotices } from '../api/notices';
import { getUser } from '../api/session';
import { useToast } from '../components/Toast';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { ArrowLeftIcon } from '../components/Icons';
import DatePickerModal from '../components/DatePickerModal';
import { Notice } from '../data/mockData';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

const BLUE = '#0A5CE0';

const pad = (n: number) => String(n).padStart(2, '0');
const formatDate = (d: Date) => `${pad(d.getDate())} / ${pad(d.getMonth() + 1)} / ${d.getFullYear()}`;

const TONES = [
  { fg: '#E01D68', bg: '#FFDCE8' },
  { fg: '#0A8BD6', bg: '#D3F3FA' },
  { fg: '#7B3FE4', bg: '#E6DEFF' },
  { fg: '#F2791B', bg: '#FFE8D4' },
  { fg: '#12B5A0', bg: '#D3F5EE' },
];

function NoticeCard({ notice, index, onView }: { notice: Notice; index: number; onView: () => void }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const tone = TONES[index % TONES.length];
  const [iconFailed, setIconFailed] = useState(false);
  return (
    <View style={styles.card}>
      <View style={[styles.iconTile, { backgroundColor: t.bg(tone.bg) }]}>
        {notice.iconUrl && !iconFailed ? (
          <Image
            source={{ uri: notice.iconUrl }}
            style={{ width: 56, height: 56, borderRadius: 14 }}
            onError={() => setIconFailed(true)}
          />
        ) : (
          <Ionicons name="megaphone" size={28} color={t.fg(tone.fg)} />
        )}
      </View>
      <View style={styles.cardBody}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={styles.dateText}>{notice.date}</Text>
          {!!notice.newIconUrl && (
            <Image
              source={{ uri: notice.newIconUrl }}
              style={styles.newGif}
              resizeMode="contain"
            />
          )}
        </View>
        <Text style={styles.cardTitle} numberOfLines={3}>{notice.title}</Text>
        <Text style={styles.meta}>
          <Text style={styles.metaKey}>To: </Text>
          {notice.to}
        </Text>
        <Text style={styles.meta}>
          <Text style={styles.metaKey}>From: </Text>
          {notice.from}
        </Text>
      </View>
      <Pressable style={({ pressed }) => [styles.viewBtn, pressed && { opacity: 0.85 }]} onPress={onView}>
        <Ionicons name="eye-outline" size={18} color={colors.white} />
        <Text style={styles.viewText}>View</Text>
      </Pressable>
    </View>
  );
}

/** Sizes itself to the picture's real aspect ratio, so there is no empty band above/below it. */
function NoticeImage({ uri }: { uri: string }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const [ratio, setRatio] = useState(1.4);
  return (
    <Pressable onPress={() => Linking.openURL(uri)}>
      <Image
        source={{ uri }}
        style={[styles.noticeImage, { aspectRatio: ratio }]}
        resizeMode="cover"
        onLoad={e => {
          const { width, height } = e.nativeEvent.source;
          if (width && height) setRatio(width / height);
        }}
      />
    </Pressable>
  );
}

function NoticeDetailModal({ notice, onClose }: { notice: Notice | null; onClose: () => void }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  // The "open" action goes to the attached document, or else the first image.
  const openUrl = notice?.attachment?.url ?? notice?.images?.[0];
  return (
    <Modal visible={!!notice} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet}>
          {notice && (
            <>
              <LinearGradient
                colors={['#0A5CE0', '#1493E6', '#12D3C2']}
                start={{ x: 0, y: 0.3 }}
                end={{ x: 1, y: 0.7 }}
                style={styles.sheetHeader}>
                <View style={styles.sheetIcon}>
                  <Ionicons name="megaphone" size={22} color={colors.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle} numberOfLines={2}>
                    {notice.title}
                  </Text>
                  <Text style={styles.sheetSub}>{notice.date}</Text>
                </View>
                {!!openUrl && (
                  <Pressable
                    style={styles.headBtn}
                    hitSlop={8}
                    accessibilityLabel="Open attachment"
                    onPress={() => Linking.openURL(openUrl)}>
                    <Ionicons name="open-outline" size={18} color={colors.white} />
                  </Pressable>
                )}
                <Pressable style={styles.headBtn} hitSlop={8} onPress={onClose}>
                  <Ionicons name="close" size={18} color={colors.white} />
                </Pressable>
              </LinearGradient>

              <View style={styles.sheetBodyWrap}>
                <Text style={styles.meta}>
                  <Text style={styles.metaKey}>To: </Text>
                  {notice.to}
                </Text>
                <Text style={styles.meta}>
                  <Text style={styles.metaKey}>From: </Text>
                  {notice.from}
                </Text>
                <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                  {!!notice.body && <Text style={styles.sheetBody}>{notice.body}</Text>}
                  {notice.images?.map(uri => (
                    <NoticeImage key={uri} uri={uri} />
                  ))}
                </ScrollView>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function NoticeScreen() {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<any>();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedDate, setPickedDate] = useState<Date | null>(null);
  const [selected, setSelected] = useState<Notice | null>(null);
  const [appliedDate, setAppliedDate] = useState<Date | null>(null);

  const toast = useToast();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const page = useRef(1);
  const hasMore = useRef(true);
  const busy = useRef(false);

  const toYmd = (d: Date | null | undefined) =>
    d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : undefined;

  const load = useCallback(
    async (opts: { reset: boolean; date?: Date | null; pull?: boolean }) => {
      const user = getUser();
      if (!user || busy.current) return;
      busy.current = true;
      if (opts.reset) {
        page.current = 1;
        hasMore.current = true;
        if (opts.pull) setRefreshing(true);
        else setLoading(true);
      } else {
        setLoadingMore(true);
      }
      try {
        const list = await fetchNotices({
          userId: user.id,
          page: page.current,
          date: toYmd(opts.date),
        });
        if (list.length === 0) hasMore.current = false;
        else page.current += 1;
        setNotices(prev => {
          if (opts.reset) return list;
          const seen = new Set(prev.map(n => n.id));
          return [...prev, ...list.filter(n => !seen.has(n.id))];
        });
      } catch (e: any) {
        hasMore.current = false;
        if (opts.reset) setNotices([]);
        toast({ type: 'error', title: 'Could not load notices', message: e?.message });
      } finally {
        busy.current = false;
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    load({ reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearDate = () => {
    setPickedDate(null);
    setAppliedDate(null);
    load({ reset: true, date: null });
  };

  const search = () => {
    setAppliedDate(pickedDate);
    load({ reset: true, date: pickedDate });
  };

  const filtered = notices;

  const bannerWidth = width - 32;
  const bannerHeight = (bannerWidth * 170) / 811;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.navigate('Home')}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <Text style={styles.headerTitle}>Notice Board</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load({ reset: true, date: appliedDate, pull: true })}
          />
        }
        scrollEventThrottle={200}
        onScroll={({ nativeEvent: e }) => {
          const nearEnd = e.layoutMeasurement.height + e.contentOffset.y >= e.contentSize.height - 200;
          if (nearEnd && hasMore.current && !busy.current) {
            load({ reset: false, date: appliedDate });
          }
        }}>
        <Image
          source={require('../assets/images/notice_banner.png')}
          style={{ width: bannerWidth, height: bannerHeight, borderRadius: 14 }}
          resizeMode="cover"
        />
        <View style={styles.searchCard}>
          <View style={styles.searchRow}>
            <Pressable style={styles.dateField} onPress={() => setPickerOpen(true)}>
              <Ionicons name="calendar-outline" size={22} color={BLUE} />
              <View style={styles.fieldDivider} />
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Select notice date</Text>
                <Text style={[styles.fieldValue, !pickedDate && { opacity: 0.6 }]}>
                  {pickedDate ? formatDate(pickedDate) : 'DD / MM / YYYY'}
                </Text>
              </View>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.searchBtn, pressed && { opacity: 0.85 }]}
              onPress={search}>
              <Text style={styles.searchText}>Search</Text>
            </Pressable>
          </View>
          <View style={styles.hintRow}>
            <Ionicons name="information-circle-outline" size={14} color={t.text} />
            <Text style={styles.hintText}>Tap the calendar to choose a date</Text>
            <Pressable hitSlop={8} onPress={clearDate}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.sectionTitle}>All Notices</Text>
        {loading &&
          [0, 1, 2].map(i => (
            <Skeleton key={i} height={120} radius={14} style={{ marginBottom: 12 }} />
          ))}
        {!loading &&
          filtered.map((n, i) => (
            <NoticeCard key={n.id} notice={n} index={i} onView={() => setSelected(n)} />
          ))}
        {loadingMore && <ActivityIndicator color={BLUE} style={{ margin: 16 }} />}
        {!loading && filtered.length === 0 && (
          <Text style={styles.empty}>No notices found for this date.</Text>
        )}
      </ScrollView>

      <NoticeDetailModal notice={selected} onClose={() => setSelected(null)} />
      <DatePickerModal
        visible={pickerOpen}
        value={pickedDate}
        onClose={() => setPickerOpen(false)}
        onSelect={setPickedDate}
      />
    </View>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.page },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: { fontSize: 15, fontWeight: '700', color: t.title },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  searchCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.bg('#DCE7F5'),
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dateField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bg('#C9D3E3'),
  },
  fieldDivider: { width: 1, height: 28, marginHorizontal: 10, backgroundColor: t.bg('#C9D3E3') },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: t.title },
  fieldValue: { marginTop: 1, fontSize: 12, color: t.text },
  searchBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLUE,
  },
  searchText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  hintText: { flex: 1, fontSize: 11, color: t.text },
  clearText: { fontSize: 12, fontWeight: '700', color: BLUE },
  empty: { textAlign: 'center', marginTop: 20, fontSize: 13, color: t.text },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.bg('#DCE7F5'),
    elevation: 3,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  iconTile: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, marginLeft: 12, marginRight: 8 },
  dateText: { fontSize: 11, color: t.text },
  cardTitle: { marginTop: 2, fontSize: 13, fontWeight: '700', color: t.title },
  meta: { marginTop: 2, fontSize: 11, color: t.text },
  metaKey: { fontWeight: '700', color: t.title },
  viewBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BLUE,
  },
  viewText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  sectionTitle: { marginTop: 4, fontSize: 17, fontWeight: '700', color: t.title },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: { width: '100%', borderRadius: 18, overflow: 'hidden', backgroundColor: t.surface },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  sheetIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: colors.white },
  sheetSub: { marginTop: 2, fontSize: 12, color: colors.white },
  headBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  sheetBodyWrap: { padding: 16 },
  noticeImage: { width: '100%', marginTop: 12, borderRadius: 10, backgroundColor: t.bg('#F1F5FB') },
  newGif: { width: 34, height: 18 },
  sheetBody: { marginTop: 14, fontSize: 12, lineHeight: 19, color: t.text },
});
