import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserDetails = {
  id: string;
  user_type: number;
  session_id?: string;
  student_id?: string;
  username: string;
  student_session_id?: string;
  type: string; // "student" | staff role
  name: string;
  admission_no?: string;
  image?: string;
  location?: string | null;
  class_id?: string;
  section_id?: string;
  class?: string;
  section?: string;
  [key: string]: any;
};

const KEY = 'esms.user';
let current: UserDetails | null = null;

export async function loadSession(): Promise<UserDetails | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw ? JSON.parse(raw) : null;
  } catch {
    current = null;
  }
  return current;
}

export async function saveSession(user: UserDetails) {
  current = user;
  await AsyncStorage.setItem(KEY, JSON.stringify(user));
}

export async function clearSession() {
  current = null;
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {}
}

export const getUser = () => current;
