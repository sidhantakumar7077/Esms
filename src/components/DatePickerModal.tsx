import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Text } from './AppText';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

const BLUE = '#0A5CE0';
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

type Props = {
  visible: boolean;
  value: Date | null;
  onClose: () => void;
  onSelect: (date: Date) => void;
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export default function DatePickerModal({ visible, value, onClose, onSelect }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const initial = value ?? new Date();
  const [month, setMonth] = useState(initial.getMonth());
  const [year, setYear] = useState(initial.getFullYear());
  const today = new Date();

  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setMonth(d.getMonth());
    setYear(d.getFullYear());
  };

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.monthRow}>
            <Pressable hitSlop={10} onPress={() => shift(-1)}>
              <Ionicons name="chevron-back" size={22} color={t.title} />
            </Pressable>
            <Text style={styles.monthText}>
              {MONTHS[month]} {year}
            </Text>
            <Pressable hitSlop={10} onPress={() => shift(1)}>
              <Ionicons name="chevron-forward" size={22} color={t.title} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map(w => (
              <Text key={w} style={styles.weekday}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((day, i) => {
              if (day === null) return <View key={i} style={styles.cell} />;
              const date = new Date(year, month, day);
              const selected = !!value && sameDay(date, value);
              const isToday = sameDay(date, today);
              return (
                <Pressable
                  key={i}
                  style={styles.cell}
                  onPress={() => {
                    onSelect(date);
                    onClose();
                  }}>
                  <View
                    style={[
                      styles.dayBubble,
                      isToday && !selected && styles.todayBubble,
                      selected && { backgroundColor: BLUE },
                    ]}>
                    <Text style={[styles.dayText, selected && { color: colors.white }]}>
                      {day}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    sheet: { width: '100%', borderRadius: 18, padding: 16, backgroundColor: t.surface },
    monthRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    monthText: { fontSize: 15, fontWeight: '700', color: t.title },
    weekRow: { flexDirection: 'row' },
    weekday: {
      width: `${100 / 7}%`,
      textAlign: 'center',
      fontSize: 12,
      fontWeight: '600',
      color: t.text,
      paddingVertical: 6,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: `${100 / 7}%`, height: 42, alignItems: 'center', justifyContent: 'center' },
    dayBubble: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    todayBubble: { borderWidth: 1, borderColor: BLUE },
    dayText: { fontSize: 13, color: t.title },
    cancel: { alignSelf: 'flex-end', marginTop: 8, paddingVertical: 6, paddingHorizontal: 8 },
    cancelText: { fontSize: 13, fontWeight: '700', color: BLUE },
  });
