import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, RefreshControl } from 'react-native';
import Skeleton from '../components/Skeleton';
import { fetchFees, fetchInvoices, Invoice } from '../api/fees';
import { getUser } from '../api/session';
import { useToast } from '../components/Toast';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import ScreenBackground from '../components/ScreenBackground';
import { ArrowLeftIcon, CheckIcon } from '../components/Icons';
import { Fee, Tone, netPayable } from '../data/mockData';
import { FeesStackParamList } from '../navigation/types';
import { formatINR } from '../utils/format';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

const BLUE = '#0A5CE0';

const TONES: Record<Tone, { fg: string; bg: string }> = {
  blue: { fg: '#1E6BFF', bg: '#DCEAFF' },
  teal: { fg: '#12B5A0', bg: '#D3F5EE' },
  orange: { fg: '#F2791B', bg: '#FFE8D4' },
  purple: { fg: '#7B3FE4', bg: '#EADFFF' },
  cyan: { fg: '#0BA5C7', bg: '#D2F3FA' },
  pink: { fg: '#E01D68', bg: '#FFDCE8' },
};

type Filter = 'Unpaid' | 'Paid' | 'Invoice';

function Checkbox({ state, onPress }: { state: 'on' | 'off' | 'partial'; onPress: () => void }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  return (
    <Pressable hitSlop={8} onPress={onPress}>
      <View style={[styles.checkbox, state !== 'off' && styles.checkboxOn]}>
        {state === 'on' && <CheckIcon size={15} />}
        {state === 'partial' && <View style={styles.minus} />}
      </View>
    </Pressable>
  );
}

function FeeCard({
  fee,
  selected,
  onToggle,
}: {
  fee: Fee;
  selected: boolean;
  onToggle: () => void;
}) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const tone = TONES[fee.tone];
  const paid = fee.status === 'paid';

  const tile = (
    <View style={[styles.tile, { backgroundColor: t.bg(tone.bg) }]}>
      <Ionicons name={fee.icon} size={26} color={t.fg(tone.fg)} />
    </View>
  );

  return (
    <Pressable
      disabled={paid}
      onPress={onToggle}
      style={[styles.card, selected && styles.cardSelected]}>
      {!paid && (
        <>
          <Checkbox state={selected ? 'on' : 'off'} onPress={onToggle} />
          <View style={styles.vDivider} />
        </>
      )}
      {tile}
      <View style={styles.cardBody}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.feeTitle}>{fee.title}</Text>
            <Text style={styles.feePeriod}>{fee.period}</Text>
          </View>
          <Text style={styles.amount}>{formatINR(netPayable(fee))}</Text>
        </View>
        <View style={styles.statusRow}>
          <View style={[styles.badge, paid ? styles.badgePaid : styles.badgeUnpaid]}>
            <Text style={[styles.badgeText, { color: t.fg(paid ? '#1B7F3B' : '#C2640A') }]}>
              {paid ? 'Paid' : 'Unpaid'}
            </Text>
          </View>
          <View style={styles.dotDivider} />
          <Text style={styles.statusDate}>
            {paid ? `Paid${fee.paymentMode ? ' via ' + fee.paymentMode : ''}` : fee.dueDate ? `Due ${fee.dueDate}` : 'Due'}
          </Text>
          {paid && (
            <Pressable
              style={styles.receipt}
              hitSlop={8}
              onPress={() => {
                // TODO: download / open receipt once the API provides it.
              }}>
              <Ionicons name="download-outline" size={18} color={t.accent} />
              <Text style={styles.receiptText}>View Receipt</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export default function FeesScreen() {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<FeesStackParamList>>();
  const [filter, setFilter] = useState<Filter>('Unpaid');
  const toast = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [FEES, setFees] = useState<Fee[]>([]);
  const [outstanding, setOutstanding] = useState(0);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (pull = false) => {
      const user = getUser();
      if (!user) return;
      pull ? setRefreshing(true) : setLoading(true);
      try {
        const [data, inv] = await Promise.all([
          fetchFees(user.id),
          fetchInvoices(user.id).catch(() => [] as Invoice[]),
        ]);
        setInvoices(inv);
        setFees(data.fees);
        setOutstanding(data.outstanding);
        setSelected([]);
      } catch (e: any) {
        toast({ type: 'error', title: 'Could not load fees', message: e?.message });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unpaid = FEES.filter(f => f.status === 'unpaid');

  const visible = useMemo(
    () =>
      FEES.filter(f => (filter === 'Unpaid' ? f.status === 'unpaid' : f.status === 'paid')),
    [filter, FEES],
  );
  const selectable = visible.filter(f => f.status === 'unpaid');
  const selectedVisible = selectable.filter(f => selected.includes(f.id));
  const allState: 'on' | 'off' | 'partial' =
    selectable.length > 0 && selectedVisible.length === selectable.length
      ? 'on'
      : selectedVisible.length > 0
      ? 'partial'
      : 'off';

  const selectedFees = FEES.filter(f => selected.includes(f.id));
  const selectedTotal = selectedFees.reduce((sum, f) => sum + netPayable(f), 0);

  const toggle = (id: string) =>
    setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));

  const toggleAll = () => {
    const ids = selectable.map(f => f.id);
    setSelected(s => (allState === 'on' ? s.filter(x => !ids.includes(x)) : Array.from(new Set([...s, ...ids]))));
  };

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => (navigation as any).getParent()?.navigate('Home')}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>School Fees</Text>
          <Text style={styles.headerSub}>View dues & payment history</Text>
        </View>
        <Ionicons name="wallet-outline" size={32} color={t.accent} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}>
        {/* Outstanding */}
        <LinearGradient
          colors={['#0A4FD6', '#0A5CE0', '#1E73F5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.summary}>
          <View>
            <Text style={styles.summaryLabel}>Total Outstanding</Text>
            <Text style={styles.summaryAmount}>{formatINR(outstanding)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <Text style={styles.summaryCount}>{unpaid.length} unpaid fee items</Text>
          <Ionicons name="wallet-outline" size={44} color="#FFFFFF" />
        </LinearGradient>

        {/* Filter */}
        <View style={styles.segment}>
          {(['Unpaid', 'Paid', 'Invoice'] as Filter[]).map(f => (
            <Pressable
              key={f}
              style={[styles.segmentItem, filter === f && styles.segmentActive]}
              onPress={() => setFilter(f)}>
              <Text style={[styles.segmentText, filter === f && styles.segmentTextActive]}>
                {f}
              </Text>
            </Pressable>
          ))}
        </View>

        {filter === 'Invoice' ? (
          <>
            <View style={styles.listHeader}>
              <View>
                <Text style={styles.listTitle}>Invoices</Text>
                <Text style={styles.itemCount}>
                  {invoices.length} {invoices.length === 1 ? 'item' : 'items'}
                </Text>
              </View>
            </View>
            {!loading && invoices.length === 0 && (
              <Text style={[styles.itemCount, { alignSelf: 'center', marginTop: 24 }]}>No invoices to show</Text>
            )}
            <View style={{ gap: 10 }}>
              {loading && [0, 1, 2].map(i => <Skeleton key={i} height={96} radius={14} />)}
              {!loading &&
                invoices.map(inv => (
                  <View key={inv.code} style={styles.card}>
                    <View style={[styles.tile, { backgroundColor: t.bg('#DCEAFF') }]}>
                      <Ionicons name="receipt-outline" size={26} color={t.fg('#1E6BFF')} />
                    </View>
                    <View style={styles.cardBody}>
                      <View style={styles.topRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.feeTitle}>Invoice #{inv.code}</Text>
                          <Text style={styles.feePeriod}>
                            Fine {formatINR(inv.fine)} · Discount {formatINR(inv.discount)}
                          </Text>
                        </View>
                        <Text style={styles.amount}>{formatINR(inv.paid)}</Text>
                      </View>
                      <View style={styles.statusRow}>
                        <View style={[styles.badge, styles.badgePaid]}>
                          <Text style={[styles.badgeText, { color: t.fg('#1B7F3B') }]}>Paid</Text>
                        </View>
                        {!!inv.downloadUrl && (
                          <Pressable
                            style={styles.receipt}
                            hitSlop={8}
                            onPress={() =>
                              Linking.openURL(inv.downloadUrl!).catch(() =>
                                toast({ type: 'error', title: 'Could not open invoice', message: 'No app can open this link.' }),
                              )
                            }>
                            <Ionicons name="download-outline" size={18} color={t.accent} />
                            <Text style={styles.receiptText}>Download</Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
            </View>
          </>
        ) : (
          <>
          {/* List header */}
          <View style={styles.listHeader}>
            <View>
              <Text style={styles.listTitle}>{filter === 'Paid' ? 'Paid Fees' : 'Fee List'}</Text>
              <Text style={styles.itemCount}>
                {visible.length} {visible.length === 1 ? 'item' : 'items'}
              </Text>
            </View>
            {selectable.length > 0 && (
              <Pressable style={styles.selectAll} onPress={toggleAll}>
                <Text style={styles.selectAllText}>Select All</Text>
                <Checkbox state={allState} onPress={toggleAll} />
              </Pressable>
            )}
          </View>

          {!loading && visible.length === 0 && (
            <Text style={[styles.itemCount, { alignSelf: 'center', marginTop: 24 }]}>No fees to show</Text>
          )}
          <View style={{ gap: 10 }}>
            {loading &&
              [0, 1, 2, 3].map(i => <Skeleton key={i} height={96} radius={14} />)}
            {!loading && visible.map(f => (
              <FeeCard
                key={f.id}
                fee={f}
                selected={selected.includes(f.id)}
                onToggle={() => toggle(f.id)}
              />
            ))}
          </View>
          </>
        )}
      </ScrollView>

      {selectedFees.length > 0 && (
        <View style={styles.payBar}>
          <Ionicons name="cart-outline" size={32} color={t.accent} />
          <View style={styles.payDivider} />
          <View style={{ flex: 1 }}>
            <Text style={styles.payTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {selectedFees.length} fee{selectedFees.length > 1 ? 's' : ''} selected
            </Text>
            <Text style={styles.paySub}>One payment for selected fees</Text>
          </View>
          <View style={styles.payDivider} />
          <Text style={styles.payTotal}>{formatINR(selectedTotal)}</Text>
          <Pressable
            style={({ pressed }) => [styles.payBtn, pressed && { opacity: 0.9 }]}
            onPress={() => navigation.navigate('FeesCheckout', { fees: selectedFees })}>
            <Text style={styles.payBtnText}>Pay {formatINR(selectedTotal)}</Text>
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
    paddingVertical: 14,
  },
  headerText: { flex: 1, marginLeft: 18 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: t.title },
  headerSub: { fontSize: 12, color: t.text, marginTop: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 16 },
  summary: {
    height: 78,
    borderRadius: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: { color: t.fg('#E6EFFF'), fontSize: 12 },
  summaryAmount: { color: colors.white, fontSize: 24, fontWeight: '700' },
  summaryDivider: { width: 1, height: 38, marginHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.5)' },
  summaryCount: { flex: 1, color: colors.white, fontSize: 12, lineHeight: 17, paddingRight: 8 },
  segment: {
    marginTop: 14,
    flexDirection: 'row',
    padding: 3,
    borderRadius: 14,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.bg('#D5E1F2'),
  },
  segmentItem: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: BLUE },
  segmentText: { fontSize: 13, fontWeight: '500', color: t.title },
  segmentTextActive: { color: colors.white, fontWeight: '700' },
  listHeader: {
    marginTop: 20,
    marginBottom: 12,
    paddingHorizontal: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listTitle: { fontSize: 18, fontWeight: '700', color: t.title },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  selectAllText: { fontSize: 13, fontWeight: '600', color: t.title },
  itemCount: { marginTop: 2, fontSize: 12, color: t.text },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: t.bg('#7A8BA8'),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.surface,
  },
  checkboxOn: { backgroundColor: BLUE, borderColor: BLUE },
  minus: { width: 12, height: 3, borderRadius: 2, backgroundColor: t.surface },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: t.bg('rgba(255,255,255,0.97)'),
    borderWidth: 1.5,
    borderColor: 'transparent',
    elevation: 2,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cardSelected: { borderColor: t.bg('#4B8CF5'), backgroundColor: t.bg('#EEF5FF') },
  vDivider: { width: 1, height: 52, marginHorizontal: 10, backgroundColor: t.bg('#C9D3E3') },
  tile: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, marginLeft: 12 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  feeTitle: { fontSize: 14, fontWeight: '700', color: t.title, lineHeight: 19 },
  feePeriod: { fontSize: 12, color: t.text, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700', color: t.title, flexShrink: 0, lineHeight: 19 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 10, rowGap: 6 },
  badge: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: 8 },
  badgeUnpaid: { backgroundColor: t.bg('#FFE7CC') },
  badgePaid: { backgroundColor: t.bg('#D8F3DC') },
  badgeText: { fontSize: 12, fontWeight: '700' },
  dotDivider: { width: 1, height: 16, marginHorizontal: 8, backgroundColor: t.bg('#B6C3D8') },
  statusDate: { fontSize: 12, color: t.text },
  receipt: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 },
  receiptText: { fontSize: 12, fontWeight: '700', color: t.accent },
  payBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: t.surface,
    elevation: 8,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  payDivider: { width: 1, height: 38, marginHorizontal: 8, backgroundColor: t.bg('#D0D9E8') },
  payTitle: { fontSize: 13, fontWeight: '700', color: t.title },
  paySub: { fontSize: 11, color: t.text, marginTop: 1 },
  payTotal: { fontSize: 15, fontWeight: '700', color: t.title, marginRight: 8 },
  payBtn: {
    height: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLUE,
  },
  payBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
});
