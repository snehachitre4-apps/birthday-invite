import type { Theme } from '../core/theme';
import { isClosed, validateRsvp, NAME_MAX, NOTE_MAX, type RsvpInput } from '../core/rsvp';
import { DEMO_MODE, submitRsvp } from '../api/rsvpClient';
import { esc } from './loadTheme';

export function renderRsvpForm(slot: HTMLElement, t: Theme) {
  const e = t.event;
  const limits = { maxKids: e.maxKidsPerReply, maxAdults: e.maxAdultsPerReply, deadline: e.rsvpDeadline, requireCode: !!e.requireCode };

  if (isClosed(e.rsvpDeadline, new Date())) {
    slot.innerHTML = `<p class="notice">${esc(t.text.closedMessage)}</p>`;
    return;
  }

  slot.innerHTML = `
    <p class="hint">${esc(t.text.rsvpNote)}</p>
    ${DEMO_MODE ? `<p class="notice demo">Demo mode: replies are saved in this browser only until the Google Sheet is connected.${e.requireCode ? ' The party code is DEMO.' : ''}</p>` : ''}
    <form novalidate>
      <fieldset class="choice">
        <legend>Can you come?</legend>
        <label><input type="radio" name="attending" value="yes" checked /> ${esc(t.text.yesLabel)}</label>
        <label><input type="radio" name="attending" value="no" /> ${esc(t.text.noLabel)}</label>
      </fieldset>

      ${e.requireCode ? `<label class="field">Party code
        <input name="code" autocomplete="off" autocapitalize="characters" required />
        <small>It's in the message the host sent you with this link.</small>
        <span class="err" data-for="code"></span>
      </label>` : ''}

      <label class="field">Your name (or family name)
        <input name="name" autocomplete="name" maxlength="${NAME_MAX}" required />
        <span class="err" data-for="name"></span>
      </label>

      <label class="field">Phone or email
        <input name="contact" autocomplete="tel" inputmode="email" required />
        <small>Only the hosts see this. Use the same one to change your reply later.</small>
        <span class="err" data-for="contact"></span>
      </label>

      <div class="counts" data-when="yes">
        <label class="field">Kids
          <input name="kids" type="number" min="0" max="${e.maxKidsPerReply}" value="1" inputmode="numeric" />
          <span class="err" data-for="kids"></span>
        </label>
        <label class="field">Adults
          <input name="adults" type="number" min="1" max="${e.maxAdultsPerReply}" value="1" inputmode="numeric" />
          <span class="err" data-for="adults"></span>
        </label>
      </div>

      <label class="field">Note for the hosts (optional)
        <textarea name="note" rows="2" maxlength="${NOTE_MAX}" placeholder="Allergies, a sibling tagging along..."></textarea>
        <span class="err" data-for="note"></span>
      </label>

      <!-- Bots fill every field; people never see this one. -->
      <label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off" /></label>

      <p class="err form-err" data-for="form" role="alert"></p>
      <button class="btn" type="submit">${esc(t.text.submitLabel)}</button>
    </form>
    <div class="thanks" role="status" hidden></div>
  `;

  const form = slot.querySelector('form')!;
  const counts = slot.querySelector<HTMLElement>('.counts')!;
  const thanks = slot.querySelector<HTMLElement>('.thanks')!;
  const button = form.querySelector('button')!;
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value;

  form.addEventListener('change', () => {
    counts.hidden = val('attending') !== 'yes';
  });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    slot.querySelectorAll('.err').forEach((el) => (el.textContent = ''));
    const input: RsvpInput = {
      name: val('name'),
      contact: val('contact'),
      attending: val('attending') === 'yes',
      kids: Number(val('kids')),
      adults: Number(val('adults')),
      note: val('note'),
      code: e.requireCode ? val('code') : '',
    };
    const result = validateRsvp(input, limits, new Date());
    if (!result.ok) {
      for (const [k, msg] of Object.entries(result.errors)) {
        const el = slot.querySelector(`.err[data-for="${k}"]`);
        if (el) el.textContent = msg ?? '';
      }
      (form.querySelector('[aria-invalid], .err:not(:empty)')?.closest('label')?.querySelector('input') as HTMLInputElement | null)?.focus();
      return;
    }

    button.disabled = true;
    button.textContent = 'Sending...';
    const sent = await submitRsvp(result.value, val('website'));
    button.disabled = false;
    button.textContent = t.text.submitLabel;

    if (!sent.ok) {
      const target = sent.badCode ? slot.querySelector('.err[data-for="code"]') : null;
      (target ?? slot.querySelector('.form-err'))!.textContent = sent.message;
      return;
    }
    const v = result.value;
    thanks.innerHTML = `
      <p class="thanks-title">${esc(v.attending ? t.text.thanksYes : t.text.thanksNo)}</p>
      ${v.attending ? `<p>We have you down for ${v.kids} ${v.kids === 1 ? 'kid' : 'kids'} and ${v.adults} ${v.adults === 1 ? 'adult' : 'adults'}.</p>` : ''}
      ${sent.updated ? '<p>Your earlier reply was updated.</p>' : ''}
      <button class="btn btn-ghost" type="button">Change my reply</button>`;
    thanks.hidden = false;
    form.hidden = true;
    thanks.querySelector('button')!.addEventListener('click', () => {
      thanks.hidden = true;
      form.hidden = false;
    });
    if (v.attending) celebrate();
  });
}

/** A short confetti burst, skipped when the visitor prefers reduced motion. */
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('i');
    s.style.left = `${Math.random() * 100}%`;
    s.style.animationDelay = `${Math.random() * 0.6}s`;
    s.style.setProperty('--hue', String([0, 1, 2][i % 3]));
    layer.append(s);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3000);
}
