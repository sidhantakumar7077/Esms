import { apiPost, ApiResponse } from './client';
import { clearSession, saveSession, UserDetails } from './session';

type LoginResponse = ApiResponse & { user_details: UserDetails };

/** Students use `login`; staff use `staff_login`. Both take the same fields. */
export async function login(
  username: string,
  password: string,
  opts: { staff?: boolean; fcmToken?: string } = {},
): Promise<UserDetails> {
  const res = await apiPost<LoginResponse>(opts.staff ? 'staff_login' : 'login', {
    username,
    password,
    fcm_token: opts.fcmToken ?? '',
  });
  await saveSession(res.user_details);
  return res.user_details;
}

export async function logout() {
  try {
    await apiPost('logout');
  } catch {
    // Server-side logout is best effort; always clear the local session.
  }
  await clearSession();
}
