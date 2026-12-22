import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from './AppText';

type ToastType = 'error' | 'success' | 'info';
type ToastOptions = { title?: string; message: string; type?: ToastType; duration?: number };

const ToastContext = createContext<(o: ToastOptions) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const PALETTE: Record<ToastType, { accent: string; bg: string; title: string }> = {
  error: { accent: '#E5484D', bg: '#FFF1F1', title: 'Something went wrong' },
  success: { accent: '#16A34A', bg: '#EDFBF2', title: 'Success' },
  info: { accent: '#0A4FD6', bg: '#EEF4FF', title: 'Heads up' },
};

function ToastIcon({ type, color }: { type: ToastType; color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={2} />
      {type === 'success' ? (
        <Path d="M7.5 12.5l3 3 6-6.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      ) : type === 'error' ? (
        <Path d="M12 7v6M12 16.5v.5" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
      ) : (
        <Path d="M12 11v6M12 7.5v.5" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
      )}
    </Svg>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<Required<Omit<ToastOptions, 'title'>> & { title: string } | null>(null);
  const slide = useRef(new Animated.Value(-160)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(slide, {
      toValue: -160,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [slide]);

  const show = useCallback(
    (o: ToastOptions) => {
      const type = o.type ?? 'info';
      const duration = o.duration ?? 4000;
      if (timer.current) clearTimeout(timer.current);
      setToast({ type, message: o.message, title: o.title ?? PALETTE[type].title, duration });
      slide.setValue(-160);
      progress.setValue(1);
      Animated.spring(slide, { toValue: 0, useNativeDriver: true, bounciness: 8 }).start();
      Animated.timing(progress, {
        toValue: 0,
        duration,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
      timer.current = setTimeout(hide, duration);
    },
    [hide, progress, slide],
  );

  // Swipe up to dismiss.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy < -6,
        onPanResponderMove: (_, g) => g.dy < 0 && slide.setValue(g.dy),
        onPanResponderRelease: (_, g) => {
          if (g.dy < -30) hide();
          else Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [hide, slide],
  );

  const p = toast ? PALETTE[toast.type] : PALETTE.info;

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          {...pan.panHandlers}
          pointerEvents="box-none"
          style={[styles.wrap, { top: insets.top + 8, transform: [{ translateY: slide }] }]}>
          <Pressable onPress={hide} style={[styles.card, { backgroundColor: p.bg }]}>
            <View style={[styles.stripe, { backgroundColor: p.accent }]} />
            <View style={[styles.iconWrap, { backgroundColor: p.accent + '22' }]}>
              <ToastIcon type={toast.type} color={p.accent} />
            </View>
            <View style={styles.body}>
              <Text style={[styles.title, { color: p.accent }]}>{toast.title}</Text>
              <Text style={styles.message}>{toast.message}</Text>
            </View>
            <Animated.View
              style={[
                styles.progress,
                {
                  backgroundColor: p.accent,
                  width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                },
              ]}
            />
          </Pressable>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 999, elevation: 999 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: 14,
    paddingRight: 16,
    paddingLeft: 18,
    overflow: 'hidden',
    shadowColor: '#0B1F4D',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  body: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700' },
  message: { fontSize: 13, color: '#3F4B6B', marginTop: 2, lineHeight: 18 },
  progress: { position: 'absolute', left: 0, bottom: 0, height: 3, opacity: 0.6 },
});
