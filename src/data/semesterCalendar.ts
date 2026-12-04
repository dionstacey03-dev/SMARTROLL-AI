import type {AttendanceStatus, StudentRecord} from './attendanceData';

export type CalendarDayStatus = AttendanceStatus | 'holiday' | 'future';

export interface SemesterDayEntry {
  isoDate: string;
  dateObj: Date;
  monthIndex: number; // 7=Aug, 8=Sep, 9=Oct, 10=Nov, 11=Dec
  monthShort: string;
  dayOfMonth: number;
  weekdayIndex: number; // 0=Mon .. 4=Fri
  weekdayShort: string;
  weekIndex: number; // 0..14
  status: CalendarDayStatus;
  checkInTime: string;
  note: string;
}

const HOLIDAY_MAP: Record<string, string> = {
  '2026-09-07': 'Labor Day · School Closed',
  '2026-10-12': 'Fall Recess · No Classes',
  '2026-10-13': 'Faculty In-Service · No Classes',
  '2026-11-11': 'Veterans Day · School Closed',
  '2026-11-26': 'Thanksgiving Break · School Closed',
  '2026-11-27': 'Thanksgiving Break · School Closed',
};

const MONTH_SHORTS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAY_SHORTS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generates deterministic Fall 2026 school-day attendance entries (Aug 24 – Dec 4, 2026)
 * calibrated to each student's term attendance rate and synced with today's live Roll Call status.
 */
export function buildStudentSemesterCalendar(student: StudentRecord): SemesterDayEntry[] {
  const start = new Date(2026, 7, 24); // Mon Aug 24, 2026
  const end = new Date(2026, 11, 4); // Fri Dec 4, 2026
  const todayIso = '2026-12-04';

  const seedBase = hashString(student.id + student.studentCode);
  const absenceProbability = Math.max(0.01, Math.min(0.28, (100 - student.termAttendanceRate) / 100));
  const lateProbability = student.termAttendanceRate < 85 ? 0.1 : 0.055;

  const entries: SemesterDayEntry[] = [];
  let cursor = new Date(start);
  let weekIndex = 0;

  while (cursor <= end) {
    const jsDay = cursor.getDay(); // 0=Sun, 1=Mon..5=Fri, 6=Sat
    if (jsDay >= 1 && jsDay <= 5) {
      const isoDate = toIsoDate(cursor);
      const weekdayIndex = jsDay - 1;
      const monthIndex = cursor.getMonth();
      const dayOfMonth = cursor.getDate();

      if (HOLIDAY_MAP[isoDate]) {
        entries.push({
          isoDate,
          dateObj: new Date(cursor),
          monthIndex,
          monthShort: MONTH_SHORTS[monthIndex] ?? '',
          dayOfMonth,
          weekdayIndex,
          weekdayShort: WEEKDAY_SHORTS[weekdayIndex] ?? '',
          weekIndex,
          status: 'holiday',
          checkInTime: '—',
          note: HOLIDAY_MAP[isoDate],
        });
      } else if (isoDate === todayIso) {
        entries.push({
          isoDate,
          dateObj: new Date(cursor),
          monthIndex,
          monthShort: MONTH_SHORTS[monthIndex] ?? '',
          dayOfMonth,
          weekdayIndex,
          weekdayShort: WEEKDAY_SHORTS[weekdayIndex] ?? '',
          weekIndex,
          status: student.status,
          checkInTime: student.checkInTime,
          note:
            student.note ??
            (student.status === 'present'
              ? 'On-time check-in verified today'
              : student.status === 'late'
                ? 'Late arrival logged today'
                : 'Marked absent in today’s roll call'),
        });
      } else {
        // Deterministic pseudo-random roll per day with mild Monday tardy / Friday absence realism
        const dayHash = hashString(`${seedBase}-${isoDate}`) % 1000;
        const roll = dayHash / 1000;
        const mondayLateBoost = weekdayIndex === 0 ? 0.03 : 0;
        const fridayAbsentBoost = weekdayIndex === 4 && student.termAttendanceRate < 85 ? 0.04 : 0;

        let status: AttendanceStatus = 'present';
        let checkInTime = `07:${46 + (dayHash % 14)} AM`;
        let note = 'On-time homeroom check-in';

        if (roll < absenceProbability + fridayAbsentBoost) {
          status = 'absent';
          checkInTime = '—';
          note =
            dayHash % 3 === 0
              ? 'Excused absence logged by guardian'
              : 'Full-day absence recorded';
        } else if (roll < absenceProbability + fridayAbsentBoost + lateProbability + mondayLateBoost) {
          status = 'late';
          checkInTime = `08:${10 + (dayHash % 18)} AM`;
          note =
            weekdayIndex === 0
              ? 'Morning transit arrival after 08:05 AM bell'
              : 'Period 1 tardy pass issued';
        }

        entries.push({
          isoDate,
          dateObj: new Date(cursor),
          monthIndex,
          monthShort: MONTH_SHORTS[monthIndex] ?? '',
          dayOfMonth,
          weekdayIndex,
          weekdayShort: WEEKDAY_SHORTS[weekdayIndex] ?? '',
          weekIndex,
          status,
          checkInTime,
          note,
        });
      }

      if (jsDay === 5) {
        weekIndex += 1;
      }
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return entries;
}

export interface SemesterStats {
  schoolDays: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  longestPresentStreak: number;
  currentStreak: number;
  topPatternNote: string;
}

export function computeSemesterStats(entries: SemesterDayEntry[]): SemesterStats {
  let schoolDays = 0;
  let presentDays = 0;
  let lateDays = 0;
  let absentDays = 0;
  let longestPresentStreak = 0;
  let runningStreak = 0;

  const lateByWeekday = [0, 0, 0, 0, 0];
  const absentByWeekday = [0, 0, 0, 0, 0];

  for (const day of entries) {
    if (day.status === 'holiday' || day.status === 'future') continue;
    schoolDays += 1;

    if (day.status === 'present') {
      presentDays += 1;
      runningStreak += 1;
      if (runningStreak > longestPresentStreak) {
        longestPresentStreak = runningStreak;
      }
    } else if (day.status === 'late') {
      lateDays += 1;
      lateByWeekday[day.weekdayIndex] += 1;
      runningStreak = 0;
    } else {
      absentDays += 1;
      absentByWeekday[day.weekdayIndex] += 1;
      runningStreak = 0;
    }
  }

  const maxLateCount = Math.max(...lateByWeekday);
  const maxAbsentCount = Math.max(...absentByWeekday);

  let topPatternNote = 'Consistent morning attendance across all weekdays.';
  if (maxAbsentCount >= 2) {
    const dayIdx = absentByWeekday.indexOf(maxAbsentCount);
    topPatternNote = `Highest absences occur on ${WEEKDAY_SHORTS[dayIdx]}s (${maxAbsentCount} this semester).`;
  } else if (maxLateCount >= 2) {
    const dayIdx = lateByWeekday.indexOf(maxLateCount);
    topPatternNote = `Tardies cluster on ${WEEKDAY_SHORTS[dayIdx]} mornings (${maxLateCount} late arrivals).`;
  }

  return {
    schoolDays,
    presentDays,
    lateDays,
    absentDays,
    longestPresentStreak,
    currentStreak: runningStreak,
    topPatternNote,
  };
}

export interface AttendanceTrendMetrics {
  currentWeeklyRate: number;
  historicalMonthlyRate: number;
  delta: number;
  direction: 'up' | 'down' | 'steady';
  weeklyAttendedDays: number;
  weeklySchoolDays: number;
  monthlySchoolDays: number;
}

/**
 * Compares the student's current week attendance rate (Mon Nov 30 – Fri Dec 4)
 * against their preceding 20-school-day historical monthly average.
 */
export function computeAttendanceTrend(entries: SemesterDayEntry[]): AttendanceTrendMetrics {
  const schoolEntries = entries.filter(
    (entry) => entry.status !== 'holiday' && entry.status !== 'future',
  );

  if (schoolEntries.length === 0) {
    return {
      currentWeeklyRate: 0,
      historicalMonthlyRate: 0,
      delta: 0,
      direction: 'steady',
      weeklyAttendedDays: 0,
      weeklySchoolDays: 0,
      monthlySchoolDays: 0,
    };
  }

  const maxWeekIndex = Math.max(...schoolEntries.map((e) => e.weekIndex));
  const currentWeekEntries = schoolEntries.filter((e) => e.weekIndex === maxWeekIndex);
  const priorEntries = schoolEntries.filter((e) => e.weekIndex < maxWeekIndex);
  const historicalMonthEntries = priorEntries.slice(-20);

  const countAttended = (list: SemesterDayEntry[]) =>
    list.filter((e) => e.status === 'present' || e.status === 'late').length;

  const weeklySchoolDays = currentWeekEntries.length;
  const weeklyAttendedDays = countAttended(currentWeekEntries);
  const currentWeeklyRate =
    weeklySchoolDays > 0 ? Number(((weeklyAttendedDays / weeklySchoolDays) * 100).toFixed(1)) : 0;

  const monthlySchoolDays = historicalMonthEntries.length;
  const monthlyAttendedDays = countAttended(historicalMonthEntries);
  const historicalMonthlyRate =
    monthlySchoolDays > 0
      ? Number(((monthlyAttendedDays / monthlySchoolDays) * 100).toFixed(1))
      : currentWeeklyRate;

  const delta = Number((currentWeeklyRate - historicalMonthlyRate).toFixed(1));
  const direction: 'up' | 'down' | 'steady' =
    delta >= 1.5 ? 'up' : delta <= -1.5 ? 'down' : 'steady';

  return {
    currentWeeklyRate,
    historicalMonthlyRate,
    delta,
    direction,
    weeklyAttendedDays,
    weeklySchoolDays,
    monthlySchoolDays,
  };
}
