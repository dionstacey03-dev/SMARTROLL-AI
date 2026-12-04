import React, {useState} from 'react';
import {motion} from 'motion/react';
import {Bell, BellRing, CalendarDays, MapPin} from 'lucide-react';
import type {SchoolEventItem} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface UpcomingEventsCardProps {
  events: SchoolEventItem[];
  isLoading: boolean;
  onOpenScheduleView?: () => void;
}

export function UpcomingEventsCard({
  events,
  isLoading,
  onOpenScheduleView,
}: UpcomingEventsCardProps) {
  const [remindedIds, setRemindedIds] = useState<string[]>(['evt-2']);

  const toggleReminder = (id: string) => {
    triggerHaptic('light');
    setRemindedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-4" aria-label="Loading upcoming school events">
        <div className="clay-skeleton h-5 w-44" />
        <div className="space-y-3 pt-2">
          {Array.from({length: 4}).map((_, i) => (
            <div key={i} className="flex items-center gap-4 py-3 border-t clay-divider">
              <div className="clay-skeleton h-12 w-14 rounded-2xl shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="clay-skeleton h-4 w-48" />
                <div className="clay-skeleton h-3 w-56" />
              </div>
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
      aria-labelledby="upcoming-events-heading"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="upcoming-events-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
            Upcoming School Events
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Schedule milestones with projected attendance impact
          </p>
        </div>

        {onOpenScheduleView && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenScheduleView();
            }}
            className="clay-button h-9 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
          >
            Full Calendar
          </button>
        )}
      </div>

      <div className="divide-y clay-divider">
        {events.map((evt) => {
          const isReminded = remindedIds.includes(evt.id);
          const [dayName, monthDay] = evt.dateLabel.split(', ');

          return (
            <div
              key={evt.id}
              className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className="clay-soft flex h-13 w-14 shrink-0 flex-col items-center justify-center rounded-2xl px-1.5 text-center"
                  aria-hidden="true"
                >
                  <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                    {dayName}
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-[var(--text-primary)]">
                    {monthDay}
                  </span>
                </div>

                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {evt.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular">{evt.timeWindow}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{evt.location}</span>
                    </span>
                  </p>
                  <p className="text-xs text-violet-700 dark:text-violet-300 font-medium">
                    {evt.affectedScope} · {evt.attendanceImpact}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleReminder(evt.id)}
                aria-pressed={isReminded}
                aria-label={isReminded ? `Remove reminder for ${evt.title}` : `Set reminder for ${evt.title}`}
                className={`clay-button flex h-10 w-10 shrink-0 items-center justify-center ${
                  isReminded
                    ? 'text-violet-700 dark:text-violet-300'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title={isReminded ? 'Reminder active' : 'Set attendance reminder'}
              >
                {isReminded ? (
                  <BellRing className="h-4 w-4" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
