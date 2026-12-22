import { apiPost } from './client';
import { UserDetails } from './session';

// Single endpoint; `type` selects the payload: 1 exam list, 2 exam subjects, 3 results.
const ENDPOINT = 'exam-schedule';

export const canFetchExams = (u?: UserDetails | null): u is UserDetails =>
  !!u && u.user_type !== 1 && !!u.student_session_id;

/** First non-empty value among the candidate keys (the list/subject payloads vary in naming). */
const pick = (o: any, keys: string[]): string => {
  for (const k of keys) {
    const v = o?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
  }
  return '';
};

export type ExamItem = { id: string; name: string };
export type ExamPaper = { subject: string; date: string; time: string };
export type ExamMark = { subject: string; marks: string; grade: string; note: string };
export type ExamResult = {
  id: string;
  name: string;
  marks: ExamMark[];
  total: string;
  max: string;
  percentage: string;
  rank: string;
  result: string;
  division: string;
};
export type ExamResults = {
  totalExams: number;
  totalMarks: string;
  grandTotal: string;
  percentage: string;
  exams: ExamResult[];
};

const asList = (d: any): any[] =>
  Array.isArray(d) ? d : Array.isArray(d?.exams) ? d.exams : Array.isArray(d?.exam) ? d.exam : [];

export async function fetchExamList(user: UserDetails): Promise<ExamItem[]> {
  const res = await apiPost(ENDPOINT, { student_session_id: user.student_session_id, type: 1 });
  return asList(res.data)
    .map(e => ({
      id: pick(e, ['exam_group_class_batch_exam_id', 'id', 'exam_id']),
      name: pick(e, ['exam_name', 'name', 'exam']),
    }))
    .filter(e => e.id && e.name);
}

export async function fetchExamSubjects(user: UserDetails, examId: string): Promise<ExamPaper[]> {
  const res = await apiPost(ENDPOINT, {
    student_session_id: user.student_session_id,
    type: 2,
    exam_group_class_batch_exam_id: examId,
  });
  const d: any = res.data;
  const rows = Array.isArray(d)
    ? d
    : Array.isArray(d?.subjects)
      ? d.subjects
      : Array.isArray(d?.exam_subjects)
        ? d.exam_subjects
        : Array.isArray(d?.values)
          ? d.values
          : asList(d);
  return rows.map((r: any) => {
    const from = pick(r, ['time_from', 'start_time', 'from_time']);
    const to = pick(r, ['time_to', 'end_time', 'to_time']);
    return {
      subject: pick(r, ['subject_name', 'subject', 'name']),
      date: pick(r, ['date_from', 'date', 'exam_date']),
      time: pick(r, ['time', 'timing']) || (from && to ? `${from} – ${to}` : from),
    };
  });
}

export async function fetchExamResults(user: UserDetails): Promise<ExamResults> {
  const res = await apiPost(ENDPOINT, { student_session_id: user.student_session_id, type: 3 });
  const d: any = res.data ?? {};
  const exams: ExamResult[] = (Array.isArray(d.exam) ? d.exam : []).map((e: any) => ({
    id: pick(e, ['exam_group_class_batch_exam_id', 'exam_id']),
    name: pick(e, ['exam_name']),
    marks: (Array.isArray(e.values) ? e.values : []).map((v: any) => ({
      subject: pick(v, ['subject']),
      marks: pick(v, ['marks_obtained']),
      grade: pick(v, ['grade']),
      note: pick(v, ['note']),
    })),
    total: pick(e.header, ['total_obtain_marks']),
    max: pick(e.header, ['grand_total']),
    percentage: pick(e.header, ['percentage']),
    rank: pick(e.header, ['rank']),
    result: pick(e.header, ['result']),
    division: pick(e.header, ['division']),
  }));
  return {
    totalExams: Number(d.total_exams) || exams.length,
    totalMarks: pick(d, ['overall_total_marks']),
    grandTotal: pick(d, ['overall_grand_total']),
    percentage: pick(d, ['overall_percentage']),
    exams,
  };
}
