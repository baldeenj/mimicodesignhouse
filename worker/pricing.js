/**
 * Consulting-hours pricing. Single source of truth: used by the Worker (to
 * charge) and by the site (to display), so the two can never disagree.
 *
 * Discount by number of hours booked (all prices CAD, before tax):
 *   under 5 hours   no discount
 *   5 to 9 hours    10% off
 *   10 to 19 hours  15% off
 *   20+ hours       20% off
 */
export const HOURLY_RATE = 150;
export const MIN_HOURS = 1;
export const MAX_HOURS = 500;
export const EXPIRY_DAYS = 90;

// Highest threshold first.
export const DISCOUNT_TIERS = [
  { min: 20, pct: 20 },
  { min: 10, pct: 15 },
  { min: 5, pct: 10 },
];

export function discountFor(hours) {
  const t = DISCOUNT_TIERS.find((d) => hours >= d.min);
  return t ? t.pct : 0;
}

/** All amounts in whole cents, so there is no rounding drift. */
export function priceFor(hours) {
  const pct = discountFor(hours);
  const unitCents = HOURLY_RATE * (100 - pct); // dollars * 100 cents * (1 - pct/100)
  return {
    hours,
    pct,
    unitCents,
    totalCents: unitCents * hours,
    fullCents: HOURLY_RATE * 100 * hours,
  };
}

/** The next discount level above `hours`, or null if already at the top. */
export function nextTier(hours) {
  const higher = DISCOUNT_TIERS.filter((d) => d.min > hours);
  return higher.length ? higher[higher.length - 1] : null;
}
