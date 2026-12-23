export type UserRole = 'principal' | 'trainer' | 'student';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export type FeeStatus = 'paid' | 'pending' | 'partial';

export type NoticeAudience = 'all' | 'students' | 'trainers' | 'public';

export interface UserAccount {
  id: string;
  code: string; // Roll No or Employee ID
  name: string;
  email: string;
  role: UserRole;
  title: string;
  department: string;
  program?: string;
  semester?: number;
  phone?: string;
  mentorId?: string;
  mustChangePassword?: boolean;
}

export interface NewAccount {
  role: 'student' | 'trainer';
  name: string;
  email: string;
  code: string;
  department: string;
  title?: string;
  program?: string;
  semester?: number;
}

export interface NewFee {
  semester: number;
  category: string;
  amount: number;
  dueDate: string;
}

export interface DepartmentInfo {
  id: string;
  name: string;
  stream: 'Sciences' | 'Arts & Humanities' | 'Commerce & Management' | 'Vocational & Skill';
  hod: string;
  established: number;
  studentCount: number;
  facultyCount: number;
  programs: string[];
  description: string;
}

export interface AcademicProgram {
  id: string;
  level: 'UG' | 'PG' | 'Vocational';
  name: string;
  department: string;
  duration: string;
  intake: number;
  specializations: string[];
  admissionMode: string;
}

export interface SubjectCourse {
  id: string;
  code: string;
  title: string;
  department: string;
  program: string;
  semester: number;
  credits: number;
  trainerId: string;
  trainerName: string;
  schedule: string;
  room: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  studentId: string;
  status: AttendanceStatus;
  markedBy: string;
}

export interface MarkEntry {
  id: string;
  subjectId: string;
  studentId: string;
  mid1: number; // out of 20
  mid2: number; // out of 20
  assignment: number; // out of 10
  practical: number; // out of 50 (0 if theory-only scaled later)
  externalEst: number; // out of 50 or combined semester grade estimate
  updatedBy: string;
  updatedAt: string;
}

export interface AssignmentItem {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  dueDate: string;
  createdBy: string;
  createdAt: string;
  submittedByIds: string[];
}

export interface JkcSession {
  id: string;
  title: string;
  track: 'Communication & Soft Skills' | 'Technical & Coding' | 'Analytical & Aptitude' | 'Mock Interviews';
  trainerId: string;
  trainerName: string;
  date: string;
  time: string;
  venue: string;
  capacity: number;
  registeredIds: string[]; // students only see their own registration
  registeredCount: number;
  completed: boolean;
}

export interface NoticeItem {
  id: string;
  title: string;
  category: 'Academic' | 'Examination' | 'Placements' | 'NAAC / IQAC' | 'Events' | 'Circular';
  content: string;
  audience: NoticeAudience;
  authorName: string;
  authorRole: UserRole;
  date: string;
  pinned?: boolean;
}

export interface ApprovalRequest {
  id: string;
  type: 'Leave Application' | 'Bonafide Certificate' | 'Study Certificate' | 'Event Proposal' | 'Fee Concession';
  applicantId: string;
  applicantName: string;
  applicantRole: 'student' | 'trainer';
  department: string;
  subject: string;
  reason: string;
  fromDate: string;
  toDate?: string;
  status: RequestStatus;
  remarks?: string;
  reviewedBy?: string;
  createdAt: string;
}

export interface FeeItem {
  id: string;
  studentId: string;
  semester: number;
  category: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: FeeStatus;
  receiptId?: string;
  paidOn?: string;
}

export interface TimetableSlot {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: string;
  subjectId: string;
  subjectCode: string;
  subjectTitle: string;
  trainerId: string;
  trainerName: string;
  room: string;
  batch: string;
}

export interface ErpState {
  users: UserAccount[];
  subjects: SubjectCourse[];
  attendance: AttendanceRecord[];
  marks: MarkEntry[];
  assignments: AssignmentItem[];
  jkcSessions: JkcSession[];
  notices: NoticeItem[];
  requests: ApprovalRequest[];
  fees: FeeItem[];
  timetable: TimetableSlot[];
}
