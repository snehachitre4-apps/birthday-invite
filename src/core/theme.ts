// Theme = everything that makes one party look and read the way it does.
// The app code never contains party text; it only reads a Theme.
// v2's theme editor will write this same shape.

export interface GalleryImage {
  src: string; // path inside the theme folder, e.g. "assets/my-images/cake.png"
  alt: string;
}

export interface Theme {
  id: string;
  name: string;
  event: {
    childName: string;
    age: number;
    date: string; // YYYY-MM-DD, local to timeZone
    startTime: string; // HH:MM, 24h
    endTime: string; // HH:MM, 24h, or "" for "onwards"
    timeZone: string; // IANA, e.g. America/Chicago
    venueName: string;
    address: string; // shown on the public page
    addressNote?: string; // optional line under the address, e.g. "we'll text you the address"
    requireCode?: boolean; // guests need the party code from the host's message to RSVP
    rsvpDeadline: string; // ISO 8601 with offset
    hostContact: string;
    maxKidsPerReply: number;
    maxAdultsPerReply: number;
  };
  text: Record<TextKey, string>;
  colors: Record<ColorKey, string>;
  fonts: { heading: string; body: string; googleFontsUrl: string };
  images: { hero: string; pattern: string; gallery: GalleryImage[]; medalCenter?: string };
}

export const TEXT_KEYS = [
  'pageTitle', 'badge', 'headline', 'intro', 'missionLabel', 'rsvpHeading', 'rsvpNote',
  'yesLabel', 'noLabel', 'submitLabel', 'thanksYes', 'thanksNo', 'closedMessage', 'footer',
] as const;
export type TextKey = (typeof TEXT_KEYS)[number];

export const COLOR_KEYS = ['primary', 'secondary', 'accent', 'background', 'surface', 'text'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export class ThemeError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Theme has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
    this.name = 'ThemeError';
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Checks a parsed theme.json and returns it typed, or throws ThemeError listing every problem. */
export function parseTheme(raw: unknown): Theme {
  const p: string[] = [];
  if (!isObj(raw)) throw new ThemeError(['theme must be a JSON object']);

  for (const k of ['id', 'name']) if (!isStr(raw[k]) || !raw[k]) p.push(`${k} is required`);

  const ev = raw.event;
  if (!isObj(ev)) p.push('event is required');
  else {
    for (const k of ['childName', 'venueName', 'address', 'timeZone']) {
      if (!isStr(ev[k]) || !(ev[k] as string).trim()) p.push(`event.${k} is required`);
    }
    if (!isStr(ev.hostContact)) p.push('event.hostContact must be text (can be empty)');
    if (ev.addressNote !== undefined && !isStr(ev.addressNote)) p.push('event.addressNote must be text');
    if (ev.requireCode !== undefined && typeof ev.requireCode !== 'boolean') p.push('event.requireCode must be true or false');
    if (!Number.isInteger(ev.age) || (ev.age as number) < 1 || (ev.age as number) > 120) p.push('event.age must be a whole number from 1 to 120');
    if (!isStr(ev.date) || !DATE.test(ev.date) || Number.isNaN(Date.parse(ev.date))) p.push('event.date must be YYYY-MM-DD');
    if (!isStr(ev.startTime) || !TIME.test(ev.startTime)) p.push('event.startTime must be HH:MM');
    if (!isStr(ev.endTime) || (ev.endTime !== '' && !TIME.test(ev.endTime))) p.push('event.endTime must be HH:MM, or empty for "onwards"');
    else if (ev.endTime && isStr(ev.startTime) && ev.endTime <= ev.startTime) p.push('event.endTime must be after startTime');
    if (!isStr(ev.rsvpDeadline) || Number.isNaN(Date.parse(ev.rsvpDeadline))) p.push('event.rsvpDeadline must be an ISO date-time');
    for (const k of ['maxKidsPerReply', 'maxAdultsPerReply']) {
      if (!Number.isInteger(ev[k]) || (ev[k] as number) < 1) p.push(`event.${k} must be a whole number of 1 or more`);
    }
  }

  const text = raw.text;
  if (!isObj(text)) p.push('text is required');
  else for (const k of TEXT_KEYS) if (!isStr(text[k])) p.push(`text.${k} is required`);

  const colors = raw.colors;
  if (!isObj(colors)) p.push('colors is required');
  else for (const k of COLOR_KEYS) if (!isStr(colors[k]) || !HEX.test(colors[k] as string)) p.push(`colors.${k} must be a hex color like #1b6ac9`);

  const fonts = raw.fonts;
  if (!isObj(fonts) || !isStr(fonts.heading) || !isStr(fonts.body) || !isStr(fonts.googleFontsUrl)) {
    p.push('fonts needs heading, body and googleFontsUrl');
  } else if (fonts.googleFontsUrl && !fonts.googleFontsUrl.startsWith('https://fonts.googleapis.com/')) {
    p.push('fonts.googleFontsUrl must be a Google Fonts URL');
  }

  const images = raw.images;
  if (!isObj(images) || !isStr(images.hero) || !isStr(images.pattern) || !Array.isArray(images.gallery)) {
    p.push('images needs hero, pattern and a gallery list');
  } else {
    if (images.medalCenter !== undefined && (!isStr(images.medalCenter) || images.medalCenter.includes('..') || /^[a-z]+:/i.test(images.medalCenter))) {
      p.push('images.medalCenter must be a path inside the theme folder');
    }
    images.gallery.forEach((g, i) => {
      if (!isObj(g) || !isStr(g.src) || !g.src || !isStr(g.alt)) p.push(`images.gallery[${i}] needs src and alt`);
      else if (g.src.includes('..') || /^[a-z]+:/i.test(g.src)) p.push(`images.gallery[${i}].src must be a path inside the theme folder`);
    });
  }

  if (p.length) throw new ThemeError(p);
  return raw as unknown as Theme;
}
