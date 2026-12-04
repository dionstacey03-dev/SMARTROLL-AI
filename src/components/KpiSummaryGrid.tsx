import React from 'react';
import {motion} from 'motion/react';
import {Clock, TrendingUp, UserCheck, Users, UserX} from 'lucide-react';
import {triggerHaptic} from '../utils/haptics';

interface KpiSummaryGridProps {
  totalStudents: number;
  presentToday: number;
  absentToday: number;
  lateArrivals: number;
  attendanceRate: number;
  weeklyTrendDelta: number;
  isLoading: boolean;
  onCardAction: (target: 'students' | 'present' | 'absent' | 'late' | 'rate') => void;
}

export function KpiSummaryGrid({
  totalStudents,
  presentToday,
  absentToday,
  lateArrivals,
  attendanceRate,
  weeklyTrendDelta,
  isLoading,
  onCardAction,
}: KpiSummaryGridProps) {
  if (isLoading) {
    return (
      <section aria-label="Loading daily attendance metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {Array.from({length: 5}).map((_, index) => (
          <div key={index} className="clay-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="clay-skeleton h-4 w-24" />
              <div className="clay-skeleton h-10 w-10 rounded-2xl" />
            </div>
            <div className="clay-skeleton h-9 w-20" />
            <div className="clay-skeleton h-3.5 w-32" />
          </div>
        ))}
      </section>
    );
  }

  const cards = [
    {
      id: 'students' as const,
      label: 'Total Students',
      value: totalStudents.toLocaleString(),
      subtext: '24 homerooms · Fall 2026',
      icon: Users,
      iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    },
    {
      id: 'present' as const,
      label: 'Present Today',
      value: presentToday.toLocaleString(),
      subtext: `${((presentToday / totalStudents) * 100).toFixed(1)}% verified on campus`,
      icon: UserCheck,
      iconTone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      id: 'absent' as const,
      label: 'Absent Today',
      value: absentToday.toLocaleString(),
      subtext: 'Excused & unverified',
      icon: UserX,
      iconTone: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    },
    {
      id: 'late' as const,
      label: 'Late Arrivals',
      value: lateArrivals.toLocaleString(),
      subtext: 'Checked in after 08:05 AM',
      icon: Clock,
      iconTone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    {
      id: 'rate' as const,
      label: 'Attendance Rate',
      value: `${attendanceRate.toFixed(1)}%`,
      subtext: `${weeklyTrendDelta >= 0 ? '+' : ''}${weeklyTrendDelta.toFixed(1)}% vs prior week`,
      icon: TrendingUp,
      iconTone: 'bg-violet-600 text-white shadow-[0_6px_14px_rgba(109,40,217,0.32)]',
      featured: true,
    },
  ];

  return (
    <section aria-label="Daily Attendance Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.button
            key={card.id}
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onCardAction(card.id);
            }}
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.28, delay: index * 0.04, ease: [0.16, 1, 0.3, 1]}}
            className="clay-card clay-card-interactive p-5 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-3 w-full">
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                {card.label}
              </span>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${card.iconTone}`}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>

            <div>
              <div className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                {card.value}
              </div>
              {card.featured && (
                <div className="clay-inset mt-3 h-2 w-full overflow-hidden rounded-full p-0.5">
                  <motion.div
                    initial={{scaleX: 0}}
                    animate={{scaleX: 1}}
                    transition={{duration: 0.72, delay: 0.22, ease: [0.16, 1, 0.3, 1]}}
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-700"
                    style={{
                      width: `${Math.min(100, Math.max(0, attendanceRate))}%`,
                      transformOrigin: 'left',
                    }}
                  />
                </div>
              )}
              <p className="mt-2 text-xs text-[var(--text-muted)] tabular-nums">
                {card.subtext}
              </p>
            </div>
          </motion.button>
        );
      })}
    </section>
  );
}
