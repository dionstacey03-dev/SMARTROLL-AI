import type {SchoolEventItem} from '../data/attendanceData';

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  parts.push(line.slice(0, 75));
  let offset = 75;
  while (offset < line.length) {
    parts.push(` ${line.slice(offset, offset + 74)}`);
    offset += 74;
  }
  return parts.join('\r\n');
}

function parseEventDate(dateLabel: string): {year: number; month: number; day: number} {
  const isoMatch = dateLabel.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return {
      year: Number(isoMatch[1]),
      month: Math.max(0, Math.min(11, Number(isoMatch[2]) - 1)),
      day: Math.max(1, Math.min(31, Number(isoMatch[3]))),
    };
  }

  const monthMatch = dateLabel.match(/([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4}))?/);
  if (monthMatch) {
    const key = monthMatch[1].toLowerCase();
    const month = MONTH_INDEX[key];
    if (month !== undefined) {
      const day = Math.max(1, Math.min(31, Number(monthMatch[2])));
      const explicitYear = monthMatch[3] ? Number(monthMatch[3]) : undefined;
      // Default to Fall Semester 2026 (Aug-Dec 2026, Jan-Jul 2027)
      const year = explicitYear ?? (month >= 7 ? 2026 : 2027);
      return {year, month, day};
    }
  }

  // Fallback to Dec 14, 2026
  return {year: 2026, month: 11, day: 14};
}

function parseSingleTime(
  raw: string,
  fallbackHour: number,
  fallbackMinute: number,
): {hour: number; minute: number} {
  const match = raw.trim().match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (!match) {
    return {hour: fallbackHour, minute: fallbackMinute};
  }
  let hour = Number(match[1]);
  const minute = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toUpperCase();

  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;

  return {
    hour: Math.max(0, Math.min(23, hour)),
    minute: Math.max(0, Math.min(59, minute)),
  };
}

function parseTimeWindow(timeWindow: string): {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
} {
  const segments = timeWindow.split(/\s*(?:–|—|-|to)\s*/i).filter(Boolean);
  const start = parseSingleTime(segments[0] ?? '', 9, 0);
  const end =
    segments.length >= 2
      ? parseSingleTime(segments[1], Math.min(23, start.hour + 1), start.minute)
      : {hour: Math.min(23, start.hour + 1), minute: start.minute};

  const startTotal = start.hour * 60 + start.minute;
  const endTotal = end.hour * 60 + end.minute;

  if (endTotal <= startTotal) {
    const adjustedEnd = Math.min(23 * 60 + 59, startTotal + 60);
    return {
      startHour: start.hour,
      startMinute: start.minute,
      endHour: Math.floor(adjustedEnd / 60),
      endMinute: adjustedEnd % 60,
    };
  }

  return {
    startHour: start.hour,
    startMinute: start.minute,
    endHour: end.hour,
    endMinute: end.minute,
  };
}

function formatLocalIcsDateTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  return `${year}${pad2(month + 1)}${pad2(day)}T${pad2(hour)}${pad2(minute)}00`;
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

export function buildEventsIcsContent(events: SchoolEventItem[]): string {
  const stamp = formatUtcStamp(new Date());

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SMARTROLL AI//Oakridge Preparatory Academy//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Oakridge School Events',
    'X-WR-CALDESC:Academic & Campus Event Schedule synced from SMARTROLL AI',
  ];

  for (const evt of events) {
    const {year, month, day} = parseEventDate(evt.dateLabel);
    const {startHour, startMinute, endHour, endMinute} = parseTimeWindow(evt.timeWindow);
    const dtStart = formatLocalIcsDateTime(year, month, day, startHour, startMinute);
    const dtEnd = formatLocalIcsDateTime(year, month, day, endHour, endMinute);

    const description = [
      `Category: ${evt.category}`,
      `Affected Scope: ${evt.affectedScope}`,
      `Attendance Impact: ${evt.attendanceImpact}`,
      'Synced from Oakridge Preparatory Academy · SMARTROLL AI',
    ].join('\n');

    lines.push('BEGIN:VEVENT');
    lines.push(foldIcsLine(`UID:${evt.id}@smartroll.oakridge.edu`));
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(evt.title)}`));
    lines.push(foldIcsLine(`LOCATION:${escapeIcsText(evt.location)}`));
    lines.push(foldIcsLine(`CATEGORIES:${escapeIcsText(evt.category)}`));
    lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(description)}`));
    lines.push('STATUS:CONFIRMED');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function exportEventsToIcs(
  events: SchoolEventItem[],
  filename = 'oakridge-school-events.ics',
): void {
  if (events.length === 0) return;
  const icsContent = buildEventsIcsContent(events);
  const blob = new Blob([icsContent], {type: 'text/calendar;charset=utf-8;'});
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
