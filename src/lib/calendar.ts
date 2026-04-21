interface CalendarEvent {
  id?: string;
  title: string;
  description: string | null;
  location: string | null;
  transmission_link: string | null;
  event_date: string;
  workload_hours: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Format date as YYYYMMDDTHHMMSSZ (UTC, iCal/Google basic format). */
const toICalUTC = (d: Date): string =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

const computeEnd = (start: Date, workloadHours: number): Date =>
  new Date(start.getTime() + Math.max(workloadHours, 0.5) * 60 * 60 * 1000);

const buildDescription = (
  description: string | null,
  transmission_link: string | null
): string => {
  const parts: string[] = [];
  if (description) parts.push(description);
  if (transmission_link) parts.push(`Link: ${transmission_link}`);
  return parts.join('\n\n');
};

const resolveLocation = (
  location: string | null,
  transmission_link: string | null
): string => location || transmission_link || '';

/** Escape text per RFC 5545. */
const escapeICS = (s: string): string =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

/** Fold long lines per RFC 5545 (75 octets per line). */
const foldLine = (line: string): string => {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let i = 0;
  chunks.push(line.slice(i, i + 75));
  i += 75;
  while (i < line.length) {
    chunks.push(' ' + line.slice(i, i + 74));
    i += 74;
  }
  return chunks.join('\r\n');
};

export function generateGoogleCalendarUrl(event: CalendarEvent): string {
  const start = new Date(event.event_date);
  const end = computeEnd(start, event.workload_hours);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toICalUTC(start)}/${toICalUTC(end)}`,
    details: buildDescription(event.description, event.transmission_link),
    location: resolveLocation(event.location, event.transmission_link),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function generateICSContent(event: CalendarEvent): string {
  const start = new Date(event.event_date);
  const end = computeEnd(start, event.workload_hours);
  const uid = `${event.id || crypto.randomUUID()}@vulpyconnect`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vulpy Connect//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toICalUTC(new Date())}`,
    `DTSTART:${toICalUTC(start)}`,
    `DTEND:${toICalUTC(end)}`,
    `SUMMARY:${escapeICS(event.title)}`,
    `DESCRIPTION:${escapeICS(
      buildDescription(event.description, event.transmission_link)
    )}`,
    `LOCATION:${escapeICS(resolveLocation(event.location, event.transmission_link))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.map(foldLine).join('\r\n');
}

export function downloadICSFile(event: CalendarEvent): void {
  const ics = generateICSContent(event);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug =
    event.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'evento';
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
