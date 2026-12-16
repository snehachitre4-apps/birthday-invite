import type { Theme } from './theme';

// Add-to-calendar helpers. Times stay in the party's own time zone (event.timeZone),
// so a guest's calendar shows the right local time wherever they are.

const compact = (date: string, time: string) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

/** Calendar apps need an end time; with "onwards" parties, block out 3 hours. */
export const OPEN_ENDED_HOURS = 3;
export function calendarEnd(t: Theme): string {
  if (t.event.endTime) return t.event.endTime;
  const [h, m] = t.event.startTime.split(':').map(Number);
  const end = Math.min(h + OPEN_ENDED_HOURS, 23);
  return `${String(end).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function title(t: Theme) {
  return `${t.event.childName}'s ${ordinal(t.event.age)} birthday`;
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const where = (t: Theme) => `${t.event.venueName}, ${t.event.address}`;

export function googleCalendarUrl(t: Theme): string {
  const e = t.event;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title(t),
    dates: `${compact(e.date, e.startTime)}/${compact(e.date, calendarEnd(t))}`,
    ctz: e.timeZone,
    location: where(t),
    details: t.text.intro,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** iCalendar file for Apple Calendar, Outlook and others. `now` is injected for tests. */
export function buildIcs(t: Theme, now: Date = new Date()): string {
  const e = t.event;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//birthday-invite//EN',
    'BEGIN:VEVENT',
    `UID:${t.id}-${e.date}@birthday-invite`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${e.timeZone}:${compact(e.date, e.startTime)}`,
    `DTEND;TZID=${e.timeZone}:${compact(e.date, calendarEnd(t))}`,
    `SUMMARY:${esc(title(t))}`,
    `LOCATION:${esc(where(t))}`,
    `DESCRIPTION:${esc(t.text.intro)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/** Human-readable date and time, e.g. "Sunday, January 3, 2027 · 11:00 AM onwards". */
export function formatWhen(t: Theme, locale = 'en-US'): { day: string; time: string } {
  const e = t.event;
  // Noon UTC keeps the calendar day stable in every time zone.
  const day = new Date(`${e.date}T12:00:00Z`).toLocaleDateString(locale, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
  const fmt = (hm: string) => {
    const [h, m] = hm.split(':').map(Number);
    return new Date(Date.UTC(2000, 0, 1, h, m)).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
  };
  return { day, time: e.endTime ? `${fmt(e.startTime)} to ${fmt(e.endTime)}` : `${fmt(e.startTime)} onwards` };
}

export function formatDeadline(t: Theme, locale = 'en-US'): string {
  return new Date(t.event.rsvpDeadline).toLocaleDateString(locale, {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: t.event.timeZone,
  });
}
