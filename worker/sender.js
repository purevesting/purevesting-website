/* ==========================================================================
   THE SENDER — worker/sender.js (notifications, 9 Dec 2026)
   Every minute, Cloudflare wakes the helper (wrangler.jsonc, "crons"), and
   the helper calls sendDueNotifications() below. It looks in the message
   list (worker/notifications.txt) for a message whose time has come and
   which has not finished going out, and sends the next round of it.

   WHY "ROUNDS"? A free Cloudflare account lets one wake-up make 50 outside
   calls (every notification is one call, and so is every database question).
   So one wake-up sends to at most 35 phones, uses 7 database calls, and the
   next minute carries on with the next 35. A message to 1,000 phones is
   delivered over about half an hour. If the list grows past a few thousand,
   move to Cloudflare's paid plan ($5 a month) and set PHONES_PER_ROUND to 500.

   It keeps its place in the database (push_sends, worker/schema.sql), so a
   message is never sent twice to the same phone, even if two wake-ups
   overlap, and it stops by itself when everyone has been tried.
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

import { makeSender } from "./push.js";
import { parseMessages } from "./schedule.js";


// ---- THE SETTINGS ----------------------------------------------------------

// How many phones one wake-up sends to. 35 + 7 database calls = 42, safely
// under the free plan's 50. On the paid plan you can make it 500.
export const PHONES_PER_ROUND = 35;

// A message that is more than this many hours late (the helper was off) is
// skipped, never sent late.
export const TOO_LATE_HOURS = 3;


// ---- SMALL HELPERS ---------------------------------------------------------

// Is everything needed for notifications there? The database and both keys.
export function pushIsReady(env) {
  return Boolean(env.DB && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
}

// Our two keys as the sender wants them.
export function ourKeys(env) {
  return { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
}


// ---- THE SENDER ------------------------------------------------------------

// THE SENDER. Called every minute. Sends one round of the next message that
// is due. Does nothing (and touches no database) when nothing is due, so the
// 1,440 wake-ups a day cost nothing. `now` is in milliseconds, and `listText`
// is the text of worker/notifications.txt.
//
// A round is at most PHONES_PER_ROUND phones. Database calls plus outside
// calls stay under Cloudflare's free limit of 50: 7 + 35 = 42.
export async function sendDueNotifications(env, now, listText) {
  if (!pushIsReady(env)) return;

  const due = parseMessages(listText).messages.filter(function (message) {
    return message.when <= now && now - message.when <= TOO_LATE_HOURS * 3600 * 1000;
  });
  if (!due.length) return;

  // Which of them are already finished? (Message ids sort by date, so one
  // question covers all of them.)
  const finished = new Set((await env.DB.prepare(
    "SELECT message_id FROM push_sends WHERE done = 1 AND message_id >= ?1"
  ).bind(due[0].id).all()).results.map(function (row) { return row.message_id; }));
  const message = due.find(function (one) { return !finished.has(one.id); });
  if (!message) return;

  // Start the message's log row (once), and read where the last round stopped.
  await env.DB.prepare("INSERT OR IGNORE INTO push_sends (message_id) VALUES (?1)").bind(message.id).run();
  const lastId = (await env.DB.prepare("SELECT last_id FROM push_sends WHERE message_id = ?1")
    .bind(message.id).all()).results[0].last_id;

  const phones = (await env.DB.prepare(
    "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE id > ?1 ORDER BY id LIMIT ?2"
  ).bind(lastId, PHONES_PER_ROUND).all()).results;
  if (!phones.length) {
    await env.DB.prepare("UPDATE push_sends SET done = 1 WHERE message_id = ?1").bind(message.id).run();
    console.log("Notification " + message.id + ": every phone has been tried.");
    return;
  }

  // Take this round BEFORE sending, so a second wake-up that overlaps this
  // one cannot send to the same phones twice. (A round that crashes half way
  // loses those phones for this message: better than sending twice.)
  const taken = await env.DB.prepare("UPDATE push_sends SET last_id = ?2 WHERE message_id = ?1 AND last_id = ?3")
    .bind(message.id, phones[phones.length - 1].id, lastId).run();
  if (taken.meta.changes !== 1) return;

  const sender = makeSender(ourKeys(env), function () { return now; });
  const answers = await Promise.all(phones.map(function (phone) { return sender.send(phone, message); }));

  const gone = [];
  let sent = 0;
  let failed = 0;
  answers.forEach(function (answer, i) {
    if (answer === "sent") sent++;
    else if (answer === "gone") gone.push(phones[i].id);
    else failed++;
  });

  // Phones that have turned notifications off are forgotten.
  if (gone.length) {
    const places = gone.map(function (id, i) { return "?" + (i + 1); }).join(", ");
    await env.DB.prepare("DELETE FROM push_subscriptions WHERE id IN (" + places + ")").bind(...gone).run();
  }
  await env.DB.prepare(
    "UPDATE push_sends SET sent = sent + ?2, gone = gone + ?3, failed = failed + ?4, done = ?5 WHERE message_id = ?1"
  ).bind(message.id, sent, gone.length, failed, phones.length < PHONES_PER_ROUND ? 1 : 0).run();
  console.log("Notification " + message.id + ": " + sent + " sent, " + gone.length + " gone, " + failed + " failed.");
}


