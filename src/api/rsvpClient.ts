import type { Rsvp } from '../core/rsvp';
import type { RsvpRecord } from '../core/totals';

// Talks to the Google Apps Script web app (apps-script/Code.gs).
// With no VITE_RSVP_URL set, it runs in demo mode and keeps replies in this browser only.

const RAW_URL = (import.meta.env.VITE_RSVP_URL as string | undefined) ?? '';
export const DEMO_MODE = !RAW_URL || RAW_URL.includes('YOUR_DEPLOYMENT_ID');
export const DEMO_HOST_KEY = 'demo';
export const DEMO_PARTY_CODE = 'DEMO';
const DEMO_STORE = 'birthday-invite-demo-rsvps';

export type SubmitResult = { ok: true; updated: boolean } | { ok: false; message: string; badCode?: boolean };
export type RecordsResult = { ok: true; records: RsvpRecord[] } | { ok: false; message: string; badKey?: boolean };

function demoRead(): RsvpRecord[] {
  try {
    return JSON.parse(localStorage.getItem(DEMO_STORE) ?? '[]') as RsvpRecord[];
  } catch {
    return [];
  }
}

export async function submitRsvp(rsvp: Rsvp, honeypot = ''): Promise<SubmitResult> {
  if (DEMO_MODE) {
    if (rsvp.code && rsvp.code.toUpperCase() !== DEMO_PARTY_CODE) return { ok: false, message: 'That party code is not right.', badCode: true };
    const rows = demoRead();
    const updated = rows.some((r) => r.contactKey === rsvp.contactKey);
    const record: RsvpRecord = {
      name: rsvp.name, contactKey: rsvp.contactKey, attending: rsvp.attending,
      kids: rsvp.kids, adults: rsvp.adults, note: rsvp.note, submittedAt: new Date().toISOString(),
    };
    localStorage.setItem(DEMO_STORE, JSON.stringify([...rows.filter((r) => r.contactKey !== rsvp.contactKey), record]));
    return { ok: true, updated };
  }
  try {
    // text/plain keeps this a "simple" request, so the browser skips the CORS pre-check
    // that Apps Script cannot answer. The script parses the body as JSON.
    const res = await fetch(RAW_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'rsvp', ...rsvp, website: honeypot }),
    });
    const data = (await res.json()) as { ok: boolean; updated?: boolean; error?: string };
    return data.ok ? { ok: true, updated: !!data.updated } : { ok: false, message: data.error ?? 'Something went wrong.', badCode: data.error === 'That party code is not right.' };
  } catch {
    return { ok: false, message: 'Could not reach the RSVP service. Please check your connection and try again.' };
  }
}

export async function fetchRecords(hostKey: string): Promise<RecordsResult> {
  if (DEMO_MODE) {
    return hostKey === DEMO_HOST_KEY ? { ok: true, records: demoRead() } : { ok: false, message: 'Wrong host key.', badKey: true };
  }
  try {
    const url = `${RAW_URL}?action=records&key=${encodeURIComponent(hostKey)}`;
    const data = (await (await fetch(url)).json()) as { ok: boolean; records?: RsvpRecord[]; error?: string };
    if (data.ok && data.records) return { ok: true, records: data.records };
    return { ok: false, message: data.error ?? 'Could not load replies.', badKey: data.error === 'bad key' };
  } catch {
    return { ok: false, message: 'Could not reach the RSVP service.' };
  }
}
