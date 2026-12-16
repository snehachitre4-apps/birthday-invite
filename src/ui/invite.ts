import type { Theme } from '../core/theme';
import { buildIcs, formatDeadline, formatWhen, googleCalendarUrl, ordinal } from '../core/calendar';
import { esc, themeAsset } from './loadTheme';
import { BUILTIN_BADGE, rescueMedal } from './badge';

export function renderInvite(root: HTMLElement, t: Theme) {
  const e = t.event;
  const when = formatWhen(t);
  const mapUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(e.address)}`;
  const gallery = t.images.gallery
    .map((g) => `<img src="${esc(themeAsset(g.src))}" alt="${esc(g.alt)}" />`)
    .join('');

  document.title = t.text.pageTitle;
  root.innerHTML = `
    <header class="hero">
      ${t.images.hero === BUILTIN_BADGE ? rescueMedal(t) : `<img class="hero-badge" src="${esc(themeAsset(t.images.hero))}" alt="" width="360" height="313" />`}
      <p class="badge-label">${esc(t.text.badge)}</p>
      <h1>${esc(t.text.headline)}</h1>
      <p class="intro">${esc(t.text.intro)}</p>
      <div class="paws" aria-hidden="true"><span></span><span></span><span></span></div>
    </header>

    ${gallery ? `<section class="gallery" aria-label="Pictures">${gallery}</section>` : ''}

    <section class="card mission" aria-labelledby="mission-h">
      <h2 id="mission-h">${esc(t.text.missionLabel)}</h2>
      <dl>
        <div><dt>For</dt><dd>${esc(e.childName)}'s ${ordinal(e.age)} birthday</dd></div>
        <div><dt>When</dt><dd>${esc(when.day)}<br />${esc(when.time)}</dd></div>
        <div><dt>Where</dt><dd>${esc(e.venueName)}<br /><a href="${mapUrl}" target="_blank" rel="noopener">${esc(e.address)}</a>${e.addressNote ? `<br /><small class="addr-note">${esc(e.addressNote)}</small>` : ''}</dd></div>
        <div><dt>RSVP by</dt><dd>${esc(formatDeadline(t))}</dd></div>
        ${e.hostContact ? `<div><dt>Questions</dt><dd>${esc(e.hostContact)}</dd></div>` : ''}
      </dl>
      <div class="cal-links">
        <a class="btn btn-ghost" href="${googleCalendarUrl(t)}" target="_blank" rel="noopener">Add to Google Calendar</a>
        <a class="btn btn-ghost" id="ics-link" download="birthday.ics" href="#">Add to other calendar</a>
      </div>
    </section>

    <section class="card rsvp" aria-labelledby="rsvp-h">
      <h2 id="rsvp-h">${esc(t.text.rsvpHeading)}</h2>
      <div id="rsvp-slot"></div>
    </section>

    <footer class="site-footer">${esc(t.text.footer)}</footer>
  `;

  // Size each picture by its own shape so side-by-side photos line up at the same height, uncropped.
  root.querySelectorAll<HTMLImageElement>('.gallery img').forEach((img) => {
    const fit = () => {
      if (img.naturalWidth && img.naturalHeight) img.style.flexGrow = String(img.naturalWidth / img.naturalHeight);
    };
    if (img.complete) fit();
    else img.addEventListener('load', fit, { once: true });
  });

  const ics = root.querySelector<HTMLAnchorElement>('#ics-link')!;
  ics.href = URL.createObjectURL(new Blob([buildIcs(t)], { type: 'text/calendar' }));
  return root.querySelector<HTMLElement>('#rsvp-slot')!;
}
