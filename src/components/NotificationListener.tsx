import { useEffect } from 'react';
import { useToast } from './Toast';
import { onForegroundMessage, setupNotificationOpenHandlers } from '../utils/notifications';

/** Shows a toast for pushes received while the app is open, and handles taps on pushes. */
export default function NotificationListener() {
  const toast = useToast();
  useEffect(() => {
    const unsubForeground = onForegroundMessage((title, body) =>
      toast({ type: 'info', title, message: body }),
    );
    const unsubOpen = setupNotificationOpenHandlers();
    return () => {
      unsubForeground();
      unsubOpen();
    };
  }, [toast]);
  return null;
}
