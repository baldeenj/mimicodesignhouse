/** Shared email helpers (Resend). Logged instead of sent when EMAIL_DISABLED="true". */
const RESEND_URL = "https://api.resend.com/emails";

export const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function sendEmail(env, { to, subject, html, replyTo }) {
  if (env.EMAIL_DISABLED === "true" || !env.RESEND_API_KEY || !env.CONTACT_FROM) {
    console.log(`[email skipped] to=${to} subject="${subject}"`);
    return;
  }
  try {
    const r = await fetch(RESEND_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: env.CONTACT_FROM, to: [to], reply_to: replyTo, subject, html }),
    });
    if (!r.ok) console.error("Resend error", r.status, await r.text().catch(() => ""));
  } catch (err) {
    console.error("Resend request failed", err);
  }
}
