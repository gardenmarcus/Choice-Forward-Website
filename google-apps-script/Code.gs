/**
 * Choice Forward form webhook
 *
 * Setup:
 * 1) Create a Google Sheet with two tabs: Contact, Speaking
 * 2) Open Extensions > Apps Script and paste this file
 * 3) Replace SPREADSHEET_ID
 * 4) Deploy as Web App (Anyone)
 * 5) Copy Web App URL into js/config.js -> APPS_SCRIPT_WEBHOOK_URL
 */

const SPREADSHEET_ID = '1AsBzN-fENHwza9t5n-77xdKICaTAGctjGcZhEMGcKlo';
const CONTACT_SHEET_NAME = 'Contact';
const SPEAKING_SHEET_NAME = 'Speaking';
const MIN_FILL_SECONDS = 3;

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    Logger.log('Received payload: ' + JSON.stringify(payload));

    if (isSpam_(payload)) {
      Logger.log('Payload flagged as spam. Skipping write.');
      // Pretend success so bots don't learn to adapt, but skip the write.
      return json_({ ok: true });
    }

    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    Logger.log('Opened spreadsheet: ' + sheet.getName());

    if (payload.type === 'contact') {
      writeContactRow_(sheet, payload);
      Logger.log('Wrote contact row.');
    } else if (payload.type === 'speaking') {
      writeSpeakingRow_(sheet, payload);
      Logger.log('Wrote speaking row.');
    } else {
      Logger.log('Unknown payload type: ' + payload.type);
      return json_({ ok: false, error: 'Unknown payload type' });
    }

    return json_({ ok: true });
  } catch (err) {
    Logger.log('Error in doPost: ' + String(err));
    return json_({ ok: false, error: String(err) });
  }
}

function isSpam_(payload) {
  // Honeypot field: real visitors never fill this in.
  if (payload.website && String(payload.website).trim() !== '') {
    Logger.log('Spam check: honeypot field was filled in.');
    return true;
  }

  // Time-trap: bots usually submit almost instantly.
  const loadedAt = Number(payload.formLoadedAt || 0);
  if (loadedAt) {
    const elapsedSeconds = (Date.now() - loadedAt) / 1000;
    Logger.log('Spam check: elapsed seconds = ' + elapsedSeconds);
    if (elapsedSeconds < MIN_FILL_SECONDS) {
      return true;
    }
  }

  return false;
}

function writeContactRow_(spreadsheet, data) {
  const sheet = spreadsheet.getSheetByName(CONTACT_SHEET_NAME) || spreadsheet.insertSheet(CONTACT_SHEET_NAME);
  ensureContactHeader_(sheet);
  sheet.appendRow([
    new Date(),
    data.name || '',
    data.email || '',
    data.reason || '',
    data.reasonTag || '',
    data.message || ''
  ]);
}

function writeSpeakingRow_(spreadsheet, data) {
  const sheet = spreadsheet.getSheetByName(SPEAKING_SHEET_NAME) || spreadsheet.insertSheet(SPEAKING_SHEET_NAME);
  ensureSpeakingHeader_(sheet);
  sheet.appendRow([
    new Date(),
    data.fullName || '',
    data.email || '',
    data.organization || '',
    data.role || '',
    data.eventType || '',
    data.eventDate || '',
    data.datesFlexible === true,
    data.format || '',
    data.location || '',
    data.audienceSize || '',
    data.audienceOutcome || '',
    data.budgetTier || '',
    data.travelCovered || '',
    data.leadSource || ''
  ]);
}

function ensureContactHeader_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Timestamp', 'Name', 'Email', 'Reason', 'Reason Tag', 'Message']);
  }
}

function ensureSpeakingHeader_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Timestamp',
      'Full Name',
      'Email',
      'Organization',
      'Role',
      'Event Type',
      'Event Date',
      'Dates Flexible',
      'Format',
      'Location',
      'Audience Size',
      'Audience Outcome',
      'Budget Tier',
      'Travel Covered',
      'Lead Source'
    ]);
  }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
