import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_KEY } from './config';

const KEY = 'esms.school';
const SCHOOL_LIST_URL = 'https://www.scriptlab.in/API/erp-school-list.php';

export type School = {
  code: string;
  name: string;
  logo?: string;
  /** e.g. https://school.example.com */
  host: string;
  /** e.g. https://school.example.com/api/apicontroller (no trailing slash) */
  apiBase: string;
};

let current: School | null = null;

export const getSchool = () => current;

export async function loadSchool(): Promise<School | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw ? JSON.parse(raw) : null;
  } catch {
    current = null;
  }
  return current;
}

export async function clearSchool() {
  current = null;
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {}
}

export class SchoolError extends Error {}

async function readJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/**
 * 1. Look the code up on the ScriptLab school list to get the school's server URL.
 * 2. Ask that server for its settings (school name and logo).
 * The school is only saved once both succeed.
 */
export async function verifySchoolCode(rawCode: string): Promise<School> {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw new SchoolError('School code is required.');

  const form = new FormData();
  form.append('school_code', code);

  let json: any;
  try {
    const res = await fetch(SCHOOL_LIST_URL, { method: 'POST', body: form });
    json = await readJson(res);
    if (!res.ok && !json) throw new Error(`HTTP ${res.status}`);
  } catch {
    throw new SchoolError('Network error. Please check your connection.');
  }

  const ok = json?.success === true || json?.status === true;
  const url = String(json?.data?.school_url ?? '').trim();
  if (!ok || !url) throw new SchoolError(json?.message || 'Invalid school code.');

  const host = url.replace(/\/+$/, '');
  const apiBase = `${host}/api/apicontroller`;

  let settings: any;
  try {
    const res = await fetch(`${apiBase}/get-settings`, {
      headers: { 'X-API-KEY': API_KEY, Accept: 'application/json' },
    });
    settings = await readJson(res);
  } catch {
    throw new SchoolError('Unable to reach the school server. Please try again.');
  }
  if (!(settings?.statusCode === 200 && settings?.status)) {
    throw new SchoolError(settings?.message || 'Failed to load school settings.');
  }

  const school: School = {
    code,
    name: String(settings.school_name || json?.data?.school_name || '').trim() || 'Your School',
    logo: settings.app_logo ? String(settings.app_logo).trim() : undefined,
    host,
    apiBase,
  };
  await AsyncStorage.setItem(KEY, JSON.stringify(school));
  current = school;
  return school;
}
