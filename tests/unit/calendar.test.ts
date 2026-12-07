import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildIcs, formatDeadline, formatWhen, googleCalendarUrl, ordinal } from '../../src/core/calendar';
import { parseTheme } from '../../src/core/theme';

const theme = parseTheme(JSON.parse(readFileSync('public/themes/pup-rescue/theme.json', 'utf8')));

describe('calendar', () => {
  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 5, 11, 12, 13, 21, 22].map(ordinal)).toEqual(
      ['1st', '2nd', '3rd', '4th', '5th', '11th', '12th', '13th', '21st', '22nd'],
    );
  });

  it('builds a Google Calendar link in the party time zone', () => {
    const url = new URL(googleCalendarUrl(theme));
    expect(url.searchParams.get('text')).toBe("Jesvika's 5th birthday");
    expect(url.searchParams.get('dates')).toBe('20270103T110000/20270103T140000');
    expect(url.searchParams.get('ctz')).toBe('America/Chicago');
  });

  it('builds a valid iCalendar event', () => {
    const ics = buildIcs(theme, new Date('2026-12-07T20:00:00Z'));
    expect(ics).toContain('DTSTART;TZID=America/Chicago:20270103T110000');
    expect(ics).toContain('DTEND;TZID=America/Chicago:20270103T140000');
    expect(ics).toContain('DTSTAMP:20261207T200000Z');
    expect(ics).toContain("SUMMARY:Jesvika's 5th birthday");
    expect(ics).toContain('LOCATION:The Lookout\\, 14493 S Rene St\\, Olathe\\, KS 66062');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });

  it('formats the day, time and deadline for people', () => {
    expect(formatWhen(theme)).toEqual({ day: 'Sunday, January 3, 2027', time: '11:00 AM onwards' });
    expect(formatWhen({ ...theme, event: { ...theme.event, endTime: '13:30' } }).time).toBe('11:00 AM to 1:30 PM');
    expect(formatDeadline(theme)).toBe('December 31, 2026');
  });
});
