import { apiPost } from './client';
import { UserDetails } from './session';

export type Holiday = {
  id: string;
  title: string;
  dayName: string;
  year: string;
  /** e.g. "24 November 2026" */
  date: string;
  description: string;
  attachment: string;
};

export type HolidayList = { session: string; total: number; holidays: Holiday[] };

const s = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());

export async function fetchHolidays(user: UserDetails): Promise<HolidayList> {
  const res = await apiPost('holidayList', { session_id: user.session_id });
  const d: any = res.data ?? {};
  const holidays: Holiday[] = (Array.isArray(d.holiday_list) ? d.holiday_list : []).map((h: any) => ({
    id: s(h.id),
    title: s(h.title),
    dayName: s(h.day_name),
    year: s(h.year),
    date: s(h.date_format),
    description: s(h.description),
    attachment: s(h.attatchment), // sic: the API spells it this way
  }));
  return { session: s(d.session), total: Number(d.total_yearly_holiday) || holidays.length, holidays };
}
