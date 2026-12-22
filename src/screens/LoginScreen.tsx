import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { getSavedLogins, removeSavedLogin, saveLogin, SavedLogin } from '../api/savedLogins';
import { ActivityIndicator } from 'react-native';
import { useToast } from '../components/Toast';
import { login } from '../api/auth';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text, TextInput } from '../components/AppText';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';
import { getFcmToken } from '../utils/notifications';
import { getSchool } from '../api/school';
import {
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  UserIcon,
} from '../components/Icons';

const HEADER_RATIO = 0.43; // header height relative to screen height

export default function LoginScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Login'>) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const { width, height } = useWindowDimensions();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const [teacher, setTeacher] = useState(false);

  const headerHeight = height * HEADER_RATIO;
  const logoSize = Math.min(width * 0.24, 110);
  const school = getSchool();
  const waveHeight = 48;

  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const [saved, setSaved] = useState<SavedLogin[]>([]);
  const [userFocused, setUserFocused] = useState(false);

  // Load saved accounts; they are offered as suggestions when the User ID field is focused.
  useEffect(() => {
    getSavedLogins().then(setSaved);
  }, []);

  const suggestions = saved.filter(
    l =>
      l.username.toLowerCase().includes(userId.trim().toLowerCase()) &&
      l.username !== userId.trim(),
  );

  const pickSaved = (l: SavedLogin) => {
    setUserId(l.username);
    setPassword(l.password);
    setTeacher(!!l.teacher);
    setUserFocused(false);
  };

  const forgetSaved = async (username: string) => {
    await removeSavedLogin(username);
    setSaved(list => list.filter(l => l.username !== username));
  };

  const onLogin = async () => {
    if (loading) return;
    if (!userId.trim() || !password) {
      toast({ type: 'info', title: 'Missing details', message: 'Please enter your user ID and password.' });
      return;
    }
    setLoading(true);
    try {
      // Student accounts use /login. "Teacher login" uses /staff_login.
      await login(userId.trim(), password, { staff: teacher, fcmToken: await getFcmToken() });
      // Remember the account so it is suggested on the next login.
      await saveLogin({ username: userId.trim(), password, teacher });
      navigation.replace('Main');
    } catch (e: any) {
      toast({ type: 'error', title: 'Login failed', message: e?.message || 'Something went wrong.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[t.bg('#F4F9FF'), t.bg('#DCEBFF')]} style={styles.flex}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.flex}
        // Edge-to-edge is on, so Android no longer resizes the window for the keyboard.
        behavior="padding">
        <ScrollView
          ref={scrollRef}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}>
          {/* Header */}
          <View style={{ height: headerHeight, backgroundColor: colors.navy }}>
            <LinearGradient
              colors={[colors.navyMid, colors.navy, colors.navyDark]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.brand}>
              <View style={[styles.logoCircle, { width: logoSize, height: logoSize, borderRadius: logoSize / 2 }]}>
                <Image
                  source={school?.logo ? { uri: school.logo } : require('../assets/images/esms_logo.png')}
                  style={{ width: logoSize * 0.8, height: logoSize * 0.8 }}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.brandRow}>
                <View style={styles.brandLine} />
                <Text style={styles.brandText}>{(school?.name || 'ESMS').toUpperCase()}</Text>
                <View style={styles.brandLine} />
              </View>
            </View>
            {/* Wave that blends the header into the page */}
            <Svg
              width={width}
              height={waveHeight}
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
              style={styles.wave}>
              <Path d="M0 20 L0 9 Q22 -2 50 7 T100 4 L100 20 Z" fill={t.bg('#E8F2FF')} />
            </Svg>
          </View>

          {/* Login card */}
          <View style={styles.card}>
            <View style={styles.eyebrowRow}>
              <Text style={styles.eyebrow}>SCHOOL PORTAL</Text>
              <View style={styles.eyebrowLine} />
            </View>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.sub}>Let's make learning happen.</Text>

            <Text style={styles.label}>User ID</Text>
            <View style={styles.inputWrap}>
              <UserIcon />
              <View style={styles.divider} />
              <TextInput
                style={styles.input}
                value={userId}
                onChangeText={setUserId}
                placeholder="Enter your user ID"
                placeholderTextColor={t.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onFocus={() => setUserFocused(true)}
                onBlur={() => setTimeout(() => setUserFocused(false), 150)}
              />
            </View>
            {userFocused && suggestions.length > 0 && (
              <View style={styles.suggestBox}>
                <Text style={styles.suggestHeader}>Saved accounts</Text>
                {suggestions.map(l => (
                  <View key={l.username} style={styles.suggestRow}>
                    <Pressable style={styles.suggestMain} onPress={() => pickSaved(l)}>
                      <Ionicons name="person-circle-outline" size={22} color={t.accent} />
                      <Text style={styles.suggestText} numberOfLines={1}>
                        {l.username}
                      </Text>
                    </Pressable>
                    <Pressable hitSlop={10} onPress={() => forgetSaved(l.username)}>
                      <Ionicons name="close" size={18} color={t.placeholder} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <Text style={[styles.label, { marginTop: 16 }]}>Password</Text>
            <View style={styles.inputWrap}>
              <LockIcon />
              <View style={styles.divider} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={t.placeholder}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={onLogin}
                onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250)}
              />
              <Pressable
                hitSlop={10}
                onPress={() => setShowPassword(s => !s)}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </Pressable>
            </View>

            <View style={styles.optionsRow}>
              <Pressable style={styles.remember} onPress={() => setTeacher(r => !r)}>
                <View style={[styles.checkbox, teacher && styles.checkboxOn]}>
                  {teacher && <CheckIcon size={14} />}
                </View>
                <Text style={styles.rememberText}>Teacher login</Text>
              </Pressable>
              <Pressable hitSlop={8}>
                <Text style={styles.forgot}>Forgot password?</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={onLogin}
              style={({ pressed }) => [styles.loginShadow, pressed && { opacity: 0.9 }]}>
              <LinearGradient
                colors={[colors.primaryDark, colors.primary, colors.primaryLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.loginBtn}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginText}>Login</Text>}
                <View style={styles.loginArrow}>
                  <ArrowRightIcon size={20} />
                </View>
              </LinearGradient>
            </Pressable>
          </View>

          <Pressable hitSlop={8} onPress={() => navigation.replace('SchoolCode')}>
            <Text style={styles.changeSchool}>Not your school? <Text style={styles.changeSchoolLink}>Change school code</Text></Text>
          </Pressable>
          <Text style={styles.help}>Need help? Contact your school</Text>

          {/* Decorative background */}
          <Svg width={width} height={90} viewBox="0 0 100 30" preserveAspectRatio="none">
            <Circle cx="6" cy="8" r="1.6" fill="#9CC4FF" />
            <Circle cx="86" cy="12" r="1.4" fill="#4D9BFF" />
            <Path
              d="M0 26 Q25 14 50 22 T100 16"
              stroke="#8DBBFF"
              strokeWidth="0.4"
              fill="none"
            />
            <Circle cx="108" cy="30" r="22" fill="#BBD8FF" opacity={0.5} />
          </Svg>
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
  brandRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 12, paddingHorizontal: 24 },
  logoCircle: { backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', elevation: 8 },
  changeSchool: { marginTop: 14, textAlign: 'center', fontSize: 12, color: t.text },
  changeSchoolLink: { color: t.accent, fontWeight: '700' },
  brandLine: { width: 44, height: 1, backgroundColor: 'rgba(255,255,255,0.45)' },
  brandText: {
    flexShrink: 1,
    color: colors.white,
    fontSize: 12,
    letterSpacing: 4,
    lineHeight: 20,
    textAlign: 'center',
  },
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
  },
  divider: { width: 1, height: 22, marginHorizontal: 12, backgroundColor: t.bg(colors.border) },
  input: { flex: 1, fontSize: 12, color: t.title, paddingVertical: 0 },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 22,
  },
  suggestBox: {
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.bg('#C9D6F2'),
    paddingVertical: 6,
    elevation: 3,
  },
  suggestHeader: { fontSize: 11, color: t.placeholder, paddingHorizontal: 14, paddingVertical: 4 },
  suggestRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8 },
  suggestMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  suggestText: { fontSize: 14, color: t.title, flex: 1 },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primary },
  rememberText: { fontSize: 12, color: t.text },
  forgot: { fontSize: 12, fontWeight: '600', color: t.accent },
  loginShadow: {
    borderRadius: 30,
    elevation: 8,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  loginBtn: {
    height: 56,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  loginArrow: {
    position: 'absolute',
    right: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  help: { marginTop: 22, textAlign: 'center', fontSize: 12, color: t.text },
});
