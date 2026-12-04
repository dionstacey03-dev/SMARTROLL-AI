import React, {useMemo} from 'react';
import {motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Mail,
  XCircle,
} from 'lucide-react';
import type {StudentRecord} from '../data/attendanceData';
import {
  buildStudentSemesterCalendar,
  computeSemesterStats,
} from '../data/semesterCalendar';
import {SemesterHeatmap} from './SemesterHeatmap';
import {StudentAvatar} from './StudentAvatar';
import {triggerHaptic} from '../utils/haptics';

interface StudentProfileViewProps {
  student: StudentRecord;
  allStudents: StudentRecord[];
  threshold: number;
  onSelectStudent: (studentId: string) => void;
  onBackToDirectory: () => void;
  onOpenRollCallForClass: (classId: string) => void;
}

export function StudentProfileView({
  student,
  allStudents,
  threshold,
  onSelectStudent,
  onBackToDirectory,
  onOpenRollCallForClass,
}: StudentProfileViewProps) {
  const calendarEntries = useMemo(
    () => buildStudentSemesterCalendar(student),
    [student],
  );
  const stats = useMemo(
    () => computeSemesterStats(calendarEntries),
    [calendarEntries],
  );

  const isBelowThreshold = student.termAttendanceRate < threshold;

  const getTodayStatusInfo = () => {
    if (student.status === 'present') {
      return {label: 'Present Today', icon: CheckCircle2, tone: 'text-emerald-700 dark:text-emerald-400'};
    }
    if (student.status === 'late') {
      return {label: 'Late Today', icon: Clock, tone: 'text-amber-700 dark:text-amber-400'};
    }
    return {label: 'Absent Today', icon: XCircle, tone: 'text-rose-700 dark:text-rose-400'};
  };

  const todayStatus = getTodayStatusInfo();
  const TodayIcon = todayStatus.icon;

  return (
    <motion.div
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -8}}
      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
      className="space-y-6"
    >
      {/* Top Action Strip + Profile Header */}
      <section className="clay-card p-6 space-y-5" aria-labelledby="student-profile-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onBackToDirectory();
            }}
            className="clay-button flex h-10 items-center gap-2 px-3.5 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Directory</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="profile-student-select" className="text-xs font-semibold text-[var(--text-muted)]">
              Inspect student:
            </label>
            <select
              id="profile-student-select"
              value={student.id}
              onChange={(e) => {
                triggerHaptic('light');
                onSelectStudent(e.target.value);
              }}
              className="clay-button h-10 px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.grade})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenRollCallForClass(student.classId);
              }}
              className="clay-button-primary flex h-10 items-center gap-2 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Open Class Roll Call</span>
            </button>
          </div>
        </div>

        <div className="pt-2 border-t clay-divider flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <StudentAvatar
              name={student.name}
              avatarUrl={student.avatarUrl}
              size="lg"
            />

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="student-profile-heading"
                  className="font-display text-xl font-bold text-[var(--text-primary)]"
                >
                  {student.name}
                </h2>
                <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                <span className="font-mono-tabular text-xs font-semibold text-[var(--text-muted)]">
                  {student.studentCode}
                </span>
                <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {student.className}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                <span className={`inline-flex items-center gap-1.5 font-semibold ${todayStatus.tone}`}>
                  <TodayIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{todayStatus.label}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">Check-in {student.checkInTime}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Guardian: {student.guardianName} ({student.guardianContact})
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="text-xs font-medium text-[var(--text-muted)]">
                Semester Attendance Rate
              </div>
              <div
                className={`font-mono-tabular text-2xl font-bold ${
                  isBelowThreshold
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {student.termAttendanceRate.toFixed(1)}%
              </div>
              {isBelowThreshold && (
                <div className="inline-flex items-center justify-end gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Below {threshold}% alert threshold</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Semester Attendance Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Semester Attendance Summary">
        <div className="clay-card p-5 space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">Days Present</span>
          <div className="font-mono-tabular text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {stats.presentDays}
          </div>
          <p className="text-xs text-[var(--text-muted)] tabular-nums">
            of {stats.schoolDays} school days
          </p>
        </div>

        <div className="clay-card p-5 space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">Late Arrivals</span>
          <div className="font-mono-tabular text-2xl font-bold text-amber-700 dark:text-amber-400">
            {stats.lateDays}
          </div>
          <p className="text-xs text-[var(--text-muted)]">Checked in after 08:05 AM</p>
        </div>

        <div className="clay-card p-5 space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">Days Absent</span>
          <div className="font-mono-tabular text-2xl font-bold text-rose-700 dark:text-rose-400">
            {stats.absentDays}
          </div>
          <p className="text-xs text-[var(--text-muted)]">Excused & unexcused</p>
        </div>

        <div className="clay-card p-5 space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">Best On-Time Streak</span>
          <div className="font-mono-tabular text-2xl font-bold text-violet-700 dark:text-violet-300">
            {stats.longestPresentStreak}d
          </div>
          <p className="text-xs text-[var(--text-muted)] tabular-nums">
            Current streak: {stats.currentStreak}d
          </p>
        </div>
      </section>

      {/* Semester Calendar Heatmap */}
      <SemesterHeatmap
        entries={calendarEntries}
        studentName={student.name}
        patternSummary={stats.topPatternNote}
      />
    </motion.div>
  );
}
