import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTheme, ThemeError } from '../../src/core/theme';

const raw = () => JSON.parse(readFileSync('public/themes/pup-rescue/theme.json', 'utf8'));

describe('parseTheme', () => {
  it('accepts the pup rescue theme', () => {
    const t = parseTheme(raw());
    expect(t.event.childName).toBe('Jesvika');
    expect(t.event.age).toBe(5);
  });

  it('lists every problem at once', () => {
    const bad = raw();
    bad.event.date = '9 Jan';
    bad.colors.primary = 'red';
    delete bad.text.headline;
    try {
      parseTheme(bad);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ThemeError);
      expect((e as ThemeError).problems).toEqual([
        'event.date must be YYYY-MM-DD',
        'text.headline is required',
        'colors.primary must be a hex color like #1b6ac9',
      ]);
    }
  });

  it('rejects an end time before the start time', () => {
    const bad = raw();
    bad.event.endTime = '10:00';
    expect(() => parseTheme(bad)).toThrow('endTime must be after startTime');
  });

  it('accepts an optional address note', () => {
    const withNote = raw();
    withNote.event.addressNote = 'We will text you the address.';
    expect(parseTheme(withNote).event.addressNote).toMatch(/text you/);
    const bad = raw();
    bad.event.addressNote = 5;
    expect(() => parseTheme(bad)).toThrow('addressNote must be text');
  });

  it('allows an open-ended party (no end time)', () => {
    const t = raw();
    t.event.endTime = '';
    expect(parseTheme(t).event.endTime).toBe('');
  });

  it('keeps gallery pictures inside the theme folder', () => {
    const bad = raw();
    bad.images.gallery = [{ src: 'https://example.com/x.png', alt: '' }, { src: '../../secret.png', alt: '' }];
    expect(() => parseTheme(bad)).toThrow(/gallery\[0\].*\n.*gallery\[1\]/s);
  });

  it('rejects a non-object', () => {
    expect(() => parseTheme(null)).toThrow(ThemeError);
  });
});
