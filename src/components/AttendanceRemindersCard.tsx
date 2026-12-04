import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  Bell,
  BellRing,
  CalendarOff,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MailCheck,
  Send,
} from 'lucide-react';
import type {SchoolHolidayItem, TeacherRollCallReminder} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface AttendanceRemindersCardProps {
  reminders: TeacherRollCallReminder[];
  cutoffTime: string;
  schoolClockTime: string;
  autoReminderEnabled: boolean;
  activeHoliday?: SchoolHolidayItem | null;
  onChangeCutoffTime: (nextTime: string) => void;
  onChangeSchoolClockTime: (nextTime: string) => void;
  onToggleAutoReminder: () => void;
  onSendReminder: (classId: string) => void;
  onSendAllReminders: () => void;
  onCompleteRollCall: (classId: string) => void;
  onOpenRollCallForClass: (classId: string) => void;
  isLoading: boolean;
}

const CUTOFF_PRESETS = ['08:30', '09:00', '09:30', '10:00'] as const;

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function AttendanceRemindersCard({
  reminders,
  cutoffTime,
  schoolClockTime,
  autoReminderEnabled,
  activeHoliday = null,
  onChangeCutoffTime,
  onChangeSchoolClockTime,
  onToggleAutoReminder,
  onSendReminder,
  onSendAllReminders,
  onCompleteRollCall,
  onOpenRollCallForClass,
  isLoading,
}: AttendanceRemindersCardProps) {
  const [filterMode, setFilterMode] = useState<'pending' | 'all'>('pending');

  const isPastCutoff = schoolClockTime >= cutoffTime;

  const summary = useMemo(() => {
    const completed = reminders.filter((r) => r.status === 'completed').length;
    const overdue = reminders.filter((r) => r.status === 'overdue').length;
    const reminded = reminders.filter((r) => r.status === 'reminded').length;
    const pending = reminders.filter((r) => r.status !== 'completed').length;
    return {completed, overdue, reminded, pending};
  }, [reminders]);

  const visibleReminders = useMemo(() => {
    const base =
      filterMode === 'pending'
        ? reminders.filter((r) => r.status !== 'completed')
        : reminders;

    const priority: Record<TeacherRollCallReminder['status'], number> = {
      overdue: 0,
      reminded: 1,
      scheduled: 2,
      completed: 3,
    };

    return base.slice().sort((a, b) => priority[a.status] - priority[b.status]);
  }, [reminders, filterMode]);

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-4" aria-label="Loading attendance reminders">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="clay-skeleton h-5 w-56" />
          <div className="clay-skeleton h-9 w-64 rounded-2xl" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({length: 2}).map((_, idx) => (
            <div key={idx} className="clay-inset p-4 space-y-2">
              <div className="clay-skeleton h-4 w-52" />
              <div className="clay-skeleton h-3 w-72" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <motion.section
      initial={{opacity: 0, y: 14}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.12}}
      transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card p-6 space-y-5"
      aria-labelledby="attendance-reminders-heading"
    >
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              activeHoliday
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : summary.pending > 0 && isPastCutoff
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
            aria-hidden="true"
          >
            {activeHoliday ? (
              <CalendarOff className="h-5 w-5" />
            ) : summary.pending > 0 && isPastCutoff ? (
              <BellRing className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2
              id="attendance-reminders-heading"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Teacher Attendance Reminders
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
              {activeHoliday ? (
                <span>
                  Suspended for {activeHoliday.title} ({activeHoliday.holidayType} · {activeHoliday.dateLabel})
                </span>
              ) : (
                <>
                  Daily roll-call deadline {formatTime12h(cutoffTime)} ·{' '}
                  {summary.completed}/{reminders.length} homerooms submitted ·{' '}
                  {summary.pending === 0
                    ? 'All classes completed'
                    : isPastCutoff
                      ? `${summary.pending} incomplete (${summary.reminded} notified)`
                      : `${summary.pending} awaiting morning roll call`}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Cutoff Time Quick Select + Custom Time */}
          <div
            className="clay-inset flex items-center p-1 gap-1"
            role="group"
            aria-label="Daily roll-call cutoff time"
          >
            {CUTOFF_PRESETS.map((preset) => {
              const selected = cutoffTime === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onChangeCutoffTime(preset);
                  }}
                  aria-pressed={selected}
                  className={`font-mono-tabular px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                    selected
                      ? 'clay-button text-violet-700 dark:text-violet-300'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {formatTime12h(preset)}
                </button>
              );
            })}
            <label htmlFor="custom-cutoff-time" className="sr-only">
              Custom roll-call cutoff time
            </label>
            <input
              id="custom-cutoff-time"
              type="time"
              value={cutoffTime}
              onChange={(e) => {
                if (e.target.value) {
                  triggerHaptic('light');
                  onChangeCutoffTime(e.target.value);
                }
              }}
              aria-label="Custom roll-call cutoff time"
              className="font-mono-tabular h-7 rounded-lg bg-transparent px-1.5 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          {/* Pending vs All Homerooms Filter */}
          <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Filter teacher reminders">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setFilterMode('pending');
              }}
              aria-pressed={filterMode === 'pending'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                filterMode === 'pending'
                  ? 'clay-button text-violet-700 dark:text-violet-300'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Pending ({summary.pending})
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setFilterMode('all');
              }}
              aria-pressed={filterMode === 'all'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                filterMode === 'all'
                  ? 'clay-button text-violet-700 dark:text-violet-300'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All ({reminders.length})
            </button>
          </div>
        </div>
      </div>

      {/* Automation & Batch Action Bar */}
      <div className="clay-inset px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 shrink-0" aria-hidden="true" />
            <label htmlFor="school-check-time" className="font-medium text-[var(--text-secondary)]">
              Check Window:
            </label>
            <select
              id="school-check-time"
              value={schoolClockTime}
              onChange={(e) => {
                triggerHaptic('light');
                onChangeSchoolClockTime(e.target.value);
              }}
              className="clay-button h-8 px-2.5 font-mono-tabular text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="08:45">08:45 AM (Pre-Cutoff)</option>
              <option value="09:05">09:05 AM (Past 9:00)</option>
              <option value="09:35">09:35 AM (Current Morning)</option>
              <option value="10:15">10:15 AM (Mid-Morning)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onToggleAutoReminder();
            }}
            aria-pressed={autoReminderEnabled}
            className={`clay-button h-8 px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
              autoReminderEnabled
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Auto-Notify: {autoReminderEnabled ? 'Active' : 'Paused'}
          </button>
        </div>

        {!activeHoliday && summary.pending > 0 && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('success');
              onSendAllReminders();
            }}
            className="clay-button-primary flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remind All Incomplete ({summary.pending})</span>
          </button>
        )}
      </div>

      {/* Reminder Rows or Empty / Holiday State */}
      {activeHoliday ? (
        <div className="clay-inset py-8 px-6 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <CalendarOff className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Roll-call reminders suspended for {activeHoliday.title}
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-lg mx-auto">
            Teachers will not receive incomplete roll-call notifications on scheduled public or school-wide holidays.
          </p>
        </div>
      ) : visibleReminders.length === 0 ? (
        <div className="clay-inset py-8 px-6 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            All {reminders.length} homeroom teachers completed roll call
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Every class submitted daily attendance; no pending teacher reminders remain for today.
          </p>
        </div>
      ) : (
        <div className="divide-y clay-divider">
          {visibleReminders.map((item) => {
            const isCompleted = item.status === 'completed';
            const isReminded = item.status === 'reminded';
            const isOverdue = item.status === 'overdue';

            return (
              <div
                key={item.id}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {item.teacherName}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {item.className}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="text-xs text-[var(--text-muted)]">{item.room}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Completed at {item.completedAt ?? '08:05 AM'}</span>
                      </span>
                    ) : isReminded ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-300">
                        <MailCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Reminder sent at {item.lastRemindedAt}
                          {item.reminderCount > 1 ? ` (${item.reminderCount}x)` : ''}
                        </span>
                      </span>
                    ) : isOverdue ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                        <BellRing className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Incomplete past {formatTime12h(item.cutoffTime)} deadline</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)]">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Scheduled reminder if incomplete by {formatTime12h(item.cutoffTime)}</span>
                      </span>
                    )}

                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)]">{item.teacherEmail}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isCompleted && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('success');
                          onSendReminder(item.classId);
                        }}
                        className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
                      >
                        <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isReminded ? 'Resend Reminder' : 'Send Reminder'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          onOpenRollCallForClass(item.classId);
                        }}
                        className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Roll Call</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('success');
                          onCompleteRollCall(item.classId);
                        }}
                        className="clay-button flex h-9 items-center gap-1 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0"
                        aria-label={`Mark roll call completed for ${item.className}`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Done</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
