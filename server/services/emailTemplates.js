const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

exports.verificationEmail = ({ name, code }) => {
  const safeName = escapeHtml(name);
  const safeCode = escapeHtml(code);
  return {
    text: `Hi ${name}, use this code to verify your Terrava account: ${code}\n\nThis code expires in 5 minutes. If you did not create a Terrava account, you can ignore this email.`,
    html: `<!doctype html><html><body style="margin:0;background:#f3f7f4;font-family:Arial,sans-serif;color:#17231d;padding:32px 12px"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;margin:0 auto;background:#fff;border:1px solid #dce8df;border-radius:16px"><tr><td style="background:#075c3b;padding:24px 32px;text-align:center;color:#d1fae5;font-size:18px;font-weight:bold">TERRAVA</td></tr><tr><td style="padding:32px"><h1 style="font-size:23px;margin:0 0 16px;color:#123a29">Verify your email address</h1><p style="font-size:15px;line-height:1.6">Hi ${safeName}, use this code to verify your Terrava account:</p><div style="text-align:center;background:#ecfdf3;border:1px solid #b7e4c7;border-radius:12px;padding:18px;font-size:30px;letter-spacing:8px;font-weight:bold;color:#075c3b">${safeCode}</div><p style="font-size:13px;color:#66756b;line-height:1.6">This code expires in 5 minutes. You have a limited number of attempts.</p><p style="font-size:14px;line-height:1.6;color:#526258">If you did not create a Terrava account, you can ignore this email.</p></td></tr><tr><td style="background:#f7faf8;padding:16px 32px;text-align:center;color:#718078;font-size:11px">Automated message from Terrava. Please do not reply.</td></tr></table></body></html>`
  };
};
