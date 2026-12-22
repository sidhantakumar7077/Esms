import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../components/AppText';
import ScreenBackground from '../components/ScreenBackground';
import Skeleton from '../components/Skeleton';
import { useToast } from '../components/Toast';
import { ArrowLeftIcon } from '../components/Icons';
import { AppNotification, fetchNotifications, markNotificationsSeen } from '../api/notifications';
import { getUser } from '../api/session';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'Notifications'>;
type Filter = 'All' | 'Unread';
const FILTERS: Filter[] = ['All', 'Unread'];

const merge = (oldRows: AppNotification[], newRows: AppNotification[]) => {
  const map = new Map<string, AppNotification>();
  oldRows.forEach(r => map.set(r.id, r));
  newRows.forEach(r => map.set(r.id, r));
  return Array.from(map.values());
};

export default function NotificationScreen({ navigation }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const marking = useRef(new Set<string>());

  const [filter, setFilter] = useState<Filter>('All');
  const [allRows, setAllRows] = useState<AppNotification[]>([]);
  const [unreadRows, setUnreadRows] = useState<AppNotification[]>([]);
  const [allCount, setAllCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const rows = filter === 'Unread' ? unreadRows : allRows;
  const total = filter === 'Unread' ? unreadCount : allCount;
  const canLoadMore = rows.length < total;

  const markSeen = useCallback(async (userId: string, targetPage: number, ids: string[]) => {
    const toSend = Array.from(new Set(ids)).filter(id => !marking.current.has(id));
    if (!toSend.length) return;
    toSend.forEach(id => marking.current.add(id));
    try {
      const res = await markNotificationsSeen(userId, targetPage, toSend);
      const done = new Set(toSend);
      setAllRows(prev => prev.map(r => (done.has(r.id) ? { ...r, unread: false } : r)));
      setUnreadRows(prev => prev.filter(r => !done.has(r.id)));
      setAllCount(res.allCount);
      setUnreadCount(res.unreadCount);
    } catch {
      toSend.forEach(id => marking.current.delete(id));
    }
  }, []);

  const load = useCallback(
    async (targetPage: number) => {
      const userId = getUser()?.id;
      if (!userId) return;
      try {
        const res = await fetchNotifications({ userId, page: targetPage });
        setAllCount(res.allCount);
        setUnreadCount(res.unreadCount);
        if (targetPage === 1) {
          setAllRows(res.all);
          setUnreadRows(res.unread);
        } else {
          setAllRows(prev => merge(prev, res.all));
          setUnreadRows(prev => merge(prev, res.unread));
        }
        setPage(targetPage);
        // Opening the list marks what it showed as seen (same as the previous app).
        const ids = [...res.all.filter(r => r.unread), ...res.unread].map(r => r.id);
        markSeen(userId, targetPage, ids);
      } catch (e: any) {
        if (targetPage === 1) {
          setAllRows([]);
          setUnreadRows([]);
        }
        toast({ type: 'error', title: 'Could not load notifications', message: e?.message });
      }
    },
    [markSeen, toast],
  );

  useEffect(() => {
    setLoading(true);
    load(1).finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load(1);
    setRefreshing(false);
  }, [load]);

  const onEnd = useCallback(async () => {
    if (loading || loadingMore || refreshing || !canLoadMore) return;
    setLoadingMore(true);
    await load(page + 1);
    setLoadingMore(false);
  }, [loading, loadingMore, refreshing, canLoadMore, load, page]);

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSub}>{unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}</Text>
        </View>
      </View>

      <View style={styles.filters}>
        {FILTERS.map(f => {
          const active = filter === f;
          return (
            <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f} ({f === 'Unread' ? unreadCount : allCount})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.content}>
          {[0, 1, 2, 3, 4].map(i => (
            <Skeleton key={i} height={78} radius={14} style={{ marginBottom: 10 }} />
          ))}
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={n => n.id}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          onEndReached={onEnd}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Text style={styles.empty}>No notifications found.</Text>}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator style={{ marginVertical: 12 }} color={colors.primary} /> : undefined
          }
          renderItem={({ item }) => (
            <View style={[styles.card, item.unread && styles.cardUnread]}>
              <View style={[styles.iconWrap, item.unread && styles.iconWrapUnread]}>
                <Ionicons name="notifications" size={22} color={item.unread ? colors.primary : t.text} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                  {item.unread && <View style={styles.dot} />}
                </View>
                <Text style={styles.message}>{item.message}</Text>
                {!!item.time && <Text style={styles.time}>{item.time}</Text>}
              </View>
            </View>
          )}
        />
      )}
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 20, paddingVertical: 14 },
    headerTitle: { fontSize: 19, fontWeight: '700', color: t.title },
    headerSub: { fontSize: 12, color: t.text },
    filters: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 6 },
    chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: t.bg('#C9D6F2'),
      backgroundColor: t.surface,
    },
    chipActive: { backgroundColor: t.bg('#D6E6FF'), borderColor: colors.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: t.text },
    chipTextActive: { color: colors.primary },
    content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
    card: {
      flexDirection: 'row',
      gap: 12,
      padding: 12,
      marginBottom: 10,
      borderRadius: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.bg('#DCE7F5'),
    },
    cardUnread: { borderColor: colors.primary },
    iconWrap: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.bg('#EAF3FF'),
    },
    iconWrapUnread: { backgroundColor: t.bg('#D6E6FF') },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { flex: 1, fontSize: 15, fontWeight: '700', color: t.title },
    dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#E5484D' },
    message: { marginTop: 3, fontSize: 13, color: t.text },
    time: { marginTop: 6, fontSize: 11.5, color: t.text, opacity: 0.7 },
    empty: { textAlign: 'center', marginTop: 30, fontSize: 13, color: t.text },
  });
