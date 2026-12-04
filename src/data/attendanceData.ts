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
  name: 'Oakridge Preparatory Academy',
  term: 'Fall Semester 2026',
  currentDateLabel: 'Friday, December 4, 2026',
  baseTotalStudents: 1248,
};

export const PERSONA_PROFILES: Record<UserRole, PersonaProfile> = {
  Administrator: {
    role: 'Administrator',
    name: 'Dr. Elena Vance',
    title: 'Principal',
    scopeLabel: 'All 24 Homerooms',
    avatarUrl: '/src/assets/images/avatar_principal_1796399328942.jpg',
    initials: 'EV',
  },
  Teacher: {
    role: 'Teacher',
    name: 'Marcus Chen',
    title: 'Grade 10 STEM Lead',
    scopeLabel: 'Room 204 · AP Physics & Homeroom 10B',
    avatarUrl: '/src/assets/images/avatar_teacher_1796399329302.jpg',
    initials: 'MC',
  },
  Parent: {
    role: 'Parent',
    name: 'Priya Nair',
    title: 'Parent Guardian',
    scopeLabel: 'Maya Nair · Grade 9A',
    initials: 'PN',
  },
  Student: {
    role: 'Student',
    name: 'Jordan Brooks',
    title: 'Grade 11 Student',
    scopeLabel: 'Homeroom 11A · Student ID SR-1104',
    initials: 'JB',
  },
};

export const WEEKLY_ATTENDANCE_DATA: WeeklyAttendancePoint[] = [
  {
    day: 'Mon',
    dateLabel: 'Nov 30',
    present: 1178,
    absent: 44,
    late: 26,
    total: 1248,
    rate: 94.4,
    previousWeekRate: 92.6,
  },
  {
    day: 'Tue',
    dateLabel: 'Dec 1',
    present: 1184,
    absent: 41,
    late: 23,
    total: 1248,
    rate: 94.9,
    previousWeekRate: 93.1,
  },
  {
    day: 'Wed',
    dateLabel: 'Dec 2',
    present: 1159,
    absent: 54,
    late: 35,
    total: 1248,
    rate: 92.9,
    previousWeekRate: 91.8,
  },
  {
    day: 'Thu',
    dateLabel: 'Dec 3',
    present: 1171,
    absent: 49,
    late: 28,
    total: 1248,
    rate: 93.8,
    previousWeekRate: 92.4,
  },
  {
    day: 'Fri',
    dateLabel: 'Dec 4',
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
    className: 'Grade 6A · Humanities',
    grade: 'Grade 6',
    room: 'North 104',
    teacher: 'Hannah Alverez',
    teacherEmail: 'h.alverez@oakridge.edu',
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
    className: 'Grade 7B · Life Sciences',
    grade: 'Grade 7',
    room: 'Lab 112',
    teacher: 'David Okafor',
    teacherEmail: 'd.okafor@oakridge.edu',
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
    className: 'Grade 8A · Algebra II',
    grade: 'Grade 8',
    room: 'West 201',
    teacher: 'Claire Bennett',
    teacherEmail: 'c.bennett@oakridge.edu',
    total: 174,
    present: 162,
    absent: 8,
    late: 4,
    trendDelta: -0.6,
    rollCallCompleted: false,
  },
  {
    id: 'cls-9a',
    className: 'Grade 9A · World History',
    grade: 'Grade 9',
    room: 'Main 218',
    teacher: 'Tariq Mahmood',
    teacherEmail: 't.mahmood@oakridge.edu',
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
    className: 'Grade 10B · AP Physics',
    grade: 'Grade 10',
    room: 'STEM 204',
    teacher: 'Marcus Chen',
    teacherEmail: 'm.chen@oakridge.edu',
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
    className: 'Grade 11A · Literature',
    grade: 'Grade 11',
    room: 'East 305',
    teacher: 'Sofia Lindqvist',
    teacherEmail: 's.lindqvist@oakridge.edu',
    total: 188,
    present: 172,
    absent: 10,
    late: 6,
    trendDelta: -1.2,
    rollCallCompleted: false,
  },
  {
    id: 'cls-12a',
    className: 'Grade 12A · Calculus BC',
    grade: 'Grade 12',
    room: 'Senior 312',
    teacher: 'Arthur Pendelton',
    teacherEmail: 'a.pendelton@oakridge.edu',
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
    name: 'Maya Nair',
    studentCode: 'SR-0912',
    grade: 'Grade 9',
    classId: 'cls-9a',
    className: 'Grade 9A · World History',
    guardianName: 'Priya Nair',
    guardianContact: 'priya.nair@family.example',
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
    name: 'Liam Gallagher',
    studentCode: 'SR-1041',
    grade: 'Grade 10',
    classId: 'cls-10b',
    className: 'Grade 10B · AP Physics',
    guardianName: 'Sarah Gallagher',
    guardianContact: 's.gallagher@family.example',
    status: 'late',
    checkInTime: '08:19 AM',
    termAttendanceRate: 91.2,
    note: 'Transit delay on Route 14',
    extracurricularCategory: 'Athletics',
    extracurricularActivities: ['JV Soccer'],
    extracurricularHoursPerWeek: 3.5,
  },
  {
    id: 'stu-03',
    name: 'Chloe Morales',
    studentCode: 'SR-1118',
    grade: 'Grade 11',
    classId: 'cls-11a',
    className: 'Grade 11A · Literature',
    guardianName: 'Carlos Morales',
    guardianContact: 'cmorales@family.example',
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
    name: 'Ethan Park',
    studentCode: 'SR-1029',
    grade: 'Grade 10',
    classId: 'cls-10b',
    className: 'Grade 10B · AP Physics',
    guardianName: 'Min-Jae Park',
    guardianContact: 'mjpark@family.example',
    status: 'present',
    checkInTime: '07:49 AM',
    termAttendanceRate: 97.6,
    extracurricularCategory: 'STEM & Robotics',
    extracurricularActivities: ['Robotics Club', 'Science Bowl'],
    extracurricularHoursPerWeek: 6.5,
  },
  {
    id: 'stu-05',
    name: 'Zara Mensah',
    studentCode: 'SR-0844',
    grade: 'Grade 8',
    classId: 'cls-8a',
    className: 'Grade 8A · Algebra II',
    guardianName: 'Kwame Mensah',
    guardianContact: 'kmensah@family.example',
    status: 'present',
    checkInTime: '07:58 AM',
    termAttendanceRate: 96.1,
    extracurricularCategory: 'Community & Leadership',
    extracurricularActivities: ['Middle School Council', 'Peer Tutoring'],
    extracurricularHoursPerWeek: 5.2,
  },
  {
    id: 'stu-06',
    name: 'Noah Patel',
    studentCode: 'SR-1207',
    grade: 'Grade 12',
    classId: 'cls-12a',
    className: 'Grade 12A · Calculus BC',
    guardianName: 'Asha Patel',
    guardianContact: 'asha.patel@family.example',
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
    name: 'Isabella Rossi',
    studentCode: 'SR-0733',
    grade: 'Grade 7',
    classId: 'cls-7b',
    className: 'Grade 7B · Life Sciences',
    guardianName: 'Marco Rossi',
    guardianContact: 'mrossi@family.example',
    status: 'present',
    checkInTime: '07:51 AM',
    termAttendanceRate: 99.1,
    extracurricularCategory: 'Arts & Debate',
    extracurricularActivities: ['Chamber Strings', 'Junior Debate', 'Eco Club'],
    extracurricularHoursPerWeek: 7.8,
  },
  {
    id: 'stu-08',
    name: 'Jordan Brooks',
    studentCode: 'SR-1104',
    grade: 'Grade 11',
    classId: 'cls-11a',
    className: 'Grade 11A · Literature',
    guardianName: 'Denise Brooks',
    guardianContact: 'dbrooks@family.example',
    status: 'present',
    checkInTime: '07:56 AM',
    termAttendanceRate: 95.8,
    extracurricularCategory: 'Arts & Debate',
    extracurricularActivities: ['Varsity Debate', 'Model UN'],
    extracurricularHoursPerWeek: 5.8,
  },
  {
    id: 'stu-09',
    name: 'Avery Thompson',
    studentCode: 'SR-0619',
    grade: 'Grade 6',
    classId: 'cls-6a',
    className: 'Grade 6A · Humanities',
    guardianName: 'Rachel Thompson',
    guardianContact: 'rthompson@family.example',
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
    name: 'Mateo Silva',
    studentCode: 'SR-1055',
    grade: 'Grade 10',
    classId: 'cls-10b',
    className: 'Grade 10B · AP Physics',
    guardianName: 'Lucia Silva',
    guardianContact: 'lsilva@family.example',
    status: 'present',
    checkInTime: '07:47 AM',
    termAttendanceRate: 96.9,
    extracurricularCategory: 'Athletics',
    extracurricularActivities: ['Varsity Track', 'Cross Country'],
    extracurricularHoursPerWeek: 6.2,
  },
  {
    id: 'stu-11',
    name: 'Sienna Wright',
    studentCode: 'SR-1219',
    grade: 'Grade 12',
    classId: 'cls-12a',
    className: 'Grade 12A · Calculus BC',
    guardianName: 'Gregory Wright',
    guardianContact: 'gwright@family.example',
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
    name: 'Lucas Kim',
    studentCode: 'SR-0938',
    grade: 'Grade 9',
    classId: 'cls-9a',
    className: 'Grade 9A · World History',
    guardianName: 'Hana Kim',
    guardianContact: 'hkim@family.example',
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
    studentName: 'Liam Gallagher',
    className: 'Grade 10B · AP Physics',
    status: 'late',
    timestamp: '08:19 AM',
    recordedBy: 'Marcus Chen',
    detail: 'Checked in at North Desk · Route 14 bus delay',
  },
  {
    id: 'act-2',
    studentName: 'Noah Patel',
    className: 'Grade 12A · Calculus BC',
    status: 'late',
    timestamp: '08:14 AM',
    recordedBy: 'Arthur Pendelton',
    detail: 'Late pass issued · Joined Period 1 lecture',
  },
  {
    id: 'act-3',
    studentName: 'Chloe Morales',
    className: 'Grade 11A · Literature',
    status: 'absent',
    timestamp: '08:08 AM',
    recordedBy: 'Parent Portal',
    detail: 'Excused absence note submitted by Carlos Morales',
  },
  {
    id: 'act-4',
    studentName: 'Avery Thompson',
    className: 'Grade 6A · Humanities',
    status: 'absent',
    timestamp: '08:05 AM',
    recordedBy: 'Hannah Alverez',
    detail: 'Absent at morning homeroom · Guardian outreach pending',
  },
  {
    id: 'act-5',
    studentName: 'Maya Nair',
    className: 'Grade 9A · World History',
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
    authorName: 'Tariq Mahmood',
    authorRole: 'Homeroom 9A Advisor',
    authorInitials: 'TM',
    content: 'Checked in via Main Gate ahead of 08:00 AM homeroom assembly.',
    timestamp: '07:54 AM',
    dateLabel: 'Today, Dec 4',
  },
  {
    id: 'note-stu02-1',
    studentId: 'stu-02',
    authorName: 'Marcus Chen',
    authorRole: 'Grade 10 STEM Lead',
    authorAvatarUrl: '/src/assets/images/avatar_teacher_1796399329302.jpg',
    authorInitials: 'MC',
    content: 'Transit delay on Route 14; issued morning grace pass for Period 1 AP Physics.',
    timestamp: '08:19 AM',
    dateLabel: 'Today, Dec 4',
  },
  {
    id: 'note-stu03-1',
    studentId: 'stu-03',
    authorName: 'Sofia Lindqvist',
    authorRole: 'Grade 11A Literature',
    authorInitials: 'SL',
    content: 'Followed up regarding recurring Friday absences and missed morning seminar.',
    timestamp: '02:15 PM',
    dateLabel: 'Nov 29',
  },
  {
    id: 'note-stu03-2',
    studentId: 'stu-03',
    authorName: 'Carlos Morales',
    authorRole: 'Parent Guardian',
    authorInitials: 'CM',
    content: 'Excused medical appointment logged by parent; documentation uploaded for today.',
    timestamp: '08:08 AM',
    dateLabel: 'Today, Dec 4',
  },
  {
    id: 'note-stu03-3',
    studentId: 'stu-03',
    authorName: 'Dr. Elena Vance',
    authorRole: 'Principal',
    authorAvatarUrl: '/src/assets/images/avatar_principal_1796399328942.jpg',
    authorInitials: 'EV',
    content: 'Reviewed <80% threshold alert; counselor check-in scheduled for Monday morning.',
    timestamp: '08:22 AM',
    dateLabel: 'Today, Dec 4',
  },
  {
    id: 'note-stu06-1',
    studentId: 'stu-06',
    authorName: 'Arthur Pendelton',
    authorRole: 'Grade 12A Calculus BC',
    authorInitials: 'AP',
    content: 'Arrived during Period 1 warm-up; reminder given about morning bell.',
    timestamp: '08:14 AM',
    dateLabel: 'Today, Dec 4',
  },
  {
    id: 'note-stu09-1',
    studentId: 'stu-09',
    authorName: 'Hannah Alverez',
    authorRole: 'Grade 6A Humanities',
    authorInitials: 'HA',
    content: 'Unverified morning absence · SMS alert queued for Rachel Thompson.',
    timestamp: '08:05 AM',
    dateLabel: 'Today, Dec 4',
  },
  {
    id: 'note-stu11-1',
    studentId: 'stu-11',
    authorName: 'Dr. Elena Vance',
    authorRole: 'Principal',
    authorAvatarUrl: '/src/assets/images/avatar_principal_1796399328942.jpg',
    authorInitials: 'EV',
    content: 'College admissions interview pre-approved; academic makeup packet shared.',
    timestamp: '07:45 AM',
    dateLabel: 'Today, Dec 4',
  },
];

export const DEMO_AI_INSIGHTS: AttendanceInsight[] = [
  {
    id: 'bus-route-14-punctuality',
    category: 'Punctuality',
    severity: 'attention',
    title: 'Morning tardies cluster on Bus Route 14',
    summary:
      '14 of today’s 32 late arrivals checked in between 08:12 AM and 08:22 AM from Grades 10–12, matching Wednesday’s transit bottleneck pattern.',
    recommendedAction:
      'Extend the Period 1 grace window by 10 minutes for Route 14 riders and notify homeroom teachers automatically.',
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
      'Keep the evening reminder cadence ahead of Monday’s Winter STEM Showcase rehearsal.',
  },
];

export const UPCOMING_EVENTS: SchoolEventItem[] = [
  {
    id: 'evt-1',
    title: 'Winter STEM & Robotics Showcase',
    dateLabel: 'Mon, Dec 7',
    timeWindow: '09:00 AM – 01:30 PM',
    location: 'Innovation Pavilion',
    category: 'Academic Event',
    affectedScope: 'Grades 9–12',
    attendanceImpact: 'Expect +2.4% check-in peak at 08:30 AM',
  },
  {
    id: 'evt-2',
    title: 'Parent-Teacher Progress Conferences',
    dateLabel: 'Wed, Dec 9',
    timeWindow: '01:00 PM – 05:30 PM',
    location: 'Main Academic Wing',
    category: 'Conference',
    affectedScope: 'All Grades (Early Dismissal)',
    attendanceImpact: 'Half-day schedule · Roll call closes 11:45 AM',
  },
  {
    id: 'evt-3',
    title: 'Regional Debate Invitational',
    dateLabel: 'Thu, Dec 10',
    timeWindow: '08:15 AM – 04:00 PM',
    location: 'Off-Campus · Westford Hall',
    category: 'Athletics & Clubs',
    affectedScope: '24 Rostered Students',
    attendanceImpact: 'Pre-approved school activity exemptions active',
  },
  {
    id: 'evt-4',
    title: 'Winter Arts Assembly',
    dateLabel: 'Fri, Dec 11',
    timeWindow: '10:30 AM – 12:00 PM',
    location: 'Oakridge Auditorium',
    category: 'School Assembly',
    affectedScope: 'All Campus',
    attendanceImpact: 'Period 3 block shifted for auditorium check-in',
  },
];

export const INITIAL_SCHOOL_HOLIDAYS: SchoolHolidayItem[] = [
  {
    id: 'hol-founders',
    title: 'Founders’ Heritage Day',
    isoDate: '2026-12-08',
    dateLabel: 'Tue, Dec 8',
    holidayType: 'School-Wide Holiday',
    description: 'Annual Oakridge heritage observance · Classes, alerts, and roll-call reminders suspended.',
  },
  {
    id: 'hol-winter-start',
    title: 'Winter Recess — Day 1',
    isoDate: '2026-12-21',
    dateLabel: 'Mon, Dec 21',
    holidayType: 'School-Wide Holiday',
    description: 'Winter break begins across Grades 6–12 · No attendance tracking active.',
  },
  {
    id: 'hol-winter-22',
    title: 'Winter Recess — Day 2',
    isoDate: '2026-12-22',
    dateLabel: 'Tue, Dec 22',
    holidayType: 'School-Wide Holiday',
    description: 'Campus closed for winter recess · Automated alerts paused.',
  },
  {
    id: 'hol-winter-23',
    title: 'Winter Recess — Day 3',
    isoDate: '2026-12-23',
    dateLabel: 'Wed, Dec 23',
    holidayType: 'School-Wide Holiday',
    description: 'Campus closed for winter recess · Automated alerts paused.',
  },
  {
    id: 'hol-xmas-eve',
    title: 'Christmas Eve Observance',
    isoDate: '2026-12-24',
    dateLabel: 'Thu, Dec 24',
    holidayType: 'Public Holiday',
    description: 'Public holiday observance · Attendance alerts and reminders disabled.',
  },
  {
    id: 'hol-xmas',
    title: 'Christmas Day',
    isoDate: '2026-12-25',
    dateLabel: 'Fri, Dec 25',
    holidayType: 'Public Holiday',
    description: 'Federal public holiday · Campus closed and roll call suspended.',
  },
  {
    id: 'hol-ny-eve',
    title: 'New Year’s Eve Recess',
    isoDate: '2026-12-31',
    dateLabel: 'Thu, Dec 31',
    holidayType: 'School-Wide Holiday',
    description: 'Year-end school holiday · No attendance alerts or reminders.',
  },
  {
    id: 'hol-ny-day',
    title: 'New Year’s Day',
    isoDate: '2027-01-01',
    dateLabel: 'Fri, Jan 1',
    holidayType: 'Public Holiday',
    description: 'Public holiday · Campus closed.',
  },
];
