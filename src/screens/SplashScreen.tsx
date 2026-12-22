import React, { useEffect, useRef } from 'react';
import { loadSession } from '../api/session';
import { loadSchool } from '../api/school';
import {
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../components/AppText';
import LinearGradient from 'react-native-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const SPLASH_DURATION = 2800;

function LoadingDots() {
  const anims = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = anims.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 180),
          Animated.timing(v, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0,
            duration: 350,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay((2 - i) * 180),
        ]),
      ),
    );
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, [anims]);

  return (
    <View style={styles.dots}>
      {anims.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
              transform: [
                { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

export default function SplashScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const logoSize = width * 0.42;

  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 700,
      useNativeDriver: true,
    }).start();
    const t = setTimeout(async () => {
      const school = await loadSchool();
      if (!school) {
        navigation.replace('SchoolCode');
        return;
      }
      const user = await loadSession();
      navigation.replace(user ? 'Main' : 'Login');
    }, SPLASH_DURATION);
    return () => clearTimeout(t);
  }, [fade, navigation]);

  return (
    <LinearGradient
      colors={[colors.navyMid, colors.navy, colors.navyDark]}
      style={styles.container}>
      <StatusBar barStyle="light-content" />

      <Animated.View style={[styles.content, { opacity: fade, top: height * 0.3 }]}>
        <View style={[styles.logoCircle, { width: logoSize, height: logoSize, borderRadius: logoSize / 2 }]}>
          <Image
            source={require('../assets/images/esms_logo.png')}
            style={{ width: logoSize * 0.86, height: logoSize * 0.86 }}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>ESMS</Text>
        <Text style={styles.subtitle}>School Management System</Text>
      </Animated.View>

      <View style={styles.footer}>
        <LoadingDots />
        <Text style={styles.loading}>Loading...</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  logoCircle: { backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', elevation: 8 },
  content: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  title: {
    marginTop: 14,
    color: colors.white,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    letterSpacing: 0.6,
  },
  footer: { position: 'absolute', bottom: 56, left: 0, right: 0, alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  loading: { marginTop: 14, color: colors.white, fontSize: 12 },
});
