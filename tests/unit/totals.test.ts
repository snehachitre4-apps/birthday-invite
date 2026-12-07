import { describe, expect, it } from 'vitest';
import { computeTotals, type RsvpRecord } from '../../src/core/totals';

const rec = (p: Partial<RsvpRecord>): RsvpRecord => ({
  name: 'Guest', contactKey: 'k', attending: true, kids: 1, adults: 1, note: '', submittedAt: '2026-12-10T10:00:00Z', ...p,
});

describe('computeTotals', () => {
  it('is all zero with no replies', () => {
    expect(computeTotals([])).toMatchObject({ replies: 0, yes: 0, no: 0, kids: 0, adults: 0, people: 0 });
  });

  it('adds kids and adults only for guests who are coming', () => {
    const t = computeTotals([
      rec({ name: 'A', contactKey: 'a', kids: 2, adults: 2 }),
      rec({ name: 'B', contactKey: 'b', kids: 1, adults: 1 }),
      rec({ name: 'C', contactKey: 'c', attending: false, kids: 0, adults: 0 }),
    ]);
    expect(t).toMatchObject({ replies: 3, yes: 2, no: 1, kids: 3, adults: 3, people: 6 });
  });

  it('uses only the latest reply from a guest who changed their answer', () => {
    const t = computeTotals([
      rec({ contactKey: 'a', kids: 3, adults: 2, submittedAt: '2026-12-10T10:00:00Z' }),
      rec({ contactKey: 'a', attending: false, kids: 0, adults: 0, submittedAt: '2026-12-15T10:00:00Z' }),
      rec({ contactKey: 'a', kids: 1, adults: 1, submittedAt: '2026-12-12T10:00:00Z' }),
    ]);
    expect(t).toMatchObject({ replies: 1, yes: 0, no: 1, kids: 0, adults: 0 });
  });

  it('lists yes replies first, then by name', () => {
    const t = computeTotals([
      rec({ name: 'Zoe', contactKey: 'z', attending: false }),
      rec({ name: 'Mia', contactKey: 'm' }),
      rec({ name: 'Ava', contactKey: 'a' }),
    ]);
    expect(t.guests.map((g) => g.name)).toEqual(['Ava', 'Mia', 'Zoe']);
  });
});
