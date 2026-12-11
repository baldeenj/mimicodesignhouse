-- Payments for consulting-hour requests (Stripe Checkout).
-- payment_status: none (free review / build) -> pending (Checkout started) -> paid
-- Hours expire 90 days after payment (expires_at).

ALTER TABLE requests ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE requests ADD COLUMN hours INTEGER;
ALTER TABLE requests ADD COLUMN discount_pct INTEGER;
ALTER TABLE requests ADD COLUMN amount_cents INTEGER;
ALTER TABLE requests ADD COLUMN stripe_session_id TEXT;
ALTER TABLE requests ADD COLUMN paid_at TEXT;
ALTER TABLE requests ADD COLUMN expires_at TEXT;

CREATE TABLE payments (
  stripe_session_id TEXT PRIMARY KEY,   -- idempotency: a replayed webhook inserts nothing
  request_id        TEXT NOT NULL REFERENCES requests (id),
  payment_intent    TEXT NOT NULL DEFAULT '',
  amount_cents      INTEGER NOT NULL,
  currency          TEXT NOT NULL,
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_payments_request ON payments (request_id);
