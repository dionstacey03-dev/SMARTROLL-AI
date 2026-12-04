import React, {useState} from 'react';
import {motion} from 'motion/react';
import type {WeeklyAttendancePoint} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface WeeklyAttendanceChartProps {
  data: WeeklyAttendancePoint[];
  isLoading: boolean;
}

export function WeeklyAttendanceChart({data, isLoading}: WeeklyAttendanceChartProps) {
  const [selectedDay, setSelectedDay] = useState<string>(data[data.length - 1]?.day ?? 'Fri');
  const [showPriorComparison, setShowPriorComparison] = useState<boolean>(false);

  const activePoint = data.find((d) => d.day === selectedDay) ?? data[data.length - 1];
  const weeklyAvg =
    data.reduce((sum, item) => sum + item.rate, 0) / (data.length || 1);

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-5" aria-label="Loading weekly attendance chart">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="clay-skeleton h-5 w-48" />
            <div className="clay-skeleton h-3.5 w-64" />
          </div>
          <div className="clay-skeleton h-10 w-44 rounded-2xl" />
        </div>
        <div className="clay-inset h-60 p-5 flex items-end justify-between gap-4">
          {Array.from({length: 5}).map((_, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <div className="clay-skeleton w-full max-w-[54px] h-32 rounded-2xl" />
              <div className="clay-skeleton h-3 w-10" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <motion.section
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.15}}
      transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card h-full p-6 flex flex-col justify-between gap-5"
      aria-labelledby="weekly-chart-heading"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="weekly-chart-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
            Weekly Attendance Trend
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
            Nov 30 – Dec 4, 2026 · 5-day average {weeklyAvg.toFixed(1)}%
          </p>
        </div>

        {/* Segmented Control */}
        <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Chart comparison mode">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowPriorComparison(false);
            }}
            aria-pressed={!showPriorComparison}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 ${
              !showPriorComparison
                ? 'clay-button text-violet-700 dark:text-violet-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowPriorComparison(true);
            }}
            aria-pressed={showPriorComparison}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 ${
              showPriorComparison
                ? 'clay-button text-violet-700 dark:text-violet-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Compare Prior Week
          </button>
        </div>
      </div>

      {/* Tactile Chart Well */}
      <div className="clay-inset p-4 sm:p-6">
        <div className="grid grid-cols-5 gap-2 sm:gap-5 items-end h-56">
          {data.map((point, index) => {
            const isSelected = point.day === activePoint?.day;
            // Scale 85% -> 100% visually into 30% -> 100% bar height so small school-day shifts read clearly
            const scaledCurrent = Math.max(24, Math.min(100, ((point.rate - 85) / 15) * 76 + 24));
            const scaledPrev = Math.max(24, Math.min(100, ((point.previousWeekRate - 85) / 15) * 76 + 24));

            return (
              <div key={point.day} className="flex flex-col items-center justify-end h-full gap-2">
                <span className="font-mono-tabular text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)]">
                  {point.rate.toFixed(1)}%
                </span>

                <div className="flex items-end justify-center gap-1.5 w-full flex-1">
                  {showPriorComparison && (
                    <motion.div
                      initial={{scaleY: 0}}
                      animate={{scaleY: 1}}
                      transition={{duration: 0.35, delay: index * 0.04, ease: [0.16, 1, 0.3, 1]}}
                      style={{height: `${scaledPrev}%`, transformOrigin: 'bottom'}}
                      className="w-3 sm:w-4 rounded-t-xl bg-violet-300/65 dark:bg-violet-800/55 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.45)]"
                      aria-hidden="true"
                    />
                  )}

                  <motion.button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedDay(point.day);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        const next = data[(index + 1) % data.length];
                        if (next) setSelectedDay(next.day);
                      } else if (e.key === 'ArrowLeft') {
                        const prev = data[(index - 1 + data.length) % data.length];
                        if (prev) setSelectedDay(prev.day);
                      }
                    }}
                    initial={{scaleY: 0}}
                    animate={{scaleY: 1}}
                    transition={{duration: 0.4, delay: index * 0.05, ease: [0.16, 1, 0.3, 1]}}
                    style={{height: `${scaledCurrent}%`, transformOrigin: 'bottom'}}
                    aria-label={`${point.day} ${point.dateLabel}: ${point.rate}% attendance, ${point.present} present, ${point.late} late, ${point.absent} absent`}
                    aria-pressed={isSelected}
                    className={`w-8 sm:w-12 rounded-2xl cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'bg-gradient-to-b from-violet-400 via-violet-600 to-purple-700 shadow-[6px_8px_18px_rgba(109,40,217,0.36),inset_2px_2px_4px_rgba(255,255,255,0.42)] scale-[1.03]'
                        : 'bg-gradient-to-b from-violet-300 to-violet-500/90 dark:from-violet-500/80 dark:to-violet-700/90 opacity-80 hover:opacity-100 shadow-[4px_6px_12px_rgba(102,78,158,0.18),inset_1.5px_1.5px_3px_rgba(255,255,255,0.4)]'
                    }`}
                  />
                </div>

                <span
                  className={`text-xs font-semibold ${
                    isSelected ? 'text-violet-700 dark:text-violet-300' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {point.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Detail Readout */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
            <span>{activePoint.day}, {activePoint.dateLabel}</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span className="font-mono-tabular text-violet-700 dark:text-violet-300">
              {activePoint.rate.toFixed(1)}% attendance
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)] font-mono-tabular">
            <span>Present {activePoint.present.toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span>Late {activePoint.late}</span>
            <span aria-hidden="true">·</span>
            <span>Absent {activePoint.absent}</span>
            {showPriorComparison && (
              <>
                <span aria-hidden="true">·</span>
                <span>Prior wk {activePoint.previousWeekRate.toFixed(1)}%</span>
              </>
            )}
          </div>
        </div>
      )}
    </motion.section>
  );
}
