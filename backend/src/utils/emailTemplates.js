function wrapEmailTemplate({ heading, bodyHtml, ctaLabel, ctaUrl, footerNote }) {
  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8" /></head>
  <body style="margin:0;padding:24px;background:#0a0f1e;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0;">
    <div style="max-width:560px;margin:0 auto;background:#111827;border:1px solid #1e293b;border-radius:16px;overflow:hidden;">
      <div style="padding:24px 28px;background:linear-gradient(135deg,#0891b2,#2563eb);color:#ffffff;">
        <h1 style="margin:0;font-size:22px;letter-spacing:0.3px;">LostLink</h1>
        <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">Find it. Verify it. Return it.</p>
      </div>
      <div style="padding:28px;">
        <h2 style="margin:0 0 14px;font-size:19px;color:#f8fafc;">${heading}</h2>
        <div style="font-size:14px;line-height:1.6;color:#cbd5e1;">${bodyHtml}</div>
        ${
          ctaLabel && ctaUrl
            ? `<div style="margin:26px 0 12px;">
                 <a href="${ctaUrl}" style="display:inline-block;padding:12px 22px;background:#06b6d4;color:#0a0f1e;font-weight:bold;text-decoration:none;border-radius:10px;font-size:14px;">${ctaLabel}</a>
               </div>
               <p style="font-size:12px;color:#64748b;word-break:break-all;">Or copy this link: ${ctaUrl}</p>`
            : ""
        }
      </div>
      <div style="padding:16px 28px;background:#0b1220;border-top:1px solid #1e293b;font-size:12px;color:#64748b;">
        ${footerNote || "You received this email from LostLink — Decentralized Lost & Found Platform."}
      </div>
    </div>
  </body>
  </html>`;
}

function verificationEmail({ name, verifyUrl }) {
  return {
    subject: "Verify your LostLink email address",
    text: `Hello ${name},\n\nPlease verify your email address by visiting:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: wrapEmailTemplate({
      heading: `Welcome to LostLink, ${name}!`,
      bodyHtml: `<p>Please confirm your email address to activate full reporting, recovery notifications, and account protection features.</p><p>This verification link will expire in <strong>24 hours</strong>.</p>`,
      ctaLabel: "Verify Email Address",
      ctaUrl: verifyUrl,
    }),
  };
}

function passwordResetEmail({ name, resetUrl }) {
  return {
    subject: "Reset your LostLink password",
    text: `Hello ${name},\n\nYou requested a password reset. Open this link within 1 hour:\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: wrapEmailTemplate({
      heading: "Password Reset Request",
      bodyHtml: `<p>Hello ${name},</p><p>We received a request to reset the password for your LostLink account. Click the button below to choose a new password.</p><p>This link expires in <strong>1 hour</strong>. If you didn't request this, you can safely ignore this email.</p>`,
      ctaLabel: "Reset Password",
      ctaUrl: resetUrl,
    }),
  };
}

function recoveryNotificationEmail({ recipientName, itemTitle, itemCode, statusText, detailUrl, message }) {
  return {
    subject: `LostLink Update: ${itemTitle} (${itemCode})`,
    text: `Hello ${recipientName},\n\n${statusText}\n${message ? `\nDetails: ${message}\n` : ""}\nView on LostLink: ${detailUrl}`,
    html: wrapEmailTemplate({
      heading: `Recovery Update: ${itemTitle}`,
      bodyHtml: `<p>Hello ${recipientName},</p><p>${statusText}</p>${
        message
          ? `<blockquote style="margin:14px 0;padding:12px 16px;background:#0f172a;border-left:3px solid #06b6d4;border-radius:6px;color:#e2e8f0;">${message}</blockquote>`
          : ""
      }<p>Item ID: <strong>${itemCode}</strong></p>`,
      ctaLabel: "View Recovery Request",
      ctaUrl: detailUrl,
    }),
  };
}

module.exports = {
  verificationEmail,
  passwordResetEmail,
  recoveryNotificationEmail,
};
