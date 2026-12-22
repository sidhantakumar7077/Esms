// Static data used while the backend API is not available.
// Replace with API calls (a future src/services layer) once endpoints are ready.
import { ImageSourcePropType } from 'react-native';

export type Subject = {
  id: string;
  name: string;
  subtitle: string;
  icon: ImageSourcePropType;
};

export type Tone = 'blue' | 'teal' | 'orange' | 'purple' | 'cyan' | 'pink';

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  date: string;
  isToday?: boolean;
  attachmentCount?: number;
  tone: Tone;
};

export type Chapter = {
  id: string;
  title: string;
  description: string;
};

// Same sample chapters are shown for every subject until the API exists.
export const CHAPTERS: Chapter[] = [
  { id: 'ch1', title: 'Grammar Practice', description: 'Complete exercises 1–10 on page 24.' },
  { id: 'ch2', title: 'Reading Comprehension', description: 'Read the passage and answer the questions.' },
  { id: 'ch3', title: 'Essay Writing', description: 'Write about your favourite season.' },
  { id: 'ch4', title: 'Vocabulary Practice', description: 'Learn and write 10 new words.' },
  { id: 'ch5', title: 'Sentence Formation', description: 'Make sentences with the given words.' },
  { id: 'ch6', title: 'Poem Reading', description: 'Read and practise the poem.' },
];

export type LessonStatus = 'Completed' | 'In Progress' | 'Planned';

export type Lesson = {
  id: string;
  title: string;
  date: string;
  status: LessonStatus;
};

// Same sample lessons are shown for every chapter until the API exists.
export const LESSONS: Lesson[] = [
  { id: 'l0', title: 'Lesson 1.0', date: '18 Nov 2026', status: 'Completed' },
  { id: 'l1', title: 'Lesson 1.1', date: '19 Nov 2026', status: 'Completed' },
  { id: 'l2', title: 'Lesson 1.2', date: '20 Nov 2026', status: 'Completed' },
  { id: 'l3', title: 'Lesson 1.3', date: '23 Nov 2026', status: 'Completed' },
  { id: 'l4', title: 'Lesson 1.4', date: '24 Nov 2026', status: 'Completed' },
  { id: 'l5', title: 'Lesson 1.5', date: '25 Nov 2026', status: 'In Progress' },
  { id: 'l6', title: 'Lesson 1.6', date: '26 Nov 2026', status: 'Planned' },
  { id: 'l7', title: 'Lesson 1.7', date: '27 Nov 2026', status: 'Planned' },
];

export const HOMEWORK: ActivityItem[] = [
  { id: 'hw1', title: 'Class 1', description: 'Complete exercises 1–10 on page 24.', date: '10 Nov 2026', isToday: true, attachmentCount: 1, tone: 'blue' },
  { id: 'hw2', title: 'Class 2', description: 'Read the passage and answer the questions.', date: '08 Nov 2026', tone: 'teal' },
  { id: 'hw3', title: 'Class 3', description: 'Write about your favourite season.', date: '05 Nov 2026', attachmentCount: 1, tone: 'orange' },
  { id: 'hw4', title: 'Class 4', description: 'Learn and write 10 new words.', date: '02 Nov 2026', tone: 'purple' },
  { id: 'hw5', title: 'Class 5', description: 'Make sentences with the given words.', date: '30 Oct 2026', tone: 'cyan' },
  { id: 'hw6', title: 'Class 6', description: 'Read and practise the poem.', date: '28 Oct 2026', tone: 'pink' },
];

export const CLASSWORK: ActivityItem[] = [
  { id: 'cw1', title: 'Class 1.1', description: 'Notes written in class on nouns and verbs.', date: '10 Nov 2026', isToday: true, tone: 'blue' },
  { id: 'cw2', title: 'Class 1.2', description: 'Ten words dictated in class.', date: '07 Nov 2026', tone: 'teal' },
  { id: 'cw3', title: 'Class 1.3', description: 'Group activity: retell the story.', date: '03 Nov 2026', tone: 'orange' },
];

export type AttachmentFile =
  | { kind: 'image'; name: string; source: ImageSourcePropType }
  | { kind: 'pdf' | 'docx'; name: string; meta: string };

export type ActivityDetails = {
  fullDescription: string;
  files: AttachmentFile[];
  link?: { title: string; subtitle: string; url: string };
};

// Same sample content is shown for every item until the API exists.
export const SAMPLE_DETAILS: ActivityDetails = {
  fullDescription:
    'Complete exercises 1–10 on page 24. Write the answers neatly in your English notebook and practise the examples discussed in class.',
  files: [
    { kind: 'image', name: 'Worksheet_01.jpg', source: require('../assets/images/att_worksheet1.png') },
    { kind: 'image', name: 'Worksheet_02.jpg', source: require('../assets/images/att_worksheet2.png') },
    { kind: 'image', name: 'Class_Notes.png', source: require('../assets/images/att_notes.png') },
    { kind: 'pdf', name: 'Grammar_Guide.pdf', meta: 'PDF • 1.2 MB' },
    { kind: 'docx', name: 'Practice_Sheet.docx', meta: 'DOCX • 352 KB' },
  ],
  link: {
    title: 'View grammar assignment',
    subtitle: 'Open the assignment in your browser',
    url: 'https://example.com',
  },
};

export const CLASSES = [
  'Nursery',
  'KG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

export const SECTIONS = ['Section A', 'Section B', 'Section C', 'Section D'];

export const SUBJECTS: Subject[] = [
  { id: 'english', name: 'English', subtitle: 'Homework & Classwork', icon: require('../assets/images/subject_english.png') },
  { id: 'math', name: 'Mathematics', subtitle: 'Homework & Classwork', icon: require('../assets/images/subject_math.png') },
  { id: 'science', name: 'Science', subtitle: 'Homework & Classwork', icon: require('../assets/images/subject_science.png') },
  { id: 'bengali', name: 'Bengali', subtitle: 'Homework & Classwork', icon: require('../assets/images/subject_bengali.png') },
  { id: 'history', name: 'History', subtitle: 'Homework & Classwork', icon: require('../assets/images/subject_history.png') },
  { id: 'geography', name: 'Geography', subtitle: 'Homework & Classwork', icon: require('../assets/images/subject_geography.png') },
];

export type Notice = {
  id: string;
  title: string;
  body: string;
  date: string;
  to: string;
  from: string;
  images?: string[];
  iconUrl?: string;
  newIconUrl?: string;
  attachment?: { name: string; url?: string };
};

export const NOTICES: Notice[] = [
  {
    id: 'n1',
    title: 'Holiday Notice',
    body: 'The school will remain closed on 24 Nov 2026 on account of a public holiday. Regular classes will resume on the next working day.',
    date: '23 Nov 2026',
    to: 'Students',
    from: 'Principal Desk',
  },
  {
    id: 'n2',
    title: 'Fee Payment Notice',
    body: 'Parents are requested to clear the pending term fees before the due date to avoid a late fine. Please contact the accounts office for any queries.',
    date: '22 Nov 2026',
    to: 'Parents',
    from: 'Accounts Department',
    attachment: { name: 'Fee_Structure.pdf' },
  },
  {
    id: 'n3',
    title: 'NMO Mock Test',
    body: 'A mock test for the National Mathematics Olympiad will be held for registered students. Please refer to the schedule and carry your admit card.',
    date: '20 Nov 2026',
    to: 'Students',
    from: 'Principal Desk',
  },
  {
    id: 'n4',
    title: 'Anchor Auditions – Annual Function 2026',
    body: 'Auditions for anchors of the Annual Function 2026 will be held in the school auditorium. Interested students should register with their class teacher.',
    date: '20 Nov 2026',
    to: 'Students',
    from: 'Principal Desk',
  },
  {
    id: 'n5',
    title: 'Revised School Timings',
    body: 'Effective next week, school timings are revised for the winter season. Please ensure your child arrives on time as per the new schedule.',
    date: '20 Nov 2026',
    to: 'Parents',
    from: 'Principal Desk',
  },
];

export type Fee = {
  id: string;
  title: string;
  period: string;
  amount: number;
  fine: number;
  concession: number;
  status: 'unpaid' | 'paid';
  dueDate?: string;
  paidOn?: string;
  paymentMode?: string;
  icon: 'book-outline' | 'bus-outline' | 'document-text-outline';
  tone: Tone;
};

export const FEES: Fee[] = [
  { id: 'f1', title: 'Tuition Fee', period: 'November 2026', amount: 2000, fine: 0, concession: 0, status: 'unpaid', dueDate: '15 Nov 2026', icon: 'book-outline', tone: 'blue' },
  { id: 'f2', title: 'Transport Fee', period: 'November 2026', amount: 1000, fine: 0, concession: 0, status: 'unpaid', dueDate: '15 Nov 2026', icon: 'bus-outline', tone: 'teal' },
  { id: 'f3', title: 'Examination Fee', period: 'Term II', amount: 500, fine: 0, concession: 0, status: 'unpaid', dueDate: '20 Nov 2026', icon: 'document-text-outline', tone: 'orange' },
  { id: 'f4', title: 'Tuition Fee', period: 'October 2026', amount: 2000, fine: 0, concession: 0, status: 'paid', paidOn: '10 Oct 2026', icon: 'book-outline', tone: 'purple' },
  { id: 'f5', title: 'Transport Fee', period: 'October 2026', amount: 1000, fine: 0, concession: 0, status: 'paid', paidOn: '10 Oct 2026', icon: 'bus-outline', tone: 'teal' },
];

export const netPayable = (f: Fee) => f.amount + f.fine - f.concession;

export type Profile = {
  name: string;
  role: string;
  employeeId: string;
  email: string;
  phone: string;
  classTeacherOf: string;
  joined: string;
  stats: { label: string; value: string }[];
};

export const PROFILE: Profile = {
  name: 'Sidhanta Rout',
  role: 'Class Teacher',
  employeeId: 'ESMS-T-0142',
  email: 'teacher@esms.edu.in',
  phone: '+91 98765 43210',
  classTeacherOf: 'Class 4 · Section A',
  joined: '12 Jun 2019',
  stats: [
    { label: 'Subjects', value: '6' },
    { label: 'Classes', value: '4' },
    { label: 'Students', value: '128' },
  ],
};
