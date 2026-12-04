import type {StudentRecord} from '../data/attendanceData';

function escapeCsvCell(raw: string | number | undefined): string {
  const str = raw === undefined || raw === null ? '' : String(raw);
  // Neutralize spreadsheet formula injection prefixes
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportStudentAttendanceCsv(
  students: StudentRecord[],
  threshold: number,
  filename?: string,
): void {
  const headers = [
    'Student ID',
    'Student Name',
    'Grade',
    'Homeroom',
    'Today Status',
    'Check-In Time',
    'Term Attendance Rate (%)',
    'Threshold Alert Status',
    'Guardian Name',
    'Guardian Contact',
    'Notes',
  ];

  const rows = students.map((student) => {
    const alertStatus =
      student.termAttendanceRate < threshold
        ? `Below ${threshold}% Threshold`
        : 'Nominal';

    return [
      escapeCsvCell(student.studentCode),
      escapeCsvCell(student.name),
      escapeCsvCell(student.grade),
      escapeCsvCell(student.className),
      escapeCsvCell(student.status.charAt(0).toUpperCase() + student.status.slice(1)),
      escapeCsvCell(student.checkInTime),
      escapeCsvCell(student.termAttendanceRate.toFixed(1)),
      escapeCsvCell(alertStatus),
      escapeCsvCell(student.guardianName),
      escapeCsvCell(student.guardianContact),
      escapeCsvCell(student.note ?? ''),
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const targetName = filename ?? `smartroll-attendance-report-${dateStamp}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', targetName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
