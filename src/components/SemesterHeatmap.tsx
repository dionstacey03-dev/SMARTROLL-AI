import React, {useEffect, useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {CalendarDayStatus, SemesterDayEntry} from '../data/semesterCalendar';
import {triggerHaptic} from '../utils/haptics';

interface SemesterHeatmapProps {
  entries: SemesterDayEntry[];
  studentName: string;
  patternSummary: string;
  embedded?: boolean;
}

type HeatmapMode = 'semester' | 'month';
type LegendFilter = 'all' | 'present' | 'late' | 'absent';

const SEMESTER_MONTHS = [
  {monthIndex: 7, label: 'August 2026', short: 'Aug'},
  {monthIndex: 8, label: 'September 2026', short: 'Sep'},
  {monthIndex: 9, label: 'October 2026', short: 'Oct'},
  {monthIndex: 10, label: 'November 2026', short: 'Nov'},
  {monthIndex: 11, label: 'December 2026', short: 'Dec'},
];

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export function SemesterHeatmap({
  entries,
  studentName,
  patternSummary,
  embedded = false,
}: SemesterHeatmapProps) {
  const [viewMode, setViewMode] = useState<HeatmapMode>('semester');
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(11); // Default to Dec or latest month in Monthly view
  const [statusFilter, setStatusFilter] = useState<LegendFilter>('all');
  const [selectedIso, setSelectedIso] = useState<string>(
    entries[entries.length - 1]?.isoDate ?? '2026-12-04',
  );

  useEffect(() => {
    setSelectedIso(entries[entries.length - 1]?.isoDate ?? '2026-12-04');
  }, [entries]);

  const selectedDay = useMemo(
    () => entries.find((e) => e.isoDate === selectedIso) ?? entries[entries.length - 1],
    [entries, selectedIso],
  );

  // Organize into 15 weekly columns (weekIndex 0..14) x 5 weekday rows (Mon..Fri)
  const weekColumns = useMemo(() => {
    const map = new Map<number, Array<SemesterDayEntry | null>>();
    for (const entry of entries) {
      if (!map.has(entry.weekIndex)) {
        map.set(entry.weekIndex, [null, null, null, null, null]);
      }
      const col = map.get(entry.weekIndex)!;
      col[entry.weekdayIndex] = entry;
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([weekIndex, days]) => {
        const firstDay = days.find(Boolean);
        return {
          weekIndex,
          monthShort: firstDay?.monthShort ?? '',
          monthIndex: firstDay?.monthIndex ?? 7,
          days,
        };
      });
  }, [entries]);

  // Organize active month into calendar week rows (Mon..Fri) for Monthly Calendar mode
  const monthWeeks = useMemo(() => {
    const monthEntries = entries.filter((e) => e.monthIndex === activeMonthIndex);
    const weeksMap = new Map<number, Array<SemesterDayEntry | null>>();
    for (const entry of monthEntries) {
      if (!weeksMap.has(entry.weekIndex)) {
        weeksMap.set(entry.weekIndex, [null, null, null, null, null]);
      }
      weeksMap.get(entry.weekIndex)![entry.weekdayIndex] = entry;
    }
    return Array.from(weeksMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, days]) => days);
  }, [entries, activeMonthIndex]);

  const getCellStyle = (status: CalendarDayStatus, isSelected: boolean, dimmed: boolean) => {
    const ringClass = isSelected
      ? 'ring-2 ring-violet-600 dark:ring-violet-300 ring-offset-2 ring-offset-[var(--surface-clay)] scale-105'
      : '';
    const opacityClass = dimmed ? 'opacity-25' : 'opacity-100';

    switch (status) {
      case 'present':
        return `${ringClass} ${opacityClass} bg-emerald-500 dark:bg-emerald-500/90 text-white shadow-[3px_4px_10px_rgba(16,185,129,0.28),inset_1.5px_1.5px_3px_rgba(255,255,255,0.4)]`;
      case 'late':
        return `${ringClass} ${opacityClass} bg-amber-400 dark:bg-amber-500 text-amber-950 shadow-[3px_4px_10px_rgba(245,158,11,0.3),inset_1.5px_1.5px_3px_rgba(255,255,255,0.45)]`;
      case 'absent':
        return `${ringClass} ${opacityClass} bg-rose-500 dark:bg-rose-500/90 text-white shadow-[3px_4px_10px_rgba(244,63,94,0.32),inset_1.5px_1.5px_3px_rgba(255,255,255,0.38)]`;
      case 'holiday':
      default:
        return `${ringClass} ${dimmed ? 'opacity-25' : 'opacity-80'} bg-[var(--surface-inset)] text-[var(--text-muted)] shadow-[inset_2px_2px_5px_rgba(121,98,178,0.16)]`;
    }
  };

  const getStatusLabel = (status: CalendarDayStatus) => {
    switch (status) {
      case 'present':
        return {text: 'Present', icon: CheckCircle2, tone: 'text-emerald-700 dark:text-emerald-400'};
      case 'late':
        return {text: 'Late Arrival', icon: Clock, tone: 'text-amber-700 dark:text-amber-400'};
      case 'absent':
        return {text: 'Absent', icon: XCircle, tone: 'text-rose-700 dark:text-rose-400'};
      case 'holiday':
      default:
        return {text: 'School Holiday', icon: CalendarDays, tone: 'text-[var(--text-muted)]'};
    }
  };

  const handleCellKeyNav = (e: React.KeyboardEvent, currentIso: string) => {
    const idx = entries.findIndex((item) => item.isoDate === currentIso);
    if (idx === -1) return;

    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = Math.min(entries.length - 1, idx + 1);
    if (e.key === 'ArrowLeft') nextIdx = Math.max(0, idx - 1);
    if (e.key === 'ArrowDown') nextIdx = Math.min(entries.length - 1, idx + 5);
    if (e.key === 'ArrowUp') nextIdx = Math.max(0, idx - 5);

    if (nextIdx !== -1 && nextIdx !== idx) {
      e.preventDefault();
      triggerHaptic('light');
      setSelectedIso(entries[nextIdx].isoDate);
    }
  };

  const currentMonthMeta =
    SEMESTER_MONTHS.find((m) => m.monthIndex === activeMonthIndex) ?? SEMESTER_MONTHS[4];

  const activeMonthIdxInList = SEMESTER_MONTHS.findIndex((m) => m.monthIndex === activeMonthIndex);

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
      className={embedded ? 'space-y-4' : 'clay-card p-6 space-y-5'}
      aria-labelledby="semester-heatmap-heading"
    >
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3
            id="semester-heatmap-heading"
            className="font-display text-lg font-bold text-[var(--text-primary)]"
          >
            Fall 2026 Semester Attendance Calendar
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Aug 24 – Dec 4, 2026 · Click or use arrow keys on any school day for {studentName}
          </p>
        </div>

        <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Calendar heatmap view mode">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setViewMode('semester');
            }}
            aria-pressed={viewMode === 'semester'}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
              viewMode === 'semester'
                ? 'clay-button text-violet-700 dark:text-violet-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Semester Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setViewMode('month');
            }}
            aria-pressed={viewMode === 'month'}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
              viewMode === 'month'
                ? 'clay-button text-violet-700 dark:text-violet-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Monthly Grid</span>
          </button>
        </div>
      </div>

      {/* Interactive Legend Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Highlight attendance status">
          {(
            [
              {id: 'all', label: 'All Days', swatch: 'bg-violet-500'},
              {id: 'present', label: 'Present', swatch: 'bg-emerald-500'},
              {id: 'late', label: 'Late', swatch: 'bg-amber-400'},
              {id: 'absent', label: 'Absent', swatch: 'bg-rose-500'},
            ] as const
          ).map((item) => {
            const active = statusFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setStatusFilter(item.id);
                }}
                aria-pressed={active}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'clay-button text-violet-700 dark:text-violet-300'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-sm ${item.swatch}`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--surface-inset)] border border-violet-300/30" aria-hidden="true" />
          <span>School Holiday</span>
        </div>
      </div>

      {/* Heatmap Well */}
      <div className="clay-inset p-4 sm:p-5 overflow-x-auto">
        {viewMode === 'semester' ? (
          <div className="min-w-[640px] space-y-2.5">
            {/* Month Column Headers */}
            <div className="flex items-center gap-2 pl-10">
              {weekColumns.map((col, idx) => {
                const prevMonth = idx > 0 ? weekColumns[idx - 1]?.monthShort : null;
                const showLabel = idx === 0 || col.monthShort !== prevMonth;
                return (
                  <div
                    key={col.weekIndex}
                    className="flex-1 text-[11px] font-semibold text-[var(--text-muted)]"
                  >
                    {showLabel ? col.monthShort : ''}
                  </div>
                );
              })}
            </div>

            {/* 5 Weekday Rows x 15 Week Columns */}
            <div className="space-y-2">
              {WEEKDAY_LABELS.map((dayLabel, weekdayIdx) => (
                <div key={dayLabel} className="flex items-center gap-2">
                  <span className="w-8 shrink-0 text-[11px] font-semibold text-[var(--text-muted)]">
                    {dayLabel}
                  </span>
                  <div className="flex flex-1 items-center gap-2">
                    {weekColumns.map((col) => {
                      const entry = col.days[weekdayIdx];
                      if (!entry) {
                        return <div key={`${col.weekIndex}-${weekdayIdx}`} className="flex-1 h-8 sm:h-9" />;
                      }

                      const isSelected = entry.isoDate === selectedDay?.isoDate;
                      const isDimmed =
                        statusFilter !== 'all' && entry.status !== statusFilter;

                      return (
                        <button
                          key={entry.isoDate}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setSelectedIso(entry.isoDate);
                          }}
                          onKeyDown={(e) => handleCellKeyNav(e, entry.isoDate)}
                          aria-label={`${entry.weekdayShort}, ${entry.monthShort} ${entry.dayOfMonth}: ${getStatusLabel(entry.status).text}`}
                          aria-pressed={isSelected}
                          title={`${entry.weekdayShort}, ${entry.monthShort} ${entry.dayOfMonth} · ${getStatusLabel(entry.status).text}`}
                          className={`flex-1 h-8 sm:h-9 rounded-xl font-mono-tabular text-[11px] font-semibold transition-all duration-150 cursor-pointer flex items-center justify-center ${getCellStyle(
                            entry.status,
                            isSelected,
                            isDimmed,
                          )}`}
                        >
                          {entry.dayOfMonth}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Monthly Navigator */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={activeMonthIdxInList <= 0}
                onClick={() => {
                  triggerHaptic('light');
                  const prev = SEMESTER_MONTHS[activeMonthIdxInList - 1];
                  if (prev) setActiveMonthIndex(prev.monthIndex);
                }}
                className="clay-button flex h-9 w-9 items-center justify-center text-[var(--text-primary)] disabled:opacity-40"
                aria-label="Previous semester month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                {currentMonthMeta.label}
              </span>

              <button
                type="button"
                disabled={activeMonthIdxInList >= SEMESTER_MONTHS.length - 1}
                onClick={() => {
                  triggerHaptic('light');
                  const next = SEMESTER_MONTHS[activeMonthIdxInList + 1];
                  if (next) setActiveMonthIndex(next.monthIndex);
                }}
                className="clay-button flex h-9 w-9 items-center justify-center text-[var(--text-primary)] disabled:opacity-40"
                aria-label="Next semester month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Mon–Fri Monthly Calendar Grid */}
            <div className="grid grid-cols-5 gap-2.5">
              {WEEKDAY_LABELS.map((lbl) => (
                <div
                  key={lbl}
                  className="text-center text-xs font-semibold text-[var(--text-muted)] pb-1"
                >
                  {lbl}
                </div>
              ))}

              {monthWeeks.map((week, wIdx) =>
                week.map((entry, dIdx) => {
                  if (!entry) {
                    return <div key={`empty-${wIdx}-${dIdx}`} className="h-14 rounded-2xl" />;
                  }
                  const isSelected = entry.isoDate === selectedDay?.isoDate;
                  const isDimmed = statusFilter !== 'all' && entry.status !== statusFilter;
                  const meta = getStatusLabel(entry.status);

                  return (
                    <button
                      key={entry.isoDate}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSelectedIso(entry.isoDate);
                      }}
                      onKeyDown={(e) => handleCellKeyNav(e, entry.isoDate)}
                      aria-label={`${entry.weekdayShort}, ${entry.monthShort} ${entry.dayOfMonth}: ${meta.text}`}
                      aria-pressed={isSelected}
                      className={`h-14 rounded-2xl p-2 flex flex-col items-start justify-between transition-all duration-150 cursor-pointer ${getCellStyle(
                        entry.status,
                        isSelected,
                        isDimmed,
                      )}`}
                    >
                      <span className="font-mono-tabular text-xs font-bold">
                        {entry.dayOfMonth}
                      </span>
                      <span className="text-[10px] font-semibold truncate w-full text-left">
                        {entry.status === 'holiday' ? 'Holiday' : meta.text.split(' ')[0]}
                      </span>
                    </button>
                  );
                }),
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected Day Readout + Pattern Observation */}
      {selectedDay && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t clay-divider">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <span className="font-display font-bold text-[var(--text-primary)]">
                {selectedDay.weekdayShort}, {selectedDay.monthShort} {selectedDay.dayOfMonth}, 2026
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              {(() => {
                const info = getStatusLabel(selectedDay.status);
                const Icon = info.icon;
                return (
                  <span className={`inline-flex items-center gap-1.5 font-semibold ${info.tone}`}>
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{info.text}</span>
                  </span>
                );
              })()}
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                Check-in {selectedDay.checkInTime}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{selectedDay.note}</p>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium text-violet-700 dark:text-violet-300 shrink-0">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{patternSummary}</span>
          </div>
        </div>
      )}
    </motion.section>
  );
}
