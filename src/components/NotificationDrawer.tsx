import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  BellRing,
  CalendarOff,
  Check,
  CheckCheck,
  ClipboardCheck,
  Mail,
  MailCheck,
  Send,
  X,
} from 'lucide-react';
import type {SchoolHolidayItem, TeacherRollCallReminder, ThresholdAlert} from '../data/attendanceData';
import {formatTime12h} from './AttendanceRemindersCard';
import {triggerHaptic} from '../utils/haptics';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  alerts: ThresholdAlert[];
  reminders: TeacherRollCallReminder[];
  threshold: number;
  cutoffTime: string;
  activeHoliday?: SchoolHolidayItem | null;
  onNotifyGuardian: (alertId: string) => void;
  onNotifyAllGuardians: () => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onSendTeacherReminder: (classId: string) => void;
  onSendAllTeacherReminders: () => void;
  onOpenRollCallForClass: (classId: string) => void;
  onOpenStudentDirectory: () => void;
  onSelectStudent?: (studentId: string) => void;
}

export function NotificationDrawer({
  open,
  onClose,
  alerts,
  reminders,
  threshold,
  cutoffTime,
  activeHoliday = null,
  onNotifyGuardian,
  onNotifyAllGuardians,
  onAcknowledgeAlert,
  onAcknowledgeAll,
  onSendTeacherReminder,
  onSendAllTeacherReminders,
  onOpenRollCallForClass,
  onOpenStudentDirectory,
  onSelectStudent,
}: NotificationDrawerProps) {
  const [sectionFilter, setSectionFilter] = useState<'all' | 'teachers' | 'students'>('all');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const activeCount = activeHoliday ? 0 : alerts.filter((a) => a.status !== 'acknowledged').length;
  const unnotifiedActiveCount = activeHoliday ? 0 : alerts.filter((a) => a.status === 'active').length;
  const pendingReminders = activeHoliday ? [] : reminders.filter((r) => r.status !== 'completed');

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Automated Attendance Alert Center"
        >
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{x: 420}}
            animate={{x: 0}}
            exit={{x: 420}}
            transition={{type: 'spring', stiffness: 330, damping: 32}}
            className="relative z-10 m-3 w-full max-w-md clay-sidebar rounded-[28px] p-5 flex flex-col justify-between overflow-hidden"
          >
            <div className="space-y-3 pb-4 border-b clay-divider">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Notification Center
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                    {activeCount} student {activeCount === 1 ? 'alert' : 'alerts'} ·{' '}
                    {pendingReminders.length} teacher {pendingReminders.length === 1 ? 'reminder' : 'reminders'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onClose();
                  }}
                  className="clay-button flex h-10 w-10 items-center justify-center text-[var(--text-secondary)]"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Filter notifications">
                {(
                  [
                    {id: 'all', label: 'All'},
                    {id: 'teachers', label: `Teachers (${pendingReminders.length})`},
                    {id: 'students', label: `Students (${activeCount})`},
                  ] as const
                ).map((tab) => {
                  const active = sectionFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSectionFilter(tab.id);
                      }}
                      aria-pressed={active}
                      className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                        active
                          ? 'clay-button text-violet-700 dark:text-violet-300'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1">
              {activeHoliday && (
                <div className="clay-soft p-4 flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CalendarOff className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="text-xs space-y-0.5">
                    <p className="font-display font-bold text-[var(--text-primary)]">
                      Holiday Suppression Active · {activeHoliday.title}
                    </p>
                    <p className="text-[var(--text-muted)]">
                      {activeHoliday.holidayType} ({activeHoliday.dateLabel}) — attendance alerts and teacher roll-call reminders do not trigger today.
                    </p>
                  </div>
                </div>
              )}

              {/* Teacher Roll Call Reminders */}
              {!activeHoliday && (sectionFilter === 'all' || sectionFilter === 'teachers') && (
                <section className="space-y-2.5" aria-label="Teacher Roll Call Reminders">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Teacher Roll Call Reminders · {formatTime12h(cutoffTime)}
                    </h3>
                    {pendingReminders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('success');
                          onSendAllTeacherReminders();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline whitespace-nowrap"
                      >
                        <Send className="h-3 w-3" aria-hidden="true" />
                        <span>Remind All</span>
                      </button>
                    )}
                  </div>

                  {pendingReminders.length === 0 ? (
                    <div className="clay-inset py-5 px-4 text-center text-xs text-[var(--text-muted)]">
                      All homeroom teachers completed daily roll call.
                    </div>
                  ) : (
                    pendingReminders.map((rem) => {
                      const isReminded = rem.status === 'reminded';
                      return (
                        <div key={rem.id} className="clay-soft p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                                {rem.teacherName}
                              </p>
                              <p className="text-xs text-[var(--text-muted)] truncate">
                                {rem.className} · {rem.room}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] font-semibold whitespace-nowrap ${
                                isReminded
                                  ? 'text-violet-700 dark:text-violet-300'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {isReminded ? `Sent ${rem.lastRemindedAt}` : 'Incomplete'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs">
                            {isReminded ? (
                              <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-300 font-medium">
                                <MailCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Notified via {rem.teacherEmail}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                                <BellRing className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Roll call pending past {formatTime12h(rem.cutoffTime)}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('success');
                                onSendTeacherReminder(rem.classId);
                              }}
                              className="clay-button-primary h-8 px-3 text-xs font-semibold whitespace-nowrap"
                            >
                              {isReminded ? 'Resend Reminder' : 'Send Reminder'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('light');
                                onOpenRollCallForClass(rem.classId);
                                onClose();
                              }}
                              className="clay-button flex h-8 items-center gap-1 px-3 text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                            >
                              <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
                              <span>Roll Call</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </section>
              )}

              {/* Student Threshold Alerts */}
              {!activeHoliday && (sectionFilter === 'all' || sectionFilter === 'students') && (
                <section className="space-y-2.5" aria-label="Student Threshold Alerts">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Student Threshold Alerts (&lt; {threshold}%)
                  </h3>

                  {alerts.length === 0 ? (
                    <div className="clay-inset py-6 px-4 text-center space-y-1.5">
                      <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        No active threshold alerts
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        All students meet the {threshold}% attendance threshold.
                      </p>
                    </div>
                  ) : (
                    alerts.map((alert) => {
                      const isNotified = alert.status === 'notified';
                      const isAck = alert.status === 'acknowledged';
                      return (
                        <div key={alert.id} className="clay-soft p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              {onSelectStudent ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic('light');
                                    onSelectStudent(alert.studentId);
                                  }}
                                  className="text-sm font-bold text-[var(--text-primary)] hover:text-violet-700 dark:hover:text-violet-300 hover:underline text-left"
                                >
                                  {alert.studentName}
                                </button>
                              ) : (
                                <p className="text-sm font-bold text-[var(--text-primary)]">
                                  {alert.studentName}
                                </p>
                              )}
                              <p className="text-xs text-[var(--text-muted)]">
                                {alert.studentCode} · {alert.className}
                              </p>
                            </div>
                            <span className="font-mono-tabular text-sm font-bold text-rose-700 dark:text-rose-400">
                              {alert.attendanceRate.toFixed(1)}%
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs">
                            {isAck ? (
                              <span className="inline-flex items-center gap-1 text-[var(--text-muted)] font-medium">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Acknowledged · {alert.triggeredAt}</span>
                              </span>
                            ) : isNotified ? (
                              <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-300 font-semibold">
                                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Guardian notified ({alert.guardianName})</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-semibold">
                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Dropped below {alert.threshold}% · {alert.triggeredAt}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            {!isNotified && !isAck && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic('success');
                                  onNotifyGuardian(alert.id);
                                }}
                                className="clay-button-primary h-8 px-3 text-xs font-semibold whitespace-nowrap"
                              >
                                Notify Guardian
                              </button>
                            )}
                            {!isAck && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic('light');
                                  onAcknowledgeAlert(alert.id);
                                }}
                                className="clay-button h-8 px-3 text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                              >
                                Acknowledge
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </section>
              )}
            </div>

            <div className="pt-4 border-t clay-divider flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onOpenStudentDirectory();
                  onClose();
                }}
                className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline whitespace-nowrap shrink-0"
              >
                Open Student Directory
              </button>

              {activeCount > 0 && (
                <div className="flex flex-wrap items-center gap-2 ml-auto">
                  {unnotifiedActiveCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('success');
                        onNotifyAllGuardians();
                      }}
                      className="clay-button-primary flex h-9 items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Notify All Guardians</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('success');
                      onAcknowledgeAll();
                    }}
                    className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Acknowledge All</span>
                  </button>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
