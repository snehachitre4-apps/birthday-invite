// Totals for the host page. The latest reply from each guest (same contactKey) wins,
// so a guest who changes their answer is never counted twice.

export interface RsvpRecord {
  name: string;
  contactKey: string;
  attending: boolean;
  kids: number;
  adults: number;
  note: string;
  submittedAt: string; // ISO date-time
}

export interface Totals {
  replies: number;
  yes: number;
  no: number;
  kids: number;
  adults: number;
  people: number;
  guests: RsvpRecord[]; // latest reply per guest, yes first, then by name
}

export function latestPerGuest(records: RsvpRecord[]): RsvpRecord[] {
  const byKey = new Map<string, RsvpRecord>();
  for (const r of records) {
    const prev = byKey.get(r.contactKey);
    if (!prev || Date.parse(r.submittedAt) >= Date.parse(prev.submittedAt)) byKey.set(r.contactKey, r);
  }
  return [...byKey.values()];
}

export function computeTotals(records: RsvpRecord[]): Totals {
  const guests = latestPerGuest(records).sort(
    (a, b) => Number(b.attending) - Number(a.attending) || a.name.localeCompare(b.name),
  );
  const going = guests.filter((g) => g.attending);
  const kids = going.reduce((s, g) => s + g.kids, 0);
  const adults = going.reduce((s, g) => s + g.adults, 0);
  return {
    replies: guests.length,
    yes: going.length,
    no: guests.length - going.length,
    kids,
    adults,
    people: kids + adults,
    guests,
  };
}
