-- Leanbill schema (Neon Postgres). Safe to run repeatedly.
--
-- PRIVACY BY DESIGN: `reports` holds only workload numbers and results, so a report
-- page is public-safe as it is. Emails live in `leads`, a separate table that no
-- public page or OG image ever reads. That is how "email and company are stripped
-- from the public version" is enforced: they are never in the report at all.

CREATE TABLE IF NOT EXISTS reports (
  id                    TEXT PRIMARY KEY,
  workload              JSONB        NOT NULL,
  result                JSONB        NOT NULL,
  engine_version        TEXT         NOT NULL,
  current_monthly       NUMERIC(16,2) NOT NULL,
  total_monthly_savings NUMERIC(16,2) NOT NULL,
  created_at            TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id          BIGSERIAL PRIMARY KEY,
  report_id   TEXT         NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  email       TEXT         NOT NULL,
  company     TEXT         NOT NULL DEFAULT '',
  role        TEXT         NOT NULL DEFAULT '',
  spend_band  TEXT         NOT NULL DEFAULT '',
  kind        TEXT         NOT NULL CHECK (kind IN ('report', 'price_alert', 'call')),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  -- Idempotency: submitting the same form twice never creates a duplicate row.
  CONSTRAINT leads_unique_submission UNIQUE (report_id, email, kind)
);

CREATE INDEX IF NOT EXISTS leads_email_idx ON leads (email);
CREATE INDEX IF NOT EXISTS reports_created_idx ON reports (created_at DESC);
