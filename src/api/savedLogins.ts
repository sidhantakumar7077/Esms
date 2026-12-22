import AsyncStorage from '@react-native-async-storage/async-storage';

export type SavedLogin = { username: string; password: string; teacher?: boolean };

const KEY = 'esms.savedLogins';
const MAX = 5;

export async function getSavedLogins(): Promise<SavedLogin[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Most recently used first; one entry per username. */
export async function saveLogin(login: SavedLogin) {
  const rest = (await getSavedLogins()).filter(l => l.username !== login.username);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify([login, ...rest].slice(0, MAX)));
  } catch {}
}

export async function removeSavedLogin(username: string) {
  const rest = (await getSavedLogins()).filter(l => l.username !== username);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(rest));
  } catch {}
}
