const MAX_FILE_SIZE_BYTES = 3.5 * 1024 * 1024; // 3.5 MB safe limit for JSON body

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });

const buildApiEndpoint = () => {
  const baseUrl = (process.env.REACT_APP_API_URL || '').trim().replace(/\/+$/, '');
  return baseUrl ? `${baseUrl}/api/send-email` : '/api/send-email';
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatEmailContent = (payload) => {
  const isContact = payload.type === 'contact';
  const heading = isContact ? 'New Contact Message' : 'New Loan Application';
  const subject =
    payload.subject ||
    (isContact
      ? `Contact Message - ${payload.purpose || payload.fullName || 'Website'}`
      : `New Loan Application - ${payload.fullName || 'Website Enquiry'}`);

  const fields = isContact
    ? [
        ['Full Name', payload.fullName || '-'],
        ['Email', payload.email || '-'],
        ['Subject', payload.purpose || '-'],
        ['Message', payload.message || '-']
      ]
    : [
        ['Full Name', payload.fullName || '-'],
        ['Email', payload.email || '-'],
        ['Phone Number', payload.phone || '-'],
        ['Bank Name', payload.bankName || '-'],
        ['Full Address', payload.fullAddress || '-'],
        ['Pin Code', payload.pinCode || '-'],
        ['Loan Purpose', payload.purpose || '-'],
        ['Loan Amount', payload.amount ? `$${Number(payload.amount).toLocaleString('en-US')}` : '-'],
        ['Loan Duration', payload.term ? `${payload.term} months` : '-'],
        ['Interest Rate', payload.rate ? `${payload.rate}% APR` : '-'],
        ['Document Attached', payload.attachment?.name || 'None']
      ];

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

  const html = `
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

  const text = [
    heading,
    '='.repeat(heading.length),
    ...fields.map(([label, value]) => `${label}: ${value || '-'}`)
  ].join('\n');

  return { subject, html, text };
};

const sendDirectToGoogleScript = async (payload) => {
  const scriptUrl = (process.env.REACT_APP_GOOGLE_SCRIPT_URL || '').trim();
  if (!scriptUrl) return null;

  const recipientEmail = (process.env.REACT_APP_TO_EMAIL || 'quickadvancecash01@gmail.com').trim();
  const { subject, html, text } = formatEmailContent(payload);

  // text/plain avoids CORS preflight issues with Google Apps Script Web Apps
  const response = await fetch(scriptUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      ...payload,
      toEmail: payload.toEmail || recipientEmail,
      to: payload.to || recipientEmail,
      subject,
      html,
      htmlBody: html,
      body: html,
      text
    })
  });

  const result = await response.json().catch(() => ({}));
  if (response.ok && (result.ok || result.success)) {
    return { ok: true, provider: 'google-apps-script', messageId: result.messageId || null };
  }

  return {
    ok: false,
    error: result.error || 'Google Apps Script could not send your email.'
  };
};

export async function sendEmail(data) {
  const payload = { ...data };

  if (data.document instanceof File) {
    if (data.document.size > MAX_FILE_SIZE_BYTES) {
      return {
        ok: false,
        error: 'Uploaded document is too large. Please upload a file smaller than 3.5 MB.'
      };
    }
    const base64Content = await fileToBase64(data.document);
    payload.attachment = {
      name: data.document.name,
      content: base64Content
    };
  }
  delete payload.document;

  const apiBaseUrl = (process.env.REACT_APP_API_URL || '').trim();
  const isProdWithoutApiUrl = process.env.NODE_ENV === 'production' && !apiBaseUrl;

  if (isProdWithoutApiUrl) {
    const directResult = await sendDirectToGoogleScript(payload);
    if (directResult) return directResult;
  }

  const endpoint = buildApiEndpoint();

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json().catch(() => ({}));
    if (response.ok && result.ok) {
      return { ok: true, provider: result.provider, messageId: result.messageId };
    }

    // If backend API route is missing/unavailable and a direct Google Script URL is configured, fallback
    if (response.status >= 404) {
      const scriptFallback = await sendDirectToGoogleScript(payload);
      if (scriptFallback) return scriptFallback;
    }

    if (response.status === 404) {
      return {
        ok: false,
        error: 'Email API route (/api/send-email) is not active. Start the server (npm run server) or dev server (npm start).'
      };
    }

    return {
      ok: false,
      error: result.error || 'Something went wrong and your email could not be sent. Please try again.'
    };
  } catch (networkErr) {
    const scriptFallback = await sendDirectToGoogleScript(payload);
    if (scriptFallback) return scriptFallback;

    throw networkErr;
  }
}

// Backward-compatible export for existing imports
export const sendEmailViaBrevo = sendEmail;
