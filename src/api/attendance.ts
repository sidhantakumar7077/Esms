import { apiPost, ApiResponse } from './client';
import { UserDetails } from './session';

type AttendanceResponse = ApiResponse & {
  data: {
    monthly_attendance: { month: string; present: number; absent: number }[];
  };
};

export type MonthAttendance = { month: string; present: number; absent: number };

type MonthDetailResponse = ApiResponse & {
  data: {
    attendance: { start: string; event_type: string; backgroundColor?: string }[];
    present: number;
    absent: number;
  };
};

export type DayAttendance = { date: string; type: string; color?: string };
export type MonthDetail = { days: DayAttendance[]; present: number; absent: number };

/** Teachers (user_type 1) use the staff endpoints, keyed by staff id; students by student_session_id. */
const isStaff = (u: UserDetails) => u.user_type === 1;
export const canFetchAttendance = (u?: UserDetails | null): u is UserDetails =>
  !!u && (isStaff(u) ? !!u.id : !!u.student_session_id);

/** `month` is 1-12. */
export async function fetchAttendanceByMonth(
  user: UserDetails,
  month: number,
  year: string,
): Promise<MonthDetail> {
  const res = await apiPost<MonthDetailResponse>(
    isStaff(user) ? 'staff-attendance-details' : 'attendance',
    {
      ...(isStaff(user) ? { staff_id: user.id } : { student_session_id: user.student_session_id }),
      month: String(month),
      year,
    },
  );
  const d = res.data;
  return {
    days: (d?.attendance ?? []).map(a => ({
      date: a.start,
      type: a.event_type,
      color: a.backgroundColor,
    })),
    present: Number(d?.present) || 0,
    absent: Number(d?.absent) || 0,
  };
}

export async function fetchAttendanceByYear(
  user: UserDetails,
  year: string,
): Promise<MonthAttendance[]> {
  const res = await apiPost<AttendanceResponse>(
    isStaff(user) ? 'staff-attendance-by-year' : 'attendance-by-year',
    {
      ...(isStaff(user) ? { staff_id: user.id } : { student_session_id: user.student_session_id }),
      year,
    },
  );
  return res.data?.monthly_attendance ?? [];
}
