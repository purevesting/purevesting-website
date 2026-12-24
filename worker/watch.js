/* ==========================================================================
   THE SECOND WATCHMAN — worker/watch.js (step 1.6, 24 Dec 2026)
   Shows on: nothing a visitor sees. Cloudflare runs it once a day
   (wrangler.jsonc, "crons").

   The autopilot runs on GitHub, and its own watchman
   (scripts/autopilot/watchman.py) runs there too. If GitHub itself stops
   the timers, that watchman stops with them. So this one looks from
   outside, at three things:

     1. THE GOLD RATE'S DATE, in assets/data/prices.json. It changes every
        working day. Older than a week means the autopilot has stopped: you
        get an email, and again every 7 days until it runs.
     2. QUESTIONS YOU NEVER HEARD ABOUT. When the email about a question
        did not go out, the question sits in the database and nobody knows.
        This sends it to you again.
     3. NOTIFICATIONS THAT DID NOT GO OUT. A message of yesterday that the
        sender (sender.js) never finished: you get an email.

   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

import { parseMessages } from "./schedule.js";

const OUR_EMAIL = "salam@purevesting.com";
const FROM = "Purevesting website <ask@purevesting.com>";
const TOO_OLD_DAYS = 8;

// The text for a new Claude Code chat, ready to paste.
const PROMPT = [
  "The autopilot on GitHub has stopped: the gold and silver rate is old, and its own watchman said nothing.",
  "Read CLAUDE.md and README.md (\"The autopilot\"). Look at the runs of every timer in .github/workflows, find out why they",
  "stopped, fix it, run each one once, and show me the result.",
].join("\n");

export async function checkAutopilot(env, tools, now) {
  if (!env.ASSETS || !env.RESEND_API_KEY) return;
  const answer = await env.ASSETS.fetch(new Request("https://purevesting.com/assets/data/prices.json"));
  if (!answer.ok) return;
  const asOf = (await answer.json()).as_of;
  const days = Math.floor((now - Date.parse(asOf + "T00:00:00Z")) / 86400000);
  if (!(days >= TOO_OLD_DAYS) || (days - TOO_OLD_DAYS) % 7 !== 0) return;
  await tools.sendEmail({
    from: FROM, to: [OUR_EMAIL], subject: "[Autopilot] It has stopped: the gold rate is " + days + " days old",
    text: "The gold and silver rate on purevesting.com is from " + asOf + ", " + days + " days ago. It should change every working day.\n\n" +
      "The nisab pages still show that rate, with its date.\n\n" +
      "What to do: open a new Claude Code chat for purevesting-website, paste this and send it:\n\n" + PROMPT,
  }, env);
}

export async function checkSender(env, tools, now, file) {
  if (!env.DB || !env.RESEND_API_KEY || !env.VAPID_PRIVATE_KEY) return;
  // Due in the last day, and 3 hours ago or more: the sender has given up on it.
  const hour = 3600000;
  const due = parseMessages(file).messages.filter(function (one) {
    return now - one.when > 3 * hour && now - one.when <= 27 * hour;
  });
  const missed = [];
  for (const one of due) {
    const row = (await env.DB.prepare("SELECT done FROM push_sends WHERE message_id = ?1").bind(one.id).all()).results[0];
    if (!row || !row.done) missed.push("- " + one.id + "  " + one.title);
  }
  if (!missed.length) return;
  await tools.sendEmail({
    from: FROM, to: [OUR_EMAIL], subject: "[Autopilot] A notification did not go out",
    text: "This was planned, and it did not reach every phone:\n\n" + missed.join("\n") + "\n\n" +
      "What to do: open a new Claude Code chat for purevesting-website, paste this and send it:\n\n" +
      "The notification sender did not finish these messages:\n" + missed.join("\n") + "\nRead README.md (\"Install popup and " +
      "notifications\"), find out why worker/sender.js stopped, fix it on a branch, and wait for my \"go live\".",
  }, env);
}

export async function sendMissedQuestions(env, tools) {
  if (!env.DB || !env.RESEND_API_KEY) return;
  // 10 minutes: a question that is being saved right now is not missed.
  const missed = (await env.DB.prepare(
    "SELECT id, asked_at, topic, question, name, email, replied FROM questions " +
    "WHERE notified = 0 AND asked_at < datetime('now', '-10 minutes') ORDER BY id LIMIT 10").all()).results;
  for (const one of missed) {
    const sent = await tools.sendEmail({
      from: FROM, to: [OUR_EMAIL], reply_to: one.email, subject: "[Question, late] " + one.topic,
      text: "This question came on " + one.asked_at + " (UTC). The email about it did not go out then, so here it is.\n\n" +
        "From: " + (one.name || "(no name)") + "\nEmail: " + one.email + "\n\n" + one.question + "\n\n" +
        (one.replied ? "They did get the automatic reply." : "They did not get the automatic reply either."),
    }, env);
    if (!sent) return;                     // Resend is still down: tomorrow again
    await env.DB.prepare("UPDATE questions SET notified = 1 WHERE id = ?1").bind(one.id).run();
  }
}
