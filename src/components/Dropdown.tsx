import React, { useState, useMemo } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './AppText';
import { colors } from '../theme/colors';
import { Theme, useTheme } from '../theme/ThemeContext';
import { ChevronDownIcon } from './Icons';

type Props = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  title?: string;
  /** Optional leading icon + label, rendered as "[icon] Label | value". */
  leading?: React.ReactNode;
  label?: string;
};

export default function Dropdown({ value, options, onChange, title, leading, label }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable style={styles.field} onPress={() => setOpen(true)}>
        {leading}
        {label ? (
          <>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.labelDivider} />
          </>
        ) : null}
        <Text style={[styles.value, label ? styles.valueBold : null]} numberOfLines={1}>
          {value}
        </Text>
        <ChevronDownIcon color={label ? t.accent : undefined} />
      </Pressable>
      <Modal
        transparent
        animationType="fade"
        visible={open}
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
            <FlatList
              data={options}
              keyExtractor={o => o}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.option, item === value && styles.optionActive]}
                  onPress={() => {
                    onChange(item);
                    setOpen(false);
                  }}>
                  <Text
                    style={[styles.optionText, item === value && styles.optionTextActive]}>
                    {item}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  field: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: t.bg('#B8C7DD'),
    backgroundColor: t.surface,
  },
  value: { fontSize: 13, color: t.title, flex: 1 },
  valueBold: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, color: t.text, marginLeft: 12 },
  labelDivider: { width: 1, height: 24, marginHorizontal: 14, backgroundColor: t.bg('#C9D3E3') },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,11,61,0.45)',
    justifyContent: 'center',
    padding: 32,
  },
  sheet: {
    maxHeight: '60%',
    backgroundColor: t.surface,
    borderRadius: 18,
    paddingVertical: 10,
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: t.title,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  option: { paddingVertical: 14, paddingHorizontal: 20 },
  optionActive: { backgroundColor: t.bg('#EAF3FF') },
  optionText: { fontSize: 13, color: t.title },
  optionTextActive: { fontWeight: '700', color: t.fg('#0A5CE0') },
});
