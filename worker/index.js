/* ==========================================================================
   THE HELPER — worker/index.js (step 2.7)
   A small Cloudflare Worker. It answers only addresses that start with /api/
   (wrangler.jsonc, "run_worker_first"). Every page on purevesting.com is a
   plain file and never wakes this code, so if this code is broken or not
   set up yet, every page still loads.

   WHAT IT DOES, IN NINE PARTS
     1. POST /api/ask     The Ask form. Checks the visitor is human
                          (Cloudflare Turnstile) and that they wait a minute
                          between questions, saves the question in the
                          database, then sends two emails through Resend:
                          the question to salam@purevesting.com, and an
                          automatic reply to the person.
     2. POST /api/count   Adds one to a counter. Only a name from a fixed
                          list and the page's address. No person, no cookie.
     3. GET  /api/export  The questions (or the counts) as CSV, for your own
                          sheet. Needs the secret key.
     4. The monthly clean-up (a Cron Trigger): deletes questions older than
                          11 months, so none is ever kept longer than the
                          12 months the privacy page says.
     5. Notifications (9 Dec 2026): /api/push/key, /api/push/subscribe and
                          /api/push/unsubscribe, and the sender that wakes
                          every minute and sends the messages you wrote in
                          notifications.txt. The encryption is in push.js,
                          the message-list reader in schedule.js.
     6. The halal map (step 3.2): /api/place/…, in its own file, places.js:
                          suggestions, reports, and one email a month.
     7. The login (step 5.3): POST /api/account/delete, in its own file,
                          account.js. "Not found" while the login is closed.
     8. The membership (step 5.4): /api/members, MAS's page to switch a
                          person on after they paid, and the emails to
                          members, in its own file, members.js. "Not found"
                          while the membership is closed.
     9. Everything else under /api/ answers "not found".

   THE THREE SECRETS (set in the Cloudflare dashboard, never in this file):
     RESEND_API_KEY     lets this code send email through Resend
     TURNSTILE_SECRET   lets this code ask Cloudflare "was that a human?"
     EXPORT_KEY         the password for /api/export and /api/members (at
                        least 16 letters)
   TWO MORE SECRETS FOR NOTIFICATIONS (9 Dec 2026): VAPID_PUBLIC_KEY and
   VAPID_PRIVATE_KEY, made by  node scripts/make-push-keys.js
   ONE MORE FOR THE MAP (step 3.2): MAP_KEY, the password of the map's
   3-month check and, later, the autopilot.
   ONE MORE FOR THE LOGIN (step 5.3): SUPABASE_SECRET_KEY, the key that can
   delete an account. It opens everybody's saved things: only in Cloudflare.
   THE DATABASE: DB, a Cloudflare D1 database (worker/schema.sql makes the
   tables). THE AUTOMATIC REPLY: worker/auto-reply.txt — change the words there.

   If anything fails, the visitor gets a plain message with your email
   address. Nothing here ever shows a visitor a code or a stack trace.
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

// The reply's words. They live in their own file so you can change them
// without touching code. (wrangler reads a .txt file as plain text.)
import autoReplyFile from "./auto-reply.txt";

// The notifications (9 Dec 2026): the sending maths, the message list, and
// the list's text. Each is its own small file, with its own explanation.
import { checkSubscription, makeSender } from "./push.js";
import { sendDueNotifications, pushIsReady, ourKeys } from "./sender.js";
import notificationsFile from "./notifications.txt";

// The halal map (step 3.2): suggestions, reports, and the monthly email.
// The second watchman (step 1.6): is the autopilot on GitHub still running?
import { checkAutopilot, checkSender, sendMissedQuestions } from "./watch.js";
// The login (step 5.3): deleting an account, and keeping its database awake.
import { handleDelete, checkAccounts } from "./account.js";
// The membership (step 5.4): switching a person on, and the emails to members.
import { handleMembers, tellMembers } from "./members.js";
import { handleSuggest, handleReport, handleHidden, handleWork, sendMonthlySummary, cleanUpPlaces } from "./places.js";


/* ==========================================================================
   THE SETTINGS — the things you may want to change.
   ========================================================================== */

// Where questions arrive, and who the emails come from. The "from" addresses
// must be on purevesting.com, which Resend has verified (TODO.md, step 3).
const OUR_EMAIL = "salam@purevesting.com";
const NOTE_FROM = "Purevesting website <ask@purevesting.com>";   // the email to you
const REPLY_FROM = "Moin from Purevesting <salam@purevesting.com>"; // the automatic reply

// The subject of the automatic reply, used only if auto-reply.txt has no
// "Subject:" first line.
const DEFAULT_REPLY_SUBJECT = "Your question has reached me";

// How long a question is kept before the monthly clean-up deletes it. The
// privacy page says "up to 12 months", and the clean-up runs only once a
// month, so it deletes anything older than 11 months: a question is then
// never kept longer than 12. (Change this to 12 only if you accept that a
// question can then stay for up to 13 months, and say so on /privacy/.)
const KEEP_MONTHS = 11;

// The longest things a visitor may send.
const MAX_QUESTION = 3000;
const MAX_NAME = 60;
const MAX_CITY = 100;
const MAX_EMAIL = 200;

// Seconds a person must wait between two questions.
const WAIT_SECONDS = 60;

// The eight topics, exactly as the chips on /ask/ write them.
const TOPICS = [
  "Loan or debt", "Halal bank", "Where to invest", "PF or NPS",
  "Insurance", "Zakat", "Work from home", "Other",
];

// "I am…" (optional). The word stored is the lower-case one.
const WHO_IS_ASKING = ["salaried", "business", "student", "homemaker", "other"];

// The only things /api/count will count (a fixed list; anything else is refused).
const COUNT_NAMES = [
  "tool_result", "share_tap", "join_tap", "search_miss", "want_this", "ask_sent",
  // The install and notification cards (9 Dec 2026). Sent by assets/app-prompts.js
  // and, for notify_open, by sw.js when a notification is tapped.
  "install_shown", "install_yes", "notify_shown", "notify_on", "notify_off", "notify_open",
  // The Riba Check (22 Dec 2026). Sent by assets/site.js, part 12. Their
  // "page" is the spot that sent the visitor, like "/from/home-card".
  "rck_visit", "rck_tap", "rck_pop",
  "rck_slide",       // the old slide-in (until 25 Dec 2026): kept for phones with an older copy of the site
];

// The plain messages a visitor may see. Each carries your email address.
const SAY = {
  failed: "Sorry, your question did not go through. Please email me at " + OUR_EMAIL + " and I will answer you there.",
  notReady: "Sorry, the question form is not working right now. Please email me at " + OUR_EMAIL + " and I will answer you there.",
  human: "The human check did not pass. Please try again, or email me at " + OUR_EMAIL + ".",
  tooSoon: "One question a minute, please. Wait a little and send again, or email me at " + OUR_EMAIL + ".",
  noQuestion: "Please write your question. Or email me at " + OUR_EMAIL + ".",
  tooLong: "Your question is longer than 3,000 letters. Please make it shorter, or email me at " + OUR_EMAIL + ".",
  noEmail: "Please give an email address that works, so I can reply. Or email me at " + OUR_EMAIL + ".",
  noTopic: "Please pick a topic. Or email me at " + OUR_EMAIL + ".",
};


// ---- Notifications (9 Dec 2026) -------------------------------------------

// Cloudflare wakes the helper every minute for the sender (wrangler.jsonc,
// "crons"). This is the text of that timer, so the helper can tell it from
// the monthly clean-up's timer. Change it in both places or in neither.
const SEND_CRON = "* * * * *";

// The timer of the second watchman (worker/watch.js), once a day. The same
// text is in wrangler.jsonc: change it in both places or in neither.
const WATCH_CRON = "47 5 * * *";

// The timer of the emails to members (worker/members.js), once an hour from
// 9 in the morning to 5 in the afternoon in India. Also in wrangler.jsonc.
const MEMBERS_CRON = "23 3-11 * * *";

// The note a person gets the moment they turn notifications on. It proves
// to them (and to you) that it works. It is sent once per phone.
const WELCOME = {
  title: "You're in",
  body: "Short notes. One a day at most.",
  url: "/app/#notifications",
};


/* ==========================================================================
   SMALL HELPERS
   Shows on: nothing a visitor sees. Every part below uses them.
   ========================================================================== */

// A JSON answer. "no-store" tells browsers and Cloudflare never to keep it.
function answerJson(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// A "no" answer for the Ask form: the plain message, and why.
function refuse(message, status) {
  return answerJson({ ok: false, message: message }, status || 400);
}

// Text from a visitor, made safe to store and to put in an email: line
// breaks and tabs stay in a question; every other control character goes.
function cleanText(value, longest, keepLineBreaks) {
  if (typeof value !== "string") return "";
  let text = value.replace(/\r\n?/g, "\n");
  text = keepLineBreaks
    ? text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    : text.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ");
  return text.trim().slice(0, longest);
}

// A browser sends an "Origin" header with a form post. If it names another
// website, the post is from somewhere else and is refused. (A tool with no
// Origin header, like curl, passes this check: Turnstile and the one-a-minute
// limit are what stop robots.)
function fromAnotherWebsite(request) {
  const origin = request.headers.get("Origin");
  if (origin) {
    try { return new URL(origin).host !== new URL(request.url).host; } catch (problem) { return true; }
  }
  return request.headers.get("Sec-Fetch-Site") === "cross-site";
}

// The visitor's internet address, as Cloudflare reports it.
function visitorAddress(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

// Reads the body of a post as JSON. Gives null if it is not a small JSON object.
async function readJson(request, longest) {
  try {
    const text = await request.text();
    if (text.length > longest) return null;
    const data = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch (problem) {
    return null;
  }
}

// "01ab…": a number's bytes written as letters and digits.
function toHex(bytes) {
  return Array.from(new Uint8Array(bytes)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}


/* ==========================================================================
   PART 1 — POST /api/ask
   Shows on: /ask/, when the visitor presses "Send question".
   ========================================================================== */

// Checks what the visitor sent. Gives { question, name, … } when it is fine,
// or { message } with the plain words to show when it is not.
function checkTheQuestion(body) {
  const question = cleanText(body.question, MAX_QUESTION + 1, true);
  if (!question) return { message: SAY.noQuestion };
  if (question.length > MAX_QUESTION) return { message: SAY.tooLong };

  const email = cleanText(body.email, MAX_EMAIL + 1, false);
  if (email.length > MAX_EMAIL || !/^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/.test(email)) {
    return { message: SAY.noEmail };
  }

  const topic = TOPICS.find(function (t) { return t === cleanText(body.topic, 40, false); });
  if (!topic) return { message: SAY.noTopic };

  const who = cleanText(body.who, 20, false).toLowerCase();
  return {
    question: question,
    email: email,
    topic: topic,
    name: cleanText(body.name, MAX_NAME, false),
    who: WHO_IS_ASKING.indexOf(who) >= 0 ? who : "",
    city: cleanText(body.city, MAX_CITY, false),
  };
}

// Asks Cloudflare Turnstile whether this was a human. true or false.
async function isHuman(token, address, env) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  if (address !== "unknown") form.append("remoteip", address);
  try {
    const answer = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: form, signal: AbortSignal.timeout(8000),
    });
    const data = await answer.json();
    return data.success === true;
  } catch (problem) {
    console.error("Turnstile could not be reached");
    return false;
  }
}

// A one-way code for an internet address, so the one-a-minute limit never
// keeps the address itself. (The code cannot be turned back into the address
// without the secret.)
async function scramble(address, secret) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(address)));
}

// Takes this address's turn: true if its last question was more than a minute
// ago (or never), false if it must wait. One database statement, so two
// questions arriving together cannot both get a turn.
async function takeATurn(who, env) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("DELETE FROM ask_limits WHERE at < ?1").bind(now - 3600).run();
  const result = await env.DB.prepare(
    "INSERT INTO ask_limits (who, at) VALUES (?1, ?2) " +
    "ON CONFLICT(who) DO UPDATE SET at = ?2 WHERE at <= ?3"
  ).bind(who, now, now - WAIT_SECONDS).run();
  return result.meta.changes === 1;
}

// Gives the turn back (the question did not go through, so a second try
// right away should be allowed).
async function giveTheTurnBack(who, env) {
  try { await env.DB.prepare("DELETE FROM ask_limits WHERE who = ?1").bind(who).run(); } catch (problem) { /* nothing more to do */ }
}

// Saves the question. Gives its number, or null if the database failed.
async function saveTheQuestion(q, env) {
  try {
    const result = await env.DB.prepare(
      "INSERT INTO questions (topic, question, name, email, who, city) " +
      "VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
    ).bind(q.topic, q.question, q.name, q.email, q.who, q.city).run();
    return result.meta.last_row_id;
  } catch (problem) {
    console.error("The question could not be saved");
    return null;
  }
}

// Sends one plain-text email through Resend. true if Resend took it.
async function sendEmail(message, env) {
  try {
    const answer = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10000),
    });
    if (!answer.ok) console.error("Resend said " + answer.status);
    return answer.ok;
  } catch (problem) {
    console.error("Resend could not be reached");
    return false;
  }
}

// The email to salam@: the topic first in the subject, and "reply" goes to
// the person who asked.
function theEmailToYou(q, id) {
  const lines = [
    "A new question came in through purevesting.com/ask/.",
    "",
    "Topic: " + q.topic,
    "From: " + (q.name ? q.name + " " : "") + "<" + q.email + ">",
    "I am: " + (q.who || "(not said)"),
    "City: " + (q.city || "(not said)"),
    "Saved in the database: " + (id ? "yes, number " + id : "NO (the database failed; this email is the only copy)"),
    "",
    "Question:",
    q.question,
    "",
    "Press Reply to answer. The answer goes to the person's own email address.",
  ];
  return {
    from: NOTE_FROM,
    to: [OUR_EMAIL],
    reply_to: q.email,
    subject: "[" + q.topic + "] New question from " + (q.name || "a reader"),
    text: lines.join("\n"),
  };
}

// The automatic reply: its words come from worker/auto-reply.txt. A first
// line starting "Subject:" is the subject; "[name]" becomes the person's
// name, and when no name was given the space before it goes too.
function theAutomaticReply(q) {
  let text = String(autoReplyFile).replace(/\r\n?/g, "\n").trim();
  let subject = DEFAULT_REPLY_SUBJECT;
  const firstLine = text.match(/^Subject:[ \t]*([^\n]*)\n?/i);
  if (firstLine) {
    subject = firstLine[1].trim() || DEFAULT_REPLY_SUBJECT;
    text = text.slice(firstLine[0].length).trim();
  }
  text = q.name ? text.replace(/\[name\]/gi, q.name) : text.replace(/[ \t]*\[name\]/gi, "");
  return { from: REPLY_FROM, to: [q.email], reply_to: OUR_EMAIL, subject: subject, text: text };
}

// Everything that happens when someone sends a question.
async function handleAsk(request, env) {
  if (request.method !== "POST") return refuse(SAY.failed, 405);
  if (fromAnotherWebsite(request)) return refuse(SAY.failed, 403);

  // Is the helper set up? (A missing secret or database says so, plainly.)
  if (!env.DB || !env.TURNSTILE_SECRET || !env.RESEND_API_KEY) {
    console.error("The helper is not set up: a secret or the database is missing");
    return refuse(SAY.notReady, 503);
  }

  const body = await readJson(request, 20000);
  if (!body) return refuse(SAY.failed, 400);
  const q = checkTheQuestion(body);
  if (q.message) return refuse(q.message, 400);

  // Human? Then is it this address's turn?
  const address = visitorAddress(request);
  if (!(await isHuman(body.token, address, env))) return refuse(SAY.human, 400);
  let who;
  try {
    who = await scramble(address, env.TURNSTILE_SECRET);
    if (!(await takeATurn(who, env))) return refuse(SAY.tooSoon, 429);
  } catch (problem) {
    console.error("The one-a-minute limit could not be checked");
    return refuse(SAY.failed, 500);
  }

  // Save first, then email. A failed save does not stop the emails: the
  // email to you is then the only copy, and it says so.
  const id = await saveTheQuestion(q, env);
  const [notified, replied] = await Promise.all([
    sendEmail(theEmailToYou(q, id), env),
    sendEmail(theAutomaticReply(q), env),
  ]);

  // Note in the row which emails went, so the export shows any that did not.
  if (id) {
    try {
      await env.DB.prepare("UPDATE questions SET notified = ?2, replied = ?3 WHERE id = ?1")
        .bind(id, notified ? 1 : 0, replied ? 1 : 0).run();
    } catch (problem) { console.error("The email flags could not be saved"); }
  }

  // The visitor sees "Sent" only if the question reached you by email. If
  // not, they are asked to email you themselves, and may try again at once.
  if (!notified) {
    await giveTheTurnBack(who, env);
    return refuse(SAY.failed, 502);
  }
  await addToCount("ask_sent", "/ask/", env);
  return answerJson({ ok: true });
}


/* ==========================================================================
   PART 2 — POST /api/count
   Shows on: nothing a visitor sees. assets/site.js sends it when a tool shows
   a result, when Share or Join is tapped, when the one box finds nothing, and
   when "Tell me when it exists" is tapped. The Ask form adds "ask_sent" itself.
   Only a name from COUNT_NAMES and the page's address are kept: no person,
   no cookie, no internet address.
   ========================================================================== */

// Adds one to today's count for this name on this page. Never throws.
async function addToCount(name, page, env) {
  try {
    await env.DB.prepare(
      "INSERT INTO counts (day, name, page, n) VALUES (date('now'), ?1, ?2, 1) " +
      "ON CONFLICT(day, name, page) DO UPDATE SET n = n + 1"
    ).bind(name, page).run();
    return true;
  } catch (problem) {
    console.error("A count could not be saved");
    return false;
  }
}

async function handleCount(request, env) {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (fromAnotherWebsite(request) || !env.DB) return new Response(null, { status: 403 });
  const body = await readJson(request, 1000);
  if (!body) return new Response(null, { status: 400 });

  // Only a name on the list, and only an address that looks like one of our
  // own pages ("/zakat-calculator/"): letters, digits, "-", "_" and "/".
  const name = typeof body.name === "string" ? body.name : "";
  const page = typeof body.page === "string" ? body.page : "";
  if (COUNT_NAMES.indexOf(name) < 0) return new Response(null, { status: 400 });
  if (!/^\/[A-Za-z0-9\/_-]{0,120}$/.test(page)) return new Response(null, { status: 400 });

  await addToCount(name, page, env);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}


/* ==========================================================================
   PART 3 — GET /api/export?key=…
   Shows on: nothing public. You open it yourself.
     /api/export?key=YOUR-KEY                 the questions
     /api/export?key=YOUR-KEY&table=counts    the counts
     /api/export?key=YOUR-KEY&table=push      the notifications: one line per
                                              message sent, with how many
                                              phones got it, and how many are
                                              on the list now
   It answers with CSV, which Excel and Google Sheets understand. Without the
   right key it answers "not found", as if the address did not exist.
   ========================================================================== */

// A cell of a CSV file. Every cell is quoted. A cell that starts with = + - @
// (or a tab or line break) would be run as a formula by a spreadsheet, so a
// ' goes in front of it.
function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

// A whole CSV file: a line of column names, then one line per row. The mark at
// the start (a "BOM") makes Excel read the letters right.
function toCsv(columns, rows) {
  const lines = [columns.map(csvCell).join(",")];
  rows.forEach(function (row) {
    lines.push(columns.map(function (column) { return csvCell(row[column]); }).join(","));
  });
  return "﻿" + lines.join("\r\n") + "\r\n";
}

// Is the key right? It compares codes of both, byte by byte without stopping
// early, so the time it takes tells nothing. A missing or short secret never matches.
async function keyIsRight(given, secret) {
  if (typeof secret !== "string" || secret.length < 16 || typeof given !== "string") return false;
  const encoder = new TextEncoder();
  const a = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(given)));
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(secret)));
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

async function handleExport(request, env) {
  const notFound = new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "GET") return notFound;
  const url = new URL(request.url);
  if (!(await keyIsRight(url.searchParams.get("key"), env.EXPORT_KEY)) || !env.DB) return notFound;

  let columns, rows, file;
  if (url.searchParams.get("table") === "push") {
    // The notification send log: one line per message, and the first line
    // says how many phones are on the list right now. No address of any phone.
    columns = ["message_id", "started_at_utc", "sent", "gone", "failed", "done"];
    rows = (await env.DB.prepare(
      "SELECT message_id, started_at AS started_at_utc, sent, gone, failed, CASE done WHEN 1 THEN 'yes' ELSE 'no' END AS done " +
      "FROM push_sends ORDER BY started_at DESC").all()).results;
    const phones = (await env.DB.prepare("SELECT COUNT(*) AS n FROM push_subscriptions").all()).results[0].n;
    rows.unshift({ message_id: "(phones on the list now)", started_at_utc: "", sent: phones, gone: "", failed: "", done: "" });
    file = "purevesting-notifications.csv";
  } else if (url.searchParams.get("table") === "counts") {
    columns = ["day", "name", "page", "n"];
    rows = (await env.DB.prepare("SELECT day, name, page, n FROM counts ORDER BY day DESC, name, page").all()).results;
    file = "purevesting-counts.csv";
  } else {
    columns = ["id", "asked_at_utc", "topic", "question", "name", "email", "who", "city", "notified", "replied"];
    rows = (await env.DB.prepare(
      "SELECT id, asked_at AS asked_at_utc, topic, question, name, email, who, city, " +
      "CASE notified WHEN 1 THEN 'yes' ELSE 'NO' END AS notified, " +
      "CASE replied WHEN 1 THEN 'yes' ELSE 'NO' END AS replied " +
      "FROM questions ORDER BY id DESC").all()).results;
    file = "purevesting-questions.csv";
  }
  return new Response(toCsv(columns, rows), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="' + file + '"',
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}


/* ==========================================================================
   PART 4 — THE MONTHLY CLEAN-UP
   Shows on: nothing a visitor sees. Cloudflare runs it at 03:17 UTC on the
   1st of every month (wrangler.jsonc, "triggers"). It deletes questions
   older than KEEP_MONTHS (11) months, and the one-a-minute list. Because it
   runs once a month, a question can stay up to a month longer than that, so
   none is ever kept longer than the 12 months the privacy page says.
   ========================================================================== */

async function cleanUp(env) {
  // The database is not switched on yet (TODO.md, item 46): nothing to clean.
  if (!env.DB) {
    console.log("Monthly clean-up: the database is not switched on yet, so there is nothing to clean.");
    return;
  }
  const result = await env.DB.batch([
    env.DB.prepare("DELETE FROM questions WHERE asked_at < datetime('now', '-" + KEEP_MONTHS + " months')"),
    env.DB.prepare("DELETE FROM ask_limits"),
  ]);
  console.log("Monthly clean-up: " + result[0].meta.changes + " old question(s) deleted.");

  // The notification send log (9 Dec 2026): keep about a year. In its own
  // step, so a database made before that date (without the table) can never
  // stop the question clean-up above.
  try {
    await env.DB.prepare("DELETE FROM push_sends WHERE started_at < datetime('now', '-400 days')").run();
  } catch (problem) {
    console.log("Monthly clean-up: the notification log is not there yet, nothing to clean.");
  }
}


/* ==========================================================================
   PART 5 — NOTIFICATIONS (9 Dec 2026)
   Shows on: the install and notification cards (assets/app-prompts.js) and
   the "Notifications" box on /app/. A visitor chooses to turn them on; you
   write the messages in worker/notifications.txt.

     GET  /api/push/key          the public half of the lock, so a phone can
                                 sign up. It answers 503 until the setup is
                                 finished, and the site then shows no
                                 notification card at all.
     POST /api/push/subscribe    a phone turns notifications on. We keep its
                                 private address and the two numbers that
                                 lock messages (worker/schema.sql). Nothing
                                 else: no name, no email. It gets one
                                 welcome note at once.
     POST /api/push/unsubscribe  a phone turns them off: its row is deleted.
     The sender                  every minute, a Cloudflare timer wakes this
                                 code. If a message in notifications.txt is
                                 due, it is sent to the next 35 phones; the
                                 next minute, the next 35; and so on until
                                 everyone has it.

   TWO SECRETS in the Cloudflare dashboard (TODO.md, item 48):
     VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY   made once by
                                           node scripts/make-push-keys.js
   ========================================================================== */

async function handlePushKey(request, env) {
  if (request.method !== "GET") return answerJson({ ok: false }, 405);
  if (!pushIsReady(env)) return answerJson({ ok: false }, 503);
  return answerJson({ ok: true, key: env.VAPID_PUBLIC_KEY });
}

async function handlePushSubscribe(request, env) {
  if (request.method !== "POST") return answerJson({ ok: false }, 405);
  if (fromAnotherWebsite(request)) return answerJson({ ok: false }, 403);
  if (!pushIsReady(env)) return answerJson({ ok: false }, 503);

  const body = await readJson(request, 4000);
  const phone = body ? checkSubscription(body) : null;
  if (!phone) return answerJson({ ok: false }, 400);

  // A new phone gets a row. A phone we already know only has its numbers
  // refreshed, and gets no second welcome.
  const added = await env.DB.prepare(
    "INSERT INTO push_subscriptions (endpoint, p256dh, auth) VALUES (?1, ?2, ?3) ON CONFLICT(endpoint) DO NOTHING"
  ).bind(phone.endpoint, phone.p256dh, phone.auth).run();
  if (added.meta.changes === 0) {
    await env.DB.prepare("UPDATE push_subscriptions SET p256dh = ?2, auth = ?3 WHERE endpoint = ?1")
      .bind(phone.endpoint, phone.p256dh, phone.auth).run();
    return answerJson({ ok: true, welcome: false });
  }

  // The browser changed this phone's address by itself (sw.js sends "quiet"):
  // same person, so no second welcome. It is kept without being tried.
  if (body.quiet === true) return answerJson({ ok: true, welcome: false });

  // The welcome note. If it does not go through, the phone cannot be
  // reached (or our keys are wrong), so it is not kept and the visitor is
  // told it did not work, instead of waiting for notes that never come.
  const result = await makeSender(ourKeys(env), Date.now).send(phone, WELCOME);
  if (result !== "sent") {
    await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?1").bind(phone.endpoint).run();
    return answerJson({ ok: false }, 502);
  }
  return answerJson({ ok: true, welcome: true });
}

async function handlePushUnsubscribe(request, env) {
  if (request.method !== "POST") return answerJson({ ok: false }, 405);
  if (fromAnotherWebsite(request)) return answerJson({ ok: false }, 403);
  if (!env.DB) return answerJson({ ok: false }, 503);
  const body = await readJson(request, 4000);
  if (!body || typeof body.endpoint !== "string" || body.endpoint.length > 1000) return answerJson({ ok: false }, 400);
  await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?1").bind(body.endpoint).run();
  return answerJson({ ok: true });
}

/* ==========================================================================
   PART 6 — THE DOOR
   Shows on: nothing a visitor sees. Sends each /api/ address to its part.
   ========================================================================== */

// The small tools of this file that places.js borrows (step 3.2).
const TOOLS = {
  answerJson, refuse, cleanText, fromAnotherWebsite, visitorAddress, readJson,
  isHuman, scramble, takeATurn, giveTheTurnBack, sendEmail, keyIsRight,
};

// The map's monthly work. Each half in its own step, so a problem in one
// (or a database made before step 3.2) never stops the other.
async function mapMonthly(env) {
  try { await sendMonthlySummary(env, TOOLS); } catch (problem) { console.error("The map's monthly email stopped on a problem"); }
  try { await cleanUpPlaces(env); } catch (problem) { console.error("The map's clean-up stopped on a problem"); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");
    try {
      if (path === "/api/ask") return await handleAsk(request, env);
      if (path === "/api/count") return await handleCount(request, env);
      if (path === "/api/export") return await handleExport(request, env);
      if (path === "/api/push/key") return await handlePushKey(request, env);
      if (path === "/api/push/subscribe") return await handlePushSubscribe(request, env);
      if (path === "/api/push/unsubscribe") return await handlePushUnsubscribe(request, env);
      if (path === "/api/place/suggest") return await handleSuggest(request, env, TOOLS);
      if (path === "/api/place/report") return await handleReport(request, env, TOOLS);
      if (path === "/api/place/hidden") return await handleHidden(request, env, TOOLS);
      if (path === "/api/place/work") return await handleWork(request, env, TOOLS);
      if (path === "/api/account/delete") return await handleDelete(request, env, TOOLS);
      if (path === "/api/members") return await handleMembers(request, env, TOOLS);
    } catch (problem) {
      console.error("The helper stopped on a problem");
      if (path === "/api/ask") return refuse(SAY.failed, 500);
      if (path.indexOf("/api/place/") === 0) return refuse("Sorry, that did not go through. Please email me at " + OUR_EMAIL + ".", 500);
      if (path.indexOf("/api/push/") === 0 || path.indexOf("/api/account/") === 0) return answerJson({ ok: false }, 500);
      return new Response(null, { status: 500 });
    }
    return answerJson({ ok: false, message: "Not found" }, 404);
  },

  // Cloudflare calls this on the schedules in wrangler.jsonc: every minute
  // for the notification sender, once a day for the second watchman, nine
  // times a day for the emails to members, once a
  // month for the clean-up and the map's email.
  async scheduled(controller, env, ctx) {
    if (controller && controller.cron === SEND_CRON) {
      ctx.waitUntil(sendDueNotifications(env, Date.now(), notificationsFile).catch(function (problem) {
        console.error("The notification sender stopped on a problem");
      }));
    } else if (controller && controller.cron === WATCH_CRON) {
      ctx.waitUntil(checkAutopilot(env, TOOLS, Date.now()).catch(function (problem) {
        console.error("The watchman stopped on a problem");
      }));
      ctx.waitUntil(checkSender(env, TOOLS, Date.now(), notificationsFile).catch(function (problem) {
        console.error("The sender could not be looked at");
      }));
      ctx.waitUntil(sendMissedQuestions(env, TOOLS).catch(function (problem) {
        console.error("The missed questions could not be sent");
      }));
      ctx.waitUntil(checkAccounts(env, TOOLS).catch(function (problem) {
        console.error("The accounts' database could not be looked at");
      }));
    } else if (controller && controller.cron === MEMBERS_CRON) {
      ctx.waitUntil(tellMembers(env, TOOLS).catch(function (problem) {
        console.error("The emails to members stopped on a problem");
      }));
    } else {
      ctx.waitUntil(cleanUp(env));
      ctx.waitUntil(mapMonthly(env));
    }
  },
};
