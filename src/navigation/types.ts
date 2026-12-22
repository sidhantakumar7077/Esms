export type HomeStackParamList = {
  Dashboard: undefined;
  Notifications: undefined;
  Attendance: undefined;
  Holidays: undefined;
  Examinations: undefined;
  AttendanceMonth: { month: number; year: string }; // month is 1-12
  ChapterList: { subjectId: string; subjectName: string; classId?: string }; // classId: teachers only
  LessonList: { subjectId: string; subjectName: string; chapterId: string; chapterName: string };
  HomeworkList: { subjectId: string; subjectName: string; lessonId?: string; chapterName?: string; lessonName?: string };
  HomeworkDetails: {
    itemId?: string;
    lessonId?: string;
    subjectName: string;
    kind?: 'Homework' | 'Classwork';
    chapterName?: string;
    lessonName?: string;
  };
  CreateHomework: {
    subjectName: string;
    lessonId: string;
    kind: 'Homework' | 'Classwork';
    /** Present when editing existing content. */
    edit?: {
      title?: string;
      description: string;
      link?: string;
      attachments?: { id: string; name: string; url: string; kind: 'image' | 'pdf' | 'docx'; ext: string; size?: string }[];
    };
  };
};

export type FeesStackParamList = {
  FeesList: undefined;
  FeesCheckout: { fees: import('../data/mockData').Fee[] };
};

export type MainTabParamList = {
  Home: undefined;
  Fees: undefined;
  AttendanceTab: undefined;
  Notice: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  SchoolCode: undefined;
  Login: undefined;
  Main: undefined;
};
