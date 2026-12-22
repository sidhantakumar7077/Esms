import React, { useMemo } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Text } from './AppText';
import { Theme, useTheme } from '../theme/ThemeContext';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  icon?: IconName;
  /** Red styling for destructive actions. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  icon = 'help-circle-outline',
  destructive,
  loading,
  onConfirm,
  onCancel,
}: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const accent = destructive ? '#E5484D' : t.accent;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onCancel}>
      <Pressable style={styles.backdrop} onPress={loading ? undefined : onCancel}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={[styles.iconWrap, { backgroundColor: accent + '1F' }]}>
            <Ionicons name={icon} size={30} color={accent} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.row}>
            <Pressable
              disabled={loading}
              style={({ pressed }) => [styles.btn, styles.cancel, pressed && { opacity: 0.8 }]}
              onPress={onCancel}>
              <Text style={styles.cancelText}>{cancelText}</Text>
            </Pressable>
            <Pressable
              disabled={loading}
              style={({ pressed }) => [
                styles.btn,
                { backgroundColor: accent },
                pressed && { opacity: 0.85 },
              ]}
              onPress={onConfirm}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmText}>{confirmText}</Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(2,11,61,0.55)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 28,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: t.surface,
      borderRadius: 22,
      paddingHorizontal: 22,
      paddingTop: 26,
      paddingBottom: 20,
      alignItems: 'center',
      elevation: 12,
    },
    iconWrap: {
      width: 64,
      height: 64,
      borderRadius: 32,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: { fontSize: 18, fontWeight: '700', color: t.title, textAlign: 'center' },
    message: {
      fontSize: 13.5,
      color: t.text,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 8,
    },
    row: { flexDirection: 'row', gap: 12, marginTop: 22 },
    btn: {
      flex: 1,
      height: 46,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancel: { backgroundColor: t.bg('#EBF0FA') },
    cancelText: { fontSize: 14, fontWeight: '700', color: t.title },
    confirmText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  });
