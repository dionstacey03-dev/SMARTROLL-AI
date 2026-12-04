import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {CheckCircle2, Clock, Inbox, XCircle} from 'lucide-react';
import type {AttendanceActivityItem, AttendanceStatus} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface RecentActivityFeedProps {
  activities: AttendanceActivityItem[];
  isLoading: boolean;
  onViewAllStudents: () => void;
}

type ActivityFilter = 'all' | AttendanceStatus;

export function RecentActivityFeed({
  activities,
  isLoading,
  onViewAllStudents,
}: RecentActivityFeedProps) {
  const [statusFilter, setStatusFilter] = useState<ActivityFilter>('all');

  const filteredActivities = useMemo(() => {
    if (statusFilter === 'all') return activities;
    return activities.filter((item) => item.status === statusFilter);
  }, [activities, statusFilter]);

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-4" aria-label="Loading recent attendance activity">
        <div className="flex items-center justify-between">
          <div className="clay-skeleton h-5 w-44" />
          <div className="clay-skeleton h-9 w-40 rounded-2xl" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({length: 4}).map((_, i) => (
            <div key={i} className="flex items-start justify-between gap-3 py-3 border-t clay-divider">
              <div className="space-y-2 flex-1">
                <div className="clay-skeleton h-4 w-44" />
                <div className="clay-skeleton h-3 w-60" />
              </div>
              <div className="clay-skeleton h-4 w-16" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const getStatusDisplay = (status: AttendanceStatus) => {
    switch (status) {
      case 'present':
        return {
          label: 'Present',
          icon: CheckCircle2,
          tone: 'text-emerald-700 dark:text-emerald-400',
        };
      case 'late':
        return {
          label: 'Late',
          icon: Clock,
          tone: 'text-amber-700 dark:text-amber-400',
        };
      case 'absent':
        return {
          label: 'Absent',
          icon: XCircle,
          tone: 'text-rose-700 dark:text-rose-400',
        };
    }
  };

  return (
    <motion.section
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.12}}
      transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card p-6 flex flex-col gap-5"
      aria-labelledby="recent-activity-heading"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="recent-activity-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
            Recent Attendance Activity
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Latest check-ins, tardy passes, and guardian notices
          </p>
        </div>

        <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Filter activity by status">
          {(
            [
              {id: 'all', label: 'All'},
              {id: 'present', label: 'Present'},
              {id: 'late', label: 'Late'},
              {id: 'absent', label: 'Absent'},
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setStatusFilter(tab.id);
                }}
                aria-pressed={active}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 ${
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

      {/* Activity List or Empty State */}
      {filteredActivities.length === 0 ? (
        <div className="clay-inset py-10 px-6 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300">
            <Inbox className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            No {statusFilter} entries in recent activity
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Records update automatically whenever teachers submit roll call.
          </p>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setStatusFilter('all');
            }}
            className="clay-button px-4 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300"
          >
            Show All Activity
          </button>
        </div>
      ) : (
        <div className="divide-y clay-divider">
          {filteredActivities.slice(0, 6).map((item) => {
            const statusInfo = getStatusDisplay(item.status);
            const StatusIcon = statusInfo.icon;

            return (
              <div key={item.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {item.studentName}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {item.className}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {item.detail} · Recorded by {item.recordedBy}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusInfo.tone}`}>
                    <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{statusInfo.label}</span>
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                    {item.timestamp}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-1 flex justify-end">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onViewAllStudents();
          }}
          className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline"
        >
          Open full student roster →
        </button>
      </div>
    </motion.section>
  );
}
