/* ==========================================================================
   THE MAP'S HELPER — worker/places.js (step 3.2)
   The part of the helper that looks after the halal map. worker/index.js
   opens the door (/api/place/…) and lends this file its small tools (the
   human check, the email sender and so on).

   WHAT IT DOES, IN FOUR PARTS
     1. POST /api/place/suggest  "Suggest a place". Saves the suggestion in
                                 the database. NOTHING goes on the map from
                                 here: it only waits to be checked.
     2. POST /api/place/report   "Report a problem". Saves the report. When
                                 2 different people have reported one place,
                                 the place is hidden and you get an email.
        GET  /api/place/hidden   The list of hidden places, so the map pages
                                 can leave them out at once.
     3. GET  /api/place/work     For the autopilot only (needs the secret
        POST /api/place/work     MAP_KEY): what is waiting to be checked, and
                                 a way to say "done".
     4. The monthly email, on the 1st, only when there is something to say:
                                 suggestions to check (with a prompt to paste),
                                 reports, places hidden, badges changed.

   ONE MORE SECRET: MAP_KEY, a long password (at least 16 letters). It opens
   only the map's tables, never the questions people asked.
   THE DATABASE: three tables, at the end of worker/schema.sql.
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */


/* ==========================================================================
   THE SETTINGS — the things you may want to change.
   ========================================================================== */

// How many different people must report a place before it is hidden.
export const REPORTS_TO_HIDE = 2;

// The four reasons on the "Report a problem" form. Left: the short word the
// form sends. Right: the words you see in your emails.
const REASONS = {
  closed: "It is closed",
  wrong: "The details are wrong",
  money: "Asked for money upfront, or promised a profit",
  other: "Something else",
};

// What the autopilot may tell us about a place. Left: the short word it
// sends. "hidden" and "shown" are also written by this file.
const NEWS = ["added", "hidden", "shown", "badge"];

// The longest things a visitor may send.
const MAX_NAME = 120;
const MAX_CITY = 60;
const MAX_CONTACT = 200;
const MAX_REG = 80;

// How long a finished suggestion or report is kept: the same as questions.
const KEEP_MONTHS = 11;

const OUR_EMAIL = "salam@purevesting.com";
const MAP_FROM = "Purevesting map <ask@purevesting.com>";

// The plain messages a visitor may see.
const SAY = {
  failed: "Sorry, that did not go through. Please email me at " + OUR_EMAIL + ".",
  notReady: "Sorry, this form is not working right now. Please email me at " + OUR_EMAIL + ".",
  human: "The human check did not pass. Please try again, or email me at " + OUR_EMAIL + ".",
  tooSoon: "One a minute, please. Wait a little and send again.",
  noName: "Please write the name of the place.",
  noCity: "Please write the city.",
  noContact: "Please write a phone number or a website, so the place can be checked.",
  noReason: "Please pick what is wrong.",
  noPlace: "This place is not on the map. Please email me at " + OUR_EMAIL + ".",
};


/* ==========================================================================
   SMALL HELPERS
   Shows on: nothing a visitor sees.
   ========================================================================== */

// A place's short name is the last part of its address:
// purevesting.com/map/place/example-society/  →  example-society
function isPlaceName(text) {
  return typeof text === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(text) && text.length <= 100;
}

// One home can have millions of the new, long internet addresses (the ones
// with ":"). Only the first half says which home it is, so we use that half.
// Otherwise one person could count as two.
export function homeAddress(address) {
  if (address.indexOf(":") < 0) return address;
  const halves = address.toLowerCase().split("::");
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  while (halves.length === 2 && left.length + right.length < 8) left.push("0");
  return left.concat(right).slice(0, 4).map(function (part) { return part.replace(/^0+(?=.)/, ""); }).join(":");
}

// Both forms start the same way: is it our own page, is the helper set up,
// is it a human, has this person waited a minute? Gives { body, address,
// turn }, or { no } with the answer to send back.
async function openTheForm(request, env, tools) {
  if (request.method !== "POST") return { no: tools.refuse(SAY.failed, 405) };
  if (tools.fromAnotherWebsite(request)) return { no: tools.refuse(SAY.failed, 403) };
  if (!env.DB || !env.TURNSTILE_SECRET || !env.RESEND_API_KEY || !env.ASSETS) {
    console.error("The map's helper is not set up: a secret, the database or ASSETS is missing");
    return { no: tools.refuse(SAY.notReady, 503) };
  }
  const body = await tools.readJson(request, 6000);
  if (!body) return { no: tools.refuse(SAY.failed, 400) };
  return { body: body, address: tools.visitorAddress(request) };
}

// The human check, then the one-a-minute limit. Gives null when all is well,
// or the "no" answer. It runs after the form's own checks, so a forgotten
// box does not cost the visitor their turn.
async function humanAndTurn(form, env, tools) {
  if (!(await tools.isHuman(form.body.token, form.address, env))) return tools.refuse(SAY.human, 400);
  form.turn = await tools.scramble("place|" + homeAddress(form.address), env.TURNSTILE_SECRET);
  if (!(await tools.takeATurn(form.turn, env))) return tools.refuse(SAY.tooSoon, 429);
  return null;
}


/* ==========================================================================
   PART 1 — "SUGGEST A PLACE"
   Shows on: the short form on /map/.
   ========================================================================== */

export async function handleSuggest(request, env, tools) {
  const form = await openTheForm(request, env, tools);
  if (form.no) return form.no;

  const name = tools.cleanText(form.body.name, MAX_NAME, false);
  const city = tools.cleanText(form.body.city, MAX_CITY, false);
  const contact = tools.cleanText(form.body.contact, MAX_CONTACT, false);
  const regNo = tools.cleanText(form.body.regNo, MAX_REG, false);
  if (!name) return tools.refuse(SAY.noName, 400);
  if (!city) return tools.refuse(SAY.noCity, 400);
  if (!contact) return tools.refuse(SAY.noContact, 400);

  const no = await humanAndTurn(form, env, tools);
  if (no) return no;

  try {
    await env.DB.prepare("INSERT INTO place_suggestions (name, city, contact, reg_no) VALUES (?1, ?2, ?3, ?4)")
      .bind(name, city, contact, regNo).run();
  } catch (problem) {
    console.error("The suggestion could not be saved");
    await tools.giveTheTurnBack(form.turn, env);
    return tools.refuse(SAY.failed, 500);
  }
  return tools.answerJson({ ok: true });
}


/* ==========================================================================
   PART 2 — "REPORT A PROBLEM", AND THE HIDDEN LIST
   Shows on: the report form on every place page. The hidden list is read by
   /map/, the city pages and the place pages.
   ========================================================================== */

// The email you get the moment a place is hidden by reports.
function theHiddenEmail(place, reasons) {
  return {
    from: MAP_FROM, to: [OUR_EMAIL], subject: "[Map] Hidden: " + place,
    text: [
      REPORTS_TO_HIDE + " people reported this place, so it is hidden from the map until it is checked again.",
      "", "https://purevesting.com/map/place/" + place + "/", "", "What they said:",
    ].concat(reasons.map(function (reason) { return "- " + (REASONS[reason] || reason); })).join("\n"),
  };
}

export async function handleReport(request, env, tools) {
  const form = await openTheForm(request, env, tools);
  if (form.no) return form.no;

  const place = form.body.place;
  const reason = form.body.reason;
  if (!isPlaceName(place)) return tools.refuse(SAY.noPlace, 400);
  if (typeof reason !== "string" || !Object.hasOwn(REASONS, reason)) return tools.refuse(SAY.noReason, 400);

  // Is there really such a page? ASSETS is Cloudflare's name for the site's files.
  const page = await env.ASSETS.fetch(new Request(new URL("/map/place/" + place + "/", request.url)));
  if (page.status !== 200) return tools.refuse(SAY.noPlace, 400);

  const no = await humanAndTurn(form, env, tools);
  if (no) return no;

  // "who" is a one-way code, different for every place. It only lets the
  // database see that two reports on ONE place came from two people. A second
  // report from the same person is quietly not counted ("OR IGNORE").
  let isNew;
  let reasons;
  try {
    const who = await tools.scramble("report|" + place + "|" + homeAddress(form.address), env.TURNSTILE_SECRET);
    const saved = await env.DB.prepare("INSERT OR IGNORE INTO place_reports (place, reason, who) VALUES (?1, ?2, ?3)")
      .bind(place, reason, who).run();
    isNew = saved.meta.changes === 1;
    reasons = (await env.DB.prepare("SELECT reason FROM place_reports WHERE place = ?1 AND open = 1 ORDER BY id")
      .bind(place).all()).results.map(function (row) { return row.reason; });
  } catch (problem) {
    console.error("The report could not be saved");
    await tools.giveTheTurnBack(form.turn, env);
    return tools.refuse(SAY.failed, 500);
  }

  // Exactly the report that reaches the limit hides the place, so you get
  // one email and not one for every report after it. The place is hidden even
  // if this part fails: the hidden list below counts the reports itself.
  if (isNew && reasons.length === REPORTS_TO_HIDE) {
    try { await addNews(place, "hidden", REPORTS_TO_HIDE + " reports", env); } catch (problem) { console.error("The news could not be saved"); }
    await tools.sendEmail(theHiddenEmail(place, reasons), env);
  }
  return tools.answerJson({ ok: true });
}

// The places that have enough open reports to be hidden.
async function hiddenPlaces(env) {
  const found = await env.DB.prepare(
    "SELECT place FROM place_reports WHERE open = 1 GROUP BY place HAVING COUNT(*) >= ?1 ORDER BY place"
  ).bind(REPORTS_TO_HIDE).all();
  return found.results.map(function (row) { return row.place; });
}

export async function handleHidden(request, env, tools) {
  if (request.method !== "GET") return tools.answerJson({ ok: false }, 405);
  if (!env.DB) return tools.answerJson({ ok: false }, 503);
  return tools.answerJson({ ok: true, places: await hiddenPlaces(env) });
}


/* ==========================================================================
   PART 3 — THE AUTOPILOT'S DOOR
   Shows on: nothing a visitor sees. The key travels in a header
   ("Authorization: Bearer …"), never in the address.

   GET  gives  { suggestions: [{ id, name, city, contact, reg_no }],
                 reports: [{ place, reason, n }], hidden: ["place-name"] }
   POST takes  { suggestionsDone: [1, 2],
                 placesChecked: ["place-name"],
                 news: [{ place, what, detail }] }
     suggestionsDone  these were looked at; do not give them out again.
     placesChecked    these were checked again and are fine: their reports are
                      closed, so the places show on the map again.
     news             what changed, for the monthly email. "what" is added,
                      hidden, shown or badge.
   ========================================================================== */

async function addNews(place, what, detail, env) {
  await env.DB.prepare("INSERT INTO place_news (place, what, detail) VALUES (?1, ?2, ?3)").bind(place, what, detail).run();
}

export async function handleWork(request, env, tools) {
  const given = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
  if (!env.DB || !(await tools.keyIsRight(given, env.MAP_KEY))) return tools.answerJson({ ok: false, message: "Not found" }, 404);

  if (request.method === "GET") {
    const suggestions = (await env.DB.prepare(
      "SELECT id, name, city, contact, reg_no FROM place_suggestions WHERE done = 0 ORDER BY id LIMIT 50").all()).results;
    const reports = (await env.DB.prepare(
      "SELECT place, reason, COUNT(*) AS n FROM place_reports WHERE open = 1 GROUP BY place, reason ORDER BY place, reason").all()).results;
    return tools.answerJson({ ok: true, suggestions: suggestions, reports: reports, hidden: await hiddenPlaces(env) });
  }
  if (request.method !== "POST") return tools.answerJson({ ok: false }, 405);

  // Check the whole list before changing anything: all of it, or none.
  const body = await tools.readJson(request, 100000);
  const done = body && body.suggestionsDone || [];
  const checked = body && body.placesChecked || [];
  const news = body && body.news || [];
  const good = body && [done, checked, news].every(Array.isArray) && done.every(Number.isInteger) && checked.every(isPlaceName) &&
    news.every(function (item) { return item && isPlaceName(item.place) && NEWS.indexOf(item.what) >= 0; });
  if (!good) return tools.answerJson({ ok: false, message: "The list is not in the right shape" }, 400);

  const hiddenBefore = await hiddenPlaces(env);
  const steps = [];
  done.forEach(function (id) {
    steps.push(env.DB.prepare("UPDATE place_suggestions SET done = 1 WHERE id = ?1").bind(id));
  });
  checked.forEach(function (place) {
    // The code of who reported is wiped as soon as the report is closed.
    steps.push(env.DB.prepare("UPDATE place_reports SET open = 0, who = '' WHERE place = ?1 AND open = 1").bind(place));
    if (hiddenBefore.indexOf(place) >= 0) {
      steps.push(env.DB.prepare("INSERT INTO place_news (place, what, detail) VALUES (?1, 'shown', 'checked again')").bind(place));
    }
  });
  news.forEach(function (item) {
    steps.push(env.DB.prepare("INSERT INTO place_news (place, what, detail) VALUES (?1, ?2, ?3)")
      .bind(item.place, item.what, tools.cleanText(item.detail, 200, false)));
  });
  if (steps.length) await env.DB.batch(steps);
  return tools.answerJson({ ok: true });
}


/* ==========================================================================
   PART 4 — THE MONTHLY EMAIL AND THE CLEAN-UP
   Shows on: nothing a visitor sees. Cloudflare runs it on the 1st of every
   month, with the questions' clean-up (wrangler.jsonc, "triggers"). The
   email is about the month that just ended.
   ========================================================================== */

const LAST_MONTH = ">= datetime('now', 'start of month', '-1 month') AND ";
const THIS_MONTH = "< datetime('now', 'start of month')";

// One part of the email: a heading with a count, then a line for each thing.
function emailPart(heading, lines) {
  return [heading + ": " + lines.length].concat(lines.map(function (line) { return "- " + line; }), "");
}

// One suggestion, on one line.
function suggestionLine(s) {
  return s.name + ", " + s.city + ", contact: " + s.contact + (s.reg_no ? ", registration: " + s.reg_no : "");
}

// The text to paste into a new chat, when there is something to do.
function promptFor(suggestions, hiddenNow) {
  if (!suggestions.length && !hiddenNow.length) return [];
  const lines = ["WHAT TO DO: open a new Claude Code chat for purevesting-website, paste the lines between the two marks and send them.", "", "-----"];
  if (suggestions.length) {
    lines.push("People suggested these places for the halal map. Research each one (README.md, \"The halal map\"), put the good " +
      "ones on a branch, tell me in one line why the others are left out, and wait for my \"go live\":");
    suggestions.forEach(function (s) { lines.push("- " + suggestionLine(s)); });
  }
  if (hiddenNow.length) {
    lines.push("These places are hidden from the map because people reported them. Look into each one (README.md, \"A place that " +
      "is hidden\"): " + hiddenNow.join(", "));
  }
  return lines.concat("-----", "");
}

export async function sendMonthlySummary(env, tools) {
  if (!env.DB || !env.RESEND_API_KEY) return;
  const during = function (column) { return column + " " + LAST_MONTH + column + " " + THIS_MONTH; };
  // Every suggestion that nobody has looked at yet, with all its details:
  // they are only in this email, never on GitHub (step 1.6).
  const suggestions = (await env.DB.prepare(
    "SELECT id, name, city, contact, reg_no FROM place_suggestions WHERE done = 0 ORDER BY id LIMIT 40").all()).results;
  const reports = (await env.DB.prepare(
    "SELECT place, reason FROM place_reports WHERE " + during("sent_at") + " ORDER BY place, id").all()).results;
  const news = (await env.DB.prepare(
    "SELECT place, what, detail FROM place_news WHERE " + during("at") + " ORDER BY id").all()).results;
  const hiddenNow = await hiddenPlaces(env);

  const newsLines = function (what) {
    return news.filter(function (item) { return item.what === what; })
      .map(function (item) { return item.place + (item.detail ? " (" + item.detail + ")" : ""); });
  };
  if (!suggestions.length && !reports.length && !news.length && !hiddenNow.length) return;   // nothing to say: no email

  const lines = [].concat(
    promptFor(suggestions, hiddenNow),
    emailPart("New suggestions", suggestions.map(suggestionLine)),
    emailPart("Reports", reports.map(function (r) { return r.place + ": " + (REASONS[r.reason] || r.reason); })),
    emailPart("Places hidden", newsLines("hidden")),
    emailPart("Places shown again", newsLines("shown")),
    emailPart("Places that changed badge", newsLines("badge")),
    emailPart("Places added", newsLines("added")),
    emailPart("Hidden by reports right now", hiddenNow));
  const sent = await tools.sendEmail({ from: MAP_FROM, to: [OUR_EMAIL], subject: "[Map] Last month on the halal map", text: lines.join("\n").trim() }, env);
  // Sent to MAS: they don't come in next month's email again.
  if (sent && suggestions.length) {
    await env.DB.batch(suggestions.map(function (s) {
      return env.DB.prepare("UPDATE place_suggestions SET done = 1 WHERE id = ?1").bind(s.id);
    }));
  }
}

// Deletes finished suggestions and closed reports after KEEP_MONTHS. An OPEN
// report is never deleted: that would put a hidden place back on the map
// without a check.
export async function cleanUpPlaces(env) {
  if (!env.DB) return;
  const old = "< datetime('now', '-" + KEEP_MONTHS + " months')";
  await env.DB.batch([
    env.DB.prepare("DELETE FROM place_suggestions WHERE done = 1 AND sent_at " + old),
    env.DB.prepare("DELETE FROM place_reports WHERE open = 0 AND sent_at " + old),
    env.DB.prepare("DELETE FROM place_news WHERE at " + old),
  ]);
}
