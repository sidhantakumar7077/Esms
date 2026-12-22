import { apiPost, ApiResponse } from './client';

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  time: string;
  unread: boolean;
};

type RawNotification = Record<string, any>;

type NotificationResponse = ApiResponse & {
  all_notifications?: RawNotification[];
  unread_notifications_list?: RawNotification[];
  all_notifications_count?: number | string;
  unread_notifications_count?: number | string;
};

export type NotificationPage = {
  all: AppNotification[];
  unread: AppNotification[];
  allCount: number;
  unreadCount: number;
};

const rawId = (n: RawNotification): string | null => {
  const id = n.notification_id ?? n.id ?? n.notice_id ?? n.app_notification_id ?? n.uid;
  return id === null || id === undefined || String(id).trim() === '' ? null : String(id).trim();
};

export function formatNotificationTime(value?: string): string {
  if (!value) return '';
  const lower = String(value).toLowerCase();
  if (lower.includes('ago') || lower.includes('today') || lower.includes('yesterday')) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days === 1) return 'Yesterday';
  return date.toLocaleDateString();
}

function normalize(n: RawNotification, index: number, unreadIds: string[], forceUnread: boolean): AppNotification {
  const id = rawId(n) ?? `${n.title || n.notification_title || 'notification'}-${index}`;
  const unreadByStatus =
    n.is_read === 0 || n.is_read === '0' || n.read_status === 0 || n.read_status === '0' ||
    n.status === 'unread' || n.status === 'Unread';
  return {
    id,
    title: n.title || n.notification_title || n.heading || n.subject || n.name || 'Notification',
    message:
      n.message || n.notification_message || n.notification || n.description || n.body ||
      n.content || n.details || 'New notification received.',
    time: formatNotificationTime(
      n.time_ago || n.time || n.created_at || n.notification_date || n.date || n.updated_at,
    ),
    unread: forceUnread || unreadIds.includes(id) || unreadByStatus,
  };
}

/**
 * `notificationId` "0" only fetches the list; a comma separated list of ids
 * (e.g. "9146,9089") marks those notifications as seen.
 */
export async function fetchNotifications(p: {
  userId: string;
  page: number;
  notificationId?: string;
}): Promise<NotificationPage> {
  const res = await apiPost<NotificationResponse>('app-notification', {
    user_id: p.userId,
    page: p.page,
    notification_id: p.notificationId || '0',
  });
  const all = Array.isArray(res.all_notifications) ? res.all_notifications : [];
  const unread = Array.isArray(res.unread_notifications_list) ? res.unread_notifications_list : [];
  const unreadIds = unread.map(rawId).filter((x): x is string => !!x);
  const allRows = all.map((n, i) => normalize(n, i, unreadIds, false));
  const unreadRows = unread.map((n, i) => normalize(n, i, unreadIds, true));
  return {
    all: allRows,
    unread: unreadRows,
    allCount: Number(res.all_notifications_count || allRows.length || 0),
    unreadCount: Number(res.unread_notifications_count || unreadRows.length || 0),
  };
}

/** Marks the given notification ids as seen. Returns the refreshed counts. */
export async function markNotificationsSeen(userId: string, page: number, ids: string[]) {
  return fetchNotifications({ userId, page, notificationId: ids.join(',') });
}
