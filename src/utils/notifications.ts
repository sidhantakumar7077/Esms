import { PermissionsAndroid, Platform } from 'react-native';
import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  requestPermission,
} from '@react-native-firebase/messaging';
import { createNavigationContainerRef } from '@react-navigation/native';
import { getUser } from '../api/session';

export const navigationRef = createNavigationContainerRef<any>();

let pendingOpen = false;

/** Ask for notification permission (Android 13+ needs a runtime prompt, iOS always does). */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        return r === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    }
    const status = await requestPermission(getMessaging());
    return (
      status === AuthorizationStatus.AUTHORIZED ||
      status === AuthorizationStatus.PROVISIONAL
    );
  } catch {
    return false;
  }
}

/** The device's FCM token, or '' if it cannot be obtained (login must still work). */
export async function getFcmToken(): Promise<string> {
  try {
    await requestNotificationPermission();
    return (await getToken(getMessaging())) || '';
  } catch {
    return '';
  }
}

/** Called after a notification is tapped; opens the Notifications screen once the user is in the app. */
export function openNotificationsFromTap() {
  pendingOpen = true;
  flushPendingOpen();
}

/** Navigates to the Notifications screen if a tap is waiting and the app is ready. Returns true if it did. */
export function flushPendingOpen(): boolean {
  if (!pendingOpen || !getUser() || !navigationRef.isReady()) return false;
  const route = navigationRef.getCurrentRoute()?.name;
  if (route === 'Splash' || route === 'Login' || !route) return false;
  pendingOpen = false;
  navigationRef.navigate('Main', { screen: 'Home', params: { screen: 'Notifications' } });
  return true;
}

export function setupNotificationOpenHandlers() {
  const unsub = onNotificationOpenedApp(getMessaging(), () => openNotificationsFromTap());
  getInitialNotification(getMessaging())
    .then(m => {
      if (m) openNotificationsFromTap();
    })
    .catch(() => {});
  return unsub;
}

export function onForegroundMessage(cb: (title: string, body: string) => void) {
  return onMessage(getMessaging(), async m => {
    cb(m.notification?.title || 'Notification', m.notification?.body || (m.data?.message as string) || '');
  });
}
