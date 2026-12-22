import { apiPost, ApiResponse } from './client';

type ChaptersResponse = ApiResponse & {
  data: {
    chapter: {
      chapter_id: string;
      chapter_title?: string;
      chapter_name?: string; // older responses
      chapter_sub_title?: string;
      chapter_icon?: string;
      content_type_id: string;
      class_id: string;
    }[];
  };
};

export type ApiChapter = {
  id: string;
  title: string;
  subTitle: string;
  iconUrl?: string;
  contentTypeId: string;
  classId: string;
};

/** `userType`: 0 = student, 1 = teacher. */
export async function fetchChapters(
  userId: string,
  subjectId: string,
  userType: number,
  classId?: string, // teachers only
): Promise<ApiChapter[]> {
  const uid = String(userId ?? '').trim();
  const sid = String(subjectId ?? '').trim();
  if (!uid || !sid) {
    throw new Error(`Missing ${!uid ? 'user_id' : 'subject_id'} (user_id="${uid}", subject_id="${sid}")`);
  }
  const res = await apiPost<ChaptersResponse>('home-work-list-chapter', {
    user_type: userType,
    user_id: uid,
    subject_id: sid,
    class_id: userType === 1 ? classId : undefined,
  });
  return (res.data?.chapter ?? []).map(c => ({
    id: c.chapter_id,
    title: (c.chapter_title ?? c.chapter_name ?? '').trim(),
    subTitle: (c.chapter_sub_title ?? '').trim(),
    iconUrl: c.chapter_icon?.trim() || undefined,
    contentTypeId: c.content_type_id,
    classId: c.class_id,
  }));
}

/** Updates a chapter (creation_type 0) via the shared update endpoint. */
export async function updateChapter(p: {
  chapterId: string;
  title: string;
  subTitle: string;
  classId: string;
  subjectId: string;
}): Promise<void> {
  await apiPost('home-work-update-chapter-lession', {
    creation_type: 0, // 0 -> Chapter, 1 -> Lesson
    chapter_id: p.chapterId,
    title: p.title,
    sub_title: p.subTitle,
    class_id: p.classId,
    subject_id: p.subjectId,
  });
}

/** Creates a chapter (creation_type 0) via the shared create endpoint. */
export async function createChapter(p: {
  title: string;
  subTitle: string;
  classId: string;
  subjectId: string;
}): Promise<void> {
  await apiPost('home-work-create-chapter-lession', {
    creation_type: 0, // 0 -> Chapter, 1 -> Lesson
    title: p.title,
    sub_title: p.subTitle,
    class_id: p.classId,
    subject_id: p.subjectId,
  });
}
