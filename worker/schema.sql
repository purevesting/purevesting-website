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

-- ==========================================================================
-- NOTIFICATIONS (9 Dec 2026) — two more small tables. If you made the
-- database before this date, paste THIS WHOLE FILE again into the Console
-- and press Execute: it is safe to run again, the old tables stay as they
-- are and only the two new ones are added.
-- ==========================================================================

-- THE PHONES THAT TURNED NOTIFICATIONS ON. One row per phone. The
-- "endpoint" is a long private web address that the phone maker's push
-- service gave that phone; "p256dh" and "auth" are the two numbers that lock
-- each message so only that phone can read it. There is no name, no email,
-- no city and no page in this table: nothing that says who the person is.
-- A row is deleted when the person turns notifications off, and when the
-- push service says the phone has gone (the next message finds out).
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  endpoint  TEXT    NOT NULL UNIQUE,
  p256dh    TEXT    NOT NULL,
  auth      TEXT    NOT NULL,
  added_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- THE SEND LOG: one row per message in worker/notifications.txt that has
-- started going out. "message_id" is the message's When: line. A message goes
-- out in rounds of up to 35 phones a minute (a free Cloudflare plan allows
-- 50 outside calls a time), and "last_id" remembers where the last round
-- stopped. "sent", "gone" and "failed" count the phones. "done" turns 1 when
-- the last phone has been tried. Read it at /api/export?key=…&table=push.
CREATE TABLE IF NOT EXISTS push_sends (
  message_id  TEXT    PRIMARY KEY,
  started_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  last_id     INTEGER NOT NULL DEFAULT 0,
  sent        INTEGER NOT NULL DEFAULT 0,
  gone        INTEGER NOT NULL DEFAULT 0,
  failed      INTEGER NOT NULL DEFAULT 0,
  done        INTEGER NOT NULL DEFAULT 0
);

-- ==========================================================================
-- THE HALAL MAP (step 3.2) — three more small tables, used by
-- worker/places.js. Paste THIS WHOLE FILE again into the Console and press
-- Execute: it is safe to run again, and only the new tables are added.
-- ==========================================================================

-- THE SUGGESTIONS from "Suggest a place". Nothing here is on the map. "done"
-- turns 1 when the autopilot has looked at it. No name or email of the person
-- who sent it is asked for or kept.
CREATE TABLE IF NOT EXISTS place_suggestions (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  sent_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  name     TEXT    NOT NULL,
  city     TEXT    NOT NULL,
  contact  TEXT    NOT NULL,
  reg_no   TEXT    NOT NULL DEFAULT '',
  done     INTEGER NOT NULL DEFAULT 0
);

-- THE REPORTS from "Report a problem". "place" is the last part of the place
-- page's address. "who" is a one-way code (never the internet address
-- itself), so that one person counts once for one place; it is wiped when the
-- report is closed. "open" turns 0 when the place has been checked again.
CREATE TABLE IF NOT EXISTS place_reports (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  sent_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  place    TEXT    NOT NULL,
  reason   TEXT    NOT NULL,
  who      TEXT    NOT NULL,
  open     INTEGER NOT NULL DEFAULT 1
);

-- The rule "one person, one open report for one place".
CREATE UNIQUE INDEX IF NOT EXISTS one_report_each ON place_reports (place, who) WHERE open = 1;

-- THE MAP'S NEWS: what changed, for the monthly email. "what" is added,
-- hidden, shown or badge.
CREATE TABLE IF NOT EXISTS place_news (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      TEXT    NOT NULL DEFAULT (datetime('now')),
  place   TEXT    NOT NULL,
  what    TEXT    NOT NULL,
  detail  TEXT    NOT NULL DEFAULT ''
);
