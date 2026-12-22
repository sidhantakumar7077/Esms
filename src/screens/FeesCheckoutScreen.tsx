import React, { useEffect, useState, useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../components/AppText';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Fee, netPayable } from '../data/mockData';
import { FeesStackParamList } from '../navigation/types';
import { formatINR } from '../utils/format';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<FeesStackParamList, 'FeesCheckout'>;

const BLUE = '#0A5CE0';

function Stat({ label, value }: { label: string; value: number }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{formatINR(value, 2)}</Text>
    </View>
  );
}

export default function FeesCheckoutScreen({ navigation, route }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const [items, setItems] = useState<Fee[]>(route.params.fees);
  const [showBreakup, setShowBreakup] = useState(false);

  useEffect(() => {
    if (items.length === 0) {
      navigation.goBack();
    }
  }, [items.length, navigation]);

  const grandTotal = items.reduce((sum, f) => sum + netPayable(f), 0);
  const totalFees = items.reduce((s, f) => s + f.amount, 0);
  const totalFine = items.reduce((s, f) => s + f.fine, 0);
  const totalConcession = items.reduce((s, f) => s + f.concession, 0);

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => navigation.goBack()} />
      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>Fees Checkout</Text>
            <Text style={styles.itemsText}>Items: {items.length}</Text>
          </View>
          <Pressable style={styles.closeBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={30} color="#5B667D" />
          </Pressable>
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {items.map(f => (
            <View key={f.id} style={styles.itemCard}>
              <View style={styles.itemTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>
                    {f.title} · {f.period}
                  </Text>
                  <Text style={styles.itemMeta}>
                    Due: {f.dueDate ?? 'NA'} • Status: Unpaid
                  </Text>
                </View>
                <Pressable
                  style={styles.trash}
                  hitSlop={6}
                  onPress={() => setItems(list => list.filter(x => x.id !== f.id))}>
                  <Ionicons name="trash-outline" size={22} color="#E5232D" />
                </Pressable>
              </View>
              <View style={styles.statRow}>
                <Stat label="Fees" value={f.amount} />
                <Stat label="Fine" value={f.fine} />
                <Stat label="Concession" value={f.concession} />
              </View>
              <View style={styles.netRow}>
                <Text style={styles.netLabel}>Net Payable</Text>
                <Text style={styles.netValue}>{formatINR(netPayable(f), 2)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalValue}>{formatINR(grandTotal, 2)}</Text>
          </View>

          {showBreakup && (
            <View style={styles.breakup}>
              <BreakRow label="Fees" value={totalFees} />
              <BreakRow label="Fine" value={totalFine} />
              <BreakRow label="Concession" value={-totalConcession} />
            </View>
          )}

          <Pressable style={styles.breakupBtn} onPress={() => setShowBreakup(s => !s)}>
            <Text style={styles.breakupText}>View breakup</Text>
            <Ionicons
              name={showBreakup ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={t.text}
            />
          </Pressable>

          <Pressable
            style={({ pressed }) => pressed && { opacity: 0.9 }}
            onPress={() => {
              // TODO: start payment with the gateway once the backend provides it.
            }}>
            <LinearGradient
              colors={['#0A4FD6', '#1E73F5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.payBtn}>
              <Ionicons name="lock-closed-outline" size={22} color={colors.white} />
              <Text style={styles.payText}>Pay Now</Text>
            </LinearGradient>
          </Pressable>

          <Pressable style={styles.addBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="add-circle-outline" size={24} color={t.accent} />
            <Text style={styles.addText}>Add More Fees</Text>
          </Pressable>

          <Text style={styles.secure}>Secure payment</Text>
        </View>
      </View>
    </View>
  );
}

function BreakRow({ label, value }: { label: string; value: number }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  return (
    <View style={styles.breakRow}>
      <Text style={styles.breakLabel}>{label}</Text>
      <Text style={styles.breakValue}>
        {value < 0 ? '-' : ''}
        {formatINR(Math.abs(value), 2)}
      </Text>
    </View>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    height: '88%',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: t.surface,
  },
  handle: {
    alignSelf: 'center',
    width: 56,
    height: 5,
    borderRadius: 3,
    backgroundColor: t.bg('#C9D0DC'),
    marginBottom: 14,
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '700', color: t.fg('#111827') },
  itemsText: { fontSize: 12, color: t.text, marginTop: 2 },
  closeBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: t.bg('#EEF0F3'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCard: {
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: t.bg('#DDE4EF'),
    backgroundColor: t.surface,
    elevation: 2,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  itemTop: { flexDirection: 'row', alignItems: 'flex-start' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: t.fg('#111827') },
  itemMeta: { marginTop: 4, fontSize: 12, color: t.text },
  trash: {
    width: 44,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bg('#F5B5B8'),
    backgroundColor: t.bg('#FDE3E4'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  statRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  stat: { flex: 1, padding: 10, borderRadius: 14, backgroundColor: t.bg('#EAF3FF') },
  statLabel: { fontSize: 12, color: t.text },
  statValue: { marginTop: 2, fontSize: 14, fontWeight: '700', color: t.fg('#111827') },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: t.bg('#E3E9F3'),
  },
  netLabel: { fontSize: 13, color: t.text },
  netValue: { fontSize: 15, fontWeight: '700', color: t.fg('#111827') },
  footer: { paddingTop: 8, paddingBottom: 12, borderTopWidth: 1, borderTopColor: t.bg('#E3E9F3') },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 12 },
  totalLabel: { fontSize: 14, color: t.text },
  totalValue: { fontSize: 22, fontWeight: '700', color: t.fg('#111827') },
  breakup: { marginBottom: 8, padding: 12, borderRadius: 12, backgroundColor: t.bg('#F5F9FF'), gap: 6 },
  breakRow: { flexDirection: 'row', justifyContent: 'space-between' },
  breakLabel: { fontSize: 12, color: t.text },
  breakValue: { fontSize: 12, fontWeight: '600', color: t.fg('#111827') },
  breakupBtn: {
    height: 44,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: t.bg('#E6EEFA'),
    marginBottom: 12,
  },
  breakupText: { fontSize: 13, color: t.text },
  payBtn: {
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  payText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  addBtn: {
    marginTop: 10,
    height: 50,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: t.bg('#7FA9EA'),
    backgroundColor: t.bg('#E6F0FD'),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  addText: { fontSize: 14, fontWeight: '700', color: t.accent },
  secure: { marginTop: 8, textAlign: 'center', fontSize: 12, color: t.text },
});
