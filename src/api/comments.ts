import { apiPost } from './client';

type CommentsResponse = {
  status: unknown; // "success" (this endpoint doesn't use the usual envelope)
  msg?: string;
  total_comments?: number;
  data?: {
    id: string;
    user_name: string;
    profile_image?: string;
    is_you?: string; // "(You)" for the logged-in user's own comments
    role: string; // "Student" | "Teacher"
    comment: string;
    created_at: string;
    updated_at: string | null;
  }[];
};

export type LessonComment = {
  id: string;
  author: string;
  role: 'Student' | 'Teacher';
  isMe: boolean;
  date: string;
  text: string;
  image?: string;
};

/** `userType`: 0 = student, 1 = teacher. */
export async function fetchComments(lessonId: string, userType: number): Promise<LessonComment[]> {
  const res = await apiPost<CommentsResponse>('lms-comment-list', {
    lession_id: lessonId,
    user_type: userType,
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not load comments.');
  }
  return (res.data ?? []).map(c => ({
    id: c.id,
    author: c.user_name?.trim() ?? '',
    role: c.role?.trim().toLowerCase() === 'teacher' ? 'Teacher' : 'Student',
    isMe: !!c.is_you?.trim(),
    date: c.updated_at ? `${c.updated_at} (edited)` : c.created_at,
    text: c.comment ?? '',
    image: c.profile_image?.trim() ? encodeURI(c.profile_image.trim()) : undefined,
  }));
}

/** `userType`: 0 = student, 1 = teacher. */
export async function addComment(p: {
  lessonId: string;
  userType: number;
  userId: string;
  comment: string;
}): Promise<void> {
  const res = await apiPost<{ status: unknown; msg?: string }>('add-lms-comment', {
    lession_id: p.lessonId,
    user_type: p.userType,
    user_id: p.userId,
    comment: p.comment,
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not add the comment.');
  }
}

export async function updateComment(commentId: string, comment: string): Promise<void> {
  const res = await apiPost<{ status: unknown; msg?: string }>('update-lms-comment', {
    comment_id: commentId,
    comment,
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not update the comment.');
  }
}

export async function deleteComment(commentId: string): Promise<void> {
  const res = await apiPost<{ status: unknown; msg?: string }>('delete-lms-comment', {
    comment_id: commentId,
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not delete the comment.');
  }
}
