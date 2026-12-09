-- ==========================================================================
-- THE HELPER'S DATABASE (step 2.7) — three small tables.
-- You paste this once into the Console of your D1 database and press
-- Execute (TODO.md, "What's left for MAS", step 1). It is safe to run again:
-- every line says "if not exists".
--
-- Dates are UTC (Cloudflare's own clock), written like 2026-12-08 10:15:00.
-- India is 5 hours 30 minutes ahead.
-- Not published on the site (worker/ is in .assetsignore).
-- ==========================================================================

-- THE QUESTIONS people send through the Ask form. The monthly clean-up deletes
-- those older than 11 months, so none is kept longer than the 12 months the
-- visitor agreed to. "may_show" is the tick "my question may be shown on
-- the site without my name". "notified" and "replied" say whether the
-- email to salam@ and the automatic reply were sent (1) or not (0).
CREATE TABLE IF NOT EXISTS questions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  asked_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  topic      TEXT    NOT NULL,
  question   TEXT    NOT NULL,
  name       TEXT    NOT NULL DEFAULT '',
  email      TEXT    NOT NULL,
  who        TEXT    NOT NULL DEFAULT '',
  city       TEXT    NOT NULL DEFAULT '',
  may_show   INTEGER NOT NULL DEFAULT 0,
  agreed     INTEGER NOT NULL DEFAULT 1,
  notified   INTEGER NOT NULL DEFAULT 0,
  replied    INTEGER NOT NULL DEFAULT 0
);

-- THE COUNTS: how many times each thing happened, per day and per page.
-- No person, no cookie, no address: only a name from a fixed list and the
-- page it happened on.
CREATE TABLE IF NOT EXISTS counts (
  day   TEXT    NOT NULL,
  name  TEXT    NOT NULL,
  page  TEXT    NOT NULL,
  n     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, name, page)
);

-- THE ONE-A-MINUTE LIMIT. One row per internet address, kept scrambled (a
-- one-way code, never the address itself) with the time of its last
-- question. Old rows are wiped by the next question and by the monthly
-- clean-up.
CREATE TABLE IF NOT EXISTS ask_limits (
  who  TEXT    PRIMARY KEY,
  at   INTEGER NOT NULL
);
