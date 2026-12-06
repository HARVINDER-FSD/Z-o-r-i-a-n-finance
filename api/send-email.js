// Vercel Serverless Function (and local dev handler via src/setupProxy.js)
// Sends form submissions via Brevo Transactional Email API without exposing the API key in the browser.

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const readJsonBody = (req) =>
  new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    if (typeof req.body === 'string' && req.body.trim()) {
      try {
        resolve(JSON.parse(req.body));
      } catch (err) {
        reject(new Error('Invalid JSON payload'));
      }
      return;
    }

    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 6 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });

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

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }));
    return;
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: false,
        error: 'BREVO_API_KEY is not configured on the server.'
      })
    );
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: err.message || 'Invalid request body' }));
    return;
  }

  const {
    type = 'loan-application',
    subject,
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

  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'quickadvancecash01@gmail.com';
  const senderName = process.env.BREVO_SENDER_NAME || 'Quick Advance Cash';
  const toEnv = process.env.BREVO_TO_EMAIL || 'quickadvancecash01@gmail.com';
  const toRecipients = toEnv
    .split(',')
    .map((addr) => addr.trim())
    .filter(Boolean)
    .map((addr) => ({ email: addr }));

  const isContact = type === 'contact';
  const emailSubject =
    subject ||
    (isContact
      ? `Contact Message - ${purpose || fullName || 'Website'}`
      : `New Loan Application - ${fullName || 'Website Enquiry'}`);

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

  const brevoPayload = {
    sender: {
      name: senderName,
      email: senderEmail
    },
    to: toRecipients,
    subject: emailSubject,
    htmlContent: buildEmailHtml({
      heading: isContact ? 'New Contact Message' : 'New Loan Application',
      fields
    })
  };

  if (email && email.includes('@')) {
    brevoPayload.replyTo = {
      email: email.trim(),
      name: fullName.trim() || email.trim()
    };
  }

  if (attachment && attachment.name && attachment.content) {
    brevoPayload.attachment = [
      {
        name: String(attachment.name),
        content: String(attachment.content)
      }
    ];
  }

  try {
    const brevoResponse = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey
      },
      body: JSON.stringify(brevoPayload)
    });

    const data = await brevoResponse.json().catch(() => ({}));

    if (!brevoResponse.ok) {
      res.statusCode = brevoResponse.status || 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          ok: false,
          error: data.message || data.code || 'Brevo failed to send the email.'
        })
      );
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: true, messageId: data.messageId || null }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: false,
        error: 'Unable to connect to Brevo API. Please try again.'
      })
    );
  }
};

