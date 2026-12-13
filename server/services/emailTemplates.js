const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

// The same official asset used by the deployed website. Email clients may require images to be enabled.
const logoUrl = 'https://caps-terrava.vercel.app/terrava-logo.png';
const brandHeader = `<img src="${logoUrl}" width="80" height="80" alt="Terrava logo" style="display:block;width:80px;height:80px;object-fit:contain;background:#fff;border-radius:12px;margin:0 auto 12px"><div style="font-size:18px;font-weight:bold;letter-spacing:1px;color:#d1fae5">TERRAVA</div>`;

exports.verificationEmail = ({ name, code }) => {
  const safeName = escapeHtml(name);
  const safeCode = escapeHtml(code);
  return {
    text: `Hi ${name}, use this code to verify your Terrava account: ${code}\n\nThis code expires in 3 minutes. If you did not create a Terrava account, you can ignore this email.`,
    html: `<!doctype html><html><body style="margin:0;background:#f3f7f4;font-family:Arial,sans-serif;color:#17231d;padding:32px 12px"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;margin:0 auto;background:#fff;border:1px solid #dce8df;border-radius:16px"><tr><td style="background:#075c3b;padding:24px 32px;text-align:center;color:#d1fae5;font-size:18px;font-weight:bold">${brandHeader}</td></tr><tr><td style="padding:32px"><h1 style="font-size:23px;margin:0 0 16px;color:#123a29">Verify your email address</h1><p style="font-size:15px;line-height:1.6">Hi ${safeName}, use this code to verify your Terrava account:</p><div style="text-align:center;background:#ecfdf3;border:1px solid #b7e4c7;border-radius:12px;padding:18px;font-size:30px;letter-spacing:8px;font-weight:bold;color:#075c3b">${safeCode}</div><p style="font-size:13px;color:#66756b;line-height:1.6">This code expires in 3 minutes. You have a limited number of attempts.</p><p style="font-size:14px;line-height:1.6;color:#526258">If you did not create a Terrava account, you can ignore this email.</p></td></tr><tr><td style="background:#f7faf8;padding:16px 32px;text-align:center;color:#718078;font-size:11px">Automated message from Terrava. Please do not reply.</td></tr></table></body></html>`
  };
};

exports.temporaryCredentialsEmail = ({ name, email, password, verificationCode, verificationUrl }) => {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePassword = escapeHtml(password);
  const safeCode = escapeHtml(verificationCode);
  const safeUrl = escapeHtml(verificationUrl);
  return {
    text: `Hi ${name}, an administrator created a Terrava seller account for you.\n\nVerify your email with this 6-digit code: ${verificationCode}\nThis code expires in 3 minutes.\n\nSign-in email: ${email}\nTemporary password: ${password}\n\nAfter verification, sign in with the temporary password and choose a new password before using Terrava.\n\nVerify email: ${verificationUrl}\n\nIf you did not expect this account, contact your Terrava administrator.`,
    html: `<!doctype html><html><body style="margin:0;background:#f3f7f4;font-family:Arial,sans-serif;color:#17231d;padding:32px 12px"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;margin:0 auto;background:#fff;border:1px solid #dce8df;border-radius:16px"><tr><td style="background:#075c3b;padding:24px 32px;text-align:center;color:#d1fae5;font-size:18px;font-weight:bold">${brandHeader}</td></tr><tr><td style="padding:32px"><h1 style="font-size:23px;margin:0 0 16px;color:#123a29">Activate your Terrava seller account</h1><p style="font-size:15px;line-height:1.6">Hi ${safeName}, an administrator created a Terrava seller account for you. Verify that you can access this email before signing in.</p><div style="text-align:center;background:#ecfdf3;border:1px solid #b7e4c7;border-radius:12px;padding:18px;margin:20px 0"><p style="margin:0 0 8px;font-size:14px;color:#526258">Your 6-digit email verification code</p><div style="font-size:30px;letter-spacing:8px;font-weight:bold;color:#075c3b">${safeCode}</div><p style="font-size:12px;color:#66756b;margin:10px 0 0">This code expires in 3 minutes. Request a new code from the verification page if needed.</p></div><div style="background:#f7faf8;border:1px solid #dce8df;border-radius:10px;padding:16px"><p style="margin:4px 0"><strong>Email:</strong> ${safeEmail}</p><p style="margin:12px 0 4px"><strong>Temporary password:</strong></p><code style="font-size:16px;word-break:break-all">${safePassword}</code></div><p style="font-size:14px;line-height:1.6;color:#8a4b08"><strong>After email verification, sign in with this temporary password. Terrava will require you to choose a new password before opening the system.</strong></p><p style="text-align:center;margin:28px 0"><a href="${safeUrl}" style="display:inline-block;background:#07804e;color:#fff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:bold">Verify email address</a></p><p style="font-size:14px;line-height:1.6;color:#526258">Keep this message private. If you did not expect this account, contact your Terrava administrator.</p></td></tr><tr><td style="background:#f7faf8;padding:16px 32px;text-align:center;color:#718078;font-size:11px">Automated message from Terrava. Please do not reply.</td></tr></table></body></html>`
  };
};

exports.passwordResetEmail = ({ name, url }) => {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(url);
  return {
    text: `Hi ${name}, use this link to reset your Terrava password: ${url}\n\nThis link expires in 30 minutes and can only be used once. If you did not request it, ignore this email.`,
    html: `<!doctype html><html><body style="margin:0;background:#f3f7f4;font-family:Arial,sans-serif;color:#17231d;padding:32px 12px"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;margin:0 auto;background:#fff;border:1px solid #dce8df;border-radius:16px"><tr><td style="background:#075c3b;padding:24px 32px;text-align:center">${brandHeader}</td></tr><tr><td style="padding:32px"><h1 style="font-size:23px;margin:0 0 16px;color:#123a29">Reset your password</h1><p style="font-size:15px;line-height:1.6">Hi ${safeName}, we received a request to reset your Terrava password.</p><p style="font-size:14px;line-height:1.6">This link expires in 30 minutes and can be used only once.</p><p style="text-align:center;margin:28px 0"><a href="${safeUrl}" style="display:inline-block;background:#07804e;color:#fff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:bold">Reset password</a></p><p style="font-size:12px;line-height:1.5;color:#66756b;word-break:break-all">If the button does not work, copy this link:<br>${safeUrl}</p><p style="font-size:14px;line-height:1.6;color:#526258">If you did not request this, ignore this email. Your password will not change.</p></td></tr><tr><td style="background:#f7faf8;padding:16px 32px;text-align:center;color:#718078;font-size:11px">Automated message from Terrava. Please do not reply.</td></tr></table></body></html>`
  };
};
