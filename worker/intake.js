/**
 * POST /api/request: services intake (free review / consulting hours / build).
 *
 *   1. Validates fields (honeypot, per-tier enums, length limits).
 *   2. Verifies the Cloudflare Turnstile token server-side.
 *   3. Checks the submitted terms versions are the current ones.
 *   4. Enforces "one free review per person" and a per-IP daily cap.
 *   5. Stores the request + a record of each terms acceptance in D1.
 *   6. Emails the owner and sends the customer a receipt (Resend). Email
 *      failures never fail the request, because the record is already saved.
 *
 * Bindings / env:
 *   DB                    D1 database (schema in migrations/)
 *   TURNSTILE_SECRET_KEY  Turnstile secret
 *   RESEND_API_KEY, CONTACT_TO, CONTACT_FROM   email (same as /api/contact)
 *   EMAIL_DISABLED        "true" to log emails instead of sending (staging)
 */
import { onRequestPost as onSubscribe } from "../functions/api/subscribe.js";
import TERMS from "./terms-versions.json";
import { sendEmail, esc } from "./email.js";
import { priceFor, MIN_HOURS, MAX_HOURS } from "./pricing.js";
import { createCheckoutSession } from "./stripe.js";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_REQUESTS_PER_IP_PER_DAY = 5;

const TIERS = {
  free_review: { label: "Free design review", terms: ["free-review-terms", "privacy-policy"] },
  hours: { label: "Consulting hours", terms: ["consulting-hours-terms", "privacy-policy"] },
  build: { label: "Design, build & launch", terms: ["privacy-policy"] },
};

// Allowed values for the select-type fields. Anything else is stored as "".
const ENUMS = {
  asset_type: ["ai_generated", "design_file", "live_site", "concept", "other"],
  start_when: ["asap", "this_month", "exploring"],
  project_type: ["new_site", "redesign", "web_app", "other"],
  budget: ["under_3k", "3k_6k", "6k_12k", "12k_plus", "unsure"],
  timeline: ["asap", "1_2_months", "3_plus_months", "flexible"],
  content_ready: ["yes", "partial", "no"],
  domain_hosting: ["have", "need_help", "unsure"],
};

// Which detail fields belong to which tier.
const TIER_FIELDS = {
  free_review: ["asset_type"],
  hours: ["asset_type", "start_when"],
  build: ["project_type", "budget", "timeline", "content_ready", "domain_hosting"],
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

const str = (form, key, max) => (form.get(key) ?? "").toString().trim().slice(0, max);

/** Lowercase, strip +tags, and drop dots for gmail, so one person = one free review. */
export function normalizeEmail(email) {
  let [local, domain = ""] = email.toLowerCase().split("@");
  local = local.split("+")[0];
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}

function extractUrls(text) {
  return (text.match(/https?:\/\/[^\s<>"']+/gi) || []).slice(0, 10);
}

async function verifyTurnstile(env, token, ip) {
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET_KEY || "");
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  try {
    const r = await fetch(SITEVERIFY_URL, { method: "POST", body });
    return await r.json();
  } catch {
    return null;
  }
}

const LABELS = {
  asset_type: "What they have",
  hours: "Hours requested",
  start_when: "Wants to start",
  project_type: "Project type",
  budget: "Budget",
  timeline: "Timeline",
  content_ready: "Content ready",
  domain_hosting: "Domain / hosting",
};

function ownerEmail(ref, r) {
  const rows = [
    ["Reference", ref],
    ["Service", TIERS[r.tier].label],
    ["Name", r.name],
    ["Email", r.email],
    ["Company", r.company],
    ...Object.entries(r.details).map(([k, v]) => [LABELS[k] || k, v]),
    ["Hours / price", r.price ? `${r.price.hours} hours, ${r.price.pct}% discount, $${(r.price.totalCents / 100).toLocaleString("en-CA")} CAD (awaiting payment)` : ""],
    ["Case study OK", r.case_study_ok ? "yes" : ""],
    ["Newsletter", r.subscribe ? "subscribed (opted in)" : ""],
    ["Links", r.links],
  ].filter(([, v]) => v);
  return `
    <h2>New ${esc(TIERS[r.tier].label)} request</h2>
    <table cellpadding="6" style="border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="color:#666;vertical-align:top"><strong>${esc(k)}</strong></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join("")}
    </table>
    <p><strong>Details:</strong></p>
    <p style="white-space:pre-wrap">${esc(r.description)}</p>
    <p style="color:#666">Terms accepted: ${esc(r.terms.map((t) => `${t}@${TERMS[t].version}`).join(", "))}</p>
  `;
}

function customerEmail(ref, r) {
  const free = r.tier === "free_review";
  return `
    <p>Hi ${esc(r.name.split(" ")[0])},</p>
    <p>Thanks for your request (reference <strong>${esc(ref)}</strong>). We've received it.</p>
    ${
      free
        ? `<p>We'll read through what you sent and reply to confirm whether we can accept it for a free review. Once we send that acceptance, the <strong>5-business-day</strong> turnaround starts. If your project is large, we may suggest a reduced scope or a paid engagement instead.</p>`
        : `<p>We'll review your request and reply within a couple of business days to talk through next steps.</p>`
    }
    <p>You can reply to this email with anything you'd like to add.</p>
    <p>Mimico Design House</p>
  `;
}

// Opt-in newsletter signup: reuses /api/subscribe (Resend audience + welcome email). Never fails the request.
async function subscribeToNewsletter(request, env, email) {
  try {
    const fd = new FormData();
    fd.set("email", email);
    const res = await onSubscribe({ request: new Request(request.url, { method: "POST", body: fd }), env });
    if (!res.ok) console.error("Newsletter opt-in failed", res.status, await res.text());
  } catch (err) {
    console.error("Newsletter opt-in error", err);
  }
}

export async function onRequestPost({ request, env, ctx }) {
  if (!env.DB) {
    console.error("DB binding missing");
    return json({ error: "This form is temporarily unavailable. Please email us directly." }, 503);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Invalid form submission." }, 400);
  }

  // Honeypot: a real user never fills this hidden field.
  if (form.get("website")) return json({ ok: true, ref: "MDH-00000000" });

  const tier = str(form, "tier", 20);
  if (!TIERS[tier]) return json({ error: "Please choose a service." }, 400);

  const name = str(form, "name", 120);
  const email = str(form, "email", 200);
  const company = str(form, "company", 160);
  const links = str(form, "links", 2000);
  const description = str(form, "description", 4000);
  const token = str(form, "cf-turnstile-response", 4096);

  if (!name || !email || !description) {
    return json({ error: "Please fill in your name, email, and a short description." }, 400);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return json({ error: "Please enter a valid email address." }, 400);
  }
  if (tier === "free_review" && extractUrls(links).length === 0) {
    return json({ error: "Please include a link to the design (Figma, live site, Loom, shared folder, etc.)." }, 400);
  }
  if (!token) return json({ error: "Verification challenge missing. Please try again." }, 400);

  // Terms: the checkbox must be ticked and the versions shown must be current.
  if (form.get("terms_ack") !== "on") {
    return json({ error: "Please accept the terms to continue." }, 400);
  }
  let shown = {};
  try {
    shown = JSON.parse(str(form, "terms_shown", 500) || "{}");
  } catch {}
  const required = TIERS[tier].terms;
  if (required.some((t) => shown[t] !== TERMS[t].version)) {
    return json({ error: "Our terms were just updated. Please refresh the page and review them." }, 409);
  }

  // Per-tier detail fields, restricted to allowed enum values.
  const details = {};
  for (const key of TIER_FIELDS[tier]) {
    const v = str(form, key, 40);
    details[key] = ENUMS[key].includes(v) ? v : "";
  }
  let hours = 0;
  if (tier === "hours") {
    const n = Number.parseInt(str(form, "hours", 6), 10);
    if (!Number.isInteger(n) || n < MIN_HOURS || n > MAX_HOURS) {
      return json({ error: `Please enter the number of hours (${MIN_HOURS} to ${MAX_HOURS}).` }, 400);
    }
    hours = n;
    details.hours = String(n);
  }
  const price = tier === "hours" ? priceFor(hours) : null;
  const caseStudyOk = form.get("case_study_ok") === "on";
  const subscribe = form.get("subscribe") === "on";

  // Turnstile.
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const verify = await verifyTurnstile(env, token, ip);
  if (!verify) return json({ error: "Could not verify the challenge. Please try again." }, 502);
  if (!verify.success) {
    console.error("Turnstile verify failed:", JSON.stringify(verify));
    return json({ error: "Verification failed. Please refresh and try again." }, 403);
  }

  const emailNorm = normalizeEmail(email);

  // Abuse limits.
  if (ip) {
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM requests WHERE ip = ? AND created_at > datetime('now','-1 day')",
    ).bind(ip).first();
    if (recent && recent.n >= MAX_REQUESTS_PER_IP_PER_DAY) {
      return json({ error: "Too many requests from your network today. Please try again tomorrow or email us directly." }, 429);
    }
  }
  if (tier === "free_review") {
    const prior = await env.DB.prepare(
      "SELECT 1 FROM requests WHERE tier = 'free_review' AND email_normalized = ? AND status NOT IN ('declined','withdrawn') LIMIT 1",
    ).bind(emailNorm).first();
    if (prior) {
      return json({
        error: "It looks like you've already requested a free review. They're limited to one per person, but you can book consulting hours for further help.",
        code: "free_review_used",
      }, 409);
    }
  }

  // Store.
  const id = crypto.randomUUID();
  const ref = `MDH-${id.slice(0, 8).toUpperCase()}`;
  const ua = (request.headers.get("User-Agent") || "").slice(0, 300);
  const record = { tier, name, email, company, links, description, details, case_study_ok: caseStudyOk, subscribe, terms: required, price };

  try {
    const stmts = [
      env.DB.prepare(
        `INSERT INTO requests (id, ref, tier, name, email, email_normalized, company, links, description, details, case_study_ok, ip,
                               payment_status, hours, discount_pct, amount_cents)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(id, ref, tier, name, email, emailNorm, company, links, description, JSON.stringify(details), caseStudyOk ? 1 : 0, ip,
        price ? "pending" : "none", price ? hours : null, price ? price.pct : null, price ? price.totalCents : null),
      ...required.map((doc) =>
        env.DB.prepare(
          "INSERT INTO acceptances (request_id, doc, version, ip, user_agent) VALUES (?, ?, ?, ?, ?)",
        ).bind(id, doc, TERMS[doc].version, ip, ua),
      ),
    ];
    await env.DB.batch(stmts);
  } catch (err) {
    console.error("D1 insert failed", err);
    return json({ error: "Could not save your request. Please email us directly." }, 500);
  }

  // Consulting hours are paid up front: start Stripe Checkout and send the browser there.
  let checkoutUrl = null;
  if (price) {
    const session = await createCheckoutSession(env, { origin: new URL(request.url).origin, id, ref, email, hours });
    if (session) {
      checkoutUrl = session.url;
      try {
        await env.DB.prepare("UPDATE requests SET stripe_session_id = ? WHERE id = ?").bind(session.id, id).run();
      } catch (err) {
        console.error("Could not store stripe session id", err);
      }
    }
  }

  // Notifications (best effort). For paid tiers the customer receipt is sent by the Stripe webhook.
  const emails = Promise.all([
    sendEmail(env, {
      to: env.CONTACT_TO,
      subject: `[${ref}] New ${TIERS[tier].label.toLowerCase()} request from ${name}${price ? " (awaiting payment)" : ""}`,
      html: ownerEmail(ref, record),
      replyTo: email,
    }),
    subscribe && env.EMAIL_DISABLED !== "true"
      ? subscribeToNewsletter(request, env, email)
      : Promise.resolve(),
    price
      ? Promise.resolve()
      : sendEmail(env, {
          to: email,
          subject: `We received your request (${ref})`,
          html: customerEmail(ref, record),
          replyTo: env.CONTACT_TO,
        }),
  ]);
  if (ctx?.waitUntil) ctx.waitUntil(emails);
  else await emails;

  if (price && !checkoutUrl) {
    // Request is saved; payment could not be started (Stripe error or not configured).
    return json({ ok: true, ref, payment_error: true });
  }
  return json({ ok: true, ref, checkout_url: checkoutUrl });
}
