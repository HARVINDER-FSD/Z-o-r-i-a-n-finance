const nodemailer = require('nodemailer');

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildEmailFields = (body) => {
  const {
    type = 'loan-application',
    fullName = '',
    email = '',
    phone = '',
    bankName = '',
    fullAddress = '',
    pinCode = '',
    purpose = '',
    amount = '',
    term = '',
    rate = '',
    message = '',
    attachment = null
  } = body;

  const isContact = type === 'contact';

  const fields = isContact
    ? [
        ['Full Name', fullName || '-'],
        ['Email', email || '-'],
        ['Subject', purpose || '-'],
        ['Message', message || '-']
      ]
    : [
        ['Full Name', fullName || '-'],
        ['Email', email || '-'],
        ['Phone Number', phone || '-'],
        ['Bank Name', bankName || '-'],
        ['Full Address', fullAddress || '-'],
        ['Pin Code', pinCode || '-'],
        ['Loan Purpose', purpose || '-'],
        ['Loan Amount', amount ? `$${Number(amount).toLocaleString('en-US')}` : '-'],
        ['Loan Duration', term ? `${term} months` : '-'],
        ['Interest Rate', rate ? `${rate}% APR` : '-'],
        ['Document Attached', attachment?.name || 'None']
      ];

  return { isContact, fields };
};

const buildEmailHtml = ({ heading, fields }) => {
  const rows = fields
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#475569;width:180px;vertical-align:top;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;white-space:pre-wrap;">
            ${escapeHtml(value || '-')}
          </td>
        </tr>`
    )
    .join('');

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:#0b1f3a;color:#ffffff;padding:20px 24px;">
          <h2 style="margin:0;font-size:20px;">${escapeHtml(heading)}</h2>
          <p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">Quick Advance Cash Website Submission</p>
        </div>
        <div style="padding:20px 24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            ${rows}
          </table>
        </div>
      </div>
    </div>
  `;
};

const buildEmailText = ({ heading, fields }) =>
  [heading, '='.repeat(heading.length), ...fields.map(([label, value]) => `${label}: ${value || '-'}`)].join('\n');

const hasSmtpConfig = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
const hasBrevoConfig = () => Boolean(process.env.BREVO_API_KEY);

const sendViaNodemailer = async ({ body, emailSubject, htmlContent, textContent }) => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    const err = new Error('SMTP_USER and SMTP_PASS are not configured.');
    err.code = 'SMTP_NOT_CONFIGURED';
    throw err;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    // Fail fast if hosting provider blocks SMTP ports (25, 465, 587)
    connectionTimeout: Number(process.env.SMTP_TIMEOUT_MS || 10000),
    greetingTimeout: Number(process.env.SMTP_TIMEOUT_MS || 10000),
    socketTimeout: Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 15000)
  });

  const fromEmail = process.env.MAIL_FROM || `"Quick Advance Cash" <${user}>`;
  const toEmail = process.env.MAIL_TO || process.env.BREVO_TO_EMAIL || user;

  const mailOptions = {
    from: fromEmail,
    to: toEmail,
    subject: emailSubject,
    text: textContent,
    html: htmlContent
  };

  if (body.email && String(body.email).includes('@')) {
    const cleanEmail = String(body.email).trim();
    const cleanName = String(body.fullName || '').trim();
    mailOptions.replyTo = cleanName ? `"${cleanName}" <${cleanEmail}>` : cleanEmail;
  }

  if (body.attachment && body.attachment.name && body.attachment.content) {
    mailOptions.attachments = [
      {
        filename: String(body.attachment.name),
        content: Buffer.from(String(body.attachment.content), 'base64')
      }
    ];
  }

  const info = await transporter.sendMail(mailOptions);
  return {
    ok: true,
    provider: 'nodemailer',
    messageId: info.messageId || null
  };
};

const sendViaGoogleScript = async ({ body, emailSubject, htmlContent, textContent }) => {
  const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
  if (!scriptUrl) {
    const err = new Error('GOOGLE_SCRIPT_URL is not configured.');
    err.code = 'GOOGLE_SCRIPT_NOT_CONFIGURED';
    throw err;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  const recipientEmail =
    process.env.MAIL_TO || process.env.BREVO_TO_EMAIL || 'quickadvancecash01@gmail.com';

  try {
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...body,
        subject: emailSubject,
        html: htmlContent,
        htmlBody: htmlContent,
        body: htmlContent,
        text: textContent,
        toEmail: body.toEmail || recipientEmail,
        to: body.to || recipientEmail,
        secret: process.env.GOOGLE_SCRIPT_SECRET || ''
      }),
      signal: controller.signal
    });

    const rawText = await response.text();
    let data = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }

    if (!response.ok || data.ok === false) {
      throw new Error(data.error || `Google Apps Script responded with status ${response.status}`);
    }

    return {
      ok: true,
      provider: 'google-apps-script',
      messageId: data.messageId || null
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const sendViaBrevoApi = async ({ body, emailSubject, htmlContent, textContent }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    const err = new Error('BREVO_API_KEY is not configured.');
    err.code = 'BREVO_NOT_CONFIGURED';
    throw err;
  }

  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'quickadvancecash01@gmail.com';
  const senderName = process.env.BREVO_SENDER_NAME || 'Quick Advance Cash';
  const toEnv = process.env.MAIL_TO || process.env.BREVO_TO_EMAIL || 'quickadvancecash01@gmail.com';
  const toRecipients = toEnv
    .split(',')
    .map((addr) => addr.trim())
    .filter(Boolean)
    .map((addr) => ({ email: addr }));

  const brevoPayload = {
    sender: { name: senderName, email: senderEmail },
    to: toRecipients,
    subject: emailSubject,
    htmlContent,
    textContent
  };

  if (body.email && String(body.email).includes('@')) {
    brevoPayload.replyTo = {
      email: String(body.email).trim(),
      name: String(body.fullName || '').trim() || String(body.email).trim()
    };
  }

  if (body.attachment && body.attachment.name && body.attachment.content) {
    brevoPayload.attachment = [
      {
        name: String(body.attachment.name),
        content: String(body.attachment.content)
      }
    ];
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey
    },
    body: JSON.stringify(brevoPayload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.code || `Brevo API failed with status ${response.status}`);
  }

  return {
    ok: true,
    provider: 'brevo-api',
    messageId: data.messageId || null
  };
};

async function sendFormEmail(body) {
  const { isContact, fields } = buildEmailFields(body);
  const heading = isContact ? 'New Contact Message' : 'New Loan Application';
  const emailSubject =
    body.subject ||
    (isContact
      ? `Contact Message - ${body.purpose || body.fullName || 'Website'}`
      : `New Loan Application - ${body.fullName || 'Website Enquiry'}`);

  const htmlContent = buildEmailHtml({ heading, fields });
  const textContent = buildEmailText({ heading, fields });

  const mode = (process.env.EMAIL_PROVIDER || 'auto').toLowerCase();

  if (mode === 'google-script') {
    return sendViaGoogleScript({ body, emailSubject, htmlContent, textContent });
  }

  if (mode === 'brevo') {
    return sendViaBrevoApi({ body, emailSubject, htmlContent, textContent });
  }

  if (mode === 'nodemailer') {
    return sendViaNodemailer({ body, emailSubject, htmlContent, textContent });
  }

  // 'auto' mode: Nodemailer -> Brevo HTTP API -> Google Apps Script
  const hasScript = Boolean(process.env.GOOGLE_SCRIPT_URL);
  const hasBrevo = hasBrevoConfig();

  if (hasSmtpConfig()) {
    try {
      return await sendViaNodemailer({ body, emailSubject, htmlContent, textContent });
    } catch (smtpError) {
      console.warn('[emailService] Nodemailer failed, trying fallback:', smtpError.message);
      if (!hasBrevo && !hasScript) throw smtpError;
    }
  }

  if (hasBrevo) {
    try {
      return await sendViaBrevoApi({ body, emailSubject, htmlContent, textContent });
    } catch (brevoError) {
      console.warn('[emailService] Brevo API failed, trying Google Apps Script:', brevoError.message);
      if (!hasScript) throw brevoError;
    }
  }

  if (hasScript) {
    return await sendViaGoogleScript({ body, emailSubject, htmlContent, textContent });
  }

  const err = new Error(
    'Email is not configured. Set SMTP_USER/SMTP_PASS (Nodemailer), BREVO_API_KEY, or GOOGLE_SCRIPT_URL.'
  );
  err.statusCode = 500;
  throw err;
}

module.exports = {
  sendFormEmail,
  buildEmailFields,
  buildEmailHtml
};
