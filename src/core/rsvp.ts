// RSVP rules. The Apps Script backend repeats these checks (apps-script/Code.gs),
// because a browser can be bypassed; keep the two in step.

export interface RsvpInput {
  name: string;
  contact: string; // phone or email; also the key that lets a guest change their reply
  attending: boolean;
  kids: number;
  adults: number;
  note?: string;
  code?: string; // party code from the host's message; checked by the server
}

export interface Rsvp extends Required<Omit<RsvpInput, 'code'>> {
  code: string;
  contactKey: string;
}

export interface RsvpLimits {
  maxKids: number;
  maxAdults: number;
  deadline: string; // ISO date-time
  requireCode?: boolean;
}

export type RsvpResult =
  | { ok: true; value: Rsvp }
  | { ok: false; errors: Partial<Record<keyof RsvpInput | 'form', string>> };

export const NAME_MAX = 60;
export const NOTE_MAX = 300;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Same guest, same key: emails ignore case, phones ignore spaces, dashes and brackets. */
export function contactKey(contact: string): string | null {
  const c = contact.trim();
  if (EMAIL.test(c)) return c.toLowerCase();
  const digits = c.replace(/[\s\-().]/g, '');
  if (/^\+?\d{7,15}$/.test(digits)) return digits.replace(/^\+/, '');
  return null;
}

export function isClosed(deadline: string, now: Date): boolean {
  return now.getTime() > Date.parse(deadline);
}

export function validateRsvp(input: RsvpInput, limits: RsvpLimits, now: Date): RsvpResult {
  const errors: Partial<Record<keyof RsvpInput | 'form', string>> = {};
  if (isClosed(limits.deadline, now)) return { ok: false, errors: { form: 'RSVPs are closed.' } };

  const name = (input.name ?? '').trim();
  if (!name) errors.name = 'Please enter your name.';
  else if (name.length > NAME_MAX) errors.name = `Please keep the name under ${NAME_MAX} characters.`;

  const key = contactKey(input.contact ?? '');
  if (!key) errors.contact = 'Please enter a phone number or email.';

  const code = (input.code ?? '').trim();
  if (limits.requireCode && !code) errors.code = 'Please enter the party code from your invite message.';

  const note = (input.note ?? '').trim();
  if (note.length > NOTE_MAX) errors.note = `Please keep the note under ${NOTE_MAX} characters.`;

  let kids = 0;
  let adults = 0;
  if (input.attending) {
    kids = input.kids;
    adults = input.adults;
    if (!Number.isInteger(kids) || kids < 0 || kids > limits.maxKids) {
      errors.kids = `Kids must be a whole number from 0 to ${limits.maxKids}.`;
    }
    if (!Number.isInteger(adults) || adults < 1 || adults > limits.maxAdults) {
      errors.adults = `At least 1 adult, up to ${limits.maxAdults}.`;
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { name, contact: (input.contact ?? '').trim(), contactKey: key!, attending: !!input.attending, kids, adults, note, code },
  };
}
