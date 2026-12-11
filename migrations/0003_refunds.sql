-- Refund tracking: total refunded so far (cents). payment_status becomes 'refunded' or 'partially_refunded'.
ALTER TABLE requests ADD COLUMN refunded_cents INTEGER NOT NULL DEFAULT 0;
