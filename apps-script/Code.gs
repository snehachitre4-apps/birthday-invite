/**
 * Birthday invite RSVP backend (Google Apps Script web app).
 *
 * Setup is in the README ("Connect the Google Sheet"). In short:
 *   1. Make a Google Sheet, open Extensions > Apps Script, paste this file.
 *   2. Project Settings > Script properties: add HOST_KEY (a secret word for the hosts)
 *      and, optionally, INVITE_CODE (the party code you put in your invite message; RSVPs without it are refused).
 *   3. Deploy > New deployment > Web app; Execute as: Me; Who has access: Anyone.
 *   4. Put the web app URL in VITE_RSVP_URL.
 *
 * The same rules as src/core/rsvp.ts are repeated here because a browser can be bypassed.
 * Keep the two in step.
 */

var CONFIG = {
  SHEET_NAME: 'RSVPs',
  DEADLINE: '2026-12-31T23:59:59-06:00', // keep equal to theme.json event.rsvpDeadline
  MAX_KIDS: 10,
  MAX_ADULTS: 10,
  NAME_MAX: 60,
  NOTE_MAX: 300,
};

var HEADERS = ['Name', 'Contact', 'ContactKey', 'Attending', 'Kids', 'Adults', 'Note', 'SubmittedAt', 'FirstReplyAt'];

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.website) return json({ ok: true, updated: false }); // honeypot: quietly ignore bots
    if (body.action !== 'rsvp') return json({ ok: false, error: 'unknown action' });
    if (new Date().getTime() > new Date(CONFIG.DEADLINE).getTime()) {
      return json({ ok: false, error: 'RSVPs are closed. Please contact the host.' });
    }
    var props = PropertiesService.getScriptProperties();
    var inviteCode = props.getProperty('INVITE_CODE');
    if (inviteCode && String(body.code || '').trim().toUpperCase() !== inviteCode.trim().toUpperCase()) {
      return json({ ok: false, error: 'That party code is not right.' });
    }
    var r = validate(body);
    if (r.error) return json({ ok: false, error: r.error });
    return json(save(r.value));
  } catch (err) {
    return json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action !== 'records') return json({ ok: true, service: 'birthday-invite' });
  var hostKey = PropertiesService.getScriptProperties().getProperty('HOST_KEY');
  if (!hostKey || p.key !== hostKey) return json({ ok: false, error: 'bad key' });
  return json({ ok: true, records: readRecords() });
}

function validate(b) {
  var name = String(b.name || '').trim();
  var contact = String(b.contact || '').trim();
  var note = String(b.note || '').trim();
  var key = contactKey(contact);
  var attending = b.attending === true;
  var kids = attending ? Number(b.kids) : 0;
  var adults = attending ? Number(b.adults) : 0;

  if (!name || name.length > CONFIG.NAME_MAX) return { error: 'Please enter your name.' };
  if (!key) return { error: 'Please enter a phone number or email.' };
  if (note.length > CONFIG.NOTE_MAX) return { error: 'Note is too long.' };
  if (attending) {
    if (!isWhole(kids) || kids < 0 || kids > CONFIG.MAX_KIDS) return { error: 'Kids must be 0 to ' + CONFIG.MAX_KIDS + '.' };
    if (!isWhole(adults) || adults < 1 || adults > CONFIG.MAX_ADULTS) return { error: 'At least 1 adult, up to ' + CONFIG.MAX_ADULTS + '.' };
  }
  return { value: { name: name, contact: contact, contactKey: key, attending: attending, kids: kids, adults: adults, note: note } };
}

function contactKey(c) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return c.toLowerCase();
  var digits = c.replace(/[\s\-().]/g, '');
  if (/^\+?\d{7,15}$/.test(digits)) return digits.replace(/^\+/, '');
  return null;
}

function isWhole(n) {
  return typeof n === 'number' && isFinite(n) && Math.floor(n) === n;
}

/** One row per guest: a repeat reply with the same contact replaces the earlier row. */
function save(v) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getSheet();
    var now = new Date().toISOString();
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][2]) === v.contactKey) {
        sheet.getRange(i + 1, 1, 1, 8).setValues([[v.name, v.contact, v.contactKey, v.attending ? 'Yes' : 'No', v.kids, v.adults, v.note, now]]);
        return { ok: true, updated: true };
      }
    }
    sheet.appendRow([v.name, v.contact, v.contactKey, v.attending ? 'Yes' : 'No', v.kids, v.adults, v.note, now, now]);
    return { ok: true, updated: false };
  } finally {
    lock.releaseLock();
  }
}

function readRecords() {
  var data = getSheet().getDataRange().getValues();
  var out = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    out.push({
      name: String(row[0]),
      contactKey: String(row[2]),
      attending: row[3] === 'Yes',
      kids: Number(row[4]) || 0,
      adults: Number(row[5]) || 0,
      note: String(row[6] || ''),
      submittedAt: row[7] instanceof Date ? row[7].toISOString() : String(row[7]),
    });
  }
  return out;
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.insertSheet(CONFIG.SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
