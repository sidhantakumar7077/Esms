import React, { useState, useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import ScreenBackground from '../components/ScreenBackground';
import {
  ArrowLeftIcon,
  BookIcon,
  ChevronRightIcon,
  PaperclipIcon,
  PlusIcon,
} from '../components/Icons';
import { ActivityItem, CLASSWORK, HOMEWORK, Tone } from '../data/mockData';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'HomeworkList'>;

const BLUE = '#0A5CE0';

const TONES: Record<Tone, { fg: string; bg: string }> = {
  blue: { fg: '#1E6BFF', bg: '#DCEAFF' },
  teal: { fg: '#12B5A0', bg: '#D3F5EE' },
  orange: { fg: '#F2791B', bg: '#FFE8D4' },
  purple: { fg: '#7B3FE4', bg: '#EADFFF' },
  cyan: { fg: '#0BA5C7', bg: '#D2F3FA' },
  pink: { fg: '#E01D68', bg: '#FFDCE8' },
};

import { getUser } from '../api/session';

type Tab ='Homework' | 'Classwork';

function ActivityCard({ item, onPress }: { item: ActivityItem; onPress: () => void }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const tone = TONES[item.tone];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        item.isToday && styles.cardToday,
        pressed && { opacity: 0.88 },
      ]}>
      <View style={[styles.tile, { backgroundColor: t.bg(tone.bg) }]}>
        <BookIcon size={26} color={t.fg(tone.fg)} />
      </View>
      <View style={styles.cardBody}>
        <View style={styles.metaRow}>
          <Text style={styles.date}>{item.date}</Text>
          {item.isToday && (
            <>
              <View style={styles.metaDivider} />
              <View style={styles.todayBadge}>
                <Text style={styles.todayText}>TODAY</Text>
              </View>
            </>
          )}
          {!!item.attachmentCount && (
            <View style={styles.attach}>
              <PaperclipIcon size={15} />
              <Text style={styles.attachText}>
                {item.attachmentCount} attachment{item.attachmentCount > 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.title}
        </Text>
        {/* <Text style={styles.cardDesc} numberOfLines={1}>
          {item.description}
        </Text> */}
      </View>
      <ChevronRightIcon size={18} color="#5B7BB5" />
    </Pressable>
  );
}

export default function HomeworkListScreen({ navigation, route }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { subjectName, lessonId, chapterName, lessonName } = route.params;
  const [tab, setTab] = useState<Tab>('Classwork');

  const items = tab === 'Homework' ? HOMEWORK : CLASSWORK;

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{subjectName}</Text>
          <Text style={styles.headerSub}>
            {chapterName
              ? lessonName
                ? `${chapterName} • ${lessonName}`
                : chapterName
              : 'Assignments & class updates'}
          </Text>
        </View>
        <BookIcon size={34} color={t.accent} />
      </View>

      <View style={styles.tabs}>
        {(['Classwork', 'Homework'] as Tab[]).map(t => {
          const active = tab === t;
          return (
            <Pressable
              key={t}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setTab(t)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t}</Text>
              {active && <View style={styles.tabUnderline} />}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>{tab} list</Text>
        <Text style={styles.listCount}>
          {items.length} {items.length === 1 ? 'entry' : 'entries'}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}>
        {items.map(item => (
          <ActivityCard
            key={item.id}
            item={item}
            onPress={() =>
              navigation.navigate('HomeworkDetails', {
                itemId: item.id,
                lessonId,
                subjectName,
                kind: tab,
                chapterName,
                lessonName,
              })
            }
          />
        ))}
      </ScrollView>

      {getUser()?.user_type === 1 && (
        <View style={styles.createWrap}>
          <Pressable
            style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
            onPress={() =>
              navigation.navigate('CreateHomework', { subjectName, lessonId: lessonId ?? '', kind: tab })
            }>
            <PlusIcon size={24} />
            <Text style={styles.createText}>Create {tab}</Text>
          </Pressable>
        </View>
      )}
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
  },
  headerText: { flex: 1, marginLeft: 18 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: t.title },
  headerSub: { fontSize: 11, color: t.text, marginTop: 1 },
  tabs: {
    marginHorizontal: 16,
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bg('#D5E1F2'),
    backgroundColor: t.bg('#E9EEF6'),
    overflow: 'hidden',
  },
  tab: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: t.surface, borderRadius: 12 },
  tabText: { fontSize: 13, color: t.title },
  tabTextActive: { color: t.accent, fontWeight: '700' },
  tabUnderline: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: BLUE,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 18,
    marginTop: 20,
    marginBottom: 10,
  },
  listTitle: { fontSize: 17, fontWeight: '700', color: t.title },
  listCount: { fontSize: 12, color: t.text },
  list: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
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
  cardToday: { borderLeftWidth: 4, borderLeftColor: BLUE },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, marginLeft: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  date: { fontSize: 11, color: t.text },
  metaDivider: { width: 1, height: 12, marginHorizontal: 8, backgroundColor: t.bg('#B6C3D8') },
  todayBadge: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: BLUE,
  },
  todayText: { color: colors.white, fontSize: 10, fontWeight: '700' },
  attach: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 },
  attachText: { fontSize: 11, color: t.text },
  cardTitle: { marginTop: 2, fontSize: 13, fontWeight: '700', color: t.title },
  cardDesc: { marginTop: 1, fontSize: 11, color: t.text },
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
  createText: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
