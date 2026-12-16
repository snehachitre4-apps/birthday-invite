import { describe, expect, it } from 'vitest';
import { contactKey, isClosed, validateRsvp, type RsvpInput } from '../../src/core/rsvp';

const limits = { maxKids: 10, maxAdults: 10, deadline: '2026-12-31T23:59:59-06:00' };
const before = new Date('2026-12-20T12:00:00Z');
const good: RsvpInput = { name: ' Riya Family ', contact: 'Riya@Example.com', attending: true, kids: 2, adults: 2, note: '' };

describe('contactKey', () => {
  it('ignores email case', () => expect(contactKey(' A@B.co ')).toBe('a@b.co'));
  it('ignores phone formatting', () => {
    expect(contactKey('(913) 555-0142')).toBe('9135550142');
    expect(contactKey('+1 913 555 0142')).toBe('19135550142');
  });
  it('rejects junk', () => {
    expect(contactKey('call me')).toBeNull();
    expect(contactKey('123')).toBeNull();
  });
});

describe('deadline', () => {
  it('is open until the end of 31 Dec in Central time', () => {
    expect(isClosed(limits.deadline, new Date('2027-01-01T05:59:00Z'))).toBe(false);
    expect(isClosed(limits.deadline, new Date('2027-01-01T06:00:00Z'))).toBe(true);
  });
  it('refuses replies after the deadline', () => {
    const r = validateRsvp(good, limits, new Date('2027-01-02T00:00:00Z'));
    expect(r).toEqual({ ok: false, errors: { form: 'RSVPs are closed.' } });
  });
});

describe('validateRsvp', () => {
  it('accepts and tidies a good reply', () => {
    const r = validateRsvp(good, limits, before);
    expect(r.ok && r.value).toMatchObject({ name: 'Riya Family', contactKey: 'riya@example.com', kids: 2, adults: 2 });
  });

  it('needs at least one adult with the kids', () => {
    const r = validateRsvp({ ...good, adults: 0 }, limits, before);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.adults).toBeTruthy();
  });

  it('allows zero kids', () => {
    expect(validateRsvp({ ...good, kids: 0 }, limits, before).ok).toBe(true);
  });

  it('rejects fractions, negatives and too many', () => {
    for (const kids of [1.5, -1, 11, Number.NaN]) {
      const r = validateRsvp({ ...good, kids }, limits, before);
      expect(!r.ok && r.errors.kids, `kids=${kids}`).toBeTruthy();
    }
  });

  it('counts nobody when the answer is no', () => {
    const r = validateRsvp({ ...good, attending: false, kids: 3, adults: 0 }, limits, before);
    expect(r.ok && [r.value.kids, r.value.adults]).toEqual([0, 0]);
  });

  it('needs the party code when the theme asks for one', () => {
    const r = validateRsvp(good, { ...limits, requireCode: true }, before);
    expect(!r.ok && r.errors.code).toBeTruthy();
    const ok = validateRsvp({ ...good, code: ' jesvika5 ' }, { ...limits, requireCode: true }, before);
    expect(ok.ok && ok.value.code).toBe('jesvika5');
  });

  it('reports name, contact and note problems together', () => {
    const r = validateRsvp({ ...good, name: '  ', contact: 'x', note: 'n'.repeat(301) }, limits, before);
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(['contact', 'name', 'note']);
  });
});
