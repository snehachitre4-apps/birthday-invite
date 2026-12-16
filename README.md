# Birthday Invite

A birthday party invite page with an RSVP form that keeps separate counts of kids and adults, plus a private
guest list page for the hosts. It is hosted free on GitHub Pages and stores replies in a Google Sheet.

The first party is **Jesvika's 5th birthday** with a pup rescue theme (paw prints, bones and a rescue badge). All the
artwork is original to this project. You can add your own pictures (see "Add your own pictures").

## The problem it solves

Group chats lose RSVPs, and "we're coming!" doesn't say how many kids and adults are coming. This page asks every
family the same short questions, lets them change their answer until the deadline, and gives the hosts one up-to-date
total for food, seats and goody bags.

## How it works

```
Guest ──> Invite page (GitHub Pages) ──POST──> Apps Script web app ──> Google Sheet (one row per family)
Host  ──> Host page   (GitHub Pages) ──GET + host key──> Apps Script ──> replies ──> totals in the browser
```

- **Static site:** Vite + TypeScript, no framework. Both pages read every word, color, font and picture from
  `public/themes/<theme>/theme.json`, so another party is a new theme folder, not new code. A later version will add an
  editor that writes these theme files.
- **Backend:** a small Google Apps Script (`apps-script/Code.gs`) attached to a Google Sheet. It is free, needs no
  server, and the Sheet doubles as the hosts' spreadsheet.
- **Privacy:** the invite never links to `host.html`, which is hidden from search engines. The guest list loads only
  when the right host key is entered; the key lives in the script's settings, never in the site's code.

## Tech stack

| Part | Choice | Cost |
| --- | --- | --- |
| Pages | Vite 8, TypeScript 7 | Free, open source |
| Tests | Vitest 5 | Free, open source |
| Hosting | GitHub Pages + GitHub Actions | Free |
| RSVP storage | Google Sheets + Apps Script web app | Free |
| Fonts | Baloo 2 and Nunito (Google Fonts) | Free, open license |

## How answers are stored and checked

The source of truth is the Google Sheet: one row per family, keyed by their phone or email.

- **Rules** (`src/core/rsvp.ts`): name and a phone or email are required; at least 1 adult when coming; kids 0 to 10,
  adults 1 to 10, whole numbers only; a "no" counts as 0 people; nothing is accepted after the deadline
  (31 December 2026, 11:59 PM Central). The script repeats the same checks, since a browser can be bypassed.
- **Changing a reply:** the same phone or email replaces that family's row, so nobody is counted twice. Emails ignore
  capital letters; phones ignore spaces, dashes and brackets.
- **Totals** (`src/core/totals.ts`): kids, adults and families add up only the latest "yes" reply per family.
- **Tests:** `tests/unit/` covers the theme checks, RSVP rules, deadline, totals and calendar links (27 tests).

## Run it locally (one command after install)

```bash
npm install
npm run dev
```

Open http://localhost:5173 for the invite and http://localhost:5173/host.html for the guest list.
Without a Google Sheet connected it runs in **demo mode**: replies stay in your browser and the host key is `demo`.

Other commands: `npm test` (unit tests), `npm run build` (production build into `dist/`), `npm run preview`.

## Fill in the party details

Edit `public/themes/pup-rescue/theme.json`. Current party: Sunday 3 January 2027, 11:00 AM onwards, The Lookout, 14493 S Rene St, Olathe, KS 66062.

The full address is on the public page for now (the hosts chose this for a limited time). To hide it again, set
`event.address` to just the city and text the address to guests instead. Optional extra, off by default:
`event.requireCode: true` asks for the `INVITE_CODE` party code before an RSVP is accepted.

- `event.date` (YYYY-MM-DD), `event.startTime`, `event.endTime` (24-hour, e.g. 14:00; leave `endTime` empty for "onwards", and calendar links then block out 3 hours)
- `event.venueName`, `event.address` (city only, it is public), and optionally `event.hostContact`
- `event.rsvpDeadline` is set to 31 December 2026, end of day Central time. If you change it, change `DEADLINE` in
  `apps-script/Code.gs` too.

## Add your own pictures

Put images in `public/themes/pup-rescue/assets/my-images/` and list them under `images.gallery` in `theme.json`
(see the README in that folder). Only use pictures you have the right to use, such as party clip art you bought or
family photos; the invite is public to anyone with the link.

## Connect the Google Sheet

1. Create a new Google Sheet (any name).
2. In the Sheet, open **Extensions > Apps Script**. Delete what is there and paste all of `apps-script/Code.gs`. Save.
3. In Apps Script, open **Project Settings > Script properties > Add script property**:
   `HOST_KEY` = a secret word only the hosts know. Optional: `INVITE_CODE` = a party code such as `JESVIKA5`
   (only used when `event.requireCode` is true; RSVPs without it are refused).
4. Click **Deploy > New deployment**, pick type **Web app**, set *Execute as* **Me** and *Who has access* **Anyone**.
   Approve the permissions Google asks for (it is your own script). Copy the web app URL.
5. Copy `.env.example` to `.env` and set `VITE_RSVP_URL` to that URL. Restart `npm run dev`.
6. Send one test RSVP and check that a row appears in the **RSVPs** tab, then delete the test row.

If you edit `Code.gs` later, use **Deploy > Manage deployments > Edit > New version** so the URL stays the same.

## Publish on GitHub Pages

1. Push the repo to GitHub.
2. Add `.github/workflows/deploy.yml` (included in this project).
3. In the repo: **Settings > Pages > Source: GitHub Actions**, and **Settings > Secrets and variables > Actions >
   Variables > New variable** `VITE_RSVP_URL` = the web app URL.
4. Push to `main`. The invite goes live at `https://<user>.github.io/<repo>/`, and the guest list at
   `https://<user>.github.io/<repo>/host.html` (share that link only with the hosts).

## License

MIT, see `LICENSE`.
