import { apiPost, ApiResponse } from './client';

/** A subject card, normalised from the teacher and student dashboard responses. */
export type ApiSubject = {
  /** Unique per card (a teacher can take the same subject in several classes). */
  key: string;
  subject_id: string;
  name: string;
  image: string;
  className?: string;
  sectionName?: string;
  classId?: string;
};

// Teacher response (user_type 1) and student response (user_type 0) use different field names.
type RawSubject = {
  subject_id?: string;
  subject_name?: string;
  subject_image?: string;
  class?: string;
  class_id?: string;
  section?: string;
  section_id?: string;
  // student shape
  subject_group_subjects_id?: string;
  name?: string;
  image?: string;
};

type DashboardResponse = ApiResponse & {
  data: { total_subjects: number; subject_list: RawSubject[]; user_type: number };
};

/**
 * user_type: 0 = student, 1 = teacher.
 * Teachers get every subject they are assigned (with class and section), so class/section are only
 * needed for students.
 */
export async function fetchDashboard(p: {
  classId?: string;
  sectionId?: string;
  userType: number;
  userId: string;
}): Promise<ApiSubject[]> {
  const res = await apiPost<DashboardResponse>('dashboard', {
    class_id: p.classId,
    section_id: p.sectionId,
    user_type: p.userType,
    user_id: p.userId,
  });
  return (res.data?.subject_list ?? []).map((s, i) => ({
    key: [s.subject_group_subjects_id ?? s.subject_id ?? i, s.class_id, s.section_id].join('-'),
    subject_id: s.subject_id ?? '',
    name: (s.subject_name ?? s.name ?? '').trim(),
    image: s.subject_image ?? s.image ?? '',
    className: s.class?.trim() || undefined,
    sectionName: s.section?.trim() || undefined,
    classId: s.class_id || undefined,
  }));
}
