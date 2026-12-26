/* ==========================================================================
   THE MEMBERSHIP'S HELPER — worker/members.js (step 5.4)
   Shows on: purevesting.com/api/members, MAS's own page, and in the inbox of
             a member.

   TWO THINGS:
     1. /api/members    MAS's page to switch a person on after they paid. He
                        types their email, sees what we know, and taps
                        "Switch on". The person then gets an email. It works
                        for somebody who has not signed in yet too: they are a
                        member from the moment they do.
     2. tellMembers     Nine times a day: has the answer of a company that a
                        member saved changed? Then one email, with every
                        change in it. Nobody is told twice.

   THE PASSWORD of /api/members is EXPORT_KEY, the one of /api/export. After
   the first time the phone is remembered for 90 days, by a cookie that holds
   a scrambled copy of the password and works on this page only. A new
   EXPORT_KEY in Cloudflare forgets every phone.

   While the membership or the login is closed, /api/members answers "Not
   found" and no email goes out.
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

import AccountSettings from "../assets/tools/account-settings.js";
import MembersSettings from "../assets/tools/members-settings.js";
import MePage from "../assets/tools/me-page.js";
import { isSetUp, askWithSecret } from "./account.js";

const FROM = "Moin from Purevesting <salam@purevesting.com>";
const SITE = "https://purevesting.com";
const COOKIE = "purevesting-members";
const REMEMBER_SECONDS = 90 * 24 * 60 * 60;

// Cloudflare lets one run ask 50 things of other computers. Each member may
// need two, so 15 members a run stay well below it.
const MEMBERS_A_RUN = 15;

// (The tests hand in their own settings. Cloudflare uses the real ones.)
const REAL_SETTINGS = { account: AccountSettings, isOpen: MembersSettings.isOpen };

function isReady(settings, env) {
  return settings.isOpen() && !!settings.account.openSince && isSetUp(settings.account, env);
}

// Calls one function of the database (supabase/schema.sql, parts 9 and 10).
async function callDatabase(settings, env, name, values) {
  const answer = await askWithSecret(settings.account, env, "/rest/v1/rpc/" + name, "POST", values);
  if (!answer.ok) throw new Error("The accounts' database said " + answer.status + " to " + name);
  const text = await answer.text();
  return text ? JSON.parse(text) : null;
}


/* ==========================================================================
   DAYS
   ========================================================================== */

// Today in India, like "2026-12-26".
function todayInIndia(now) {
  return new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// The same day a year later. 29 February becomes 28 February.
export function yearAfter(day) {
  const [year, month, date] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year + 1, month, 0)).getUTCDate();      // the last day of that month
  return new Date(Date.UTC(year + 1, month - 1, Math.min(date, last))).toISOString().slice(0, 10);
}

function isDay(text) {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) &&
    new Date(text + "T00:00:00Z").toISOString().slice(0, 10) === text;
}


/* ==========================================================================
   1. MAS'S PAGE — /api/members
   One small page, without any script. Three taps: Look, Switch on, Switch off.
   ========================================================================== */

const NOT_FOUND = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

// Words that go into the page are always made harmless first.
function safe(words) {
  return String(words).replace(/[&<>"']/g, (letter) => "&#" + letter.charCodeAt(0) + ";");
}

// What the cookie holds: a scrambled copy of the password. It can't be turned
// back into the password.
async function cookieFor(key) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("members-page:" + key));
  return Array.from(new Uint8Array(bytes)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Is it MAS? By the remembered phone, or by the password just typed.
async function isMas(request, form, env, tools) {
  if (typeof env.EXPORT_KEY !== "string" || env.EXPORT_KEY.length < 16) return false;
  const cookie = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|; )" + COOKIE + "=([0-9a-f]{64})(?:;|$)"));
  if (cookie && await tools.keyIsRight(cookie[1], await cookieFor(env.EXPORT_KEY))) return true;
  return tools.keyIsRight(form.get("key") || "", env.EXPORT_KEY);
}

function page(body, status, headers) {
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Members</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/members.css">
</head>
<body class="switch-page">
<main class="wrap">
<h1>Members</h1>
${body}
</main>
</body>
</html>
`, {
    status: status || 200,
    headers: Object.assign({
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex",
      "Referrer-Policy": "same-origin", "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    }, headers),
  });
}

const button = (words, quiet) => `<button type="submit" class="button${quiet ? " button-quiet" : ""}">${words}</button>`;

// The first box: whose membership? "known": this phone is remembered.
function lookForm(known, email) {
  return `<form method="post" class="switch-form">
<input type="hidden" name="do" value="look">
<label for="email">Their email</label>
<input class="me-email-box" type="email" id="email" name="email" value="${safe(email || "")}" required maxlength="200" autocapitalize="none" autocomplete="off" spellcheck="false">
${known ? "" : `<label for="key">The password (EXPORT_KEY in Cloudflare)</label>
<input class="me-email-box" type="password" id="key" name="key" required autocomplete="current-password">`}
${button("Look")}
</form>`;
}

// One button that does one thing to this email.
function doForm(what, email, day, words, quiet) {
  return `<form method="post"><input type="hidden" name="do" value="${what}"><input type="hidden" name="email" value="${safe(email)}">` +
    `<input type="hidden" name="until" value="${day}">${button(words, quiet)}</form>`;
}

// What we know about this email, and what can be done.
function card(email, state, today, done) {
  const isMember = !!state.until && state.until >= today;
  const next = yearAfter(isMember ? state.until : today);
  const words = isMember ? "Member until " + MePage.longDate(state.until) + "."
    : state.until ? "The membership ended on " + MePage.longDate(state.until) + "." : "Not a member.";
  return `<section class="switch-card">
${done ? `<p class="switch-done" role="status">${done}</p>` : ""}
<h2>${safe(email)}</h2>
<p>${words}${state.account ? "" : isMember ? " They have not signed in yet. It starts working when they do." : " No sign-in with this email yet. You can still switch it on."}</p>
${doForm("on", email, next, (isMember ? "One more year, until " : "Switch on until ") + MePage.longDate(next), !!done)}
${state.until ? doForm("off", email, "", "Switch off", true) : ""}
</section>`;
}

export async function handleMembers(request, env, tools, now = Date.now(), settings = REAL_SETTINGS) {
  if (!isReady(settings, env) || !env.EXPORT_KEY) return NOT_FOUND();
  if (request.method === "GET") return page(lookForm(await isMas(request, new URLSearchParams(), env, tools)));
  if (request.method !== "POST" || tools.fromAnotherWebsite(request)) return NOT_FOUND();

  const text = await request.text();
  const form = new URLSearchParams(text.length > 2000 ? "" : text);
  const email = (form.get("email") || "").trim().toLowerCase();
  if (!(await isMas(request, form, env, tools))) {
    return page(`<p class="switch-done" role="status">That password is not right.</p>` + lookForm(false, email), 403);
  }
  // From now on this phone is remembered. The cookie never travels when
  // another website sends somebody here ("SameSite=Strict").
  const remember = { "Set-Cookie": `${COOKIE}=${await cookieFor(env.EXPORT_KEY)}; Path=/api/members; Max-Age=${REMEMBER_SECONDS}; Secure; HttpOnly; SameSite=Strict` };
  if (email.length > 200 || !/^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/.test(email)) {
    return page(`<p class="switch-done" role="status">That is not an email.</p>` + lookForm(true, email), 400, remember);
  }

  const today = todayInIndia(now), what = form.get("do");
  try {
    if (what === "on") {
      // The button carries the exact day. Tapping it twice gives one year, not
      // two. Never more than five years, whatever the form says.
      const until = form.get("until") || "";
      if (!isDay(until) || until <= today || until > yearAfter(yearAfter(yearAfter(yearAfter(yearAfter(today)))))) return NOT_FOUND();
      const state = await callDatabase(settings, env, "set_member", { address: email, last_day: until });
      let done = "Switched on.";
      if (state.changed) {
        const sent = await tools.sendEmail(welcomeEmail(email, until), env);
        done = sent ? "Switched on. An email told them." : "Switched on. The email to them did not go out: write to them yourself.";
      }
      return page(card(email, state, today, done) + lookForm(true), 200, remember);
    }
    if (what === "off") {
      const state = await callDatabase(settings, env, "set_member", { address: email, last_day: null });
      return page(card(email, state, today, "Switched off.") + lookForm(true), 200, remember);
    }
    const state = await callDatabase(settings, env, "member_state", { address: email });
    return page(card(email, state, today) + lookForm(true), 200, remember);
  } catch (problem) {
    console.error("The members' page could not reach the accounts' database");
    return page(`<p class="switch-done" role="status">The accounts' database did not answer, so I can't say if it worked. Look again in a minute.</p>` + lookForm(true, email), 502, remember);
  }
}

// What a new member reads.
function welcomeEmail(email, until) {
  return {
    from: FROM, to: [email], subject: "You are a Purevesting member",
    text: "Assalamu alaikum,\n\n" +
      "Your membership is on until " + MePage.longDate(until) + ".\n\n" +
      "Sign in with this email address, " + email + ":\n" + SITE + "/me/\n\n" +
      "There you find your khata of giving and your Riba Check. Save a company with the star, and an email comes when its answer changes.\n\n" +
      "— Moin, Purevesting",
  };
}


/* ==========================================================================
   2. THE EMAILS TO MEMBERS
   Shows on: a member's inbox. The words of each change are the ones /me/ shows
   (me-page.js, newsWords), so the email and the page never differ.
   ========================================================================== */

// "changes": what checkCompany() gave back, each with its "news".
export function newsEmail(email, changes, listDay) {
  const lines = changes.map((company) =>
    MePage.newsWords(company).replace(/^Changed: /, "") + "\n" +
    (company.answer === "out" ? "What people do instead: " : "See the answer: ") +
    SITE + "/screener/?q=" + encodeURIComponent(company.symbol));
  return {
    from: FROM, to: [email],
    subject: changes.length === 1 ? "A company you saved changed: " + changes[0].name : changes.length + " companies you saved changed",
    text: "Assalamu alaikum,\n\n" + lines.join("\n\n") + "\n\n" +
      "This is from NSE\u2019s list of " + MePage.longDate(listDay) + ".\n\n" +
      "Everything you saved, and the switch that stops these emails:\n" + SITE + "/me/\n\n" +
      "— Moin, Purevesting",
  };
}

export async function tellMembers(env, tools, now = Date.now(), settings = REAL_SETTINGS) {
  if (!isReady(settings, env) || !env.RESEND_API_KEY || !env.ASSETS) return;

  // Somebody paid, never signed in, and the year is over: forget the email.
  await askWithSecret(settings.account, env, "/rest/v1/members_waiting?until=lt." + todayInIndia(now), "DELETE");

  // The same list the website itself shows.
  const file = await env.ASSETS.fetch(new Request(SITE + "/assets/data/answers.json"));
  if (!file.ok) throw new Error("The list of companies could not be read");
  const list = MePage.prepareList(await file.json());
  const members = await callDatabase(settings, env, "members_to_tell", { list_day: list.asOf, most: MEMBERS_A_RUN });
  if (!members || !members.length) return;

  // What changed, member by member. "before" puts the marks back if needed.
  const marks = [], letters = [];
  members.forEach((member) => {
    const changes = [], before = [];
    member.companies.forEach((saved) => {
      const company = MePage.checkCompany(saved, list, todayInIndia(now));
      marks.push({ person: member.person, key: saved.key, answer: company.answer, as_of: list.asOf });
      before.push({ person: member.person, key: saved.key, answer: saved.answer, as_of: saved.asOf || "" });
      if (company.news) changes.push(company);
    });
    if (changes.length) letters.push({ email: newsEmail(member.email, changes, list.asOf), before });
  });

  // First the marks, then the emails: if this stops half way, nobody is ever
  // told twice.
  await callDatabase(settings, env, "mark_told", { answers: marks });
  let sent = 0;
  for (const letter of letters) if (await tools.sendEmail(letter.email, env)) sent += 1;

  // Not one went out? Then the post office is closed: take the marks back, and
  // the next run tries again. (One address that fails among others is a wrong
  // address: trying it again would not help.)
  if (letters.length && sent === 0) {
    await callDatabase(settings, env, "mark_told", { answers: letters.flatMap((letter) => letter.before) });
  }
}
