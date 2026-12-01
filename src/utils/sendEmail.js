const MAX_FILE_SIZE_BYTES = 3.5 * 1024 * 1024; // 3.5 MB safe limit for serverless JSON body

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

export async function sendEmailViaBrevo(data) {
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

  const response = await fetch('/api/send-email', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json().catch(() => ({}));
  if (response.ok && result.ok) {
    return { ok: true, messageId: result.messageId };
  }

  if (response.status === 404) {
    return {
      ok: false,
      error: 'Email API route (/api/send-email) is not active yet. Please restart the dev server (npm start) or redeploy.'
    };
  }

  return {
    ok: false,
    error: result.error || 'Something went wrong and your email could not be sent. Please try again.'
  };
}

