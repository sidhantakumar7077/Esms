import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text, TextInput } from '../components/AppText';
import { useToast } from '../components/Toast';
import { ArrowRightIcon } from '../components/Icons';
import { getSchool, verifySchoolCode } from '../api/school';
import { RootStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

const HEADER_RATIO = 0.42;

export default function SchoolCodeScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'SchoolCode'>) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const toast = useToast();
  const { width, height } = useWindowDimensions();
  const [code, setCode] = useState(getSchool()?.code ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const headerHeight = height * HEADER_RATIO;
  const logoSize = Math.min(width * 0.36, 150);
  const waveHeight = 48;

  // Gentle float on the logo.
  const float = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: -8, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float]);

  const onVerify = async () => {
    if (loading) return;
    if (!code.trim()) {
      setError('School code is required.');
      toast({ type: 'info', title: 'Missing code', message: 'Please enter your school code.' });
      return;
    }
    setLoading(true);
    setError('');
    try {
      const previous = getSchool();
      const school = await verifySchoolCode(code);
      // A different school means the saved logins no longer apply.
      if (previous && previous.code !== school.code) {
        await AsyncStorage.removeItem('esms.savedLogins');
      }
      toast({ type: 'success', title: 'School verified', message: school.name });
      navigation.replace('Login');
    } catch (e: any) {
      const msg = e?.message || 'Something went wrong. Please try again.';
      setError(msg);
      toast({ type: 'error', title: 'Could not verify school', message: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[t.bg('#F4F9FF'), t.bg('#DCEBFF')]} style={styles.flex}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}>
          <View style={{ height: headerHeight }}>
            <LinearGradient
              colors={[colors.navyMid, colors.navy, colors.navyDark]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.brand}>
              <Animated.View style={[styles.logoCircle, { width: logoSize, height: logoSize, borderRadius: logoSize / 2, transform: [{ translateY: float }] }]}>
                <Image
                  source={require('../assets/images/esms_logo.png')}
                  style={{ width: logoSize * 0.86, height: logoSize * 0.86 }}
                  resizeMode="contain"
                />
              </Animated.View>
              <Text style={styles.brandText}>WELCOME</Text>
              <Text style={styles.brandSub}>Enter your school code to continue</Text>
            </View>
            <Svg
              width={width}
              height={waveHeight}
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
              style={styles.wave}>
              <Path d="M0 20 L0 9 Q22 -2 50 7 T100 4 L100 20 Z" fill={t.bg('#E8F2FF')} />
            </Svg>
          </View>

          <View style={styles.card}>
            <View style={styles.eyebrowRow}>
              <Text style={styles.eyebrow}>SCHOOL CODE</Text>
              <View style={styles.eyebrowLine} />
            </View>
            <Text style={styles.heading}>Find your school</Text>
            <Text style={styles.sub}>Your school code connects the app to your school.</Text>

            <Text style={styles.label}>School Code</Text>
            <View style={[styles.inputWrap, !!error && styles.inputError]}>
              <Ionicons name="business-outline" size={22} color={t.accent} />
              <View style={styles.divider} />
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={v => {
                  setError('');
                  setCode(v.toUpperCase());
                }}
                placeholder="e.g. ABC123"
                placeholderTextColor={t.placeholder}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={32}
                returnKeyType="done"
                editable={!loading}
                onSubmitEditing={onVerify}
              />
            </View>
            {!!error && <Text style={styles.errorText}>{error}</Text>}

            <Pressable
              onPress={onVerify}
              disabled={loading || !code.trim()}
              style={({ pressed }) => [
                styles.btnShadow,
                (!code.trim() || loading) && { opacity: 0.55 },
                pressed && { opacity: 0.9 },
              ]}>
              <LinearGradient
                colors={[colors.primaryDark, colors.primary, colors.primaryLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.btn}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Continue</Text>}
                <View style={styles.btnArrow}>
                  <ArrowRightIcon size={20} />
                </View>
              </LinearGradient>
            </Pressable>
          </View>

          <Text style={styles.help}>Don't know it? Ask your school administrator.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    scroll: { flexGrow: 1 },
    brand: { position: 'absolute', left: 0, right: 0, bottom: 52, alignItems: 'center' },
    logoCircle: { backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', elevation: 8 },
    brandText: { marginTop: 14, color: colors.white, fontSize: 14, letterSpacing: 5, fontWeight: '700' },
    brandSub: { marginTop: 6, color: 'rgba(255,255,255,0.85)', fontSize: 12 },
    wave: { position: 'absolute', left: 0, bottom: -1 },
    card: {
      marginHorizontal: 18,
      marginTop: -18,
      paddingHorizontal: 20,
      paddingTop: 22,
      paddingBottom: 24,
      borderRadius: 30,
      backgroundColor: t.bg('rgba(255,255,255,0.96)'),
      elevation: 10,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.2,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
    eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    eyebrow: { color: t.accent, fontSize: 11, fontWeight: '700', letterSpacing: 3 },
    eyebrowLine: { width: 28, height: 1.5, backgroundColor: colors.primaryLight },
    heading: { marginTop: 6, fontSize: 24, fontWeight: '700', color: t.title },
    sub: { marginTop: 2, marginBottom: 20, fontSize: 12, color: t.text },
    label: { fontSize: 12, fontWeight: '600', color: t.title, marginBottom: 8 },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 52,
      paddingHorizontal: 14,
      borderRadius: 14,
      backgroundColor: t.inputBg,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    inputError: { borderColor: '#E5484D' },
    divider: { width: 1, height: 22, marginHorizontal: 12, backgroundColor: t.bg(colors.border) },
    input: { flex: 1, fontSize: 13, color: t.title, paddingVertical: 0, letterSpacing: 1 },
    errorText: { marginTop: 8, fontSize: 12, color: '#E5484D' },
    btnShadow: {
      marginTop: 24,
      borderRadius: 30,
      elevation: 8,
      shadowColor: colors.primary,
      shadowOpacity: 0.35,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
    },
    btn: { height: 56, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
    btnText: { color: colors.white, fontSize: 14, fontWeight: '600' },
    btnArrow: { position: 'absolute', right: 14 },
    help: { marginTop: 16, textAlign: 'center', fontSize: 12, color: t.text },
  });
