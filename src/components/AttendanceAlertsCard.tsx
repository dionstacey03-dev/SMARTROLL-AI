import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {AlertTriangle, CalendarOff, Check, CheckCircle2, Mail, Search, ShieldAlert, ShieldCheck, X} from 'lucide-react';
import type {SchoolHolidayItem, ThresholdAlert} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface AttendanceAlertsCardProps {
  alerts: ThresholdAlert[];
  threshold: number;
  activeHoliday?: SchoolHolidayItem | null;
  onChangeThreshold: (nextThreshold: number) => void;
  onNotifyGuardian: (alertId: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onOpenRollCallForClass: (classId: string) => void;
  onSelectStudent: (studentId: string) => void;
  isLoading: boolean;
}

const THRESHOLD_OPTIONS = [75, 80, 85, 90] as const;

export function AttendanceAlertsCard({
  alerts,
  threshold,
  activeHoliday = null,
  onChangeThreshold,
  onNotifyGuardian,
  onAcknowledgeAlert,
  onOpenRollCallForClass,
  onSelectStudent,
  isLoading,
}: AttendanceAlertsCardProps) {
  const [viewFilter, setViewFilter] = useState<'active' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');

  const activeAlerts = useMemo(
    () => alerts.filter((a) => a.status !== 'acknowledged'),
    [alerts],
  );

  const visibleAlerts = useMemo(() => {
    const base = viewFilter === 'active' ? activeAlerts : alerts;
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? base
      : base.filter(
          (a) =>
            a.studentName.toLowerCase().includes(q) ||
            a.studentCode.toLowerCase().includes(q) ||
            a.className.toLowerCase().includes(q) ||
            a.classId.toLowerCase().includes(q),
        );
    // Prioritize High-severity (<50%) alerts first, then lowest attendance rate
    return filtered.slice().sort((a, b) => a.attendanceRate - b.attendanceRate);
  }, [viewFilter, activeAlerts, alerts, searchQuery]);

  const severityCounts = useMemo(() => {
    let high = 0;
    let warning = 0;
    for (const item of activeAlerts) {
      if (item.attendanceRate < 50) high += 1;
      else warning += 1;
    }
    return {high, warning};
  }, [activeAlerts]);

  const getAlertSeverity = (rate: number) => {
    if (rate < 50) {
      return {
        level: 'high' as const,
        label: 'High',
        icon: ShieldAlert,
        badgeClass:
          'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
        barClass: 'bg-gradient-to-r from-rose-600 to-rose-500',
        rateTone: 'text-rose-700 dark:text-rose-400',
        tooltip: 'Alert Severity: High (<50% attendance)',
      };
    }
    return {
      level: 'warning' as const,
      label: 'Warning',
      icon: AlertTriangle,
      badgeClass:
        'bg-amber-500/15 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300',
      barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
      rateTone: 'text-amber-700 dark:text-amber-400',
      tooltip: `Alert Severity: Warning (50–${Math.max(50, threshold - 1)}% attendance)`,
    };
  };

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-4" aria-label="Loading attendance threshold alerts">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="clay-skeleton h-5 w-52" />
          <div className="clay-skeleton h-9 w-48 rounded-2xl" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({length: 2}).map((_, idx) => (
            <div key={idx} className="clay-inset p-4 space-y-2.5">
              <div className="clay-skeleton h-4 w-48" />
              <div className="clay-skeleton h-3.5 w-64" />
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
      aria-labelledby="threshold-alerts-heading"
    >
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              activeHoliday
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : activeAlerts.length > 0
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
            aria-hidden="true"
          >
            {activeHoliday ? (
              <CalendarOff className="h-5 w-5" />
            ) : activeAlerts.length > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 id="threshold-alerts-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
              Automated Attendance Alerts
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
              {activeHoliday ? (
                <span>
                  Paused for {activeHoliday.title} ({activeHoliday.holidayType} · {activeHoliday.dateLabel})
                </span>
              ) : (
                <>
                  Triggers automatically below {threshold}% ·{' '}
                  {activeAlerts.length} active {activeAlerts.length === 1 ? 'alert' : 'alerts'}
                  {activeAlerts.length > 0 && (
                    <>
                      {' '}· Alert Severity: {severityCounts.high} High, {severityCounts.warning} Warning
                    </>
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Student or Class Search Input */}
          <div className="clay-inset flex items-center px-3 h-9 w-full sm:w-56">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by student or class..."
              aria-label="Filter alerts by student name or class code"
              className="w-full bg-transparent pl-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSearchQuery('');
                }}
                className="ml-1 flex h-5 w-5 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Clear alert filter"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Threshold Selector */}
          <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Attendance alert threshold">
            {THRESHOLD_OPTIONS.map((value) => {
              const selected = threshold === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onChangeThreshold(value);
                  }}
                  aria-pressed={selected}
                  className={`font-mono-tabular px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                    selected
                      ? 'clay-button text-violet-700 dark:text-violet-300'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  &lt;{value}%
                </button>
              );
            })}
          </div>

          {/* Active vs All Filter */}
          <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Filter alerts">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setViewFilter('active');
              }}
              aria-pressed={viewFilter === 'active'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                viewFilter === 'active'
                  ? 'clay-button text-violet-700 dark:text-violet-300'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Active ({activeAlerts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setViewFilter('all');
              }}
              aria-pressed={viewFilter === 'all'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                viewFilter === 'all'
                  ? 'clay-button text-violet-700 dark:text-violet-300'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All ({alerts.length})
            </button>
          </div>
        </div>
      </div>

      {/* Alert List or Empty State */}
      {activeHoliday ? (
        <div className="clay-inset py-8 px-6 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <CalendarOff className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Attendance alerts suppressed for {activeHoliday.title}
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-lg mx-auto">
            {activeHoliday.description} Toggle “School Holidays” off in School Events to resume threshold alerts for this date.
          </p>
        </div>
      ) : visibleAlerts.length === 0 ? (
        searchQuery.trim().length > 0 && (viewFilter === 'active' ? activeAlerts : alerts).length > 0 ? (
          <div className="clay-inset py-8 px-6 text-center space-y-2.5">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
              <Search className="h-5 w-5" />
            </div>
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              No matching alerts for “{searchQuery.trim()}”
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Try another student name, student ID, or homeroom class code.
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setSearchQuery('');
              }}
              className="clay-button px-3.5 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="clay-inset py-8 px-6 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {viewFilter === 'active' && alerts.length > 0
                ? 'All threshold alerts have been acknowledged'
                : `No students below ${threshold}% attendance`}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Automated monitoring watches every roll call update and flags drops below {threshold}% in real time.
            </p>
          </div>
        )
      ) : (
        <div className="divide-y clay-divider">
          {visibleAlerts.map((alert, index) => {
            const deficit = Math.max(0, alert.threshold - alert.attendanceRate);
            const isNotified = alert.status === 'notified';
            const isAcknowledged = alert.status === 'acknowledged';
            const severity = getAlertSeverity(alert.attendanceRate);
            const SeverityIcon = severity.icon;

            return (
              <div
                key={alert.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectStudent(alert.studentId);
                  }}
                  className="min-w-0 flex-1 space-y-1.5 cursor-pointer group"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHaptic('light');
                        onSelectStudent(alert.studentId);
                      }}
                      className="font-display text-sm font-bold text-[var(--text-primary)] group-hover:text-violet-700 dark:group-hover:text-violet-300 hover:underline text-left"
                    >
                      {alert.studentName}
                    </button>
                    <span
                      title={severity.tooltip}
                      aria-label={severity.tooltip}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${severity.badgeClass}`}
                    >
                      <SeverityIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{severity.label}</span>
                    </span>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                      {alert.studentCode}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {alert.className}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {isAcknowledged ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)]">
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Acknowledged</span>
                      </span>
                    ) : isNotified ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-300">
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Guardian Notified</span>
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 font-semibold ${severity.rateTone}`}>
                        <SeverityIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Below {alert.threshold}% Threshold</span>
                      </span>
                    )}
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tabular text-[var(--text-muted)]">
                      -{deficit.toFixed(1)}% below rule · Triggered {alert.triggeredAt}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)]">
                      Guardian: {alert.guardianName}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="w-28 space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className={`font-bold ${severity.rateTone}`}>
                        {alert.attendanceRate.toFixed(1)}%
                      </span>
                      <span className="text-[var(--text-muted)]">/{alert.threshold}%</span>
                    </div>
                    <div className="clay-inset h-2 w-full overflow-hidden rounded-full p-0.5">
                      <motion.div
                        initial={{scaleX: 0}}
                        whileInView={{scaleX: 1}}
                        viewport={{once: true, amount: 0.2}}
                        transition={{
                          duration: 0.65,
                          delay: 0.1 + index * 0.06,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`h-full rounded-full ${severity.barClass}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, alert.attendanceRate))}%`,
                          transformOrigin: 'left',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isNotified || isAcknowledged}
                      onClick={() => {
                        triggerHaptic('success');
                        onNotifyGuardian(alert.id);
                      }}
                      className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{isNotified ? 'Notified' : 'Notify Guardian'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onOpenRollCallForClass(alert.classId);
                      }}
                      className="clay-button h-9 px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                    >
                      Roll Call
                    </button>

                    {!isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          onAcknowledgeAlert(alert.id);
                        }}
                        className="clay-button flex h-9 items-center gap-1 px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                        aria-label={`Acknowledge alert for ${alert.studentName}`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Acknowledge</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
