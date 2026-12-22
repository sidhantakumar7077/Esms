import { apiPost, ApiResponse } from './client';

type ProfileResponse = ApiResponse & {
  data?: {
    name: string;
    admission_no: string;
    roll: string;
    class: string;
    section: string;
    gender: string;
    session: string;
    admission_date: string;
    date_of_birth: string;
    phone: string;
    student_address: string;
    username: string;
    image: string;
    father_name: string;
    mother_name: string;
  };
};

export type StudentProfile = {
  name: string;
  admissionNo: string;
  className: string;
  section: string;
  gender: string;
  session: string;
  dateOfBirth: string;
  phone: string;
  address: string;
  fatherName: string;
  motherName: string;
  image?: string;
};

/** `type` 0 = student. */
export async function fetchStudentProfile(userId: string): Promise<StudentProfile> {
  const res = await apiPost<ProfileResponse>('profile-details', { user_id: userId, type: 0 });
  const d = res.data;
  if (!d) throw new Error(res.message || 'Profile not found.');
  const clean = (v?: string) => (v ?? '').trim();
  return {
    name: clean(d.name),
    admissionNo: clean(d.admission_no),
    className: clean(d.class),
    section: clean(d.section),
    gender: clean(d.gender),
    session: clean(d.session),
    dateOfBirth: clean(d.date_of_birth),
    phone: clean(d.phone),
    address: clean(d.student_address),
    fatherName: clean(d.father_name),
    motherName: clean(d.mother_name),
    image: clean(d.image) ? encodeURI(clean(d.image)) : undefined,
  };
}

type StaffResponse = ApiResponse & {
  data?: {
    name: string;
    role: string;
    staff_id: string;
    date_of_joining: string;
    contact_no: string;
    email: string;
    gender: string;
    date_of_birth: string;
    marital_status: string;
    father_name: string;
    mother_name: string;
    qualificaion?: string | null; // (sic) spelled this way by the API
    work_experience: string;
    image: string;
    address: string;
    basic_salary: string;
  };
};

export type StaffProfile = {
  name: string;
  role: string;
  staffId: string;
  joined: string;
  phone: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  maritalStatus: string;
  fatherName: string;
  motherName: string;
  qualification: string;
  experience: string;
  address: string;
  image?: string;
};

/** `type` 1 = teacher. (Salary is returned too, but deliberately not exposed.) */
export async function fetchStaffProfile(userId: string): Promise<StaffProfile> {
  const res = await apiPost<StaffResponse>('profile-details', { user_id: userId, type: 1 });
  const d = res.data;
  if (!d) throw new Error(res.message || 'Profile not found.');
  const clean = (v?: string | null) => (v ?? '').trim();
  return {
    name: clean(d.name),
    role: clean(d.role),
    staffId: clean(d.staff_id),
    joined: clean(d.date_of_joining),
    phone: clean(d.contact_no),
    email: clean(d.email),
    gender: clean(d.gender),
    dateOfBirth: clean(d.date_of_birth),
    maritalStatus: clean(d.marital_status),
    fatherName: clean(d.father_name),
    motherName: clean(d.mother_name),
    qualification: clean(d.qualificaion),
    experience: clean(d.work_experience),
    address: clean(d.address),
    image: clean(d.image) ? encodeURI(clean(d.image)) : undefined,
  };
}
