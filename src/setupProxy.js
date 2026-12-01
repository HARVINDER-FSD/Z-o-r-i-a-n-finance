const fs = require('fs');
const path = require('path');
const sendEmailHandler = require('../api/send-email');

// Ensure .env.local variables (like BREVO_API_KEY) are loaded in local dev server
const loadLocalEnv = () => {
  const envPath = path.resolve(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
};

module.exports = function (app) {
  loadLocalEnv();
  app.post('/api/send-email', (req, res) => {
    sendEmailHandler(req, res);
  });
};

