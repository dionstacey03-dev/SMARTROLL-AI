import type {
  AttendanceActivityItem,
  ClassAttendanceRecord,
  StudentNoteEntry,
  StudentRecord,
} from '../data/attendanceData';
import type {AttendanceTrendMetrics, SemesterStats} from '../data/semesterCalendar';

export interface ReportCardPayload {
  student: StudentRecord;
  classRecord?: ClassAttendanceRecord;
  stats: SemesterStats;
  trend: AttendanceTrendMetrics;
  threshold: number;
  recentActivities: AttendanceActivityItem[];
  notes: StudentNoteEntry[];
  generatedAtLabel: string;
}

function escapeHtml(raw: string | number | undefined | null): string {
  const str = raw === undefined || raw === null ? '' : String(raw);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getStandingLabel(rate: number, threshold: number): string {
  if (rate < threshold) return 'At Risk (Below Threshold)';
  if (rate >= 96) return 'Excellent Standing';
  if (rate >= 90) return 'Good Standing';
  return 'Monitor Attendance';
}

export function exportPrintableReportCardHtml(payload: ReportCardPayload): void {
  const {
    student,
    classRecord,
    stats,
    trend,
    threshold,
    recentActivities,
    notes,
    generatedAtLabel,
  } = payload;

  const standing = getStandingLabel(student.termAttendanceRate, threshold);
  const deltaFormatted = `${trend.delta > 0 ? '+' : ''}${trend.delta.toFixed(1)}%`;
  const trendLabel =
    trend.direction === 'up'
      ? `Improving (${deltaFormatted})`
      : trend.direction === 'down'
        ? `Declining (${deltaFormatted})`
        : `Steady (${deltaFormatted})`;

  const activityRowsHtml =
    recentActivities.length > 0
      ? recentActivities
          .slice(0, 8)
          .map(
            (act) => `
            <tr>
              <td class="mono">${escapeHtml(act.timestamp)}</td>
              <td><span class="status status-${escapeHtml(act.status)}">${escapeHtml(
                act.status.charAt(0).toUpperCase() + act.status.slice(1),
              )}</span></td>
              <td>${escapeHtml(act.detail)}</td>
              <td>${escapeHtml(act.recordedBy)}</td>
            </tr>`,
          )
          .join('')
      : `<tr><td colspan="4" class="muted">No recent roll-call activity entries logged in this session.</td></tr>`;

  const notesHtml =
    notes.length > 0
      ? notes
          .map(
            (note) => `
            <div class="note-item">
              <div class="note-head">
                <strong>${escapeHtml(note.authorName)}</strong>
                <span class="muted"> · ${escapeHtml(note.authorRole)}</span>
                <span class="note-time mono">${escapeHtml(note.dateLabel)} · ${escapeHtml(
                  note.timestamp,
                )}</span>
              </div>
              <p class="note-body">${escapeHtml(note.content)}</p>
            </div>`,
          )
          .join('')
      : `<p class="muted">No advisor or guardian notes recorded on this student's file yet.</p>`;

  const clubsText =
    student.extracurricularActivities.length > 0
      ? `${student.extracurricularActivities.join(', ')} (${student.extracurricularHoursPerWeek.toFixed(1)} hrs/wk)`
      : 'None recorded';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Attendance Report Card — ${escapeHtml(student.name)} (${escapeHtml(student.studentCode)})</title>
  <style>
    @page { size: letter portrait; margin: 0.55in; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 24px;
      line-height: 1.45;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 32px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #4c1d95;
      padding-bottom: 16px;
      margin-bottom: 20px;
      gap: 16px;
    }
    .school { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #5b21b6; }
    h1 { margin: 4px 0 2px; font-size: 22px; color: #0f172a; }
    .sub { font-size: 12px; color: #475569; margin: 0; }
    .meta-right { text-align: right; font-size: 11px; color: #475569; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; background: #fcfcfd; }
    .box-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin: 0 0 8px; }
    .kv { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
    .kv:last-child { border-bottom: none; }
    .kv span:first-child { color: #64748b; }
    .kv strong { color: #0f172a; text-align: right; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .stat-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
    .stat-label { font-size: 11px; color: #64748b; }
    .stat-val { font-size: 18px; font-weight: 800; margin-top: 2px; color: #0f172a; }
    .stat-sub { font-size: 10.5px; color: #64748b; margin-top: 2px; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin: 22px 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; font-size: 11px; color: #64748b; padding: 6px 8px; border-bottom: 1px solid #cbd5e1; }
    td { padding: 7px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .status { font-weight: 700; }
    .status-present { color: #047857; }
    .status-late { color: #b45309; }
    .status-absent { color: #be123c; }
    .note-item { padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
    .note-item:last-child { border-bottom: none; }
    .note-head { font-size: 12px; }
    .note-time { float: right; font-size: 11px; color: #64748b; }
    .note-body { margin: 4px 0 0; font-size: 12px; color: #1e293b; }
    .muted { color: #64748b; font-size: 12px; }
    .footer { margin-top: 26px; padding-top: 12px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <main class="sheet">
    <header class="header">
      <div>
        <div class="school">Oakridge Preparatory Academy · Fall Semester 2026</div>
        <h1>Student Attendance Report Card</h1>
        <p class="sub">${escapeHtml(student.name)} · ${escapeHtml(student.studentCode)} · ${escapeHtml(
          student.className,
        )}</p>
      </div>
      <div class="meta-right">
        <div><strong>Standing:</strong> ${escapeHtml(standing)}</div>
        <div class="mono">Generated: ${escapeHtml(generatedAtLabel)}</div>
        <div class="mono">Policy Rule: &ge; ${escapeHtml(threshold)}%</div>
      </div>
    </header>

    <section class="grid-2">
      <div class="box">
        <div class="box-title">Student &amp; Homeroom</div>
        <div class="kv"><span>Grade &amp; Room</span><strong>${escapeHtml(student.grade)}${
          classRecord ? ` · ${escapeHtml(classRecord.room)}` : ''
        }</strong></div>
        <div class="kv"><span>Homeroom Advisor</span><strong>${escapeHtml(
          classRecord?.teacher ?? 'Assigned Advisor',
        )}</strong></div>
        <div class="kv"><span>Today's Status</span><strong>${escapeHtml(
          student.status.charAt(0).toUpperCase() + student.status.slice(1),
        )} (${escapeHtml(student.checkInTime)})</strong></div>
        <div class="kv"><span>Extracurriculars</span><strong>${escapeHtml(clubsText)}</strong></div>
      </div>
      <div class="box">
        <div class="box-title">Guardian &amp; Trend Summary</div>
        <div class="kv"><span>Primary Guardian</span><strong>${escapeHtml(student.guardianName)}</strong></div>
        <div class="kv"><span>Guardian Email</span><strong>${escapeHtml(student.guardianContact)}</strong></div>
        <div class="kv"><span>Weekly vs. Monthly</span><strong>${escapeHtml(trendLabel)}</strong></div>
        <div class="kv"><span>Pattern Insight</span><strong>${escapeHtml(stats.topPatternNote)}</strong></div>
      </div>
    </section>

    <h2>Semester Attendance Statistics</h2>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Term Rate</div>
        <div class="stat-val mono">${escapeHtml(student.termAttendanceRate.toFixed(1))}%</div>
        <div class="stat-sub">Threshold: ${escapeHtml(threshold)}%</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Days Present</div>
        <div class="stat-val mono">${escapeHtml(stats.presentDays)}</div>
        <div class="stat-sub">of ${escapeHtml(stats.schoolDays)} school days</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Late / Absent</div>
        <div class="stat-val mono">${escapeHtml(stats.lateDays)} / ${escapeHtml(stats.absentDays)}</div>
        <div class="stat-sub">Tardies / Absences</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Best Streak</div>
        <div class="stat-val mono">${escapeHtml(stats.longestPresentStreak)}d</div>
        <div class="stat-sub">Current: ${escapeHtml(stats.currentStreak)}d</div>
      </div>
    </div>

    <h2>Recent Activity Log</h2>
    <table>
      <thead>
        <tr>
          <th>Time</th>
          <th>Status</th>
          <th>Detail</th>
          <th>Recorded By</th>
        </tr>
      </thead>
      <tbody>
        ${activityRowsHtml}
      </tbody>
    </table>

    <h2>Attendance &amp; Advisor Notes</h2>
    ${notesHtml}

    <footer class="footer">
      <span>SMARTROLL AI · Official Student Attendance Record</span>
      <span>Advisor Signature: ___________________________</span>
    </footer>
  </main>
</body>
</html>`;

  const blob = new Blob([html], {type: 'text/html;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const safeSlug = student.studentCode.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `smartroll-${safeSlug}-report-card.html`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
