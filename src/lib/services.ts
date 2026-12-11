// Single source of truth for the three-tier offering. Edit prices/copy here.
// PRICES ARE PROPOSED (CAD, before tax). Confirm before launch.

import { HOURLY_RATE, DISCOUNT_TIERS, priceFor } from '../../worker/pricing.js';

export { HOURLY_RATE, DISCOUNT_TIERS };

export const hourPacks = [
  ...[1, 5, 10, 20].map((hours) => {
    const p = priceFor(hours);
    return { hours, price: p.totalCents / 100, note: p.pct ? `Save ${p.pct}%` : '' };
  }),
];

export const tiers = [
  {
    id: 'free_review',
    no: '01',
    name: 'Free Design Review',
    price: 'Free',
    priceNote: 'One per person',
    short: 'Send us a design and get expert feedback within 5 business days.',
    summary:
      'Send us a design and get honest, expert feedback on usability and how to improve it. Ideal for AI-generated interfaces that need a human eye.',
    inherits: '',
    includes: [
      'Written feedback or a recorded video walkthrough',
      'Usability, hierarchy, accessibility and clarity observations',
      'A prioritized list of what to fix first',
      'Delivered within 5 business days of our acceptance',
    ],
    fit: 'You have a design, prototype, or AI-generated UI and want to know what is working and what is not.',
    cta: 'Free review',
  },
  {
    id: 'hours',
    no: '02',
    name: 'Design Consulting Hours',
    price: `$${HOURLY_RATE} / hour`,
    priceNote: 'Prepaid packs, save up to 20%',
    short: 'Prepaid hours of hands-on design help and expert advice.',
    summary:
      'Work with us for a set number of hours to develop an existing design further: refine flows, build out screens, or get expert direction as you go.',
    inherits: 'Free Design Review',
    includes: [
      'Hands-on design work: wireframes, prototypes and flows',
      'Working sessions, async work, or both',
      'Design-system guidance and ongoing expert advice',
      'Time tracked in 15-minute increments, shared with you',
      'You own the deliverables created for you',
    ],
    fit: 'You have a direction but need hands-on design help and expert advice to get it across the line.',
    cta: 'Book hours',
  },
  {
    id: 'build',
    no: '03',
    name: 'Design, Build & Launch',
    price: 'Custom quote',
    priceNote: 'Fixed price, paid in milestones',
    short: 'A complete website, designed, built and launched, then handed over to you.',
    summary:
      'A complete website, from research and design through development and launch. We help you set up hosting (for example on Cloudflare) in your own account, then hand everything over.',
    inherits: 'Design Consulting Hours',
    includes: [
      'Discovery, sitemap and complete visual design',
      'Responsive build, built to WCAG accessibility targets',
      'Deployment to hosting in your own account',
      'Source code, credentials and a handover guide',
      '30 days of defect fixes after launch',
    ],
    fit: 'You need a website designed and built from scratch, or rebuilt properly.',
    cta: 'Get a quote',
  },
];

// Comparison matrix: each tier builds on the one before it.
export const compare = [
  { f: 'Expert feedback on your design (written or video)', t: [true, true, true] },
  { f: 'Usability, hierarchy and accessibility review', t: [true, true, true] },
  { f: 'Prioritized list of what to fix first', t: [true, true, true] },
  { f: 'Hands-on design work: wireframes, prototypes, flows', t: [false, true, true] },
  { f: 'Working sessions and ongoing expert advice', t: [false, true, true] },
  { f: 'Design-system guidance', t: [false, true, true] },
  { f: 'Time tracked in 15-minute increments, shared with you', t: [false, true, true] },
  { f: 'You own the deliverables created for you', t: [false, true, true] },
  { f: 'Full site design: sitemap and visual design', t: [false, false, true] },
  { f: 'Responsive build to WCAG accessibility targets', t: [false, false, true] },
  { f: 'Hosting set up in your own account and site deployed', t: [false, false, true] },
  { f: 'Source code, credentials and handover guide', t: [false, false, true] },
  { f: '30 days of defect fixes after launch', t: [false, false, true] },
];

export const steps = [
  { t: 'Tell us about it', d: 'Fill in a short request. Share a link to your design or describe what you need.' },
  { t: 'We review and reply', d: 'We confirm what is a good fit, and recommend the right tier if your project needs more than a review.' },
  { t: 'We agree on scope', d: 'Clear terms up front. Hours are prepaid; builds get a written scope and milestone schedule.' },
  { t: 'We do the work', d: 'You get regular progress, honest feedback, and no surprises.' },
];

export const faqs = [
  {
    q: 'Is the free review really free?',
    a: 'Yes. It is one review per person, with no obligation. If your project is large, we may suggest a reduced scope or a paid engagement, and you are free to say no.',
  },
  {
    q: 'When does the 5-business-day clock start?',
    a: 'After we read your request and email you to accept it, not when you submit. That lets us confirm that a free review is the right fit before committing to a date.',
  },
  {
    q: 'Can you review AI-generated designs?',
    a: 'Absolutely. AI tools produce plausible screens quickly, but they often miss hierarchy, flows, accessibility and real user needs. That is where a human review helps most.',
  },
  {
    q: 'Do I own the work?',
    a: 'Yes. Deliverables created specifically for you transfer to you on payment, with a few standard exceptions (like third-party fonts and open-source components) covered in the terms.',
  },
  {
    q: 'Who owns the website and hosting for a full build?',
    a: 'You do. Your domain, hosting account and code repository are in your name. We can help you choose and set up hosting, such as Cloudflare, then we hand it all over.',
  },
  {
    q: 'How do payments work?',
    a: 'Consulting hours are paid online by card when you submit your request, through Stripe. Book 5 or more hours and the discount applies automatically: 10% off from 5 hours, 15% off from 10 hours, and 20% off from 20 hours. Full builds are a fixed price with a deposit and milestone payments, which we invoice directly.',
  },
];
