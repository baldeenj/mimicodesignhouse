-- Services intake: requests + terms-acceptance log.
-- status lifecycle: new -> accepted -> in_progress -> completed
--                   (or declined / withdrawn at any point)
-- Update with: npx wrangler d1 execute DB --env staging --command "UPDATE requests SET status='accepted' WHERE ref='MDH-XXXXXXXX'"

CREATE TABLE requests (
  id               TEXT PRIMARY KEY,
  ref              TEXT NOT NULL UNIQUE,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  tier             TEXT NOT NULL CHECK (tier IN ('free_review','hours','build','unsure')),
  status           TEXT NOT NULL DEFAULT 'new'
                   CHECK (status IN ('new','accepted','in_progress','completed','declined','withdrawn')),
  accepted_at      TEXT,              -- set when you acknowledge a free review (starts the 5-business-day clock)
  name             TEXT NOT NULL,
  email            TEXT NOT NULL,
  email_normalized TEXT NOT NULL,     -- lowercased, +tag and gmail dots removed; used for one-free-review-per-person
  company          TEXT NOT NULL DEFAULT '',
  links            TEXT NOT NULL DEFAULT '',
  description      TEXT NOT NULL,
  details          TEXT NOT NULL DEFAULT '{}',   -- JSON: tier-specific answers
  case_study_ok    INTEGER NOT NULL DEFAULT 0,
  ip               TEXT NOT NULL DEFAULT '',
  notes            TEXT NOT NULL DEFAULT ''      -- your private notes
);
CREATE INDEX idx_requests_email ON requests (email_normalized, tier);
CREATE INDEX idx_requests_ip    ON requests (ip, created_at);
CREATE INDEX idx_requests_status ON requests (status, created_at);

-- Evidence of acceptance: one row per document accepted per request.
CREATE TABLE acceptances (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id  TEXT NOT NULL REFERENCES requests (id),
  doc         TEXT NOT NULL,         -- e.g. free-review-terms
  version     TEXT NOT NULL,         -- from worker/terms-versions.json at the time
  accepted_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip          TEXT NOT NULL DEFAULT '',
  user_agent  TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_acceptances_request ON acceptances (request_id);
