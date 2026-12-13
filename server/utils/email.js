const nodemailer = require('nodemailer');

const isApiConfigured = () => !!process.env.BREVO_API_KEY;

const isSmtpConfigured = () => !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );

const isConfigured = () => isApiConfigured() || isSmtpConfigured();

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (!isSmtpConfigured()) return null;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    connectionTimeout: 8000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    dnsTimeout: 5000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  return transporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
  if (isApiConfigured()) {
    const configuredSender = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@terrava.com';
    const senderMatch = configuredSender.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);
    const sender = senderMatch
      ? { name: senderMatch[1].replace(/^"|"$/g, ''), email: senderMatch[2].trim() }
      : { name: 'Terrava', email: configuredSender.trim() };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': process.env.BREVO_API_KEY
        },
        body: JSON.stringify({
          sender,
          to: [{ email: String(to).trim() }],
          subject,
          ...(text ? { textContent: text } : {}),
          ...(html ? { htmlContent: html } : {})
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        console.error(`[Email] Transactional API rejected the message (HTTP ${response.status}).`);
        return { success: false, reason: `email_api_http_${response.status}` };
      }

      const result = await response.json().catch(() => ({}));
      console.log('[Email] Verification message accepted by transactional API.');
      return { success: true, messageId: result.messageId };
    } catch (err) {
      const reason = err.name === 'AbortError' ? 'timeout' : 'network_error';
      console.error(`[Email] Transactional API request failed: ${reason}.`);
      return { success: false, reason };
    } finally {
      clearTimeout(timeout);
    }
  }

  const transport = getTransporter();
  if (!transport) {
    console.warn('[Email] No supported email delivery provider is configured.');
    return { success: false, reason: 'email_provider_not_configured' };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@terrava.com';

  try {
    const info = await transport.sendMail({ from, to, subject, text, html });
    console.log('[Email] Message accepted by SMTP provider.');
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Email] SMTP delivery failed: ${err.code || 'smtp_error'}.`);
    return { success: false, reason: err.code || 'smtp_error' };
  }
};

const verifyConnection = async () => {
  const transport = getTransporter();
  if (!transport) return false;
  try {
    await transport.verify();
    return true;
  } catch (err) {
    console.error('[Email] SMTP verification failed:', err.message);
    return false;
  }
};

module.exports = {
  sendEmail,
  isConfigured,
  verifyConnection
};
