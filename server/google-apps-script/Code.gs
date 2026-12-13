/**
 * Google Apps Script Web App for Quick Advance Cash Forms
 * Use this as a fallback (or primary) email sender over HTTPS (port 443)
 * so SMTP port blocks (25 / 465 / 587) on hosting providers never block emails.
 *
 * Setup:
 * 1. Go to https://script.google.com and create a New Project.
 * 2. Paste this entire file into Code.gs.
 * 3. Update DEFAULT_TO_EMAIL (and optionally SECRET_TOKEN) below.
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL and put it in .env / .env.local as GOOGLE_SCRIPT_URL.
 */

var DEFAULT_TO_EMAIL = 'quickadvancecash01@gmail.com';
var SECRET_TOKEN = ''; // Optional: must match GOOGLE_SCRIPT_SECRET in server .env if set

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildHtmlEmail(heading, fields) {
  var rows = fields
    .map(function (pair) {
      return (
        '<tr>' +
        '<td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#475569;width:180px;vertical-align:top;">' +
        escapeHtml(pair[0]) +
        '</td>' +
        '<td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;white-space:pre-wrap;">' +
        escapeHtml(pair[1] || '-') +
        '</td>' +
        '</tr>'
      );
    })
    .join('');

  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px;">' +
    '<div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">' +
    '<div style="background:#0b1f3a;color:#ffffff;padding:20px 24px;">' +
    '<h2 style="margin:0;font-size:20px;">' +
    escapeHtml(heading) +
    '</h2>' +
    '<p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">Quick Advance Cash Website Submission</p>' +
    '</div>' +
    '<div style="padding:20px 24px;">' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px;">' +
    rows +
    '</table>' +
    '</div>' +
    '</div>' +
    '</div>'
  );
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  return jsonResponse({
    ok: true,
    status: 'Quick Advance Cash Google Apps Script Email Webhook is active'
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    if (SECRET_TOKEN && data.secret !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: 'Unauthorized request' });
    }

    var isContact = data.type === 'contact';
    var heading = isContact ? 'New Contact Message' : 'New Loan Application';
    var subject =
      data.subject ||
      (isContact
        ? 'Contact Message - ' + (data.purpose || data.fullName || 'Website')
        : 'New Loan Application - ' + (data.fullName || 'Website Enquiry'));

    var fields = isContact
      ? [
          ['Full Name', data.fullName || '-'],
          ['Email', data.email || '-'],
          ['Subject', data.purpose || '-'],
          ['Message', data.message || '-']
        ]
      : [
          ['Full Name', data.fullName || '-'],
          ['Email', data.email || '-'],
          ['Phone Number', data.phone || '-'],
          ['Bank Name', data.bankName || '-'],
          ['Full Address', data.fullAddress || '-'],
          ['Pin Code', data.pinCode || '-'],
          ['Loan Purpose', data.purpose || '-'],
          ['Loan Amount', data.amount ? '$' + Number(data.amount).toLocaleString('en-US') : '-'],
          ['Loan Duration', data.term ? data.term + ' months' : '-'],
          ['Interest Rate', data.rate ? data.rate + '% APR' : '-'],
          ['Document Attached', data.attachment && data.attachment.name ? data.attachment.name : 'None']
        ];

    var toEmail = data.toEmail || DEFAULT_TO_EMAIL;
    var mailOptions = {
      to: toEmail,
      subject: subject,
      htmlBody: buildHtmlEmail(heading, fields)
    };

    if (data.email && String(data.email).indexOf('@') !== -1) {
      mailOptions.replyTo = String(data.email).trim();
    }

    if (data.attachment && data.attachment.name && data.attachment.content) {
      var bytes = Utilities.base64Decode(String(data.attachment.content));
      var blob = Utilities.newBlob(bytes, 'application/octet-stream', String(data.attachment.name));
      mailOptions.attachments = [blob];
    }

    MailApp.sendEmail(mailOptions);

    return jsonResponse({
      ok: true,
      provider: 'google-apps-script'
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : 'Google Apps Script failed to send email'
    });
  }
}
