// Worker entry for the Cloudflare Workers (static-assets) deployment.
// Serves the built Astro site as static assets and runs the two server routes
// that were previously Pages Functions: the contact form API and the Tina
// admin SPA fallback.
import { onRequestPost } from "../functions/api/contact.js";
import { onRequestPost as onSubscribe } from "../functions/api/subscribe.js";
import { onRequestPost as onRequestIntake } from "./intake.js";
import { onStripeWebhook } from "./stripe.js";
import { runNewsletter } from "./newsletter.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Contact form submission (Turnstile verify + Resend email).
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return onRequestPost({ request, env });
    }

    // Newsletter signup (add to Resend audience + welcome email).
    if (url.pathname === "/api/subscribe") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return onSubscribe({ request, env });
    }

    // Services intake (free review / consulting hours / build requests).
    if (url.pathname === "/api/request") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return onRequestIntake({ request, env, ctx });
    }

    // Stripe webhook (payment confirmation for consulting hours).
    if (url.pathname === "/api/stripe-webhook") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return onStripeWebhook({ request, env, ctx });
    }

    // Tina admin SPA: serve the shell for client-side routes with no static asset.
    // Real files (e.g. /admin/assets/*.js) must be served as-is, not as the shell.
    if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) return asset;
      return env.ASSETS.fetch(new URL("/admin/index.html", url.origin));
    }

    // Everything else: static assets (returns the site's 404 page for unknown paths).
    return env.ASSETS.fetch(request);
  },

  // Scheduled trigger: check article + video feeds and email new items.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runNewsletter(env));
  },
};
