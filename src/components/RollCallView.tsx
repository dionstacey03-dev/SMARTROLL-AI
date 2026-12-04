import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Search,
  X,
} from 'lucide-react';
import type {
  AttendanceStatus,
  ClassAttendanceRecord,
  StudentRecord,
} from '../data/attendanceData';
import {formatTime12h} from './AttendanceRemindersCard';
import {StudentAvatar} from './StudentAvatar';
import {triggerHaptic} from '../utils/haptics';

interface RollCallViewProps {
  classes: ClassAttendanceRecord[];
  students: StudentRecord[];
  selectedClassId: string;
  onSelectClassId: (classId: string) => void;
  onUpdateStudentStatus: (studentId: string, newStatus: AttendanceStatus) => void;
  onMarkClassPresent: (classId: string) => void;
  onCompleteRollCall: (classId: string) => void;
  cutoffTime: string;
  threshold: number;
}

export function RollCallView({
  classes,
  students,
  selectedClassId,
  onSelectClassId,
  onUpdateStudentStatus,
  onMarkClassPresent,
  onCompleteRollCall,
  cutoffTime,
  threshold,
}: RollCallViewProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? classes[0],
    [classes, selectedClassId],
  );

  const classStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      const matchesClass = selectedClassId === 'all' || s.classId === activeClass?.id;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q);
      return matchesClass && matchesQuery;
    });
  }, [students, selectedClassId, activeClass, searchTerm]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    triggerHaptic(status === 'present' ? 'success' : status === 'late' ? 'light' : 'warning');
    onUpdateStudentStatus(studentId, status);
  };

  return (
    <motion.div
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -8}}
      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
      className="space-y-6"
    >
      {/* Class Selector & Quick Action */}
      <section className="clay-card p-6 space-y-5" aria-labelledby="rollcall-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="rollcall-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
              Interactive Class Roll Call
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {activeClass && selectedClassId !== 'all' ? (
                activeClass.rollCallCompleted ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {activeClass.teacher} submitted {activeClass.grade} roll call at{' '}
                      {activeClass.rollCallCompletedAt ?? '08:05 AM'}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                    <BellRing className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {activeClass.teacher} · Roll call pending (Cutoff {formatTime12h(cutoffTime)})
                    </span>
                  </span>
                )
              ) : (
                'Changes immediately update school totals, class rates, and the activity log'
              )}
            </p>
          </div>

          {activeClass && selectedClassId !== 'all' && (
            <div className="flex flex-wrap items-center gap-2">
              {!activeClass.rollCallCompleted && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('success');
                    onCompleteRollCall(activeClass.id);
                  }}
                  className="clay-button flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Submit Roll Call</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('success');
                  onMarkClassPresent(activeClass.id);
                }}
                className="clay-button-primary flex h-10 items-center gap-2 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <CheckCheck className="h-4 w-4" />
                <span>Mark Roster Present</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Select homeroom">
            <button
              type="button"
              role="tab"
              aria-selected={selectedClassId === 'all'}
              onClick={() => {
                triggerHaptic('light');
                onSelectClassId('all');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-2xl transition-all whitespace-nowrap shrink-0 ${
                selectedClassId === 'all'
                  ? 'clay-button-primary text-white'
                  : 'clay-button text-[var(--text-secondary)]'
              }`}
            >
              All Classes
            </button>
            {classes.map((cls) => {
              const selected = selectedClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectClassId(cls.id);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-2xl transition-all whitespace-nowrap shrink-0 ${
                    selected
                      ? 'clay-button-primary text-white'
                      : 'clay-button text-[var(--text-secondary)]'
                  }`}
                >
                  {!cls.rollCallCompleted && (
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        selected ? 'bg-amber-300' : 'bg-amber-500'
                      }`}
                      title="Roll call pending"
                      aria-hidden="true"
                    />
                  )}
                  <span>{cls.grade}</span>
                </button>
              );
            })}
          </div>

          <div className="clay-inset flex items-center px-3 h-10 w-full sm:w-64">
            <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search student or ID..."
              aria-label="Search student or ID"
              className="w-full bg-transparent pl-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Roster Table / Cards */}
      <section className="clay-card p-6" aria-label="Homeroom Roster">
        {classStudents.length === 0 ? (
          <div className="clay-inset py-12 px-6 text-center space-y-3">
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              No students match this filter
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Try selecting “All Classes” or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setSearchTerm('');
                onSelectClassId('all');
              }}
              className="clay-button px-4 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300"
            >
              Show All Students
            </button>
          </div>
        ) : (
          <div className="divide-y clay-divider">
            {classStudents.map((student, index) => {
              const isBelowThreshold = student.termAttendanceRate < threshold;
              return (
              <div
                key={student.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar name={student.name} avatarUrl={student.avatarUrl} size="md" />
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {student.name}
                      </span>
                      <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                      <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                        {student.studentCode}
                      </span>
                      <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {student.className}
                      </span>
                    </div>
                  <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span>Guardian: {student.guardianName} · Check-in {student.checkInTime} · Term rate</span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        isBelowThreshold
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {student.termAttendanceRate.toFixed(1)}%
                    </span>
                    <div className="clay-inset h-1.5 w-24 overflow-hidden rounded-full p-0.5 shrink-0" aria-hidden="true">
                      <motion.div
                        initial={{scaleX: 0}}
                        animate={{scaleX: 1}}
                        transition={{
                          duration: 0.6,
                          delay: 0.05 + index * 0.035,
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
                    {isBelowThreshold && (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Below {threshold}%</span>
                      </span>
                    )}
                  </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0" role="group" aria-label={`Mark attendance for ${student.name}`}>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(student.id, 'present')}
                    aria-pressed={student.status === 'present'}
                    className={`flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold rounded-2xl transition-all whitespace-nowrap ${
                      student.status === 'present'
                        ? 'bg-emerald-600 text-white shadow-[0_6px_14px_rgba(5,150,105,0.3)]'
                        : 'clay-button text-[var(--text-secondary)] hover:text-emerald-700 dark:hover:text-emerald-300'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Present</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange(student.id, 'late')}
                    aria-pressed={student.status === 'late'}
                    className={`flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold rounded-2xl transition-all whitespace-nowrap ${
                      student.status === 'late'
                        ? 'bg-amber-500 text-white shadow-[0_6px_14px_rgba(217,119,6,0.3)]'
                        : 'clay-button text-[var(--text-secondary)] hover:text-amber-700 dark:hover:text-amber-300'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Late</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange(student.id, 'absent')}
                    aria-pressed={student.status === 'absent'}
                    className={`flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold rounded-2xl transition-all whitespace-nowrap ${
                      student.status === 'absent'
                        ? 'bg-rose-600 text-white shadow-[0_6px_14px_rgba(225,29,72,0.3)]'
                        : 'clay-button text-[var(--text-secondary)] hover:text-rose-700 dark:hover:text-rose-300'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Absent</span>
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
