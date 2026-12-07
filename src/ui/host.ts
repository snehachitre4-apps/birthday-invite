import type { Theme } from '../core/theme';
import { computeTotals } from '../core/totals';
import { DEMO_MODE, fetchRecords } from '../api/rsvpClient';
import { esc } from './loadTheme';

// Host-only page. It holds no data itself: replies load from the script only
// after the right host key is entered. The key is kept for this browser tab only.

const KEY_STORE = 'birthday-invite-host-key';

export function renderHost(root: HTMLElement, t: Theme) {
  document.title = `Guest list · ${t.event.childName}'s party`;
  const saved = sessionStorage.getItem(KEY_STORE);
  if (saved) void showTotals(root, t, saved);
  else showKeyForm(root, t);
}

function showKeyForm(root: HTMLElement, t: Theme, message = '') {
  root.innerHTML = `
    <section class="card host-login">
      <h1>Guest list for ${esc(t.event.childName)}'s party</h1>
      <p>This page is for the hosts. Enter the host key to see replies.</p>
      ${DEMO_MODE ? '<p class="notice demo">Demo mode: the host key is <code>demo</code>.</p>' : ''}
      <form>
        <label class="field">Host key <input name="key" type="password" autocomplete="current-password" required /></label>
        <p class="err" role="alert">${esc(message)}</p>
        <button class="btn" type="submit">Show guest list</button>
      </form>
    </section>`;
  root.querySelector('form')!.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const key = (root.querySelector('input[name="key"]') as HTMLInputElement).value.trim();
    if (key) void showTotals(root, t, key);
  });
}

async function showTotals(root: HTMLElement, t: Theme, key: string) {
  root.innerHTML = '<p class="card">Loading replies...</p>';
  const res = await fetchRecords(key);
  if (!res.ok) {
    sessionStorage.removeItem(KEY_STORE);
    showKeyForm(root, t, res.message);
    return;
  }
  sessionStorage.setItem(KEY_STORE, key);
  const tot = computeTotals(res.records);
  const rows = tot.guests
    .map(
      (g) => `<tr class="${g.attending ? 'yes' : 'no'}">
        <td>${esc(g.name)}</td><td>${g.attending ? 'Yes' : 'No'}</td>
        <td>${g.attending ? g.kids : ''}</td><td>${g.attending ? g.adults : ''}</td>
        <td>${esc(g.note)}</td>
        <td>${new Date(g.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td></tr>`,
    )
    .join('');

  root.innerHTML = `
    <section class="card">
      <h1>Guest list for ${esc(t.event.childName)}'s party</h1>
      <div class="tiles">
        <div class="tile"><b>${tot.kids}</b><span>Kids coming</span></div>
        <div class="tile"><b>${tot.adults}</b><span>Adults coming</span></div>
        <div class="tile"><b>${tot.people}</b><span>People in total</span></div>
        <div class="tile"><b>${tot.yes} / ${tot.no}</b><span>Families yes / no</span></div>
      </div>
      <div class="host-actions">
        <button class="btn btn-ghost" id="refresh" type="button">Refresh</button>
        <button class="btn btn-ghost" id="logout" type="button">Lock page</button>
      </div>
      ${tot.replies ? `
      <div class="table-wrap"><table>
        <thead><tr><th>Name</th><th>Coming</th><th>Kids</th><th>Adults</th><th>Note</th><th>Replied</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>` : '<p>No replies yet.</p>'}
    </section>`;
  root.querySelector('#refresh')!.addEventListener('click', () => void showTotals(root, t, key));
  root.querySelector('#logout')!.addEventListener('click', () => {
    sessionStorage.removeItem(KEY_STORE);
    showKeyForm(root, t);
  });
}
