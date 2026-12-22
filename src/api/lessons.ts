import { apiPost, ApiResponse } from './client';

// ---------------------------------------------------------------------------------------------
// Lesson list
// ---------------------------------------------------------------------------------------------

type LessonsResponse = ApiResponse & {
  data: {
    subject_name: string | null;
    chapter_name: string | null;
    total_lessions: number; // (sic)
    lessions: {
      lession_id: string;
      title: string;
      status: string; // "Planned" | "In Progress" | "Completed"
      lession_icon?: string;
      lession_date: string;
    }[];
  };
};

export type ApiLesson = {
  id: string;
  title: string;
  date: string;
  status?: 'Planned' | 'In Progress' | 'Completed';
  iconUrl?: string;
};

const STATUSES = ['Planned', 'In Progress', 'Completed'] as const;

export async function fetchLessons(userId: string, chapterId: string): Promise<ApiLesson[]> {
  const uid = String(userId ?? '').trim();
  const cid = String(chapterId ?? '').trim();
  if (!uid || !cid) {
    throw new Error(`Missing ${!uid ? 'user_id' : 'chapter_id'}`);
  }
  const res = await apiPost<LessonsResponse>('home-work-list-lession', {
    user_id: uid,
    chapter_id: cid,
  });
  return (res.data?.lessions ?? []).map(l => ({
    id: l.lession_id,
    title: (l.title ?? '').trim(),
    date: l.lession_date,
    status: STATUSES.find(s => s.toLowerCase() === (l.status ?? '').trim().toLowerCase()),
    iconUrl: l.lession_icon?.trim() || undefined,
  }));
}

/** Creates a lesson (creation_type 1) via the shared create endpoint. `status`: 0 Planned, 1 Completed. */
export async function createLesson(p: {
  title: string;
  date: string; // YYYY-MM-DD
  status: 0 | 1;
  chapterId: string;
}): Promise<void> {
  await apiPost('home-work-create-chapter-lession', {
    creation_type: 1, // 0 -> Chapter, 1 -> Lesson
    title: p.title,
    lession_date: p.date,
    status: p.status,
    chapter_id: p.chapterId,
  });
}

/** Updates a lesson (creation_type 1). `status`: 0 Planned, 1 In Progress, 2 Completed. */
export async function updateLesson(p: {
  lessonId: string;
  chapterId: string;
  title: string;
  date: string; // YYYY-MM-DD
  status: 0 | 1 | 2;
}): Promise<void> {
  await apiPost('home-work-update-chapter-lession', {
    creation_type: 1, // 0 -> Chapter, 1 -> Lesson
    chapter_id: p.chapterId,
    title: p.title,
    lesson_id: p.lessonId,
    lesson_date: p.date,
    status: p.status,
  });
}

// ---------------------------------------------------------------------------------------------
// Lesson details (homework + classwork)
// ---------------------------------------------------------------------------------------------

type RawBlock = {
  subject_name: string | null;
  chapter_name: string | null;
  lesson_id: string | null;
  lesson_name: string | null;
  lesson_date: string | null;
  is_today: string;
  title?: string | null;
  description: string | null;
  assignment_url: string | null;
  total_attachments: number;
  attachments: {
    file_id: string;
    file_name: string;
    file_size?: string;
    file_extention?: string; // (sic)
    file_url: string;
  }[];
};

type LessonDetailsResponse = ApiResponse & {
  data: { homework?: RawBlock; classwork?: RawBlock };
};

export type LessonAttachment = {
  id: string;
  name: string;
  url: string;
  kind: 'image' | 'pdf' | 'docx';
  ext: string;
  size?: string;
};

export type LessonContent = {
  chapterName?: string;
  lessonName?: string;
  date?: string;
  isToday: boolean;
  title?: string;
  description: string;
  link?: string;
  attachments: LessonAttachment[];
};

export type LessonDetails = { homework: LessonContent; classwork: LessonContent };

/** Reduce any rich text to plain text. */
function htmlToText(html: string): string {
  return (html ?? '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'jfif', 'bmp'];

function toContent(b?: RawBlock): LessonContent {
  // "01 Jan 1970" is what the server returns for a lesson that doesn't exist.
  const date = b?.lesson_date && !b.lesson_date.includes('1970') ? b.lesson_date : undefined;
  return {
    chapterName: b?.chapter_name?.trim() || undefined,
    lessonName: b?.lesson_name?.trim() || undefined,
    date,
    isToday: !!b?.is_today,
    title: htmlToText(b?.title ?? '') || undefined,
    description: htmlToText(b?.description ?? ''),
    link: b?.assignment_url?.trim() || undefined,
    attachments: (b?.attachments ?? []).map(a => {
      // Stored as "<id>!<id>!...!<original name>".
      const name = a.file_name.includes('!') ? a.file_name.slice(a.file_name.lastIndexOf('!') + 1) : a.file_name;
      const ext = (a.file_extention || name.split('.').pop() || '').toLowerCase();
      return {
        id: a.file_id,
        name,
        url: encodeURI(a.file_url),
        ext,
        size: a.file_size || undefined,
        kind: IMAGE_EXT.includes(ext) ? 'image' : ext === 'pdf' ? 'pdf' : 'docx',
      };
    }),
  };
}

export async function fetchLessonDetails(userId: string, lessonId: string): Promise<LessonDetails> {
  const uid = String(userId ?? '').trim();
  const lid = String(lessonId ?? '').trim();
  if (!uid || !lid) {
    throw new Error(`Missing ${!uid ? 'user_id' : 'lesson_id'}`);
  }
  const res = await apiPost<LessonDetailsResponse>('home-work-list-topic-details', {
    user_id: uid,
    lesson_id: lid,
  });
  return { homework: toContent(res.data?.homework), classwork: toContent(res.data?.classwork) };
}
