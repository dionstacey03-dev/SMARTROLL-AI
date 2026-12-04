import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {ArrowRight, Search, SlidersHorizontal} from 'lucide-react';
import type {ClassAttendanceRecord} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface ClassAttendanceListProps {
  classes: ClassAttendanceRecord[];
  isLoading: boolean;
  onSelectClassForRollCall: (classId: string) => void;
}

type GradeGroupFilter = 'all' | 'middle' | 'high';

export function ClassAttendanceList({
  classes,
  isLoading,
  onSelectClassForRollCall,
}: ClassAttendanceListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<GradeGroupFilter>('all');

  const filteredClasses = useMemo(() => {
    return classes.filter((cls) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        cls.className.toLowerCase().includes(q) ||
        cls.teacher.toLowerCase().includes(q) ||
        cls.room.toLowerCase().includes(q);

      const gradeNum = parseInt(cls.grade.replace(/\D/g, ''), 10);
      const matchesGroup =
        gradeFilter === 'all' ||
        (gradeFilter === 'middle' && gradeNum <= 8) ||
        (gradeFilter === 'high' && gradeNum >= 9);

      return matchesQuery && matchesGroup;
    });
  }, [classes, searchQuery, gradeFilter]);

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-4" aria-label="Loading class-wise attendance">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="clay-skeleton h-5 w-44" />
          <div className="clay-skeleton h-10 w-56 rounded-2xl" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({length: 5}).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-3 border-t clay-divider">
              <div className="space-y-2 flex-1">
                <div className="clay-skeleton h-4 w-48" />
                <div className="clay-skeleton h-3 w-36" />
              </div>
              <div className="clay-skeleton h-3 w-28" />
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
      viewport={{once: true, amount: 0.12}}
      transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card p-6 flex flex-col gap-5"
      aria-labelledby="class-attendance-heading"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="class-attendance-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
            Class-wise Attendance
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Active homerooms · Click any class to open roll call
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Search */}
          <div className="clay-inset relative flex items-center px-3 h-10 w-full sm:w-52">
            <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter class or teacher..."
              aria-label="Filter class or teacher"
              className="w-full bg-transparent pl-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          {/* Segmented Filter */}
          <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Filter by division">
            {(
              [
                {id: 'all', label: 'All'},
                {id: 'middle', label: 'Grades 6–8'},
                {id: 'high', label: 'Grades 9–12'},
              ] as const
            ).map((tab) => {
              const active = gradeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setGradeFilter(tab.id);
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
      </div>

      {/* Empty State */}
      {filteredClasses.length === 0 ? (
        <div className="clay-inset py-10 px-6 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            No classes match “{searchQuery}”
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Try clearing your search term or switching the grade division filter.
          </p>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setSearchQuery('');
              setGradeFilter('all');
            }}
            className="clay-button px-4 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y clay-divider">
          {filteredClasses.map((cls, index) => {
            const rate = (cls.present / cls.total) * 100;
            const isDip = rate < 92;

            return (
              <div
                key={cls.id}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {cls.className}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                    {cls.teacher} · {cls.room} · {cls.absent} absent · {cls.late} late
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="w-32 sm:w-36 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-[var(--text-secondary)]">
                        {cls.present}/{cls.total}
                      </span>
                      <span
                        className={`font-semibold ${
                          isDip
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-violet-700 dark:text-violet-300'
                        }`}
                      >
                        {rate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="clay-inset h-2 w-full overflow-hidden rounded-full p-0.5">
                      <motion.div
                        initial={{scaleX: 0}}
                        whileInView={{scaleX: 1}}
                        viewport={{once: true, amount: 0.2}}
                        transition={{
                          duration: 0.65,
                          delay: 0.08 + index * 0.045,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`h-full rounded-full ${
                          isDip
                            ? 'bg-gradient-to-r from-amber-400 to-amber-500'
                            : 'bg-gradient-to-r from-violet-500 to-purple-600'
                        }`}
                        style={{
                          width: `${Math.min(100, rate)}%`,
                          transformOrigin: 'left',
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onSelectClassForRollCall(cls.id);
                    }}
                    className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
                    aria-label={`Open roll call for ${cls.className}`}
                  >
                    <span>Roll Call</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
