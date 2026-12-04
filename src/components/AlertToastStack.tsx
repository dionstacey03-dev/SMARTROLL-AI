import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {AlertTriangle, BellRing, X} from 'lucide-react';
import type {ThresholdAlert} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

export interface ReminderToastItem {
  id: string;
  classId: string;
  teacherName: string;
  className: string;
  cutoffLabel: string;
  sentAt: string;
}

interface AlertToastStackProps {
  toasts: ThresholdAlert[];
  reminderToasts?: ReminderToastItem[];
  onDismissToast: (alertId: string) => void;
  onDismissReminderToast?: (toastId: string) => void;
  onInspectAlerts: () => void;
  onOpenRollCallForClass?: (classId: string) => void;
}

export function AlertToastStack({
  toasts,
  reminderToasts = [],
  onDismissToast,
  onDismissReminderToast,
  onInspectAlerts,
  onOpenRollCallForClass,
}: AlertToastStackProps) {
  return (
    <div
      className="fixed bottom-4 right-4 z-40 flex flex-col gap-3 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {reminderToasts.map((rem) => (
          <motion.div
            key={rem.id}
            initial={{opacity: 0, y: 20, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 12, scale: 0.96}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            role="status"
            className="clay-card pointer-events-auto p-4 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                  aria-hidden="true"
                >
                  <BellRing className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold text-amber-700 dark:text-amber-400">
                    Roll Call Reminder Sent ({rem.cutoffLabel} Cutoff)
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)] truncate">
                    {rem.teacherName}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {rem.className} · Sent at {rem.sentAt}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onDismissReminderToast?.(rem.id);
                }}
                className="clay-button flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-muted)]"
                aria-label={`Dismiss reminder toast for ${rem.teacherName}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {onOpenRollCallForClass && (
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onOpenRollCallForClass(rem.classId);
                    onDismissReminderToast?.(rem.id);
                  }}
                  className="clay-button-primary h-8 px-3 text-xs font-semibold whitespace-nowrap"
                >
                  Open Roll Call
                </button>
              </div>
            )}
          </motion.div>
        ))}

        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{opacity: 0, y: 20, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 12, scale: 0.96}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            role="status"
            className="clay-card pointer-events-auto p-4 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                  aria-hidden="true"
                >
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold text-rose-700 dark:text-rose-400">
                    Attendance Alert Triggered (&lt;{toast.threshold}%)
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)] truncate">
                    {toast.studentName}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {toast.className} · Term rate fell to {toast.attendanceRate.toFixed(1)}%
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onDismissToast(toast.id);
                }}
                className="clay-button flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-muted)]"
                aria-label={`Dismiss alert for ${toast.studentName}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onInspectAlerts();
                  onDismissToast(toast.id);
                }}
                className="clay-button-primary h-8 px-3 text-xs font-semibold whitespace-nowrap"
              >
                Review Alert
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
