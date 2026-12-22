import { apiPost, ApiResponse } from './client';
import type { Notice } from '../data/mockData';

type ApiNotice = {
  id: string;
  title: string;
  notice_icon: string;
  date: string; // "23 Nov 2026"
  description: string; // HTML, usually just an <img>
  document: string;
  to: string;
  from: string;
  new_icon: string;
};

type NoticeResponse = ApiResponse & { data: ApiNotice[] };

const encode = (url: string) => {
  try {
    return encodeURI(decodeURI(url.trim()));
  } catch {
    return url.trim();
  }
};

/** Pull image URLs and readable text out of the description HTML. */
function parseDescription(html: string) {
  const images: string[] = [];
  (html ?? '').replace(/<img[^>]+src=\\?["']([^"'\\]+)/gi, (_m, src: string) => {
    images.push(encode(src));
    return '';
  });
  const text = (html ?? '')
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { images, text };
}

const fileName = (url: string) => {
  let last = url.split('/').pop() ?? 'Attachment';
  try {
    last = decodeURIComponent(last);
  } catch {}
  // The server prefixes uploaded files with "<ids>!".
  return last.replace(/^[^!]*!/, '') || last;
};

function toNotice(n: ApiNotice): Notice {
  const { images, text } = parseDescription(n.description);
  const doc = n.document?.trim() ? encode(n.document) : undefined;
  return {
    id: n.id,
    title: n.title.trim(),
    body: text,
    images,
    date: n.date,
    to: n.to?.trim(),
    from: n.from?.trim(),
    iconUrl: n.notice_icon?.trim() || undefined,
    newIconUrl: n.new_icon?.trim() || undefined,
    attachment: doc ? { name: fileName(doc), url: doc } : undefined,
  };
}

/** `date` is optional and must be Y-m-d. Returns an empty array past the last page. */
export async function fetchNotices(p: {
  userId: string;
  page: number;
  date?: string;
}): Promise<Notice[]> {
  const res = await apiPost<NoticeResponse>('notice-board', {
    user_id: p.userId,
    page: p.page,
    notice_date: p.date,
  });
  return (res.data ?? []).map(toNotice);
}
