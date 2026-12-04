import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, Download, FileText, Printer, X} from 'lucide-react';
import type {
  AttendanceActivityItem,
  ClassAttendanceRecord,
  StudentNoteEntry,
  StudentRecord,
} from '../data/attendanceData';
import type {AttendanceTrendMetrics, SemesterStats} from '../data/semesterCalendar';
import {
  exportPrintableReportCardHtml,
  getStandingLabel,
} from '../utils/reportCardExport';
import {triggerHaptic} from '../utils/haptics';

interface TimelineHighlight {
  id: string;
  dateLabel: string;
  timeLabel: string;
  headline: string;
  context: string;
  recordedBy: string;
}

interface StudentReportCardModalProps {
  open: boolean;
  student: StudentRecord;
  classRecord?: ClassAttendanceRecord;
  stats: SemesterStats;
  trend: AttendanceTrendMetrics;
  threshold: number;
  recentActivities: AttendanceActivityItem[];
  recentTimelineHighlights: TimelineHighlight[];
  notes: StudentNoteEntry[];
  onClose: () => void;
}

export function StudentReportCardModal({
  open,
  student,
  classRecord,
  stats,
  trend,
  threshold,
  recentActivities,
  recentTimelineHighlights,
  notes,
  onClose,
}: StudentReportCardModalProps) {
  const [downloadedHtml, setDownloadedHtml] = useState(false);

  useEffect(() => {
    if (!downloadedHtml) return;
    const t = window.setTimeout(() => setDownloadedHtml(false), 2000);
    return () => window.clearTimeout(t);
  }, [downloadedHtml]);

  if (!open || typeof document === 'undefined') return null;

  const generatedAtLabel = 'Dec 4, 2026 · 09:35 AM';
  const standing = getStandingLabel(student.termAttendanceRate, threshold);
  const isBelowThreshold = student.termAttendanceRate < threshold;
  const deltaFormatted = `${trend.delta > 0 ? '+' : ''}${trend.delta.toFixed(1)}%`;
  const trendLabel =
    trend.direction === 'up'
      ? `Improving (${deltaFormatted})`
      : trend.direction === 'down'
        ? `Declining (${deltaFormatted})`
        : `Steady (${deltaFormatted})`;

  const combinedActivities =
    recentActivities.length > 0
      ? recentActivities.slice(0, 6).map((act) => ({
          id: act.id,
          when: `Today · ${act.timestamp}`,
          status: act.status,
          detail: act.detail,
          recordedBy: act.recordedBy,
        }))
      : recentTimelineHighlights.slice(0, 6).map((item) => ({
          id: item.id,
          when: `${item.dateLabel} · ${item.timeLabel}`,
          status: 'present' as const,
          detail: `${item.headline} (${item.context})`,
          recordedBy: item.recordedBy,
        }));

  return createPortal(
    <div
      id="printable-report-card-root"
      className="fixed inset-0 z-[70] flex flex-col bg-slate-950/70 backdrop-blur-xs overflow-y-auto p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Printable report card preview for ${student.name}`}
    >
      {/* Top Preview Action Toolbar (hidden when printing) */}
      <div className="no-print mx-auto mb-4 flex w-full max-w-[840px] flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-clay)] px-4 py-3 shadow-xl border border-[var(--divider-color)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
              Printable Report Card · {student.name}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              PDF-ready US Letter layout · Use Print / Save as PDF or download standalone summary
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('success');
              exportPrintableReportCardHtml({
                student,
                classRecord,
                stats,
                trend,
                threshold,
                recentActivities,
                notes,
                generatedAtLabel,
              });
              setDownloadedHtml(true);
            }}
            className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
          >
            {downloadedHtml ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Saved Summary</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Summary</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              window.print();
            }}
            className="clay-button-primary flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / Save as PDF</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onClose();
            }}
            className="clay-button flex h-9 w-9 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
            aria-label="Close report card preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Printable White Paper Sheet */}
      <article className="report-card-sheet mx-auto w-full max-w-[840px] rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-6 sm:p-10 space-y-6">
        {/* School Masthead */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-violet-700 pb-4">
          <div className="flex items-start gap-4 min-w-0">
            {student.avatarUrl && (
              <img
                src={student.avatarUrl}
                alt={`${student.name} portrait`}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-xl object-cover border border-slate-200"
              />
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700">
                Oakridge Preparatory Academy · Fall Semester 2026
              </p>
              <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                Student Attendance Report Card
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                {student.name} ·{' '}
                <span className="font-mono-tabular font-semibold text-slate-800">
                  {student.studentCode}
                </span>{' '}
                · {student.className}
              </p>
            </div>
          </div>

          <div className="sm:text-right text-xs text-slate-600 space-y-1 shrink-0">
            <div
              className={`font-bold ${
                isBelowThreshold ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {standing}
            </div>
            <div className="font-mono-tabular">Generated: {generatedAtLabel}</div>
            <div className="font-mono-tabular">School Rule: &ge; {threshold}%</div>
          </div>
        </header>

        {/* Student & Guardian Metadata Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Student &amp; Homeroom Profile
            </h2>
            <dl className="divide-y divide-slate-200 text-xs">
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Grade &amp; Room</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {student.grade}
                  {classRecord ? ` · ${classRecord.room}` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Homeroom Advisor</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {classRecord?.teacher ?? 'Assigned Advisor'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Today’s Roll Call</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {student.status.charAt(0).toUpperCase() + student.status.slice(1)} ·{' '}
                  <span className="font-mono-tabular">{student.checkInTime}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Extracurriculars</dt>
                <dd className="font-medium text-slate-800 text-right">
                  {student.extracurricularActivities.length > 0
                    ? `${student.extracurricularActivities.join(', ')} (${student.extracurricularHoursPerWeek.toFixed(1)} hrs/wk)`
                    : 'None recorded'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Guardian &amp; Attendance Trend
            </h2>
            <dl className="divide-y divide-slate-200 text-xs">
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Primary Guardian</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {student.guardianName}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Guardian Email</dt>
                <dd className="font-medium text-slate-800 text-right break-all">
                  {student.guardianContact}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Weekly vs. Monthly</dt>
                <dd className="font-semibold text-slate-900 text-right font-mono-tabular">
                  {trendLabel}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">This Week / Prior 20d</dt>
                <dd className="font-mono-tabular font-semibold text-slate-800 text-right">
                  {trend.currentWeeklyRate.toFixed(1)}% vs. {trend.historicalMonthlyRate.toFixed(1)}%
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Attendance Stats Strip */}
        <section className="space-y-3 break-inside-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Semester Attendance Statistics
            </h2>
            <span className="text-xs text-slate-500">{stats.topPatternNote}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-medium text-slate-500">Term Rate</p>
              <p
                className={`font-mono-tabular mt-1 text-xl font-extrabold ${
                  isBelowThreshold ? 'text-rose-700' : 'text-violet-700'
                }`}
              >
                {student.termAttendanceRate.toFixed(1)}%
              </p>
              <p className="text-[11px] text-slate-500">Target &ge; {threshold}%</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-medium text-slate-500">Days Present</p>
              <p className="font-mono-tabular mt-1 text-xl font-extrabold text-emerald-700">
                {stats.presentDays}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                of {stats.schoolDays} school days
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-medium text-slate-500">Late / Absent</p>
              <p className="font-mono-tabular mt-1 text-xl font-extrabold text-slate-900">
                {stats.lateDays}{' '}
                <span className="text-slate-400 font-normal">/</span>{' '}
                <span className="text-rose-700">{stats.absentDays}</span>
              </p>
              <p className="text-[11px] text-slate-500">Tardies / Absences</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-medium text-slate-500">Attendance Streak</p>
              <p className="font-mono-tabular mt-1 text-xl font-extrabold text-slate-900">
                {stats.longestPresentStreak}d
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Current: {stats.currentStreak}d
              </p>
            </div>
          </div>
        </section>

        {/* Recent Activity Log */}
        <section className="space-y-2.5 break-inside-avoid">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1.5">
            Recent Activity &amp; Status Transitions
          </h2>

          {combinedActivities.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              Consistent attendance with no recent status changes logged.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                    <th className="py-2 pr-3">Date &amp; Time</th>
                    <th className="py-2 px-3">Detail</th>
                    <th className="py-2 pl-3 text-right">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {combinedActivities.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 pr-3 font-mono-tabular text-slate-600 whitespace-nowrap">
                        {item.when}
                      </td>
                      <td className="py-2 px-3 text-slate-800">{item.detail}</td>
                      <td className="py-2 pl-3 text-right text-slate-600 whitespace-nowrap">
                        {item.recordedBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Added Notes Thread */}
        <section className="space-y-2.5 break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Attendance &amp; Advisor Notes
            </h2>
            <span className="font-mono-tabular text-[11px] text-slate-500">
              {notes.length} {notes.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {notes.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              {student.note
                ? `Latest record note: ${student.note}`
                : 'No advisor or guardian notes recorded on this student’s file yet.'}
            </p>
          ) : (
            <ol className="divide-y divide-slate-100">
              {notes.map((entry) => (
                <li key={entry.id} className="py-2.5 first:pt-1 last:pb-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900">{entry.authorName}</span>
                      <span className="text-slate-500"> · {entry.authorRole}</span>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {entry.dateLabel} · {entry.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{entry.content}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Official Report Card Sign-off Footer */}
        <footer className="pt-4 border-t border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-slate-500">
          <span>SMARTROLL AI · Oakridge Preparatory Academy Attendance Record</span>
          <div className="flex items-center gap-6">
            <span>Advisor Signature: _______________________</span>
            <span>Date: ____________</span>
          </div>
        </footer>
      </article>
    </div>,
    document.body,
  );
}
