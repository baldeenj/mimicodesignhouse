/**
 * Stripe Checkout for consulting hours, plus the webhook that confirms payment.
 * Uses the REST API directly (no SDK), so it runs on Workers with no deps.
 *
 * Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET (wrangler secret put ...).
 * Flow: /api/request saves the request, calls createCheckoutSession(), and the
 * browser is redirected to Stripe. Stripe then POSTs checkout.session.completed
 * to /api/stripe-webhook, which marks the request paid. The browser redirect
 * back to the site is NOT trusted as proof of payment; only the webhook is.
 */
import { priceFor, EXPIRY_DAYS } from "./pricing.js";
import { sendEmail, esc } from "./email.js";

const STRIPE_API = "https://api.stripe.com/v1";
const TOLERANCE_SECONDS = 300;

const money = (cents) => `$${(cents / 100).toLocaleString("en-CA", { minimumFractionDigits: cents % 100 ? 2 : 0 })} CAD`;

/** Returns { url, id } or null if Stripe is not configured / the call failed. */
export async function createCheckoutSession(env, { origin, id, ref, email, hours }) {
  if (!env.STRIPE_SECRET_KEY) {
    console.error("STRIPE_SECRET_KEY missing; skipping checkout");
    return null;
  }
  const p = priceFor(hours);
  const unitDollars = p.unitCents / 100;
  const desc = p.pct
    ? `${p.pct}% prepaid discount applied: $${unitDollars}/hour instead of $${p.fullCents / p.hours / 100}/hour`
    : `$${unitDollars}/hour`;

  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("client_reference_id", id);
  body.set("customer_email", email);
  body.set("line_items[0][quantity]", String(hours));
  body.set("line_items[0][price_data][currency]", "cad");
  body.set("line_items[0][price_data][unit_amount]", String(p.unitCents));
  body.set("line_items[0][price_data][product_data][name]", "Design Consulting Hours");
  body.set("line_items[0][price_data][product_data][description]", desc);
  // Stripe Tax works out HST/GST/PST from the customer's billing address (and zero-rates customers abroad).
  body.set("line_items[0][price_data][tax_behavior]", "exclusive");
  body.set("line_items[0][price_data][product_data][tax_code]", "txcd_20030000"); // general services
  body.set("automatic_tax[enabled]", "true");
  body.set("billing_address_collection", "required");
  body.set("metadata[ref]", ref);
  body.set("metadata[hours]", String(hours));
  body.set("payment_intent_data[description]", `Mimico Design House: ${hours} consulting hours (${ref})`);
  body.set("payment_intent_data[metadata][ref]", ref);
  body.set("success_url", `${origin}/services/?payment=success&ref=${encodeURIComponent(ref)}`);
  body.set("cancel_url", `${origin}/services/?payment=cancelled&ref=${encodeURIComponent(ref)}`);

  try {
    const r = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        "content-type": "application/x-www-form-urlencoded",
        // Same request retried within 24h returns the same session.
        "idempotency-key": `checkout-${id}`,
      },
      body,
    });
    const data = await r.json();
    if (!r.ok || !data.url) {
      console.error("Stripe checkout create failed", r.status, JSON.stringify(data.error || data));
      return null;
    }
    return { url: data.url, id: data.id };
  } catch (err) {
    console.error("Stripe checkout request failed", err);
    return null;
  }
}

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Verifies the Stripe-Signature header against the raw body. */
async function verifySignature(rawBody, header, secret) {
  if (!header || !secret) return false;
  const parts = header.split(",").map((s) => s.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCE_SECONDS) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${rawBody}`)));
  return sigs.some((s) => safeEqual(s, mac));
}

// The customer never paid and the Checkout page timed out: stop showing the request as awaiting payment.
async function onSessionExpired(env, s) {
  if (!s?.client_reference_id) return new Response("ignored", { status: 200 });
  await env.DB.prepare("UPDATE requests SET payment_status = 'expired' WHERE id = ? AND payment_status = 'pending'")
    .bind(s.client_reference_id).run();
  return new Response("ok", { status: 200 });
}

// A refund was issued in the Stripe dashboard. amount_refunded is the running total for the charge.
async function onChargeRefunded(env, ctx, c) {
  if (!c?.payment_intent) return new Response("ignored", { status: 200 });
  const pay = await env.DB.prepare("SELECT request_id, amount_cents FROM payments WHERE payment_intent = ?").bind(String(c.payment_intent)).first();
  if (!pay) return new Response("unknown payment", { status: 200 });
  const refunded = c.amount_refunded ?? 0;
  const status = refunded >= pay.amount_cents ? "refunded" : "partially_refunded";
  const res = await env.DB.prepare("UPDATE requests SET payment_status = ?, refunded_cents = ? WHERE id = ? AND refunded_cents != ?")
    .bind(status, refunded, pay.request_id, refunded).run();
  if (res.meta?.changes) {
    const row = await env.DB.prepare("SELECT ref, name, email FROM requests WHERE id = ?").bind(pay.request_id).first();
    const job = sendEmail(env, {
      to: env.CONTACT_TO,
      subject: `[${row.ref}] ${status === "refunded" ? "REFUNDED" : "Partially refunded"} ${money(refunded)}`,
      html: `<p><strong>${esc(row.ref)}</strong> (${esc(row.name)} &lt;${esc(row.email)}&gt;): ${esc(money(refunded))} refunded in Stripe, status now ${esc(status)}.</p>`,
    });
    if (ctx?.waitUntil) ctx.waitUntil(job);
    else await job;
  }
  return new Response("ok", { status: 200 });
}

export async function onStripeWebhook({ request, env, ctx }) {
  if (!env.DB || !env.STRIPE_WEBHOOK_SECRET) {
    console.error("Stripe webhook not configured (DB or STRIPE_WEBHOOK_SECRET missing)");
    return new Response("Not configured", { status: 503 });
  }
  const raw = await request.text();
  const ok = await verifySignature(raw, request.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return new Response("Invalid signature", { status: 400 });

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  // Anything we don't handle gets a 200 so Stripe doesn't retry.
  if (event.type === "checkout.session.expired") return onSessionExpired(env, event.data?.object);
  if (event.type === "charge.refunded") return onChargeRefunded(env, ctx, event.data?.object);
  if (event.type !== "checkout.session.completed") return new Response("ignored", { status: 200 });

  const s = event.data?.object;
  if (!s || s.payment_status !== "paid") return new Response("not paid", { status: 200 });

  const requestId = s.client_reference_id;
  const row = await env.DB.prepare("SELECT id, ref, name, email, hours, amount_cents FROM requests WHERE id = ?").bind(requestId).first();
  if (!row) {
    console.error("Webhook for unknown request", requestId, s.id);
    return new Response("unknown request", { status: 200 });
  }

  // Idempotent: a replayed event inserts nothing and sends no second email.
  const ins = await env.DB.prepare(
    "INSERT OR IGNORE INTO payments (stripe_session_id, request_id, payment_intent, amount_cents, currency) VALUES (?, ?, ?, ?, ?)",
  ).bind(s.id, row.id, String(s.payment_intent || ""), s.amount_total ?? 0, s.currency || "cad").run();
  if (!ins.meta?.changes) return new Response("duplicate", { status: 200 });

  await env.DB.prepare(
    `UPDATE requests SET payment_status = 'paid', paid_at = datetime('now'),
       expires_at = datetime('now', '+${EXPIRY_DAYS} days'), stripe_session_id = ? WHERE id = ?`,
  ).bind(s.id, row.id).run();

  // amount_cents on the request is the pre-tax price; tax is added by Stripe Tax at checkout.
  const subtotal = s.amount_subtotal ?? s.amount_total;
  const tax = s.total_details?.amount_tax ?? 0;
  if (subtotal !== row.amount_cents) {
    console.error(`Amount mismatch for ${row.ref}: subtotal ${subtotal}, expected ${row.amount_cents}`);
  }

  const paid = money(s.amount_total ?? 0);
  const taxNote = tax ? ` (including ${money(tax)} tax)` : "";
  const expires = new Date(Date.now() + EXPIRY_DAYS * 86400000).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });
  const emails = Promise.all([
    sendEmail(env, {
      to: env.CONTACT_TO,
      subject: `[${row.ref}] PAID ${paid}: ${row.hours} consulting hours from ${row.name}`,
      html: `<h2>Payment received</h2><p><strong>${esc(row.ref)}</strong>: ${esc(row.hours)} hours, ${esc(paid)}${esc(taxNote)}.</p><p>Customer: ${esc(row.name)} &lt;${esc(row.email)}&gt;</p><p>Hours expire ${esc(expires)}.</p>`,
      replyTo: row.email,
    }),
    sendEmail(env, {
      to: row.email,
      subject: `Payment received (${row.ref})`,
      html: `
        <p>Hi ${esc(row.name.split(" ")[0])},</p>
        <p>Thank you. We received your payment of <strong>${esc(paid)}</strong>${esc(taxNote)} for <strong>${esc(row.hours)} consulting hours</strong> (reference <strong>${esc(row.ref)}</strong>). Stripe will email your receipt separately.</p>
        <p>We'll be in touch within a couple of business days to schedule your first session. Your hours are valid until <strong>${esc(expires)}</strong>.</p>
        <p>Mimico Design House</p>`,
      replyTo: env.CONTACT_TO,
    }),
  ]);
  if (ctx?.waitUntil) ctx.waitUntil(emails);
  else await emails;

  return new Response("ok", { status: 200 });
}
