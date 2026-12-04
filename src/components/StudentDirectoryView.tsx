import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Columns2,
  Download,
  History,
  Mail,
  Search,
  TrendingUp,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AttendanceActivityItem,
  AttendanceStatus,
  StudentRecord,
} from '../data/attendanceData';
import {
  buildStudentSemesterCalendar,
  computeAttendanceTrend,
  computeSemesterStats,
} from '../data/semesterCalendar';
import {exportStudentAttendanceCsv} from '../utils/csvExport';
import {triggerHaptic} from '../utils/haptics';
import {StudentAvatar} from './StudentAvatar';

export type DirectoryFilterMode = 'all' | AttendanceStatus | 'below_threshold';

interface StudentDirectoryViewProps {
  students: StudentRecord[];
  activityLog: AttendanceActivityItem[];
  initialFilter?: DirectoryFilterMode;
  threshold: number;
  onQuickCheckIn: (studentId: string, nextStatus: AttendanceStatus) => void;
  onSelectStudent: (studentId: string) => void;
}

function getNextStatus(current: AttendanceStatus): AttendanceStatus {
  if (current === 'absent') return 'present';
  if (current === 'present') return 'late';
  return 'absent';
}

export function StudentDirectoryView({
  students,
  activityLog,
  initialFilter = 'all',
  threshold,
  onQuickCheckIn,
  onSelectStudent,
}: StudentDirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DirectoryFilterMode>(initialFilter);
  const [recentlyToggledId, setRecentlyToggledId] = useState<string | null>(null);
  const [justExported, setJustExported] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    if (!recentlyToggledId) return;
    const timer = window.setTimeout(() => setRecentlyToggledId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [recentlyToggledId]);

  useEffect(() => {
    if (!justExported) return;
    const timer = window.setTimeout(() => setJustExported(false), 2000);
    return () => window.clearTimeout(timer);
  }, [justExported]);

  const standingById = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        icon: typeof CheckCircle2;
        badgeClass: string;
        tooltip: string;
      }
    >();

    for (const student of students) {
      const rate = student.termAttendanceRate;
      const trend = computeAttendanceTrend(buildStudentSemesterCalendar(student));

      if (rate < threshold) {
        map.set(student.id, {
          label: 'At Risk',
          icon: AlertTriangle,
          badgeClass:
            'bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
          tooltip: `${(threshold - rate).toFixed(1)}% below ${threshold}% threshold`,
        });
      } else if (trend.direction === 'up' && rate < 95) {
        map.set(student.id, {
          label: 'Improving',
          icon: TrendingUp,
          badgeClass:
            'bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
          tooltip: `Weekly rate +${trend.delta.toFixed(1)}% above monthly average`,
        });
      } else if (rate >= Math.max(95, threshold + 10)) {
        map.set(student.id, {
          label: 'Excellent',
          icon: Award,
          badgeClass:
            'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
          tooltip: `${(rate - threshold).toFixed(1)}% above ${threshold}% threshold`,
        });
      } else if (rate < threshold + 5) {
        map.set(student.id, {
          label: 'Near Limit',
          icon: Clock,
          badgeClass:
            'bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
          tooltip: `Within ${(rate - threshold).toFixed(1)}% of ${threshold}% threshold`,
        });
      } else {
        map.set(student.id, {
          label: 'On Track',
          icon: CheckCircle2,
          badgeClass:
            'bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300',
          tooltip: `${(rate - threshold).toFixed(1)}% above ${threshold}% threshold`,
        });
      }
    }

    return map;
  }, [students, threshold]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'below_threshold'
          ? s.termAttendanceRate < threshold
          : s.status === statusFilter);
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [students, query, statusFilter, threshold]);

  const statusMeta = (status: AttendanceStatus) => {
    if (status === 'present') {
      return {label: 'Present', icon: CheckCircle2, tone: 'text-emerald-700 dark:text-emerald-400'};
    }
    if (status === 'late') {
      return {label: 'Late', icon: Clock, tone: 'text-amber-700 dark:text-amber-400'};
    }
    return {label: 'Absent', icon: XCircle, tone: 'text-rose-700 dark:text-rose-400'};
  };

  const toggleCompareStudent = (studentId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      }
      if (prev.length >= 2) {
        return [prev[1], studentId];
      }
      return [...prev, studentId];
    });
  };

  const comparedStudents = useMemo(() => {
    const studentA = compareIds[0]
      ? students.find((s) => s.id === compareIds[0]) ?? null
      : null;
    const studentB = compareIds[1]
      ? students.find((s) => s.id === compareIds[1]) ?? null
      : null;
    return {studentA, studentB};
  }, [compareIds, students]);

  const buildComparisonDetails = (student: StudentRecord) => {
    const calendar = buildStudentSemesterCalendar(student);
    const stats = computeSemesterStats(calendar);
    const trend = computeAttendanceTrend(calendar);
    const standing = standingById.get(student.id);

    const liveItems = activityLog
      .filter((a) => a.studentName === student.name)
      .slice(0, 4)
      .map((a) => ({
        id: a.id,
        status: a.status,
        timeLabel: `Today · ${a.timestamp}`,
        detail: a.detail,
        source: a.recordedBy,
      }));

    const fallbackDays = calendar
      .filter((d) => d.status !== 'holiday' && d.status !== 'future')
      .slice(-4)
      .reverse()
      .map((d) => ({
        id: `cal-${student.id}-${d.isoDate}`,
        status: d.status as AttendanceStatus,
        timeLabel: `${d.weekdayShort}, ${d.monthShort} ${d.dayOfMonth} · ${d.checkInTime}`,
        detail: d.note,
        source: 'Semester Log',
      }));

    const combinedLogs =
      liveItems.length >= 3
        ? liveItems
        : [...liveItems, ...fallbackDays].slice(0, 4);

    return {stats, trend, standing, recentLogs: combinedLogs};
  };

  return (
    <motion.div
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -8}}
      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Student & Guardian Directory
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Showing {filtered.length} of {students.length} demonstration student profiles · Click any student for history &amp; alerts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="clay-inset flex items-center px-3 h-10 w-full sm:w-64">
            <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student, guardian, or ID..."
              aria-label="Search student, guardian, or ID"
              className="w-full bg-transparent pl-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          <div className="clay-inset flex flex-wrap items-center p-1 gap-1" role="group" aria-label="Filter students by status">
            {(
              [
                {id: 'all', label: 'All'},
                {id: 'present', label: 'Present'},
                {id: 'late', label: 'Late'},
                {id: 'absent', label: 'Absent'},
                {id: 'below_threshold', label: `Below ${threshold}%`},
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setStatusFilter(opt.id);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'clay-button text-violet-700 dark:text-violet-300'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setCompareMode((prev) => !prev);
            }}
            aria-pressed={compareMode}
            className={`flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              compareMode
                ? 'clay-button-primary text-white'
                : 'clay-button text-violet-700 dark:text-violet-300'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Compare Students</span>
          </button>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              triggerHaptic('success');
              exportStudentAttendanceCsv(filtered, threshold);
              setJustExported(true);
            }}
            className="clay-button flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold text-violet-700 dark:text-violet-300 disabled:opacity-50 whitespace-nowrap shrink-0"
            aria-label={`Export ${filtered.length} student attendance records as CSV`}
          >
            {justExported ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Exported</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compare Students Workspace & Side-by-Side Comparison */}
      <AnimatePresence initial={false}>
        {compareMode && (
          <motion.section
            initial={{opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            className="clay-inset p-4 sm:p-5 space-y-5"
            aria-label="Compare two students side by side"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Side-by-Side Student Comparison
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Select two students using the dropdowns or by clicking rows in the directory below.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select first student to compare"
                  value={compareIds[0] ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    triggerHaptic('light');
                    setCompareIds((prev) => {
                      const second = prev[1];
                      if (!val) return second ? [second] : [];
                      return second && second !== val ? [val, second] : [val];
                    });
                  }}
                  className="clay-button h-9 px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer max-w-[190px]"
                >
                  <option value="">Select Student A...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.id === compareIds[1]}>
                      {s.name} ({s.termAttendanceRate.toFixed(1)}%)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={!comparedStudents.studentA || !comparedStudents.studentB}
                  onClick={() => {
                    triggerHaptic('light');
                    setCompareIds((prev) =>
                      prev.length === 2 ? [prev[1], prev[0]] : prev,
                    );
                  }}
                  className="clay-button flex h-9 w-9 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
                  aria-label="Swap compared students"
                  title="Swap Student A and Student B"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                </button>

                <select
                  aria-label="Select second student to compare"
                  value={compareIds[1] ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    triggerHaptic('light');
                    setCompareIds((prev) => {
                      const first = prev[0];
                      if (!val) return first ? [first] : [];
                      return first && first !== val ? [first, val] : [val];
                    });
                  }}
                  className="clay-button h-9 px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer max-w-[190px]"
                >
                  <option value="">Select Student B...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.id === compareIds[0]}>
                      {s.name} ({s.termAttendanceRate.toFixed(1)}%)
                    </option>
                  ))}
                </select>

                {compareIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setCompareIds([]);
                    }}
                    className="clay-button h-9 px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCompareMode(false);
                  }}
                  className="clay-button flex h-9 w-9 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  aria-label="Close comparison view"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {comparedStudents.studentA && comparedStudents.studentB ? (
              (() => {
                const a = comparedStudents.studentA;
                const b = comparedStudents.studentB;
                const rateDiff = Number((a.termAttendanceRate - b.termAttendanceRate).toFixed(1));
                const pair = [a, b];

                return (
                  <div className="space-y-4 pt-3 border-t clay-divider">
                    {/* Comparison Delta Summary Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {rateDiff === 0
                          ? `Equal term attendance rate (${a.termAttendanceRate.toFixed(1)}%)`
                          : rateDiff > 0
                            ? `${a.name} leads by +${rateDiff.toFixed(1)}% term attendance`
                            : `${b.name} leads by +${Math.abs(rateDiff).toFixed(1)}% term attendance`}
                      </span>
                      <span className="font-mono-tabular text-[var(--text-muted)]">
                        {a.termAttendanceRate.toFixed(1)}% vs. {b.termAttendanceRate.toFixed(1)}% · Threshold {threshold}%
                      </span>
                    </div>

                    {/* 2-Column Side-by-Side Comparison Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t clay-divider divide-y lg:divide-y-0 lg:divide-x clay-divider">
                      {pair.map((student, colIdx) => {
                        const details = buildComparisonDetails(student);
                        const st = statusMeta(student.status);
                        const StIcon = st.icon;
                        const isBelow = student.termAttendanceRate < threshold;
                        const StandingIcon = details.standing?.icon ?? CheckCircle2;

                        return (
                          <div
                            key={student.id}
                            className={`space-y-4 ${
                              colIdx === 1 ? 'pt-4 lg:pt-0 lg:pl-6' : ''
                            }`}
                          >
                            {/* Student Identity Header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <StudentAvatar
                                  name={student.name}
                                  avatarUrl={student.avatarUrl}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        triggerHaptic('light');
                                        onSelectStudent(student.id);
                                      }}
                                      className="font-display text-sm font-bold text-[var(--text-primary)] hover:text-violet-700 dark:hover:text-violet-300 hover:underline text-left"
                                    >
                                      {student.name}
                                    </button>
                                    {details.standing && (
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${details.standing.badgeClass}`}
                                      >
                                        <StandingIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                        <span>{details.standing.label}</span>
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                    {student.studentCode} · {student.className}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <div
                                  className={`font-mono-tabular text-lg font-bold ${
                                    isBelow
                                      ? 'text-rose-700 dark:text-rose-400'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {student.termAttendanceRate.toFixed(1)}%
                                </div>
                                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${st.tone}`}>
                                  <StIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{st.label} ({student.checkInTime})</span>
                                </span>
                              </div>
                            </div>

                            {/* Rate Bar */}
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-clay)]/70 p-0.5">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  isBelow
                                    ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                                    : 'bg-gradient-to-r from-violet-500 to-purple-600'
                                }`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, student.termAttendanceRate))}%`,
                                }}
                              />
                            </div>

                            {/* Attendance Record Breakdown */}
                            <div className="grid grid-cols-4 gap-2 text-xs">
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)]">Present</div>
                                <div className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                                  {details.stats.presentDays}d
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)]">Late</div>
                                <div className="font-mono-tabular font-bold text-amber-700 dark:text-amber-400">
                                  {details.stats.lateDays}d
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)]">Absent</div>
                                <div className="font-mono-tabular font-bold text-rose-700 dark:text-rose-400">
                                  {details.stats.absentDays}d
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] text-[var(--text-muted)]">Streak</div>
                                <div className="font-mono-tabular font-bold text-violet-700 dark:text-violet-300">
                                  {details.stats.longestPresentStreak}d
                                </div>
                              </div>
                            </div>

                            {/* Weekly vs Monthly Trend Line */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] pt-2 border-t clay-divider">
                              <span>
                                Weekly vs. Monthly Avg:{' '}
                                <strong className="font-mono-tabular text-[var(--text-primary)]">
                                  {details.trend.currentWeeklyRate.toFixed(1)}%
                                </strong>{' '}
                                vs.{' '}
                                <strong className="font-mono-tabular">
                                  {details.trend.historicalMonthlyRate.toFixed(1)}%
                                </strong>
                              </span>
                              <span className="font-mono-tabular font-semibold">
                                {details.trend.delta >= 0 ? '+' : ''}
                                {details.trend.delta.toFixed(1)}%
                              </span>
                            </div>

                            {/* Recent Activity Log Entries */}
                            <div className="space-y-2 pt-2 border-t clay-divider">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                                <History className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Recent Activity Logs</span>
                              </div>
                              <ul className="divide-y clay-divider text-xs">
                                {details.recentLogs.map((log) => {
                                  const logMeta = statusMeta(log.status);
                                  const LogIcon = logMeta.icon;
                                  return (
                                    <li key={log.id} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className={`inline-flex items-center gap-1 font-semibold ${logMeta.tone}`}>
                                          <LogIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                          <span>{logMeta.label}</span>
                                        </span>
                                        <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                                          {log.timeLabel}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-[var(--text-secondary)]">
                                        {log.detail} · {log.source}
                                      </p>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="py-3 text-xs text-[var(--text-muted)]">
                {compareIds.length === 1
                  ? `1 student selected (${comparedStudents.studentA?.name ?? comparedStudents.studentB?.name}). Choose one more student to display the side-by-side comparison.`
                  : 'Select two students above or click any two rows in the directory table below to compare their attendance records and activity logs.'}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {filtered.length === 0 ? (
        <div className="clay-inset py-12 px-6 text-center space-y-3">
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            No matching student records
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Clear your search text or switch the attendance status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setQuery('');
              setStatusFilter('all');
            }}
            className="clay-button px-4 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b clay-divider text-xs font-semibold text-[var(--text-muted)]">
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 px-4">Homeroom</th>
                <th className="py-3 px-4">Guardian</th>
                <th className="py-3 px-4">Today</th>
                <th className="py-3 px-4 text-right">Term Rate</th>
                <th className="py-3 pl-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y clay-divider text-sm">
              {filtered.map((student, index) => {
                const st = statusMeta(student.status);
                const StIcon = st.icon;
                const isBelowThreshold = student.termAttendanceRate < threshold;
                const compareIdx = compareIds.indexOf(student.id);
                const isSelectedForCompare = compareIdx !== -1;

                return (
                  <tr
                    key={student.id}
                    onClick={() => {
                      triggerHaptic('light');
                      if (compareMode) {
                        toggleCompareStudent(student.id);
                      } else {
                        onSelectStudent(student.id);
                      }
                    }}
                    className={`transition-colors cursor-pointer group ${
                      isSelectedForCompare
                        ? 'bg-violet-500/10 dark:bg-violet-500/15'
                        : 'hover:bg-[var(--surface-clay-soft)]/60'
                    }`}
                  >
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        {compareMode && (
                          <span
                            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 font-mono-tabular text-[10px] font-bold shrink-0 ${
                              isSelectedForCompare
                                ? 'bg-violet-600 text-white'
                                : 'bg-[var(--surface-inset)] text-[var(--text-muted)]'
                            }`}
                            aria-hidden="true"
                          >
                            {compareIdx === 0 ? 'A' : compareIdx === 1 ? 'B' : '+'}
                          </span>
                        )}
                        <StudentAvatar
                          name={student.name}
                          avatarUrl={student.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic('light');
                              onSelectStudent(student.id);
                            }}
                            className="text-left font-semibold text-[var(--text-primary)] group-hover:text-violet-700 dark:group-hover:text-violet-300 hover:underline focus-visible:underline"
                          >
                            {student.name}
                          </button>
                          <div className="font-mono-tabular text-xs text-[var(--text-muted)]">
                            {student.studentCode} · Check-in {student.checkInTime}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)]">
                      {student.className}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-[var(--text-primary)]">
                        {student.guardianName}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{student.guardianContact}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${st.tone}`}>
                        <StIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{st.label}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-xs font-bold">
                      {(() => {
                        const standing = standingById.get(student.id);
                        const StandingIcon = standing?.icon ?? CheckCircle2;
                        return (
                          <div className="ml-auto w-38 space-y-1.5">
                            <div className="flex items-center justify-end gap-2">
                              {standing && (
                                <span
                                  title={standing.tooltip}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold font-sans whitespace-nowrap shrink-0 ${standing.badgeClass}`}
                                >
                                  <StandingIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{standing.label}</span>
                                </span>
                              )}
                              <span
                                className={
                                  isBelowThreshold
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : 'text-[var(--text-primary)]'
                                }
                              >
                                {student.termAttendanceRate.toFixed(1)}%
                              </span>
                            </div>
                            <div className="clay-inset h-1.5 w-full overflow-hidden rounded-full p-0.5">
                              <motion.div
                                initial={{scaleX: 0}}
                                animate={{scaleX: 1}}
                                transition={{
                                  duration: 0.62,
                                  delay: 0.06 + index * 0.035,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className={`h-full rounded-full ${
                                  isBelowThreshold
                                    ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                                    : 'bg-gradient-to-r from-violet-500 to-purple-600'
                                }`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, student.termAttendanceRate))}%`,
                                  transformOrigin: 'left',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      {(() => {
                        const nextStatus = getNextStatus(student.status);
                        const isJustUpdated = recentlyToggledId === student.id;
                        const needsCheckIn = student.status !== 'present';

                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic(
                                nextStatus === 'present'
                                  ? 'success'
                                  : nextStatus === 'late'
                                    ? 'light'
                                    : 'warning',
                              );
                              onQuickCheckIn(student.id, nextStatus);
                              setRecentlyToggledId(student.id);
                            }}
                            title={`Toggle status to ${nextStatus}`}
                            aria-label={`Quick check-in for ${student.name}: currently ${student.status}, switch to ${nextStatus}`}
                            className={`inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                              needsCheckIn
                                ? 'clay-button-primary text-white'
                                : isJustUpdated
                                  ? 'clay-button text-emerald-700 dark:text-emerald-400'
                                  : 'clay-button text-violet-700 dark:text-violet-300'
                            }`}
                          >
                            <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Quick Check-in</span>
                          </button>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
