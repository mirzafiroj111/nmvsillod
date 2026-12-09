export type UserRole = 'super_admin' | 'principal' | 'teacher' | 'parent' | 'student';

export type Language = 'mr' | 'en';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  full_name: string;
  ref_id: number | null;
}

export interface Student {
  id: number;
  gr_no: string;
  roll_no: string;
  full_name: string;
  photo_url: string;
  dob: string;
  gender: string;
  blood_group: string;
  class_name: string;
  division: string;
  admission_date: string;
  parent_name: string;
  parent_mobile: string;
  address: string;
  academic_info: string;
  religion?: string;
  caste?: string;
  category?: string;
  status?: 'active' | 'left';
  left_date?: string;
  created_at?: string;
}

export interface LeavingCertificate {
  id: number;
  lc_no: string;
  student_id: number;
  gr_no: string;
  student_full_name: string;
  mother_name: string;
  father_or_parent_name: string;
  student_uid: string;
  aadhar_no: string;
  nationality: string;
  mother_tongue: string;
  religion: string;
  caste: string;
  sub_caste: string;
  category: string;
  birth_place: string;
  dob: string;
  dob_words: string;
  previous_school: string;
  admission_date: string;
  admission_class: string;
  progress: string;
  conduct: string;
  leaving_date: string;
  studying_class: string;
  studying_since: string;
  reason_for_leaving: string;
  remarks: string;
  issue_date: string;
  photo_url: string;
  issued_by: string;
  created_at?: string;
}

export interface Teacher {
  id: number;
  emp_code: string;
  full_name: string;
  photo_url: string;
  qualification: string;
  designation: string;
  assigned_classes: string;
  assigned_subjects: string;
  mobile: string;
  email: string;
  joining_date: string;
  bio: string;
  show_on_home: number;
  principal_id?: number | null;
}

export interface TimetableEntry {
  id: number;
  teacher_id: number;
  teacher_name?: string;
  emp_code?: string;
  class_name: string;
  division: string;
  day_of_week: string;
  period_no: number;
  time_slot: string;
  subject: string;
  updated_by?: string;
  updated_at?: string;
}

export interface AttendanceRow {
  student_id: number;
  gr_no: string;
  roll_no: string;
  full_name: string;
  class_name: string;
  division: string;
  parent_mobile: string;
  parent_name: string;
  status: 'present' | 'absent' | 'leave' | 'unmarked';
  marked_by?: string;
}

export interface Exam {
  id: number;
  title: string;
  exam_type: 'PAT-1' | 'PAT-2' | 'Unit' | 'Term-1' | 'Term-2' | 'Annual';
  class_name: string;
  subject: string;
  max_marks: number;
  oral_max_marks: number;
  internal_max_marks: number;
  exam_date: string;
  academic_year: string;
  schedule_note: string;
  created_by: string;
}

export interface ExamMarkRow {
  student_id: number;
  gr_no: string;
  roll_no: string;
  full_name: string;
  class_name: string;
  division: string;
  written_marks: number;
  oral_marks: number;
  internal_marks: number;
  total_marks: number;
  is_absent: number;
  remarks: string;
}

export interface Notice {
  id: number;
  title: string;
  notice_date: string;
  expiry_date: string;
  content: string;
  target_class: string;
  target_audience: 'all' | 'parents' | 'students' | 'teachers';
  is_important: number;
  attachment_url: string;
  created_by: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  media_type: 'photo' | 'video';
  media_url: string;
  event_date: string;
  description: string;
}

export interface StudyMaterial {
  id: number;
  title: string;
  class_name: string;
  subject: string;
  chapter: string;
  material_type: string;
  url_or_file: string;
  description: string;
  uploaded_by: string;
  created_at: string;
}

export interface LibraryBook {
  id: number;
  title: string;
  author: string;
  subject: string;
  class_name: string;
  category: string;
  file_url: string;
  downloads: number;
}

export interface McqQuiz {
  id: number;
  title: string;
  class_name: string;
  subject: string;
  duration_minutes: number;
  shuffle_questions: number;
  shuffle_options: number;
  is_published: number;
  question_count?: number;
  attempt_count?: number;
}

export interface Admission {
  id: number;
  application_no: string;
  student_name: string;
  dob: string;
  gender: string;
  applying_class: string;
  parent_name: string;
  parent_mobile: string;
  address: string;
  previous_school: string;
  previous_class: string;
  documents_info: string;
  document_url: string;
  status: 'pending' | 'approved' | 'enrolled' | 'rejected';
  remarks: string;
  created_at: string;
}

export interface Homework {
  id: number;
  class_name: string;
  division: string;
  subject: string;
  title: string;
  description: string;
  due_date: string;
  teacher_name: string;
  created_at: string;
}

export const SCHOOL_CLASSES = [
  'इयत्ता १ ली',
  'इयत्ता २ री',
  'इयत्ता ३ री',
  'इयत्ता ४ थी',
  'इयत्ता ५ वी',
  'इयत्ता ६ वी',
  'इयत्ता ७ वी',
  'इयत्ता ८ वी',
  'इयत्ता ९ वी',
  'इयत्ता १० वी',
];

export const SCHOOL_DIVISIONS = ['अ', 'ब', 'क'];

export const SCHOOL_SUBJECTS = [
  'मराठी',
  'गणित',
  'इंग्रजी',
  'विज्ञान',
  'सामाजिक शास्त्र',
  'इतिहास व नागरिकशास्त्र',
  'भूगोल',
  'हिंदी',
  'परिसर अभ्यास',
  'कला व क्रीडा',
];

export const SCHOOL_DAYS = [
  'सोमवार',
  'मंगळवार',
  'बुधवार',
  'गुरुवार',
  'शुक्रवार',
  'शनिवार',
];

export const PERIOD_SLOTS: Array<{ period_no: number; time_slot: string }> = [
  { period_no: 1, time_slot: '१०:३० - ११:१५' },
  { period_no: 2, time_slot: '११:१५ - १२:००' },
  { period_no: 3, time_slot: '१२:०० - १२:४५' },
  { period_no: 4, time_slot: '१२:४५ - १:३०' },
  { period_no: 5, time_slot: '२:०० - २:४५' },
  { period_no: 6, time_slot: '२:४५ - ३:३०' },
  { period_no: 7, time_slot: '३:३० - ४:१५' },
];

export const ROLE_LABELS: Record<UserRole, { mr: string; en: string }> = {
  super_admin: { mr: 'मुख्य प्रशासक', en: 'Super Admin' },
  principal: { mr: 'मुख्याध्यापक', en: 'Principal' },
  teacher: { mr: 'शिक्षक', en: 'Teacher' },
  parent: { mr: 'पालक', en: 'Parent' },
  student: { mr: 'विद्यार्थी', en: 'Student' },
};

export const MATERIAL_TYPES: Record<string, string> = {
  book: 'इयत्तानिहाय पुस्तक',
  notes: 'विषयवार नोट्स',
  pdf: 'PDF पुस्तक',
  video: 'व्हिडिओ लेक्चर',
  practice_paper: 'सराव प्रश्नपत्रिका',
  prev_paper: 'मागील वर्षाची प्रश्नपत्रिका',
  important_q: 'महत्त्वाचे प्रश्न',
  homework_sheet: 'स्वाध्याय',
  link: 'शैक्षणिक लिंक',
};

export const GALLERY_CATEGORIES = [
  'वार्षिक स्नेहसंमेलन',
  'क्रीडा स्पर्धा',
  'विज्ञान प्रदर्शन',
  'सांस्कृतिक कार्यक्रम',
  'शैक्षणिक सहली',
  'वर्गातील उपक्रम',
  'शाळेतील विविध कार्यक्रम',
  'विद्यार्थ्यांचे यश',
];
