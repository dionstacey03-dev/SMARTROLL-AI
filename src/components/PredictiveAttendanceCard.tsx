import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {CalendarClock, Sparkles, TrendingDown, TrendingUp} from 'lucide-react';
import type {SchoolEventItem, SchoolHolidayItem, WeeklyAttendancePoint} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface PredictiveAttendanceCardProps {
  weeklyData: WeeklyAttendancePoint[];
  events: SchoolEventItem[];
  holidays?: SchoolHolidayItem[];
  holidaysEnabled?: boolean;
  totalStudents: number;
  isLoading: boolean;
}

interface ProjectedDayPoint {
  shortLabel: string;
  fullDateLabel: string;
  weekday: string;
  baselineRate: number;
  projectedRate: number;
  eventDelta: number;
  eventTitle?: string;
  eventNote?: string;
  projectedPresent: number;
  confidenceLow: number;
  confidenceHigh: number;
}

const NEXT_SEVEN_SCHOOL_DAYS: Array<{
  weekday: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  shortLabel: string;
  fullDateLabel: string;
  matchKey: string;
}> = [
  {weekday: 'Mon', shortLabel: 'Mon 7', fullDateLabel: 'Mon, Dec 7', matchKey: 'dec 7'},
  {weekday: 'Tue', shortLabel: 'Tue 8', fullDateLabel: 'Tue, Dec 8', matchKey: 'dec 8'},
  {weekday: 'Wed', shortLabel: 'Wed 9', fullDateLabel: 'Wed, Dec 9', matchKey: 'dec 9'},
  {weekday: 'Thu', shortLabel: 'Thu 10', fullDateLabel: 'Thu, Dec 10', matchKey: 'dec 10'},
  {weekday: 'Fri', shortLabel: 'Fri 11', fullDateLabel: 'Fri, Dec 11', matchKey: 'dec 11'},
  {weekday: 'Mon', shortLabel: 'Mon 14', fullDateLabel: 'Mon, Dec 14', matchKey: 'dec 14'},
  {weekday: 'Tue', shortLabel: 'Tue 15', fullDateLabel: 'Tue, Dec 15', matchKey: 'dec 15'},
];

function computeEventAdjustment(event: SchoolEventItem): {delta: number; note: string} {
  const impact = `${event.title} ${event.category} ${event.attendanceImpact} ${event.affectedScope}`.toLowerCase();
  if (impact.includes('early dismissal') || impact.includes('half-day') || impact.includes('conference')) {
    return {
      delta: -1.2,
      note: 'Half-day conference schedule (-1.2% adjusted)',
    };
  }
  if (impact.includes('off-campus') || impact.includes('exemption') || impact.includes('invitational')) {
    return {
      delta: -0.8,
      note: 'Off-campus rostered exemptions (-0.8% on-site)',
    };
  }
  if (impact.includes('peak') || impact.includes('showcase')) {
    return {
      delta: 1.9,
      note: 'Showcase morning turnout lift (+1.9%)',
    };
  }
  if (impact.includes('assembly')) {
    return {
      delta: 1.3,
      note: 'Campus-wide assembly engagement (+1.3%)',
    };
  }
  return {
    delta: 0.7,
    note: 'Scheduled school event lift (+0.7%)',
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{payload?: ProjectedDayPoint}>;
  showEventsImpact: boolean;
}

function ForecastTooltip({active, payload, showEventsImpact}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const activeRate = showEventsImpact ? point.projectedRate : point.baselineRate;

  return (
    <div
      className="rounded-2xl px-3.5 py-2.5 text-xs shadow-xl border border-[var(--divider-color)]"
      style={{
        backgroundColor: 'var(--surface-clay)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="font-display font-bold text-[var(--text-primary)]">
        {point.fullDateLabel}, 2026
      </div>
      <div className="mt-1.5 space-y-1 font-mono-tabular">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-[var(--text-muted)]">
            {showEventsImpact ? 'Projected Rate' : 'Baseline Pattern'}
          </span>
          <span className="font-bold text-violet-700 dark:text-violet-300">
            {activeRate.toFixed(1)}%
          </span>
        </div>
        {showEventsImpact && (
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-[var(--text-muted)]">Historical Baseline</span>
            <span className="text-[var(--text-secondary)]">{point.baselineRate.toFixed(1)}%</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-[var(--text-muted)]">Est. Present</span>
          <span className="text-[var(--text-primary)]">
            {point.projectedPresent.toLocaleString()} students
          </span>
        </div>
      </div>
      {showEventsImpact && point.eventTitle && (
        <div className="mt-2 pt-1.5 border-t clay-divider text-[11px] text-violet-700 dark:text-violet-300 font-medium max-w-[220px]">
          {point.eventTitle} · {point.eventNote}
        </div>
      )}
    </div>
  );
}

export function PredictiveAttendanceCard({
  weeklyData,
  events,
  holidays = [],
  holidaysEnabled = true,
  totalStudents,
  isLoading,
}: PredictiveAttendanceCardProps) {
  const [showEventsImpact, setShowEventsImpact] = useState(true);

  const currentWeekAvg = useMemo(() => {
    if (weeklyData.length === 0) return 93.5;
    const total = weeklyData.reduce((sum, pt) => sum + pt.rate, 0);
    return Number((total / weeklyData.length).toFixed(1));
  }, [weeklyData]);

  const forecastData = useMemo<ProjectedDayPoint[]>(() => {
    const byDay = new Map<string, WeeklyAttendancePoint>();
    for (const pt of weeklyData) {
      byDay.set(pt.day, pt);
    }

    // Recent week-over-week momentum (capped modestly so forecasts stay realistic)
    const momentum =
      weeklyData.length > 0
        ? Math.max(
            -1.0,
            Math.min(
              1.2,
              weeklyData.reduce((acc, p) => acc + (p.rate - p.previousWeekRate), 0) /
                weeklyData.length *
                0.35,
            ),
          )
        : 0.4;

    return NEXT_SEVEN_SCHOOL_DAYS.map((slot, idx) => {
      const hist = byDay.get(slot.weekday);
      const rawBaseline = hist
        ? hist.rate * 0.65 + hist.previousWeekRate * 0.35 + momentum * (idx < 5 ? 1 : 0.7)
        : currentWeekAvg;

      const baselineRate = Number(Math.min(98.5, Math.max(88.0, rawBaseline)).toFixed(1));

      const matchedHoliday = holidaysEnabled
        ? holidays.find((h) => h.dateLabel.toLowerCase().includes(slot.matchKey))
        : undefined;

      const matchedEvent = events.find((evt) => {
        const lbl = evt.dateLabel.toLowerCase();
        return lbl.includes(slot.matchKey);
      });

      const adjustment = matchedHoliday
        ? {delta: 0, note: `${matchedHoliday.holidayType} · Alerts & roll call suspended`}
        : matchedEvent
          ? computeEventAdjustment(matchedEvent)
          : {delta: 0, note: ''};
      const effectiveDelta = showEventsImpact ? adjustment.delta : 0;
      const projectedRate = Number(
        Math.min(99.2, Math.max(87.5, baselineRate + effectiveDelta)).toFixed(1),
      );
      const activeDisplayRate = showEventsImpact ? projectedRate : baselineRate;
      const bandRadius = 1.1 + idx * 0.14;

      return {
        shortLabel: slot.shortLabel,
        fullDateLabel: slot.fullDateLabel,
        weekday: slot.weekday,
        baselineRate,
        projectedRate,
        eventDelta: adjustment.delta,
        eventTitle: matchedHoliday ? `${matchedHoliday.title} (Holiday)` : matchedEvent?.title,
        eventNote: adjustment.note,
        projectedPresent: Math.round((activeDisplayRate / 100) * totalStudents),
        confidenceLow: Number(Math.max(85, activeDisplayRate - bandRadius).toFixed(1)),
        confidenceHigh: Number(Math.min(100, activeDisplayRate + bandRadius).toFixed(1)),
      };
    });
  }, [weeklyData, events, holidays, holidaysEnabled, currentWeekAvg, totalStudents, showEventsImpact]);

  const summaryStats = useMemo(() => {
    const rates = forecastData.map((d) => ({
      day: d.fullDateLabel,
      rate: showEventsImpact ? d.projectedRate : d.baselineRate,
      eventTitle: d.eventTitle,
    }));
    const avg =
      rates.reduce((sum, r) => sum + r.rate, 0) / (rates.length || 1);
    const peak = rates.reduce((best, cur) => (cur.rate > best.rate ? cur : best), rates[0]);
    const lowest = rates.reduce((low, cur) => (cur.rate < low.rate ? cur : low), rates[0]);
    const deltaVsWeek = Number((avg - currentWeekAvg).toFixed(1));
    const eventCountInHorizon = forecastData.filter((d) => Boolean(d.eventTitle)).length;

    return {avg, peak, lowest, deltaVsWeek, eventCountInHorizon};
  }, [forecastData, showEventsImpact, currentWeekAvg]);

  if (isLoading) {
    return (
      <section className="clay-card p-6 space-y-5" aria-label="Loading predictive attendance forecast">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="clay-skeleton h-5 w-52" />
            <div className="clay-skeleton h-3.5 w-80" />
          </div>
          <div className="clay-skeleton h-10 w-56 rounded-2xl" />
        </div>
        <div className="clay-inset h-64 p-5" />
      </section>
    );
  }

  return (
    <motion.section
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.12}}
      transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card p-6 space-y-5"
      aria-labelledby="predictive-attendance-heading"
    >
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300"
            aria-hidden="true"
          >
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="predictive-attendance-heading"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Predictive Attendance
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
              7-school-day projection (Dec 7 – Dec 15, 2026) · Weighted weekday patterns &amp;{' '}
              {summaryStats.eventCountInHorizon} scheduled campus events
            </p>
          </div>
        </div>

        <div
          className="clay-inset flex items-center p-1 gap-1"
          role="group"
          aria-label="Prediction model mode"
        >
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowEventsImpact(true);
            }}
            aria-pressed={showEventsImpact}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
              showEventsImpact
                ? 'clay-button text-violet-700 dark:text-violet-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Forecast + Events
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowEventsImpact(false);
            }}
            aria-pressed={!showEventsImpact}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
              !showEventsImpact
                ? 'clay-button text-violet-700 dark:text-violet-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Historical Baseline
          </button>
        </div>
      </div>

      {/* Key Forecast Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t clay-divider">
        <div className="pt-3 flex items-center justify-between sm:block">
          <div className="text-xs text-[var(--text-muted)]">7-Day Projected Avg</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono-tabular text-xl font-bold text-[var(--text-primary)]">
              {summaryStats.avg.toFixed(1)}%
            </span>
            <span
              className={`inline-flex items-center gap-1 font-mono-tabular text-xs font-semibold ${
                summaryStats.deltaVsWeek >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {summaryStats.deltaVsWeek >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {summaryStats.deltaVsWeek >= 0 ? '+' : ''}
                {summaryStats.deltaVsWeek.toFixed(1)}% vs wk avg
              </span>
            </span>
          </div>
        </div>

        <div className="pt-3 sm:border-l clay-divider sm:pl-4 flex items-center justify-between sm:block">
          <div className="text-xs text-[var(--text-muted)]">Projected Peak Day</div>
          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
            <span className="font-mono-tabular text-xl font-bold text-emerald-700 dark:text-emerald-400">
              {summaryStats.peak?.rate.toFixed(1)}%
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {summaryStats.peak?.day}
              {showEventsImpact && summaryStats.peak?.eventTitle
                ? ` · ${summaryStats.peak.eventTitle}`
                : ''}
            </span>
          </div>
        </div>

        <div className="pt-3 sm:border-l clay-divider sm:pl-4 flex items-center justify-between sm:block">
          <div className="text-xs text-[var(--text-muted)]">Lowest Projected Day</div>
          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
            <span className="font-mono-tabular text-xl font-bold text-amber-700 dark:text-amber-400">
              {summaryStats.lowest?.rate.toFixed(1)}%
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {summaryStats.lowest?.day}
              {showEventsImpact && summaryStats.lowest?.eventTitle
                ? ` · ${summaryStats.lowest.eventTitle}`
                : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Recharts Projected Trend Chart */}
      <div className="clay-inset p-4 sm:p-5">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecastData} margin={{top: 12, right: 16, left: -10, bottom: 4}}>
              <defs>
                <linearGradient id="predictiveVioletFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--divider-color)"
                vertical={false}
              />
              <XAxis
                dataKey="shortLabel"
                tick={{fontSize: 11, fill: 'var(--text-muted)'}}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                domain={[88, 99]}
                tickFormatter={(val: number) => `${val}%`}
                tick={{fontSize: 11, fill: 'var(--text-muted)'}}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <ReferenceLine
                y={currentWeekAvg}
                stroke="var(--text-muted)"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
              />
              <Tooltip
                content={(tooltipProps) => (
                  <ForecastTooltip
                    active={tooltipProps.active}
                    payload={tooltipProps.payload as ReadonlyArray<{payload?: ProjectedDayPoint}>}
                    showEventsImpact={showEventsImpact}
                  />
                )}
              />
              <Area
                type="monotone"
                dataKey={showEventsImpact ? 'projectedRate' : 'baselineRate'}
                name={showEventsImpact ? 'Event-Adjusted Projection' : 'Historical Baseline'}
                stroke="#7c3aed"
                strokeWidth={2.75}
                fill="url(#predictiveVioletFill)"
                dot={{r: 4, fill: '#7c3aed', stroke: '#ffffff', strokeWidth: 2}}
                activeDot={{r: 6, fill: '#6d28d9', stroke: '#ffffff', strokeWidth: 2}}
              />
              {showEventsImpact && (
                <Line
                  type="monotone"
                  dataKey="baselineRate"
                  name="Historical Baseline"
                  stroke="var(--text-muted)"
                  strokeWidth={1.75}
                  strokeDasharray="5 5"
                  dot={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Chart Legend */}
        <div className="mt-3 pt-2.5 border-t clay-divider flex flex-wrap items-center justify-between gap-3 text-[11px] text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-600" aria-hidden="true" />
              <span>{showEventsImpact ? 'Event-Adjusted Forecast' : 'Baseline Forecast'}</span>
            </span>
            {showEventsImpact && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-[var(--text-muted)]" aria-hidden="true" />
                <span>Historical Weekday Baseline</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono-tabular">
              <span className="h-0.5 w-4 border-t border-dotted border-[var(--text-muted)]" aria-hidden="true" />
              <span>This Week Avg ({currentWeekAvg.toFixed(1)}%)</span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-300 font-medium">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Hover any day for estimated headcount &amp; event factors</span>
          </span>
        </div>
      </div>

      {/* Scheduled Event Impact Factors */}
      {showEventsImpact && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
          {forecastData
            .filter((d) => Boolean(d.eventTitle))
            .map((d) => (
              <div key={d.shortLabel} className="inline-flex items-center gap-1.5">
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {d.fullDateLabel}:
                </span>
                <span>{d.eventTitle}</span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    d.eventDelta >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  ({d.eventDelta >= 0 ? '+' : ''}
                  {d.eventDelta.toFixed(1)}%)
                </span>
              </div>
            ))}
        </div>
      )}
    </motion.section>
  );
}
