const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { sendFormEmail } = require('./emailService');

// Load .env and .env.local from server directory
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '.env.local') });

const app = express();
const PORT = Number(process.env.PORT || 5000);

const corsOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : true;

app.use(
  cors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'OPTIONS']
  })
);
app.use(express.json({ limit: '6mb' }));

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'zorian-loan-server',
    endpoints: ['/api/health', '/api/send-email']
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'zorian-loan-server',
    providers: {
      nodemailer: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
      googleAppsScript: Boolean(process.env.GOOGLE_SCRIPT_URL)
    }
  });
});

app.post('/api/send-email', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (!body.fullName && !body.email && !body.message) {
      return res.status(400).json({
        ok: false,
        error: 'Form data is required.'
      });
    }

    const result = await sendFormEmail(body);
    return res.status(200).json(result);
  } catch (err) {
    console.error('[server] /api/send-email error:', err);
    return res.status(err.statusCode || 500).json({
      ok: false,
      error: err.message || 'Failed to send email. Please try again.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
