# Security Overview

This page explains, in plain language, how mimicodesignhouse.com is built and how we protect the information you share with us. It should be read together with our [Privacy Policy](/legal/privacy-policy/), which explains what personal information we collect, why, and how long we keep it.

No system is perfectly secure, and we do not claim otherwise. What follows describes the measures that are in place today.

## 1. A small, simple site

Most of this website is static: pages that are built in advance and delivered as they are, with no database lookups or logins behind them. Only a few features run any server-side code: the contact form, the services request form, the newsletter signup, and the confirmation of payments. There are no visitor accounts and no passwords to steal.

## 2. Hosting and the network

The site runs on Cloudflare. Traffic is delivered through Cloudflare's network, which provides TLS encryption between your browser and the site and network-level protection against common attacks. Service requests and payment records are stored in a Cloudflare database that is not accessible from the public internet. It can only be reached by the site's own code and by the site owner.

## 3. Forms and abuse protection

Every form that sends information to us is protected in several ways:

- **Human verification.** Forms use Cloudflare Turnstile. The verification result is checked on our server before anything is accepted, not only in your browser.
- **Spam trap.** A hidden field that real visitors never see is used to discard automated submissions silently.
- **Input checks.** Required fields, email format, and the maximum length of every field are checked on the server. Multiple-choice fields accept only the expected options.
- **Rate limits.** The number of service requests accepted from one network address in a day is limited, and each person can request one free review.
- **Safe handling of what you type.** Anything you submit is escaped before it is placed in an email, and every database query uses bound parameters, so submitted text cannot be run as code.

## 4. Payments

Payments for consulting hours are handled by Stripe on Stripe's own checkout page. Your card details go directly to Stripe and never reach our website or our database. We receive only the amount paid, the tax charged, a payment reference, and the payment status.

A payment is treated as complete only when Stripe tells our server directly, using a signed message. We verify the signature and reject messages that are altered, forged, or too old, and we ignore repeated copies of the same message. Returning to our site from the checkout page is never accepted as proof of payment on its own.

## 5. The information we store

Requests you send us, the record of the terms you accepted, and payment status are stored in our Cloudflare database. Access is limited to the owner of Mimico Design House. How long each type of record is kept is set out in section 5 of the Privacy Policy. Newsletter subscribers are kept in our email provider's audience list until they unsubscribe, and every newsletter email includes an unsubscribe link.

## 6. Keys, secrets and environments

The keys that connect the site to its services (Stripe, our email provider, and Turnstile) are stored as encrypted secrets in Cloudflare. They are not part of the website's source code. We test changes in a separate staging environment that has its own database, does not send live emails, and is hidden from search engines. Website content is edited through TinaCMS, which requires a signed-in account.

## 7. Service providers

We use a small number of providers to run the site, and each handles only what its job requires:

- **Cloudflare:** hosting, database storage, and spam protection.
- **Stripe:** payment processing and sales tax calculation.
- **Resend:** delivery of our emails and newsletter.
- **TinaCMS:** editing website content. It does not receive visitor information.

## 8. What we ask of you

- Please do not send passwords, payment card numbers, or other highly sensitive information through our forms or by email.
- We will never ask for a card number by email or message. Payments are taken only on Stripe's checkout page.
- If an email that claims to be from us looks suspicious, do not click its links. Contact us at the address below to check.

## 9. Reporting a security concern

If you believe you have found a vulnerability on this site, or you have received a message that seems to impersonate us, please email hello@mimicodesignhouse.com with "Security" in the subject line. Tell us what you found and how to reproduce it. Please do not access, change or delete other people's information, and do not disrupt the site while you investigate. We will review every report and fix confirmed issues as quickly as we can. We do not run a bug bounty program.

## 10. If something goes wrong

If a breach of security safeguards affects your personal information and creates a real risk of significant harm, we will notify you and the Office of the Privacy Commissioner of Canada as described in section 8 of the Privacy Policy.

## 11. Changes to this page

We update this page when our setup changes in a way that matters. The version and effective date are shown at the top of the page.

## 12. Contact

hello@mimicodesignhouse.com
