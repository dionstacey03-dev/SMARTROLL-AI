import React, {useEffect, useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  CalendarCheck,
  CalendarOff,
  CalendarPlus,
  Check,
  Download,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type {SchoolEventItem, SchoolHolidayItem} from '../data/attendanceData';
import {exportEventsToIcs} from '../utils/icsExport';
import {triggerHaptic} from '../utils/haptics';

interface EventsScheduleViewProps {
  events: SchoolEventItem[];
  onAddEvent: (event: SchoolEventItem) => void;
  holidays: SchoolHolidayItem[];
  holidaysEnabled: boolean;
  onToggleHolidays: () => void;
  onToggleHolidayForDate: (isoDate: string, dateLabel: string) => void;
  activeSchoolDateIso: string;
  onSelectActiveSchoolDate: (isoDate: string) => void;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_SHORT_TO_NUM: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function resolveEventIsoDate(dateLabel: string): string | null {
  const isoMatch = dateLabel.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];

  const m = dateLabel.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})/i);
  if (!m) return null;
  const monKey = m[1].slice(0, 3).toLowerCase();
  const monNum = MONTH_SHORT_TO_NUM[monKey];
  if (!monNum) return null;
  const day = String(Number(m[2])).padStart(2, '0');
  const year = Number(monNum) >= 8 ? '2026' : '2027';
  return `${year}-${monNum}-${day}`;
}

export function EventsScheduleView({
  events,
  onAddEvent,
  holidays,
  holidaysEnabled,
  onToggleHolidays,
  onToggleHolidayForDate,
  activeSchoolDateIso,
  onSelectActiveSchoolDate,
}: EventsScheduleViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [dateLabel, setDateLabel] = useState('Mon, Dec 14');
  const [timeWindow, setTimeWindow] = useState('09:00 AM – 11:00 AM');
  const [location, setLocation] = useState('Main Auditorium');
  const [affectedScope, setAffectedScope] = useState('Grades 9–12');
  const [attendanceImpact, setAttendanceImpact] = useState('Morning homeroom check-in at venue');
  const [syncedAll, setSyncedAll] = useState(false);
  const [syncedEventId, setSyncedEventId] = useState<string | null>(null);
  const [selectedIso, setSelectedIso] = useState<string>('2026-12-08');

  useEffect(() => {
    if (!syncedAll) return;
    const t = window.setTimeout(() => setSyncedAll(false), 2000);
    return () => window.clearTimeout(t);
  }, [syncedAll]);

  useEffect(() => {
    if (!syncedEventId) return;
    const t = window.setTimeout(() => setSyncedEventId(null), 1800);
    return () => window.clearTimeout(t);
  }, [syncedEventId]);

  const eventsByIso = useMemo(() => {
    const map = new Map<string, SchoolEventItem[]>();
    for (const evt of events) {
      const iso = resolveEventIsoDate(evt.dateLabel);
      if (!iso) continue;
      const list = map.get(iso) ?? [];
      list.push(evt);
      map.set(iso, list);
    }
    return map;
  }, [events]);

  const holidaysByIso = useMemo(() => {
    const map = new Map<string, SchoolHolidayItem>();
    for (const h of holidays) {
      map.set(h.isoDate, h);
    }
    return map;
  }, [holidays]);

  // Build December 2026 calendar grid (Mon-first: Dec 1, 2026 is Tuesday -> index 1)
  const calendarCells = useMemo(() => {
    const cells: Array<{
      isoDate: string;
      dayNum: number;
      weekdayName: string;
      dateLabel: string;
      isWeekend: boolean;
    } | null> = [null]; // Monday Nov 30 padding

    for (let day = 1; day <= 31; day += 1) {
      const d = new Date(2026, 11, day);
      const jsDay = d.getDay(); // 0=Sun..6=Sat
      const weekdayName = d.toLocaleDateString('en-US', {weekday: 'short'});
      const isoDate = `2026-12-${String(day).padStart(2, '0')}`;
      cells.push({
        isoDate,
        dayNum: day,
        weekdayName,
        dateLabel: `${weekdayName}, Dec ${day}`,
        isWeekend: jsDay === 0 || jsDay === 6,
      });
    }
    return cells;
  }, []);

  const selectedCellMeta = useMemo(() => {
    const match = calendarCells.find((c) => c?.isoDate === selectedIso);
    if (match) return match;
    return {
      isoDate: '2026-12-08',
      dayNum: 8,
      weekdayName: 'Tue',
      dateLabel: 'Tue, Dec 8',
      isWeekend: false,
    };
  }, [calendarCells, selectedIso]);

  const selectedDayEvents = eventsByIso.get(selectedCellMeta.isoDate) ?? [];
  const selectedDayHoliday = holidaysByIso.get(selectedCellMeta.isoDate);
  const decemberHolidays = useMemo(
    () => holidays.filter((h) => h.isoDate.startsWith('2026-12-') || h.isoDate === '2027-01-01'),
    [holidays],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    triggerHaptic('success');
    onAddEvent({
      id: `evt-${Date.now()}`,
      title: title.trim(),
      dateLabel: dateLabel.trim() || 'Mon, Dec 14',
      timeWindow: timeWindow.trim() || '09:00 AM – 11:00 AM',
      location: location.trim() || 'Main Campus',
      category: 'Scheduled Event',
      affectedScope: affectedScope.trim() || 'All Campus',
      attendanceImpact: attendanceImpact.trim() || 'Standard roll call applies',
    });
    setTitle('');
    setShowForm(false);
  };

  return (
    <motion.div
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -8}}
      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
      className="space-y-6"
    >
      {/* Top Events & Controls Card */}
      <section className="clay-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Academic &amp; Campus Event Schedule
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Coordinate assemblies, early dismissals, and school-wide holidays with automated roll call rules
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onToggleHolidays();
              }}
              aria-pressed={holidaysEnabled}
              className={`clay-button flex h-10 items-center gap-2 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                holidaysEnabled
                  ? 'text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/35'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <CalendarOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>School Holidays: {holidaysEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              disabled={events.length === 0}
              onClick={() => {
                triggerHaptic('success');
                exportEventsToIcs(events, 'oakridge-school-events.ics');
                setSyncedAll(true);
              }}
              className="clay-button flex h-10 items-center gap-2 px-3.5 text-xs font-semibold text-violet-700 dark:text-violet-300 disabled:opacity-50 whitespace-nowrap shrink-0"
              aria-label="Sync all school events to personal calendar as .ics file"
            >
              {syncedAll ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Synced ({events.length}) .ics</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Sync to Calendar (.ics)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowForm((prev) => !prev);
              }}
              className="clay-button-primary flex h-10 items-center gap-2 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>{showForm ? 'Cancel' : 'Schedule Event'}</span>
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="clay-inset p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
              <label htmlFor="event-title" className="text-xs font-semibold text-[var(--text-secondary)]">
                Event Title
              </label>
              <input
                id="event-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Grade 10 Career Fair"
                className="clay-button w-full h-10 px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-date" className="text-xs font-semibold text-[var(--text-secondary)]">
                Date Label
              </label>
              <input
                id="event-date"
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="clay-button w-full h-10 px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-time" className="text-xs font-semibold text-[var(--text-secondary)]">
                Time Window
              </label>
              <input
                id="event-time"
                type="text"
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value)}
                className="clay-button w-full h-10 px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-location" className="text-xs font-semibold text-[var(--text-secondary)]">
                Location
              </label>
              <input
                id="event-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="clay-button w-full h-10 px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-scope" className="text-xs font-semibold text-[var(--text-secondary)]">
                Affected Grades
              </label>
              <input
                id="event-scope"
                type="text"
                value={affectedScope}
                onChange={(e) => setAffectedScope(e.target.value)}
                className="clay-button w-full h-10 px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-impact" className="text-xs font-semibold text-[var(--text-secondary)]">
                Attendance Note
              </label>
              <input
                id="event-impact"
                type="text"
                value={attendanceImpact}
                onChange={(e) => setAttendanceImpact(e.target.value)}
                className="clay-button w-full h-10 px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="submit"
                className="clay-button-primary h-10 px-5 text-xs font-semibold"
              >
                Save Event
              </button>
            </div>
          </form>
        )}

        {/* Interactive December 2026 Calendar with School Holidays Highlighting */}
        <div className="clay-inset p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                December 2026 School Calendar
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {holidaysEnabled
                  ? 'Public and school-wide holidays are highlighted — attendance alerts and reminders are automatically suppressed on holiday dates.'
                  : 'School Holidays toggle is off — holiday highlights and automated alert/reminder suppression are paused.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" aria-hidden="true" />
                <span>School Event</span>
              </span>
              {holidaysEnabled && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                    <span>Public Holiday</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" aria-hidden="true" />
                    <span>School-Wide Holiday</span>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-semibold text-[var(--text-muted)] pb-1"
              >
                {wd}
              </div>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`pad-${idx}`} className="h-16 sm:h-20 rounded-2xl" />;
              }

              const dayEvents = eventsByIso.get(cell.isoDate) ?? [];
              const holiday = holidaysByIso.get(cell.isoDate);
              const showHolidayStyle = holidaysEnabled && Boolean(holiday);
              const isPublicHoliday = holiday?.holidayType === 'Public Holiday';
              const isSelected = selectedIso === cell.isoDate;
              const isActiveSchoolDay = activeSchoolDateIso === cell.isoDate;

              let cellTone =
                'bg-[var(--surface-clay)]/70 hover:bg-[var(--surface-clay)] text-[var(--text-primary)]';
              if (showHolidayStyle) {
                cellTone = isPublicHoliday
                  ? 'bg-emerald-500/18 text-emerald-900 dark:bg-emerald-500/22 dark:text-emerald-200 ring-1 ring-emerald-500/40'
                  : 'bg-amber-400/20 text-amber-950 dark:bg-amber-500/20 dark:text-amber-200 ring-1 ring-amber-500/40';
              } else if (cell.isWeekend) {
                cellTone = 'bg-[var(--surface-clay)]/35 text-[var(--text-muted)]';
              }

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedIso(cell.isoDate);
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${cell.dateLabel}${showHolidayStyle && holiday ? `, ${holiday.title} (${holiday.holidayType})` : ''}${dayEvents.length > 0 ? `, ${dayEvents[0].title}` : ''}`}
                  className={`h-16 sm:h-20 rounded-2xl p-1.5 sm:p-2 flex flex-col justify-between text-left transition-all cursor-pointer ${cellTone} ${
                    isSelected
                      ? 'ring-2 ring-violet-600 dark:ring-violet-300 ring-offset-1 ring-offset-[var(--surface-inset)]'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="font-mono-tabular text-xs font-bold">{cell.dayNum}</span>
                    {isActiveSchoolDay && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="space-y-0.5 w-full overflow-hidden">
                    {showHolidayStyle && holiday && (
                      <p className="text-[10px] font-bold truncate leading-tight">
                        {holiday.title}
                      </p>
                    )}
                    {dayEvents.length > 0 && (
                      <p className="text-[10px] font-semibold text-violet-700 dark:text-violet-300 truncate leading-tight">
                        {dayEvents[0].title}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Date Inspector & Holiday Suppression Controls */}
          <div className="pt-3 border-t clay-divider flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-[var(--text-primary)]">
                  {selectedCellMeta.dateLabel}, 2026
                </span>
                {holidaysEnabled && selectedDayHoliday ? (
                  <>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {selectedDayHoliday.title} ({selectedDayHoliday.holidayType}) · Alerts &amp; Reminders Suppressed
                      </span>
                    </span>
                  </>
                ) : selectedDayHoliday && !holidaysEnabled ? (
                  <>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)]">
                      {selectedDayHoliday.title} (Holiday toggle off)
                    </span>
                  </>
                ) : null}
              </div>

              <p className="text-[var(--text-muted)]">
                {holidaysEnabled && selectedDayHoliday
                  ? selectedDayHoliday.description
                  : selectedDayEvents.length > 0
                    ? `${selectedDayEvents.map((e) => `${e.title} (${e.timeWindow})`).join(' · ')}`
                    : selectedCellMeta.isWeekend
                      ? 'Weekend · No classes scheduled.'
                      : 'Regular school instruction day · Roll call and automated threshold alerts apply.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!selectedCellMeta.isWeekend && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    onToggleHolidayForDate(selectedCellMeta.isoDate, selectedCellMeta.dateLabel);
                  }}
                  className="clay-button h-8 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap"
                >
                  {selectedDayHoliday ? 'Remove Holiday' : 'Mark as School Holiday'}
                </button>
              )}

              {!selectedCellMeta.isWeekend && activeSchoolDateIso !== selectedCellMeta.isoDate && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectActiveSchoolDate(selectedCellMeta.isoDate);
                  }}
                  className="clay-button h-8 px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                >
                  Preview Alerts for {selectedCellMeta.dateLabel.split(',')[1]?.trim() ?? selectedCellMeta.dateLabel}
                </button>
              )}

              {activeSchoolDateIso !== '2026-12-04' && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectActiveSchoolDate('2026-12-04');
                  }}
                  className="clay-button h-8 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
                >
                  Reset to Today (Dec 4)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Holidays Strip (visible when toggle is ON) */}
        {holidaysEnabled && decemberHolidays.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-display font-bold text-[var(--text-primary)]">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Upcoming Public &amp; School-Wide Holidays ({decemberHolidays.length})</span>
              </span>
              <span className="text-[var(--text-muted)]">
                Excluded from automated alerts &amp; teacher roll-call reminders
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {decemberHolidays.slice(0, 4).map((hol) => (
                <button
                  key={hol.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    if (hol.isoDate.startsWith('2026-12-')) {
                      setSelectedIso(hol.isoDate);
                    }
                  }}
                  className="clay-soft p-3.5 text-left space-y-1 hover:opacity-95 transition-opacity"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="font-mono-tabular text-[var(--text-primary)]">{hol.dateLabel}</span>
                    <span
                      className={
                        hol.holidayType === 'Public Holiday'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {hol.holidayType === 'Public Holiday' ? 'Public' : 'School-Wide'}
                    </span>
                  </div>
                  <p className="font-display text-xs font-bold text-[var(--text-primary)] truncate">
                    {hol.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Scheduled School Event Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((evt) => {
            const isSynced = syncedEventId === evt.id;
            return (
              <div key={evt.id} className="clay-soft p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-violet-700 dark:text-violet-300 font-semibold">
                    <span>{evt.dateLabel} · {evt.timeWindow}</span>
                    <span>{evt.category}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {evt.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{evt.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{evt.affectedScope}</span>
                    </span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{evt.attendanceImpact}</p>
                </div>

                <div className="pt-2 border-t clay-divider flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('success');
                      const slug = evt.title
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/(^-|-$)/g, '');
                      exportEventsToIcs([evt], `${slug || evt.id}.ics`);
                      setSyncedEventId(evt.id);
                    }}
                    className="clay-button flex h-8 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap"
                    aria-label={`Download .ics calendar file for ${evt.title}`}
                  >
                    {isSynced ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>Downloaded .ics</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add to Calendar (.ics)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
