import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ConfirmModal from '../components/ConfirmModal';
import Skeleton from '../components/Skeleton';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { logout as apiLogout } from '../api/auth';
import { getSchool } from '../api/school';
import { CommonActions, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import Svg, { Path } from 'react-native-svg';
import { fetchStaffProfile, fetchStudentProfile, StaffProfile, StudentProfile } from '../api/profile';
import { getUser, UserDetails } from '../api/session';
import { useToast } from '../components/Toast';
import { Theme, useTheme, useThemeToggle } from '../theme/ThemeContext';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-09-10" -> "10 Sep 2026"; anything else is returned as is. */
const formatDate = (v?: string) => {
  const m = v?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : v || '—';
};

const maskPhone = (v?: string) => (v && v.length > 4 ? '••••••' + v.slice(-4) : v || '—');

const SCHOOL = () => getSchool()?.name || 'Esms';

/** Profile picture with an initials fallback (no picture, or it fails to load). */
function Avatar({ uri, name, size }: { uri?: string; name: string; size: number }) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size / 3 }]}>{initials(name) || '?'}</Text>
      )}
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  last,
  multiline,
}: {
  icon: IconName;
  label: string;
  value: string;
  last?: boolean;
  multiline?: boolean;
}) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={t.accent} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue} numberOfLines={multiline ? 3 : 1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function TeacherProfile({
  user,
  staff,
  loading,
}: {
  user: UserDetails | null;
  staff: StaffProfile | null;
  loading: boolean;
}) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const name = staff?.name || String(user?.name || user?.username || 'Teacher');
  const staffId = staff?.staffId || String(user?.employee_code || '');

  // Fall back to the login data while (or if) the profile can't be loaded. Empty fields are skipped.
  const all: { icon: IconName; label: string; value: string; multiline?: boolean }[] = [
    { icon: 'mail-outline', label: 'Email', value: staff?.email || String(user?.email || '') },
    { icon: 'call-outline', label: 'Phone', value: staff?.phone || String(user?.phone || '') },
    { icon: 'person-outline', label: 'Gender', value: staff?.gender || String(user?.gender || '') },
    { icon: 'gift-outline', label: 'Date of Birth', value: staff?.dateOfBirth || '' },
    {
      icon: 'calendar-outline',
      label: 'Joined',
      value: staff?.joined || formatDate(user?.date_of_joining),
    },
    { icon: 'school-outline', label: 'Qualification', value: staff?.qualification || '' },
    { icon: 'briefcase-outline', label: 'Work Experience', value: staff?.experience || '' },
    { icon: 'heart-outline', label: 'Marital Status', value: staff?.maritalStatus || '' },
    { icon: 'people-outline', label: "Father's Name", value: staff?.fatherName || '' },
    { icon: 'woman-outline', label: "Mother's Name", value: staff?.motherName || '' },
    { icon: 'location-outline', label: 'Address', value: staff?.address || '', multiline: true },
  ];
  const rows = all.filter(r => r.value && r.value !== '—');

  return (
    <>
      <LinearGradient
        colors={t.isDark ? ['#16346F', '#0D2250'] : ['#0A4FD6', '#2F7BFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.avatarRing}>
          <Avatar uri={staff?.image || user?.image || undefined} name={name} size={84} />
        </View>
        <Text style={styles.name}>{name}</Text>
        <View style={styles.rolePill}>
          <Text style={styles.roleText}>{staff?.role || String(user?.role_name || 'Teacher')}</Text>
        </View>
        {!!staffId && <Text style={styles.empId}>ID · {staffId}</Text>}
        <Text style={styles.empId}>{String(user?.school_name || SCHOOL())}</Text>
      </LinearGradient>

      <Text style={styles.sectionTitle}>Personal Info</Text>
      {loading ? (
        <View style={[styles.card, { padding: 16, gap: 18 }]}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Skeleton width={36} height={36} radius={10} />
              <View style={{ flex: 1, gap: 6 }}>
                <Skeleton width="30%" height={10} />
                <Skeleton width="65%" height={13} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.card}>
          {rows.map((r, i) => (
            <InfoRow
              key={r.label}
              icon={r.icon}
              label={r.label}
              value={r.value}
              multiline={r.multiline}
              last={i === rows.length - 1}
            />
          ))}
        </View>
      )}
    </>
  );
}

function StudentProfileView({
  user,
  student,
  loading,
}: {
  user: UserDetails | null;
  student: StudentProfile | null;
  loading: boolean;
}) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  // Fall back to what the login returned while (or if) the profile can't be loaded.
  const name = student?.name || String(user?.name || user?.username || 'Student');
  const admissionNo = student?.admissionNo || String(user?.admission_no || '');
  const className = student?.className || String(user?.class || '—');
  const gender = student?.gender || '—';

  if (loading) {
    return (
      <View style={{ alignItems: 'center', paddingTop: 16, gap: 12 }}>
        <Skeleton width={104} height={104} radius={52} />
        <Skeleton width="50%" height={18} />
        <Skeleton width="35%" height={12} />
        <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 8 }}>
          {[0, 1, 2].map(i => (
            <Skeleton key={i} width="31%" height={56} radius={12} />
          ))}
        </View>
        <Skeleton height={200} radius={14} style={{ marginTop: 12 }} />
      </View>
    );
  }
  return (
    <>
      <View style={styles.sHero}>
        <LinearGradient
          colors={t.isDark ? ['#16346F', '#0D2250'] : ['#0A5CE0', '#2F8BFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.sHeroTop}>
          <Svg
            width="100%"
            height={34}
            viewBox="0 0 100 20"
            preserveAspectRatio="none"
            style={styles.sWave}>
            <Path d="M0 20 L0 5 Q50 26 100 5 L100 20 Z" fill={t.surface} />
          </Svg>
        </LinearGradient>
        <View style={styles.sAvatarRing}>
          <Avatar uri={student?.image || user?.image || undefined} name={name} size={104} />
        </View>
        <Text style={styles.sName}>{name}</Text>
        {!!admissionNo && (
          <View style={styles.sAdmission}>
            <Ionicons name="id-card-outline" size={16} color={t.accent} />
            <Text style={styles.sAdmissionText}>Admission No: {admissionNo}</Text>
          </View>
        )}
        <Text style={styles.sSchool}>{String(user?.school_name || SCHOOL())}</Text>
        <View style={styles.sTiles}>
          {[
            { label: 'Class', value: className },
            { label: 'Session', value: student?.session || '—' },
            { label: 'Gender', value: gender },
          ].map(x => (
            <View key={x.label} style={styles.sTile}>
              <Text style={styles.sTileLabel}>{x.label}</Text>
              <Text style={styles.sTileValue} numberOfLines={1}>
                {x.value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={styles.sectionTitle}>Personal Info</Text>
      <View style={styles.card}>
        <InfoRow icon="calendar-outline" label="Date of Birth" value={student?.dateOfBirth || '—'} />
        <InfoRow icon="person-outline" label="Father" value={student?.fatherName || '—'} />
        <InfoRow icon="woman-outline" label="Mother" value={student?.motherName || '—'} />
        <InfoRow icon="call-outline" label="Mobile" value={maskPhone(student?.phone)} />
        <InfoRow
          icon="location-outline"
          label="Address"
          value={student?.address || '—'}
          multiline
          last
        />
      </View>
    </>
  );
}

export default function ProfileScreen() {
  const t = useTheme();
  const toggleTheme = useThemeToggle();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const toast = useToast();
  const user = getUser();
  const isTeacher = user?.user_type === 1;

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Both profiles load from the API; if that fails we fall back to what the login returned.
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      if (isTeacher) setStaff(await fetchStaffProfile(user.id));
      else setStudent(await fetchStudentProfile(user.id));
    } catch (e: any) {
      toast({ type: 'error', title: 'Could not load profile', message: e?.message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const logout = async () => {
    setLoggingOut(true);
    await apiLogout();
    setLoggingOut(false);
    setConfirmOpen(false);
    // Reset the root stack so the back button can't return into the app.
    const root = navigation.getParent() ?? navigation;
    root.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Login' }] }));
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {isTeacher ? (
          <TeacherProfile user={user} staff={staff} loading={loading} />
        ) : (
          <StudentProfileView user={user} student={student} loading={loading} />
        )}

        <Text style={styles.sectionTitle}>Settings</Text>
        <View style={styles.card}>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={styles.rowIcon}>
              <Ionicons
                name={t.isDark ? 'moon-outline' : 'sunny-outline'}
                size={18}
                color={t.accent}
              />
            </View>
            <Text style={[styles.rowValue, styles.flex]}>Dark mode</Text>
            <Switch
              value={t.isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: t.bg('#C9D6F2'), true: t.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
          <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <View style={styles.rowIcon}>
              <Ionicons name="lock-closed-outline" size={18} color={t.accent} />
            </View>
            <Text style={[styles.rowValue, styles.flex]}>Change password</Text>
            <Ionicons name="chevron-forward" size={18} color={t.placeholder} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.logout, pressed && { opacity: 0.85 }]}
          onPress={() => setConfirmOpen(true)}
          accessibilityRole="button">
          <Ionicons name="log-out-outline" size={20} color={t.fg('#D93025')} />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>

        <Text style={styles.version}>{SCHOOL()} · v2.1.2</Text>
      </ScrollView>

      <ConfirmModal
        visible={confirmOpen}
        destructive
        icon="log-out-outline"
        title="Log out?"
        message="You will need to sign in again to access your account."
        confirmText="Log out"
        loading={loggingOut}
        onConfirm={logout}
        onCancel={() => setConfirmOpen(false)}
      />
    </View>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.page },
    flex: { flex: 1 },
    header: { paddingHorizontal: 20, paddingVertical: 16 },
    headerTitle: { fontSize: 15, fontWeight: '700', color: t.title },
    content: { paddingHorizontal: 16, paddingBottom: 28 },
    hero: {
      borderRadius: 20,
      alignItems: 'center',
      paddingTop: 22,
      paddingBottom: 18,
      paddingHorizontal: 16,
      elevation: 4,
      shadowColor: '#0A4FD6',
      shadowOpacity: 0.25,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    },
    avatarRing: {
      padding: 4,
      borderRadius: 50,
      backgroundColor: 'rgba(255,255,255,0.25)',
    },
    avatar: {
      width: 84,
      height: 84,
      borderRadius: 42,
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    avatarText: { fontSize: 28, fontWeight: '800', color: '#0A4FD6' },
    // Student profile card
    sHero: {
      borderRadius: 20,
      overflow: 'hidden',
      alignItems: 'center',
      paddingBottom: 16,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.bg('#DCE7F5'),
      elevation: 4,
      shadowColor: '#0A4FD6',
      shadowOpacity: 0.18,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    },
    sHeroTop: { height: 96, alignSelf: 'stretch' },
    sWave: { position: 'absolute', left: 0, right: 0, bottom: -1 },
    sAvatarRing: {
      marginTop: -56,
      padding: 5,
      borderRadius: 70,
      backgroundColor: t.surface,
      elevation: 4,
    },
    sName: { marginTop: 10, fontSize: 20, fontWeight: '800', color: t.title, textAlign: 'center' },
    sAdmission: {
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: t.inputBg,
    },
    sAdmissionText: { fontSize: 13, fontWeight: '700', color: t.accent },
    sSchool: { marginTop: 8, fontSize: 14, color: t.text },
    sTiles: { flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 14, paddingHorizontal: 12 },
    sTile: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 4,
      borderRadius: 12,
      backgroundColor: t.inputBg,
    },
    sTileLabel: { fontSize: 12, color: t.text },
    sTileValue: { marginTop: 2, fontSize: 15, fontWeight: '800', color: t.title },
    name: { marginTop: 12, fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
    rolePill: {
      marginTop: 6,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.2)',
    },
    roleText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
    empId: { marginTop: 8, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
    statsRow: {
      flexDirection: 'row',
      alignSelf: 'stretch',
      marginTop: 18,
      paddingVertical: 12,
      borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.14)',
    },
    stat: { flex: 1, alignItems: 'center' },
    statDivider: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.25)' },
    statValue: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
    statLabel: { marginTop: 2, fontSize: 11, color: 'rgba(255,255,255,0.8)' },
    sectionTitle: {
      marginTop: 20,
      marginBottom: 10,
      fontSize: 14,
      fontWeight: '700',
      color: t.title,
    },
    card: {
      borderRadius: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.bg('#DCE7F5'),
      paddingHorizontal: 14,
      elevation: 3,
      shadowColor: '#2F6BD6',
      shadowOpacity: 0.12,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: t.bg('#E3ECFA') },
    rowIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.inputBg,
    },
    rowText: { flex: 1 },
    rowLabel: { fontSize: 11, color: t.placeholder },
    rowValue: { marginTop: 1, fontSize: 13, fontWeight: '600', color: t.title },
    logout: {
      marginTop: 22,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: t.bg('#F5C6C2'),
      backgroundColor: t.bg('#FDECEA'),
    },
    logoutText: { fontSize: 14, fontWeight: '700', color: t.fg('#D93025') },
    version: { marginTop: 16, textAlign: 'center', fontSize: 11, color: t.placeholder },
  });
