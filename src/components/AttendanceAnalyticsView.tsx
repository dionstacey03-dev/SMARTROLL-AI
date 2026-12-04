import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as d3 from 'd3';
import {motion} from 'motion/react';
import {
  Activity,
  ArrowUpDown,
  Award,
  Clock,
  Eye,
  Filter,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  ExtracurricularCategory,
  StudentRecord,
} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface AttendanceAnalyticsViewProps {
  students: StudentRecord[];
  threshold: number;
  onSelectStudent: (studentId: string) => void;
}

const CATEGORY_META: Record<
  ExtracurricularCategory,
  {color: string; dotClass: string; shortLabel: string}
> = {
  'STEM & Robotics': {
    color: '#7c3aed',
    dotClass: 'bg-violet-600 dark:bg-violet-400',
    shortLabel: 'STEM & Robotics',
  },
  Athletics: {
    color: '#0ea5e9',
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    shortLabel: 'Athletics',
  },
  'Arts & Debate': {
    color: '#10b981',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    shortLabel: 'Arts & Debate',
  },
  'Community & Leadership': {
    color: '#f59e0b',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    shortLabel: 'Community',
  },
  None: {
    color: '#f43f5e',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    shortLabel: 'No Clubs',
  },
};

const ALL_CATEGORIES: ExtracurricularCategory[] = [
  'STEM & Robotics',
  'Athletics',
  'Arts & Debate',
  'Community & Leadership',
  'None',
];

interface RegressionStats {
  slope: number;
  intercept: number;
  r: number;
  rSquared: number;
  residualStdErr: number;
}

function computeLinearRegression(points: Array<{x: number; y: number}>): RegressionStats {
  const n = points.length;
  if (n < 2) {
    return {slope: 0, intercept: points[0]?.y ?? 90, r: 0, rSquared: 0, residualStdErr: 0};
  }

  const meanX = d3.mean(points, (p) => p.x) ?? 0;
  const meanY = d3.mean(points, (p) => p.y) ?? 0;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const slope = denX > 0 ? num / denX : 0;
  const intercept = meanY - slope * meanX;
  const denom = Math.sqrt(denX * denY);
  const r = denom > 0 ? num / denom : 0;
  const rSquared = r * r;

  let sse = 0;
  for (const p of points) {
    const pred = slope * p.x + intercept;
    sse += (p.y - pred) ** 2;
  }
  const residualStdErr = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;

  return {slope, intercept, r, rSquared, residualStdErr};
}

function describeCorrelation(r: number, sampleCount: number): string {
  if (sampleCount < 3) return 'Small Sample';
  const absR = Math.abs(r);
  const direction = r >= 0 ? 'Positive' : 'Inverse';
  if (absR >= 0.75) return `Strong ${direction}`;
  if (absR >= 0.45) return `Moderate ${direction}`;
  if (absR >= 0.2) return `Mild ${direction}`;
  return 'Neutral';
}

type SortField = 'hours' | 'attendance' | 'name';

export function AttendanceAnalyticsView({
  students,
  threshold,
  onSelectStudent,
}: AttendanceAnalyticsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ExtracurricularCategory | 'All'>('All');
  const [showRegression, setShowRegression] = useState(true);
  const [showThresholdLine, setShowThresholdLine] = useState(true);
  const [hoveredStudentId, setHoveredStudentId] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<ExtracurricularCategory | null>(null);
  const [sortField, setSortField] = useState<SortField>('hours');
  const [sortAsc, setSortAsc] = useState(false);

  const scatterXAxisRef = useRef<SVGGElement | null>(null);
  const scatterYAxisRef = useRef<SVGGElement | null>(null);
  const barXAxisRef = useRef<SVGGElement | null>(null);
  const barYAxisRef = useRef<SVGGElement | null>(null);

  const filteredStudents = useMemo(() => {
    if (selectedCategory === 'All') return students;
    return students.filter((s) => s.extracurricularCategory === selectedCategory);
  }, [students, selectedCategory]);

  // Summary correlation KPIs (always highlight filtered cohort, plus participant vs non-participant gap)
  const analyticsSummary = useMemo(() => {
    const activePoints = filteredStudents.map((s) => ({
      x: s.extracurricularHoursPerWeek,
      y: s.termAttendanceRate,
    }));
    const regression = computeLinearRegression(activePoints);

    const participants = students.filter((s) => s.extracurricularActivities.length > 0);
    const nonParticipants = students.filter((s) => s.extracurricularActivities.length === 0);

    const participantAvg = d3.mean(participants, (s) => s.termAttendanceRate) ?? 0;
    const nonParticipantAvg = d3.mean(nonParticipants, (s) => s.termAttendanceRate) ?? 0;
    const engagementGap =
      participants.length > 0 && nonParticipants.length > 0
        ? participantAvg - nonParticipantAvg
        : 0;

    const avgHours = d3.mean(filteredStudents, (s) => s.extracurricularHoursPerWeek) ?? 0;
    const activePct =
      students.length > 0 ? Math.round((participants.length / students.length) * 100) : 0;

    return {
      regression,
      participantCount: participants.length,
      nonParticipantCount: nonParticipants.length,
      participantAvg,
      nonParticipantAvg,
      engagementGap,
      avgHours,
      activePct,
    };
  }, [filteredStudents, students]);

  // Category aggregation for secondary D3 bar chart
  const categoryStats = useMemo(() => {
    return ALL_CATEGORIES.map((category) => {
      const members = students.filter((s) => s.extracurricularCategory === category);
      const avgAttendance = members.length > 0 ? (d3.mean(members, (m) => m.termAttendanceRate) ?? 0) : 0;
      const avgHours = members.length > 0 ? (d3.mean(members, (m) => m.extracurricularHoursPerWeek) ?? 0) : 0;
      return {
        category,
        shortLabel: CATEGORY_META[category].shortLabel,
        color: CATEGORY_META[category].color,
        count: members.length,
        avgAttendance,
        avgHours,
      };
    }).filter((item) => item.count > 0);
  }, [students]);

  // D3 Scatter Chart geometry
  const scatterWidth = 760;
  const scatterHeight = 400;
  const scatterMargin = {top: 26, right: 28, bottom: 52, left: 58};
  const scatterInnerW = scatterWidth - scatterMargin.left - scatterMargin.right;
  const scatterInnerH = scatterHeight - scatterMargin.top - scatterMargin.bottom;

  const {xScale, yScale, yDomainMin, xTicks, yTicks} = useMemo(() => {
    const maxHours = d3.max(students, (s) => s.extracurricularHoursPerWeek) ?? 8;
    const minRate = d3.min(students, (s) => s.termAttendanceRate) ?? 75;
    const yMin = Math.max(60, Math.min(72, Math.floor((Math.min(minRate, threshold) - 4) / 5) * 5));

    const x = d3
      .scaleLinear()
      .domain([0, Math.max(9, Math.ceil(maxHours + 1))])
      .range([0, scatterInnerW])
      .nice();

    const y = d3
      .scaleLinear()
      .domain([yMin, 100])
      .range([scatterInnerH, 0]);

    return {
      xScale: x,
      yScale: y,
      yDomainMin: yMin,
      xTicks: x.ticks(6),
      yTicks: y.ticks(6),
    };
  }, [students, threshold, scatterInnerW, scatterInnerH]);

  // Render D3 axes for Scatter Chart
  useEffect(() => {
    if (scatterXAxisRef.current) {
      const axis = d3
        .axisBottom(xScale)
        .ticks(6)
        .tickSize(0)
        .tickPadding(12)
        .tickFormat((v) => `${v}h`);
      const sel = d3.select<SVGGElement, unknown>(scatterXAxisRef.current);
      sel.call(axis);
      sel.select('.domain').attr('stroke', 'var(--divider-color)').attr('stroke-width', 1.2);
      sel
        .selectAll('text')
        .attr('fill', 'var(--text-muted)')
        .style('font-family', 'var(--font-mono)')
        .style('font-size', '11px');
    }

    if (scatterYAxisRef.current) {
      const axis = d3
        .axisLeft(yScale)
        .ticks(6)
        .tickSize(0)
        .tickPadding(10)
        .tickFormat((v) => `${v}%`);
      const sel = d3.select<SVGGElement, unknown>(scatterYAxisRef.current);
      sel.call(axis);
      sel.select('.domain').attr('stroke', 'var(--divider-color)').attr('stroke-width', 1.2);
      sel
        .selectAll('text')
        .attr('fill', 'var(--text-muted)')
        .style('font-family', 'var(--font-mono)')
        .style('font-size', '11px');
    }
  }, [xScale, yScale]);

  // Compute D3 regression line and confidence corridor paths
  const {regressionLinePath, confidenceBandPath} = useMemo(() => {
    if (filteredStudents.length < 2) {
      return {regressionLinePath: '', confidenceBandPath: ''};
    }

    const [xMin, xMax] = xScale.domain();
    const {slope, intercept, residualStdErr} = analyticsSummary.regression;
    const steps = 20;
    const sampleXs = d3.range(steps + 1).map((i) => xMin + ((xMax - xMin) * i) / steps);

    const clampY = (val: number) => Math.max(yDomainMin, Math.min(100, val));

    const lineGenerator = d3
      .line<number>()
      .x((x) => xScale(x))
      .y((x) => yScale(clampY(slope * x + intercept)));

    const areaGenerator = d3
      .area<number>()
      .x((x) => xScale(x))
      .y0((x) => yScale(clampY(slope * x + intercept - residualStdErr * 1.15)))
      .y1((x) => yScale(clampY(slope * x + intercept + residualStdErr * 1.15)));

    return {
      regressionLinePath: lineGenerator(sampleXs) ?? '',
      confidenceBandPath: areaGenerator(sampleXs) ?? '',
    };
  }, [filteredStudents, xScale, yScale, yDomainMin, analyticsSummary.regression]);

  // Secondary D3 Category Bar Chart geometry
  const barWidth = 440;
  const barHeight = 280;
  const barMargin = {top: 18, right: 20, bottom: 48, left: 46};
  const barInnerW = barWidth - barMargin.left - barMargin.right;
  const barInnerH = barHeight - barMargin.top - barMargin.bottom;

  const {barXScale, barYScale} = useMemo(() => {
    const x = d3
      .scaleBand<string>()
      .domain(categoryStats.map((d) => d.shortLabel))
      .range([0, barInnerW])
      .padding(0.32);

    const y = d3.scaleLinear().domain([65, 100]).range([barInnerH, 0]);

    return {barXScale: x, barYScale: y};
  }, [categoryStats, barInnerW, barInnerH]);

  useEffect(() => {
    if (barXAxisRef.current) {
      const axis = d3.axisBottom(barXScale).tickSize(0).tickPadding(10);
      const sel = d3.select<SVGGElement, unknown>(barXAxisRef.current);
      sel.call(axis);
      sel.select('.domain').attr('stroke', 'var(--divider-color)');
      sel
        .selectAll('text')
        .attr('fill', 'var(--text-muted)')
        .style('font-family', 'var(--font-body)')
        .style('font-size', '10.5px')
        .style('font-weight', '600');
    }

    if (barYAxisRef.current) {
      const axis = d3
        .axisLeft(barYScale)
        .ticks(5)
        .tickSize(0)
        .tickPadding(8)
        .tickFormat((v) => `${v}%`);
      const sel = d3.select<SVGGElement, unknown>(barYAxisRef.current);
      sel.call(axis);
      sel.select('.domain').attr('stroke', 'var(--divider-color)');
      sel
        .selectAll('text')
        .attr('fill', 'var(--text-muted)')
        .style('font-family', 'var(--font-mono)')
        .style('font-size', '10.5px');
    }
  }, [barXScale, barYScale]);

  const hoveredStudent = useMemo(
    () => (hoveredStudentId ? students.find((s) => s.id === hoveredStudentId) ?? null : null),
    [students, hoveredStudentId],
  );

  const sortedStudents = useMemo(() => {
    const copy = [...filteredStudents];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'hours') {
        cmp = a.extracurricularHoursPerWeek - b.extracurricularHoursPerWeek;
      } else if (sortField === 'attendance') {
        cmp = a.termAttendanceRate - b.termAttendanceRate;
      } else {
        cmp = a.name.localeCompare(b.name);
      }
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [filteredStudents, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    triggerHaptic('light');
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'name');
    }
  };

  const radiusForStudent = (student: StudentRecord) => {
    const count = student.extracurricularActivities.length;
    if (count === 0) return 7;
    if (count === 1) return 8.5;
    if (count === 2) return 10.5;
    return 12.5;
  };

  return (
    <motion.div
      key="view-analytics"
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -8}}
      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
      className="space-y-6"
    >
      {/* Top 4 Correlation Summary Cards */}
      <section aria-label="Correlation Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="clay-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Pearson Correlation (r)
              </p>
              <p className="font-mono-tabular mt-1.5 text-2xl sm:text-3xl font-extrabold text-violet-700 dark:text-violet-300">
                {analyticsSummary.regression.r >= 0 ? '+' : ''}
                {analyticsSummary.regression.r.toFixed(2)}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
            {describeCorrelation(analyticsSummary.regression.r, filteredStudents.length)} · R² ={' '}
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {analyticsSummary.regression.rSquared.toFixed(2)}
            </span>
          </p>
        </div>

        <div className="clay-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Club Participant Avg
              </p>
              <p className="font-mono-tabular mt-1.5 text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {analyticsSummary.participantAvg.toFixed(1)}%
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
            {analyticsSummary.nonParticipantCount > 0 ? (
              <>
                <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                  +{analyticsSummary.engagementGap.toFixed(1)}%
                </span>{' '}
                vs. non-participants ({analyticsSummary.nonParticipantAvg.toFixed(1)}%)
              </>
            ) : (
              'Across all active club enrollees'
            )}
          </p>
        </div>

        <div className="clay-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Active Club Enrollment
              </p>
              <p className="font-mono-tabular mt-1.5 text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                {analyticsSummary.participantCount}{' '}
                <span className="text-base font-semibold text-[var(--text-muted)]">
                  / {students.length}
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {analyticsSummary.activePct}%
            </span>{' '}
            participate in 1+ weekly activities
          </p>
        </div>

        <div className="clay-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Avg Weekly Hours
              </p>
              <p className="font-mono-tabular mt-1.5 text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                {analyticsSummary.avgHours.toFixed(1)} <span className="text-base font-semibold">hrs</span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
            Slope:{' '}
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {analyticsSummary.regression.slope >= 0 ? '+' : ''}
              {analyticsSummary.regression.slope.toFixed(2)}%
            </span>{' '}
            attendance / weekly hr
          </p>
        </div>
      </section>

      {/* Filter & D3 Overlay Controls Bar */}
      <section className="clay-card p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] mr-1">
              <Filter className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              Category:
            </span>
            <div className="clay-inset flex flex-wrap items-center gap-1 p-1" role="group" aria-label="Filter by extracurricular category">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedCategory('All');
                }}
                aria-pressed={selectedCategory === 'All'}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  selectedCategory === 'All'
                    ? 'clay-button text-violet-700 dark:text-violet-300'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All ({students.length})
              </button>
              {ALL_CATEGORIES.map((category) => {
                const count = students.filter((s) => s.extracurricularCategory === category).length;
                if (count === 0) return null;
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedCategory(active ? 'All' : category);
                    }}
                    aria-pressed={active}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'clay-button text-violet-700 dark:text-violet-300'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${CATEGORY_META[category].dotClass}`} aria-hidden="true" />
                    <span>{CATEGORY_META[category].shortLabel}</span>
                    <span className="font-mono-tabular text-[11px] opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Overlays:
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowRegression((v) => !v);
              }}
              aria-pressed={showRegression}
              className={`clay-button h-9 px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
                showRegression
                  ? 'text-violet-700 dark:text-violet-300 ring-1 ring-violet-500/30'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Regression Line
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowThresholdLine((v) => !v);
              }}
              aria-pressed={showThresholdLine}
              className={`clay-button h-9 px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
                showThresholdLine
                  ? 'text-rose-700 dark:text-rose-400 ring-1 ring-rose-500/30'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {threshold}% Threshold
            </button>
          </div>
        </div>
      </section>

      {/* Main D3 Visualizations Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: D3 Correlation Scatter Plot */}
        <section className="xl:col-span-8 clay-card p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Attendance vs. Extracurricular Participation
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                D3 correlation scatter plot · Bubble size scales with club count · Click any student node to inspect record
              </p>
            </div>
            <div className="clay-inset px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
              Sample:{' '}
              <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                {filteredStudents.length}
              </span>{' '}
              students
            </div>
          </div>

          <div className="clay-inset relative p-3 sm:p-4 flex-1 flex flex-col justify-between">
            <div className="relative w-full">
              <svg
                viewBox={`0 0 ${scatterWidth} ${scatterHeight}`}
                className="w-full h-auto overflow-visible select-none"
                role="img"
                aria-label="D3 scatter plot showing correlation between weekly extracurricular hours and student term attendance percentage"
              >
                <g transform={`translate(${scatterMargin.left},${scatterMargin.top})`}>
                  {/* Horizontal Gridlines */}
                  {yTicks.map((tickVal) => {
                    const yPos = yScale(tickVal);
                    return (
                      <g key={`grid-y-${tickVal}`}>
                        <line
                          x1={0}
                          x2={scatterInnerW}
                          y1={yPos}
                          y2={yPos}
                          stroke="var(--divider-color)"
                          strokeDasharray="3 4"
                        />
                      </g>
                    );
                  })}

                  {/* Vertical Gridlines */}
                  {xTicks.map((tickVal) => {
                    const xPos = xScale(tickVal);
                    return (
                      <line
                        key={`grid-x-${tickVal}`}
                        x1={xPos}
                        x2={xPos}
                        y1={0}
                        y2={scatterInnerH}
                        stroke="var(--divider-color)"
                        strokeDasharray="3 4"
                      />
                    );
                  })}

                  {/* Threshold Reference Line */}
                  {showThresholdLine && threshold >= yDomainMin && threshold <= 100 && (
                    <g>
                      <line
                        x1={0}
                        x2={scatterInnerW}
                        y1={yScale(threshold)}
                        y2={yScale(threshold)}
                        stroke="#f43f5e"
                        strokeWidth={1.6}
                        strokeDasharray="6 4"
                        opacity={0.78}
                      />
                      <text
                        x={scatterInnerW - 6}
                        y={yScale(threshold) - 6}
                        textAnchor="end"
                        fill="#f43f5e"
                        style={{fontSize: '10.5px', fontWeight: 700, fontFamily: 'var(--font-mono)'}}
                      >
                        {threshold}% Alert Threshold
                      </text>
                    </g>
                  )}

                  {/* D3 Regression Confidence Band & Trendline */}
                  {showRegression && filteredStudents.length >= 2 && (
                    <g>
                      {confidenceBandPath && (
                        <path
                          d={confidenceBandPath}
                          fill="#8b5cf6"
                          opacity={0.1}
                        />
                      )}
                      {regressionLinePath && (
                        <path
                          d={regressionLinePath}
                          fill="none"
                          stroke="#7c3aed"
                          strokeWidth={2.4}
                          strokeDasharray="7 5"
                          opacity={0.85}
                        />
                      )}
                    </g>
                  )}

                  {/* Hover Crosshair Guide Lines */}
                  {hoveredStudent && (
                    <g pointerEvents="none">
                      <line
                        x1={xScale(hoveredStudent.extracurricularHoursPerWeek)}
                        x2={xScale(hoveredStudent.extracurricularHoursPerWeek)}
                        y1={yScale(hoveredStudent.termAttendanceRate)}
                        y2={scatterInnerH}
                        stroke={CATEGORY_META[hoveredStudent.extracurricularCategory].color}
                        strokeWidth={1.25}
                        strokeDasharray="3 3"
                        opacity={0.7}
                      />
                      <line
                        x1={0}
                        x2={xScale(hoveredStudent.extracurricularHoursPerWeek)}
                        y1={yScale(hoveredStudent.termAttendanceRate)}
                        y2={yScale(hoveredStudent.termAttendanceRate)}
                        stroke={CATEGORY_META[hoveredStudent.extracurricularCategory].color}
                        strokeWidth={1.25}
                        strokeDasharray="3 3"
                        opacity={0.7}
                      />
                    </g>
                  )}

                  {/* D3 Axes */}
                  <g
                    ref={scatterXAxisRef}
                    transform={`translate(0,${scatterInnerH})`}
                  />
                  <g ref={scatterYAxisRef} />

                  {/* Axis Titles */}
                  <text
                    x={scatterInnerW / 2}
                    y={scatterInnerH + 42}
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    style={{fontSize: '11.5px', fontWeight: 600, fontFamily: 'var(--font-body)'}}
                  >
                    Weekly Extracurricular Participation (Hours / Week)
                  </text>
                  <text
                    transform="rotate(-90)"
                    x={-scatterInnerH / 2}
                    y={-44}
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    style={{fontSize: '11.5px', fontWeight: 600, fontFamily: 'var(--font-body)'}}
                  >
                    Term Attendance Rate (%)
                  </text>

                  {/* Student Scatter Points */}
                  {filteredStudents.map((student) => {
                    const cx = xScale(student.extracurricularHoursPerWeek);
                    const cy = yScale(student.termAttendanceRate);
                    const baseR = radiusForStudent(student);
                    const color = CATEGORY_META[student.extracurricularCategory].color;
                    const isHovered = hoveredStudentId === student.id;
                    const isCategoryDimmed =
                      hoveredCategory !== null && student.extracurricularCategory !== hoveredCategory;
                    const isBelowThreshold = student.termAttendanceRate < threshold;

                    return (
                      <g
                        key={student.id}
                        transform={`translate(${cx},${cy})`}
                        className="cursor-pointer"
                        opacity={isCategoryDimmed ? 0.25 : 1}
                        onMouseEnter={() => setHoveredStudentId(student.id)}
                        onMouseLeave={() =>
                          setHoveredStudentId((curr) => (curr === student.id ? null : curr))
                        }
                        onFocus={() => setHoveredStudentId(student.id)}
                        onBlur={() =>
                          setHoveredStudentId((curr) => (curr === student.id ? null : curr))
                        }
                        onClick={() => {
                          triggerHaptic('medium');
                          onSelectStudent(student.id);
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`${student.name}: ${student.extracurricularHoursPerWeek} hours/week, ${student.termAttendanceRate}% attendance. Click for details.`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            triggerHaptic('medium');
                            onSelectStudent(student.id);
                          }
                        }}
                      >
                        {/* Outer Focus/Alert Halo */}
                        {(isHovered || isBelowThreshold) && (
                          <circle
                            r={baseR + (isHovered ? 6 : 3.5)}
                            fill="none"
                            stroke={isHovered ? color : '#f43f5e'}
                            strokeWidth={isHovered ? 2 : 1.4}
                            strokeDasharray={isBelowThreshold && !isHovered ? '2 2' : undefined}
                            opacity={isHovered ? 0.65 : 0.7}
                          />
                        )}
                        <circle
                          r={isHovered ? baseR + 2 : baseR}
                          fill={color}
                          fillOpacity={0.86}
                          stroke="var(--surface-clay)"
                          strokeWidth={2}
                          style={{transition: 'r 140ms ease, opacity 140ms ease'}}
                        />
                        {isHovered && (
                          <text
                            y={-(baseR + 10)}
                            textAnchor="middle"
                            fill="var(--text-primary)"
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              fontFamily: 'var(--font-display)',
                            }}
                          >
                            {student.name}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Interactive Inspector Strip */}
            <div className="mt-3 pt-3 border-t clay-divider flex flex-wrap items-center justify-between gap-3">
              {hoveredStudent ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-display font-bold text-[var(--text-primary)]">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${CATEGORY_META[hoveredStudent.extracurricularCategory].dotClass}`}
                      aria-hidden="true"
                    />
                    {hoveredStudent.name}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    {hoveredStudent.grade} · {hoveredStudent.extracurricularCategory}
                  </span>
                  <span className="font-mono-tabular font-semibold text-violet-700 dark:text-violet-300">
                    {hoveredStudent.extracurricularHoursPerWeek.toFixed(1)} hrs/wk
                  </span>
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    {hoveredStudent.termAttendanceRate.toFixed(1)}% attendance
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {hoveredStudent.extracurricularActivities.length > 0
                      ? hoveredStudent.extracurricularActivities.join(' · ')
                      : 'No active clubs'}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>Hover any node for student metrics or click to open full profile</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Regression:{' '}
                    <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                      y = {analyticsSummary.regression.slope.toFixed(2)}x +{' '}
                      {analyticsSummary.regression.intercept.toFixed(1)}%
                    </span>
                  </span>
                </div>
              )}

              <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--text-muted)]/60" aria-hidden="true" />
                  1 club
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[var(--text-muted)]/60" aria-hidden="true" />
                  2+ clubs
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: D3 Category Average Attendance Breakdown */}
        <section className="xl:col-span-4 clay-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Attendance by Activity Group
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Mean term attendance across club categories
                </p>
              </div>
              <Activity className="h-5 w-5 text-violet-600 dark:text-violet-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="clay-inset p-3">
              <svg
                viewBox={`0 0 ${barWidth} ${barHeight}`}
                className="w-full h-auto overflow-visible select-none"
                role="img"
                aria-label="D3 bar chart comparing average attendance rates across extracurricular categories"
              >
                <g transform={`translate(${barMargin.left},${barMargin.top})`}>
                  {/* Horizontal Gridlines */}
                  {barYScale.ticks(5).map((tick) => (
                    <line
                      key={`bar-grid-${tick}`}
                      x1={0}
                      x2={barInnerW}
                      y1={barYScale(tick)}
                      y2={barYScale(tick)}
                      stroke="var(--divider-color)"
                      strokeDasharray="3 4"
                    />
                  ))}

                  {/* Threshold Line */}
                  {showThresholdLine && threshold >= 65 && threshold <= 100 && (
                    <line
                      x1={0}
                      x2={barInnerW}
                      y1={barYScale(threshold)}
                      y2={barYScale(threshold)}
                      stroke="#f43f5e"
                      strokeWidth={1.4}
                      strokeDasharray="5 4"
                      opacity={0.75}
                    />
                  )}

                  {/* Bars */}
                  {categoryStats.map((item) => {
                    const xPos = barXScale(item.shortLabel) ?? 0;
                    const bandwidth = barXScale.bandwidth();
                    const yPos = barYScale(item.avgAttendance);
                    const height = Math.max(0, barInnerH - yPos);
                    const isHighlighted =
                      hoveredCategory === item.category || selectedCategory === item.category;

                    return (
                      <g
                        key={item.category}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredCategory(item.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => {
                          triggerHaptic('light');
                          setSelectedCategory((prev) =>
                            prev === item.category ? 'All' : item.category,
                          );
                        }}
                      >
                        <rect
                          x={xPos}
                          y={yPos}
                          width={bandwidth}
                          height={height}
                          rx={8}
                          fill={item.color}
                          fillOpacity={isHighlighted ? 0.96 : 0.78}
                          stroke={isHighlighted ? 'var(--text-primary)' : 'none'}
                          strokeWidth={isHighlighted ? 1.5 : 0}
                          style={{transition: 'fill-opacity 150ms ease'}}
                        />
                        <text
                          x={xPos + bandwidth / 2}
                          y={yPos - 6}
                          textAnchor="middle"
                          fill="var(--text-primary)"
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                          }}
                        >
                          {item.avgAttendance.toFixed(1)}%
                        </text>
                      </g>
                    );
                  })}

                  <g ref={barXAxisRef} transform={`translate(0,${barInnerH})`} />
                  <g ref={barYAxisRef} />
                </g>
              </svg>
            </div>
          </div>

          {/* Category Takeaways List */}
          <div className="mt-4 space-y-2.5">
            {categoryStats.map((item) => {
              const active = selectedCategory === item.category;
              return (
                <button
                  key={`cat-row-${item.category}`}
                  type="button"
                  onMouseEnter={() => setHoveredCategory(item.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedCategory((prev) => (prev === item.category ? 'All' : item.category));
                  }}
                  className={`clay-soft w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-all ${
                    active ? 'ring-2 ring-violet-500/40' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_META[item.category].dotClass}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {item.category === 'None' ? 'No Extracurriculars' : item.category}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.count} {item.count === 1 ? 'student' : 'students'} ·{' '}
                        <span className="font-mono-tabular">{item.avgHours.toFixed(1)} hrs/wk avg</span>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-tabular text-xs font-bold shrink-0 ${
                      item.avgAttendance < threshold
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {item.avgAttendance.toFixed(1)}%
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Student Correlation Breakdown Table */}
      <section className="clay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Student Participation & Attendance Matrix
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Compare individual weekly club commitments alongside Fall term attendance performance
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSort('hours')}
              className={`clay-button h-9 px-3 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                sortField === 'hours' ? 'text-violet-700 dark:text-violet-300' : 'text-[var(--text-secondary)]'
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sort: Hours</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSort('attendance')}
              className={`clay-button h-9 px-3 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                sortField === 'attendance' ? 'text-violet-700 dark:text-violet-300' : 'text-[var(--text-secondary)]'
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sort: Attendance</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b clay-divider text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    Student
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Activities</th>
                <th className="py-2.5 pr-4 text-right">Weekly Hrs</th>
                <th className="py-2.5 pr-4">Term Attendance</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y clay-divider text-sm">
              {sortedStudents.map((student) => {
                const isBelow = student.termAttendanceRate < threshold;
                return (
                  <tr
                    key={student.id}
                    onMouseEnter={() => setHoveredStudentId(student.id)}
                    onMouseLeave={() => setHoveredStudentId(null)}
                    className="group hover:bg-[var(--surface-clay-soft)]/60 transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <p className="font-display font-semibold text-[var(--text-primary)]">
                        {student.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {student.studentCode} · {student.grade}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                        <span
                          className={`h-2 w-2 rounded-full ${CATEGORY_META[student.extracurricularCategory].dotClass}`}
                          aria-hidden="true"
                        />
                        {student.extracurricularCategory}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                      {student.extracurricularActivities.length > 0
                        ? student.extracurricularActivities.join(' · ')
                        : 'No active clubs'}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-tabular font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {student.extracurricularHoursPerWeek.toFixed(1)}h
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="clay-inset h-2 w-24 overflow-hidden rounded-full shrink-0">
                          <div
                            className={`h-full rounded-full ${
                              isBelow
                                ? 'bg-rose-500'
                                : student.termAttendanceRate >= 95
                                  ? 'bg-emerald-500'
                                  : 'bg-violet-500'
                            }`}
                            style={{width: `${Math.min(100, Math.max(0, student.termAttendanceRate))}%`}}
                          />
                        </div>
                        <span
                          className={`font-mono-tabular text-xs font-bold whitespace-nowrap ${
                            isBelow
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {student.termAttendanceRate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          onSelectStudent(student.id);
                        }}
                        className="clay-button inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  );
}
