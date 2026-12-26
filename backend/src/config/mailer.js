const env = require("./env");

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const isConfigured = Boolean(
  env.brevo.apiKey &&
    env.brevo.senderEmail &&
    !env.brevo.apiKey.includes("your_brevo_api_key") &&
    !env.brevo.senderEmail.includes("your_verified_sender")
);

/**
 * Send a transactional email using the Brevo REST API (v3).
 * Docs: https://developers.brevo.com/reference/sendtransacemail
 */
async function sendMail({ to, subject, html, text }) {
  if (!isConfigured) {
    if (env.nodeEnv !== "production") {
      console.log("[BREVO-MAILER-DEV-FALLBACK]", {
        to,
        subject,
        preview: text || "",
      });
    }
    return { delivered: false, skipped: true };
  }

  const recipients = (Array.isArray(to) ? to : [to])
    .filter(Boolean)
    .map((entry) => (typeof entry === "string" ? { email: entry } : entry));

  const payload = {
    sender: {
      name: env.brevo.senderName || "LostLink",
      email: env.brevo.senderEmail,
    },
    to: recipients,
    subject,
    ...(html ? { htmlContent: html } : {}),
    ...(text ? { textContent: text } : {}),
  };

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": env.brevo.apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let detail = "";
    try {
      const errBody = await response.json();
      detail = errBody.message || JSON.stringify(errBody);
    } catch {
      detail = await response.text().catch(() => "");
    }
    throw new Error(`Brevo API error (${response.status}): ${detail || response.statusText}`);
  }

  const data = await response.json().catch(() => ({}));
  return { delivered: true, messageId: data.messageId || null };
}

module.exports = {
  sendMail,
  isConfigured,
};
