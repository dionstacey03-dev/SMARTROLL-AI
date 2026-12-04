export type AttendanceStatus = 'present' | 'late' | 'absent';
export type UserRole = 'Administrator' | 'Teacher' | 'Parent' | 'Student';
export type NavViewId = 'dashboard' | 'rollcall' | 'students' | 'analytics' | 'insights' | 'events';
export type ExtracurricularCategory =
  | 'STEM & Robotics'
  | 'Athletics'
  | 'Arts & Debate'
  | 'Community & Leadership'
  | 'None';

export interface PersonaProfile {
  role: UserRole;
  name: string;
  title: string;
  scopeLabel: string;
  avatarUrl?: string;
  initials: string;
}

export interface WeeklyAttendancePoint {
  day: string;
  dateLabel: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  rate: number;
  previousWeekRate: number;
}

export interface ClassAttendanceRecord {
  id: string;
  className: string;
  grade: string;
  room: string;
  teacher: string;
  teacherEmail: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  trendDelta: number;
  rollCallCompleted: boolean;
  rollCallCompletedAt?: string;
}

export interface StudentRecord {
  id: string;
  name: string;
  studentCode: string;
  grade: string;
  classId: string;
  className: string;
  guardianName: string;
  guardianContact: string;
  status: AttendanceStatus;
  checkInTime: string;
  termAttendanceRate: number;
  note?: string;
  avatarUrl?: string;
  extracurricularCategory: ExtracurricularCategory;
  extracurricularActivities: string[];
  extracurricularHoursPerWeek: number;
}

export const DEFAULT_ATTENDANCE_THRESHOLD = 80;
export const DEFAULT_ROLL_CALL_CUTOFF_TIME = '09:00';

export type TeacherReminderStatus = 'scheduled' | 'overdue' | 'reminded' | 'completed';

export interface TeacherRollCallReminder {
  id: string;
  classId: string;
  className: string;
  grade: string;
  room: string;
  teacherName: string;
  teacherEmail: string;
  cutoffTime: string;
  status: TeacherReminderStatus;
  triggeredAt?: string;
  lastRemindedAt?: string;
  completedAt?: string;
  reminderCount: number;
}

export type ThresholdAlertStatus = 'active' | 'notified' | 'acknowledged';

export interface ThresholdAlert {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  classId: string;
  className: string;
  guardianName: string;
  guardianContact: string;
  attendanceRate: number;
  threshold: number;
  triggeredAt: string;
  status: ThresholdAlertStatus;
}

export interface AttendanceActivityItem {
  id: string;
  studentName: string;
  className: string;
  status: AttendanceStatus;
  timestamp: string;
  recordedBy: string;
  detail: string;
}

export interface StudentNoteEntry {
  id: string;
  studentId: string;
  authorName: string;
  authorRole: string;
  authorAvatarUrl?: string;
  authorInitials: string;
  content: string;
  timestamp: string;
  dateLabel: string;
}

export interface AttendanceInsight {
  id: string;
  category: string;
  severity: 'positive' | 'attention' | 'alert';
  title: string;
  summary: string;
  recommendedAction: string;
}

export interface SchoolEventItem {
  id: string;
  title: string;
  dateLabel: string;
  timeWindow: string;
  location: string;
  category: string;
  affectedScope: string;
  attendanceImpact: string;
}

export interface SchoolHolidayItem {
  id: string;
  title: string;
  isoDate: string;
  dateLabel: string;
  holidayType: 'Public Holiday' | 'School-Wide Holiday';
  description: string;
}

export const SCHOOL_METADATA = {
  name: 'Lakview International College',
  country: 'Sri Lanka',
  timezone: 'Asia/Colombo',
  locale: 'en-LK',
  term: 'Term 3 · 2026',
  currentDateLabel: 'Friday, 4 December 2026',
  baseTotalStudents: 1248,
};

export const PERSONA_PROFILES: Record<UserRole, PersonaProfile> = {
  Administrator: {
    role: 'Administrator',
    name: 'Dr. Anjali Perera',
    title: 'Principal',
    scopeLabel: 'All 24 Homerooms',
    avatarUrl: '/src/assets/images/avatar_principal_1796399328942.jpg',
    initials: 'AP',
  },
  Teacher: {
    role: 'Teacher',
    name: 'Kasun Jayasinghe',
    title: 'Grade 10 Science & ICT Lead',
    scopeLabel: 'ICT Lab · Physics & Homeroom 10B',
    avatarUrl: '/src/assets/images/avatar_teacher_1796399329302.jpg',
    initials: 'KJ',
  },
  Parent: {
    role: 'Parent',
    name: 'Nadeesha Fernando',
    title: 'Parent Guardian',
    scopeLabel: 'නෙත්මි ප්‍රනාන්දු · Grade 9A',
    initials: 'NF',
  },
  Student: {
    role: 'Student',
    name: 'කවින්දු පෙරේරා',
    title: 'Grade 11 Student',
    scopeLabel: 'Homeroom 11A · Student ID SR-1104',
    initials: 'KP',
  },
};

export const WEEKLY_ATTENDANCE_DATA: WeeklyAttendancePoint[] = [
  {
    day: 'Mon',
    dateLabel: '30 Nov',
    present: 1178,
    absent: 44,
    late: 26,
    total: 1248,
    rate: 94.4,
    previousWeekRate: 92.6,
  },
  {
    day: 'Tue',
    dateLabel: '1 Dec',
    present: 1184,
    absent: 41,
    late: 23,
    total: 1248,
    rate: 94.9,
    previousWeekRate: 93.1,
  },
  {
    day: 'Wed',
    dateLabel: '2 Dec',
    present: 1159,
    absent: 54,
    late: 35,
    total: 1248,
    rate: 92.9,
    previousWeekRate: 91.8,
  },
  {
    day: 'Thu',
    dateLabel: '3 Dec',
    present: 1171,
    absent: 49,
    late: 28,
    total: 1248,
    rate: 93.8,
    previousWeekRate: 92.4,
  },
  {
    day: 'Fri',
    dateLabel: '4 Dec',
    present: 1164,
    absent: 52,
    late: 32,
    total: 1248,
    rate: 93.3,
    previousWeekRate: 91.9,
  },
];

export const INITIAL_CLASS_ATTENDANCE: ClassAttendanceRecord[] = [
  {
    id: 'cls-6a',
    className: 'Grade 6A · Sinhala & History',
    grade: 'Grade 6',
    room: 'Block A · Room 104',
    teacher: 'Dilani Perera',
    teacherEmail: 'dilani.perera@lakview.example',
    total: 156,
    present: 149,
    absent: 4,
    late: 3,
    trendDelta: 1.8,
    rollCallCompleted: true,
    rollCallCompletedAt: '08:06 AM',
  },
  {
    id: 'cls-7b',
    className: 'Grade 7B · Science',
    grade: 'Grade 7',
    room: 'Science Lab 02',
    teacher: 'Chamara Silva',
    teacherEmail: 'chamara.silva@lakview.example',
    total: 168,
    present: 158,
    absent: 6,
    late: 4,
    trendDelta: 1.1,
    rollCallCompleted: true,
    rollCallCompletedAt: '08:04 AM',
  },
  {
    id: 'cls-8a',
    className: 'Grade 8A · Mathematics',
    grade: 'Grade 8',
    room: 'Block B · Room 201',
    teacher: 'Tharushi Fernando',
    teacherEmail: 'tharushi.fernando@lakview.example',
    total: 174,
    present: 162,
    absent: 8,
    late: 4,
    trendDelta: -0.6,
    rollCallCompleted: false,
  },
  {
    id: 'cls-9a',
    className: 'Grade 9A · History & Citizenship',
    grade: 'Grade 9',
    room: 'Main Building · Room 218',
    teacher: 'Fathima Rizvi',
    teacherEmail: 'fathima.rizvi@lakview.example',
    total: 186,
    present: 175,
    absent: 6,
    late: 5,
    trendDelta: 2.1,
    rollCallCompleted: true,
    rollCallCompletedAt: '08:02 AM',
  },
  {
    id: 'cls-10b',
    className: 'Grade 10B · Physics',
    grade: 'Grade 10',
    room: 'ICT Lab 01',
    teacher: 'Kasun Jayasinghe',
    teacherEmail: 'kasun.jayasinghe@lakview.example',
    total: 192,
    present: 178,
    absent: 8,
    late: 6,
    trendDelta: 0.9,
    rollCallCompleted: true,
    rollCallCompletedAt: '08:19 AM',
  },
  {
    id: 'cls-11a',
    className: 'Grade 11A · English Literature',
    grade: 'Grade 11',
    room: 'Block C · Room 305',
    teacher: 'தர்ஷினி குமார்',
    teacherEmail: 'tharshini.kumar@lakview.example',
    total: 188,
    present: 172,
    absent: 10,
    late: 6,
    trendDelta: -1.2,
    rollCallCompleted: false,
  },
  {
    id: 'cls-12a',
    className: 'Grade 12A · Combined Mathematics',
    grade: 'Grade 12',
    room: 'Senior Wing · Room 312',
    teacher: 'Nuwan Jayawardena',
    teacherEmail: 'nuwan.jayawardena@lakview.example',
    total: 184,
    present: 170,
    absent: 10,
    late: 4,
    trendDelta: 1.4,
    rollCallCompleted: false,
  },
];

export const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: 'stu-01',
    name: 'නෙත්මි ප්‍රනාන්දු',
    studentCode: 'SR-0912',
    grade: 'Grade 9',
    classId: 'cls-9a',
    className: 'Grade 9A · History & Citizenship',
    guardianName: 'Nadeesha Fernando',
    guardianContact: 'guardian.stu01@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:54 AM',
    termAttendanceRate: 98.4,
    note: 'Checked in via Main Gate',
    extracurricularCategory: 'STEM & Robotics',
    extracurricularActivities: ['Robotics Club', 'Math Olympiad'],
    extracurricularHoursPerWeek: 7.0,
  },
  {
    id: 'stu-02',
    name: 'Dilan Jayawardena',
    studentCode: 'SR-1041',
    grade: 'Grade 10',
    classId: 'cls-10b',
    className: 'Grade 10B · Physics',
    guardianName: 'Ishara Jayawardena',
    guardianContact: 'guardian.stu02@demo.smartroll.example',
    status: 'late',
    checkInTime: '08:19 AM',
    termAttendanceRate: 91.2,
    note: 'Delay on School Bus Route 14',
    extracurricularCategory: 'Athletics',
    extracurricularActivities: ['JV Soccer'],
    extracurricularHoursPerWeek: 3.5,
  },
  {
    id: 'stu-03',
    name: 'Tharushi Silva',
    studentCode: 'SR-1118',
    grade: 'Grade 11',
    classId: 'cls-11a',
    className: 'Grade 11A · English Literature',
    guardianName: 'Ruwan Silva',
    guardianContact: 'guardian.stu03@demo.smartroll.example',
    status: 'absent',
    checkInTime: '—',
    termAttendanceRate: 77.6,
    note: 'Excused medical appointment logged by parent',
    extracurricularCategory: 'None',
    extracurricularActivities: [],
    extracurricularHoursPerWeek: 0.5,
  },
  {
    id: 'stu-04',
    name: 'Mohamed Rizwan',
    studentCode: 'SR-1029',
    grade: 'Grade 10',
    classId: 'cls-10b',
    className: 'Grade 10B · Physics',
    guardianName: 'Fathima Rizwan',
    guardianContact: 'guardian.stu04@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:49 AM',
    termAttendanceRate: 97.6,
    extracurricularCategory: 'STEM & Robotics',
    extracurricularActivities: ['Robotics Club', 'Science Bowl'],
    extracurricularHoursPerWeek: 6.5,
  },
  {
    id: 'stu-05',
    name: 'Ayesha Nazeer',
    studentCode: 'SR-0844',
    grade: 'Grade 8',
    classId: 'cls-8a',
    className: 'Grade 8A · Mathematics',
    guardianName: 'Imran Nazeer',
    guardianContact: 'guardian.stu05@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:58 AM',
    termAttendanceRate: 96.1,
    extracurricularCategory: 'Community & Leadership',
    extracurricularActivities: ['Middle School Council', 'Peer Tutoring'],
    extracurricularHoursPerWeek: 5.2,
  },
  {
    id: 'stu-06',
    name: 'Sahan Wickramasinghe',
    studentCode: 'SR-1207',
    grade: 'Grade 12',
    classId: 'cls-12a',
    className: 'Grade 12A · Combined Mathematics',
    guardianName: 'Chandani Wickramasinghe',
    guardianContact: 'guardian.stu06@demo.smartroll.example',
    status: 'late',
    checkInTime: '08:14 AM',
    termAttendanceRate: 92.8,
    note: 'Arrived during Period 1 warm-up',
    extracurricularCategory: 'Arts & Debate',
    extracurricularActivities: ['Jazz Ensemble'],
    extracurricularHoursPerWeek: 4.0,
  },
  {
    id: 'stu-07',
    name: 'கே. அருள் பிரகாஷ்',
    studentCode: 'SR-0733',
    grade: 'Grade 7',
    classId: 'cls-7b',
    className: 'Grade 7B · Science',
    guardianName: 'Arul Kumar',
    guardianContact: 'guardian.stu07@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:51 AM',
    termAttendanceRate: 99.1,
    extracurricularCategory: 'Arts & Debate',
    extracurricularActivities: ['Chamber Strings', 'Junior Debate', 'Eco Club'],
    extracurricularHoursPerWeek: 7.8,
  },
  {
    id: 'stu-08',
    name: 'කවින්දු පෙරේරා',
    studentCode: 'SR-1104',
    grade: 'Grade 11',
    classId: 'cls-11a',
    className: 'Grade 11A · English Literature',
    guardianName: 'Denise Brooks',
    guardianContact: 'guardian.stu08@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:56 AM',
    termAttendanceRate: 95.8,
    extracurricularCategory: 'Arts & Debate',
    extracurricularActivities: ['Varsity Debate', 'Model UN'],
    extracurricularHoursPerWeek: 5.8,
  },
  {
    id: 'stu-09',
    name: 'Pavani Perera',
    studentCode: 'SR-0619',
    grade: 'Grade 6',
    classId: 'cls-6a',
    className: 'Grade 6A · Sinhala & History',
    guardianName: 'Sunethra Perera',
    guardianContact: 'guardian.stu09@demo.smartroll.example',
    status: 'absent',
    checkInTime: '—',
    termAttendanceRate: 81.2,
    note: 'Unverified morning absence · SMS alert queued',
    extracurricularCategory: 'Community & Leadership',
    extracurricularActivities: ['Campus Green Team'],
    extracurricularHoursPerWeek: 1.5,
  },
  {
    id: 'stu-10',
    name: 'Ravindu Senanayake',
    studentCode: 'SR-1055',
    grade: 'Grade 10',
    classId: 'cls-10b',
    className: 'Grade 10B · Physics',
    guardianName: 'Sanduni Senanayake',
    guardianContact: 'guardian.stu10@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:47 AM',
    termAttendanceRate: 96.9,
    extracurricularCategory: 'Athletics',
    extracurricularActivities: ['Varsity Track', 'Cross Country'],
    extracurricularHoursPerWeek: 6.2,
  },
  {
    id: 'stu-11',
    name: 'Dinithi Gunawardena',
    studentCode: 'SR-1219',
    grade: 'Grade 12',
    classId: 'cls-12a',
    className: 'Grade 12A · Combined Mathematics',
    guardianName: 'Nimal Gunawardena',
    guardianContact: 'guardian.stu11@demo.smartroll.example',
    status: 'absent',
    checkInTime: '—',
    termAttendanceRate: 78.9,
    note: 'College admissions interview',
    extracurricularCategory: 'None',
    extracurricularActivities: [],
    extracurricularHoursPerWeek: 1.0,
  },
  {
    id: 'stu-12',
    name: 'Yasiru Bandara',
    studentCode: 'SR-0938',
    grade: 'Grade 9',
    classId: 'cls-9a',
    className: 'Grade 9A · History & Citizenship',
    guardianName: 'Madhavi Bandara',
    guardianContact: 'guardian.stu12@demo.smartroll.example',
    status: 'present',
    checkInTime: '07:53 AM',
    termAttendanceRate: 97.2,
    extracurricularCategory: 'Athletics',
    extracurricularActivities: ['Varsity Swimming', 'First Aid Corps'],
    extracurricularHoursPerWeek: 6.8,
  },
];

export const INITIAL_ACTIVITY_LOG: AttendanceActivityItem[] = [
  {
    id: 'act-1',
    studentName: 'Dilan Jayawardena',
    className: 'Grade 10B · Physics',
    status: 'late',
    timestamp: '08:19 AM',
    recordedBy: 'Kasun Jayasinghe',
    detail: 'Checked in at North Desk · School Bus school bus route 14 bus delay',
  },
  {
    id: 'act-2',
    studentName: 'Sahan Wickramasinghe',
    className: 'Grade 12A · Combined Mathematics',
    status: 'late',
    timestamp: '08:14 AM',
    recordedBy: 'Nuwan Jayawardena',
    detail: 'Late pass issued · Joined Period 1 lecture',
  },
  {
    id: 'act-3',
    studentName: 'Tharushi Silva',
    className: 'Grade 11A · English Literature',
    status: 'absent',
    timestamp: '08:08 AM',
    recordedBy: 'Parent Portal',
    detail: 'Excused absence note submitted by Ruwan Silva',
  },
  {
    id: 'act-4',
    studentName: 'Pavani Perera',
    className: 'Grade 6A · Sinhala & History',
    status: 'absent',
    timestamp: '08:05 AM',
    recordedBy: 'Dilani Perera',
    detail: 'Absent at morning homeroom · Guardian outreach pending',
  },
  {
    id: 'act-5',
    studentName: 'නෙත්මි ප්‍රනාන්දු',
    className: 'Grade 9A · History & Citizenship',
    status: 'present',
    timestamp: '07:54 AM',
    recordedBy: 'SmartGate Kiosk',
    detail: 'On-time campus arrival verified',
  },
];

export const INITIAL_STUDENT_NOTES: StudentNoteEntry[] = [
  {
    id: 'note-stu01-1',
    studentId: 'stu-01',
    authorName: 'Fathima Rizvi',
    authorRole: 'Homeroom 9A Advisor',
    authorInitials: 'TM',
    content: 'Checked in via Main Gate ahead of 08:00 AM homeroom assembly.',
    timestamp: '07:54 AM',
    dateLabel: 'Today, 4 Dec',
  },
  {
    id: 'note-stu02-1',
    studentId: 'stu-02',
    authorName: 'Kasun Jayasinghe',
    authorRole: 'Grade 10 Science & ICT Lead',
    authorAvatarUrl: '/src/assets/images/avatar_teacher_1796399329302.jpg',
    authorInitials: 'KJ',
    content: 'Delay on School Bus Route 14; issued morning grace pass for Period 1 AP Physics.',
    timestamp: '08:19 AM',
    dateLabel: 'Today, 4 Dec',
  },
  {
    id: 'note-stu03-1',
    studentId: 'stu-03',
    authorName: 'தர்ஷினி குமார்',
    authorRole: 'Grade 11A Literature',
    authorInitials: 'SL',
    content: 'Followed up regarding recurring Friday absences and missed morning seminar.',
    timestamp: '02:15 PM',
    dateLabel: '29 Nov',
  },
  {
    id: 'note-stu03-2',
    studentId: 'stu-03',
    authorName: 'Ruwan Silva',
    authorRole: 'Parent Guardian',
    authorInitials: 'CM',
    content: 'Excused medical appointment logged by parent; documentation uploaded for today.',
    timestamp: '08:08 AM',
    dateLabel: 'Today, 4 Dec',
  },
  {
    id: 'note-stu03-3',
    studentId: 'stu-03',
    authorName: 'Dr. Anjali Perera',
    authorRole: 'Principal',
    authorAvatarUrl: '/src/assets/images/avatar_principal_1796399328942.jpg',
    authorInitials: 'AP',
    content: 'Reviewed <80% threshold alert; counselor check-in scheduled for Monday morning.',
    timestamp: '08:22 AM',
    dateLabel: 'Today, 4 Dec',
  },
  {
    id: 'note-stu06-1',
    studentId: 'stu-06',
    authorName: 'Nuwan Jayawardena',
    authorRole: 'Grade 12A Calculus BC',
    authorInitials: 'AP',
    content: 'Arrived during Period 1 warm-up; reminder given about morning bell.',
    timestamp: '08:14 AM',
    dateLabel: 'Today, 4 Dec',
  },
  {
    id: 'note-stu09-1',
    studentId: 'stu-09',
    authorName: 'Dilani Perera',
    authorRole: 'Grade 6A Humanities',
    authorInitials: 'HA',
    content: 'Unverified morning absence · SMS alert queued for Sunethra Perera.',
    timestamp: '08:05 AM',
    dateLabel: 'Today, 4 Dec',
  },
  {
    id: 'note-stu11-1',
    studentId: 'stu-11',
    authorName: 'Dr. Anjali Perera',
    authorRole: 'Principal',
    authorAvatarUrl: '/src/assets/images/avatar_principal_1796399328942.jpg',
    authorInitials: 'AP',
    content: 'College admissions interview pre-approved; academic makeup packet shared.',
    timestamp: '07:45 AM',
    dateLabel: 'Today, 4 Dec',
  },
];

export const DEMO_AI_INSIGHTS: AttendanceInsight[] = [
  {
    id: 'bus-route-14-punctuality',
    category: 'Punctuality',
    severity: 'attention',
    title: 'Morning tardies cluster on Bus School Bus school bus route 14',
    summary:
      '14 of today’s 32 late arrivals checked in between 08:12 AM and 08:22 AM from Grades 10–12, matching Wednesday’s transit bottleneck pattern.',
    recommendedAction:
      'Extend the Period 1 grace window by 10 minutes for School Bus school bus route 14 students and notify homeroom teachers automatically.',
  },
  {
    id: 'grade-11-friday-dip',
    category: 'Homeroom Focus',
    severity: 'alert',
    title: 'Grade 11A attendance dipped 1.2% below term average',
    summary:
      'Grade 11A recorded 10 absences today (91.5% rate) compared with the school-wide 93.3% benchmark, driven partly by early-dismissal college interviews.',
    recommendedAction:
      'Share an automated afternoon check-in digest with Grade 11 advisors and verify the 2 unexcused absences before 10:00 AM.',
  },
  {
    id: 'weekly-recovery-momentum',
    category: 'Pattern',
    severity: 'positive',
    title: 'Lower-school attendance gained +1.8% week-over-week',
    summary:
      'Grades 6A and 7B sustained 94.8% combined daily attendance this week after parent evening reminders were sent at 6:30 PM.',
    recommendedAction:
      'Keep the evening reminder cadence ahead of Monday’s Robotics Day preparation.',
  },
];

export const UPCOMING_EVENTS: SchoolEventItem[] = [
  {
    id: 'evt-1',
    title: 'Inter-School Robotics & Innovation Day',
    dateLabel: 'Mon, 7 Dec',
    timeWindow: '09:00 AM – 01:30 PM',
    location: 'STEM Innovation Centre',
    category: 'Academic Event',
    affectedScope: 'Grades 9–12',
    attendanceImpact: 'Expect a morning check-in peak before the first bell',
  },
  {
    id: 'evt-2',
    title: 'Parent-Teacher Progress Conferences',
    dateLabel: 'Wed, 9 Dec',
    timeWindow: '01:00 PM – 05:30 PM',
    location: 'Main Academic Wing',
    category: 'Conference',
    affectedScope: 'All Grades (Early Dismissal)',
    attendanceImpact: 'Parent meetings · Roll call closes at 11:45 AM',
  },
  {
    id: 'evt-3',
    title: 'All-Island English & Tamil Debate Meet',
    dateLabel: 'Thu, 10 Dec',
    timeWindow: '08:15 AM – 04:00 PM',
    location: 'Off-campus · Kandy Youth Centre',
    category: 'Athletics & Clubs',
    affectedScope: '24 Rostered Students',
    attendanceImpact: 'Pre-approved school activity exemptions active',
  },
  {
    id: 'evt-4',
    title: 'Annual Cultural Day Showcase',
    dateLabel: 'Fri, 11 Dec',
    timeWindow: '10:30 AM – 12:00 PM',
    location: 'Lakview Main Auditorium',
    category: 'School Assembly',
    affectedScope: 'All Campus',
    attendanceImpact: 'Cultural performances and student participation',
  },
];

export const INITIAL_SCHOOL_HOLIDAYS: SchoolHolidayItem[] = [
  {
    id: 'hol-founders',
    title: 'School Founders’ Day',
    isoDate: '2026-12-08',
    dateLabel: 'Tue, 8 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'Annual Lakview heritage observance · Classes, alerts, and roll-call reminders suspended.',
  },
  {
    id: 'hol-winter-start',
    title: 'Year-End School Holiday',
    isoDate: '2026-12-21',
    dateLabel: 'Mon, 21 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'Year-end school holiday across Grades 6–12 · Attendance tracking paused.',
  },
  {
    id: 'hol-winter-22',
    title: 'School Holiday',
    isoDate: '2026-12-22',
    dateLabel: 'Tue, 22 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'Campus closed for winter recess · Automated alerts paused.',
  },
  {
    id: 'hol-winter-23',
    title: 'School Holiday',
    isoDate: '2026-12-23',
    dateLabel: 'Wed, 23 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'Campus closed for winter recess · Automated alerts paused.',
  },
  {
    id: 'hol-dec-24',
    title: 'December School Holiday',
    isoDate: '2026-12-24',
    dateLabel: 'Thu, 24 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'School holiday · Attendance alerts and reminders disabled.',
  },
  {
    id: 'hol-xmas',
    title: 'Christmas Day',
    isoDate: '2026-12-25',
    dateLabel: 'Fri, 25 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'School-wide Christmas holiday · Campus closed and roll call suspended.',
  },
  {
    id: 'hol-ny-eve',
    title: 'Year-End School Closure',
    isoDate: '2026-12-31',
    dateLabel: 'Thu, 31 Dec',
    holidayType: 'School-Wide Holiday',
    description: 'Year-end school holiday · No attendance alerts or reminders.',
  },
  {
    id: 'hol-ny-day',
    title: 'New Year’s Day',
    isoDate: '2027-01-01',
    dateLabel: 'Fri, 1 Jan',
    holidayType: 'School-Wide Holiday',
    description: 'New Year school holiday · Campus closed.',
  },
];
