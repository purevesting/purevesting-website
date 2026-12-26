/* ==========================================================================
   THE LOGIN'S HELPER — worker/account.js (step 5.3)
   Shows on: /me/, the button "Delete my account".

   TWO THINGS:
     1. POST /api/account/delete   Deletes the person who is asking: their
                                   sign-in, their profile and everything they
                                   saved. Only this needs the secret key.
     2. checkAccounts              Once a day it looks if the accounts'
                                   database answers. That small visit also
                                   keeps it awake: Supabase puts a free
                                   project to sleep after a quiet week. If it
                                   does not answer, MAS gets an email.

   THE SECRET: SUPABASE_SECRET_KEY, in Cloudflare only (TODO.md, section 0,
   item 66). It can read and delete everybody's things, so it is never in a
   file, never in an answer and never in the logs. The address of the project
   and the public key come from assets/tools/account-settings.js.

   While the login is closed, /api/account/delete answers "Not found".
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

import AccountSettings from "../assets/tools/account-settings.js";

const OUR_EMAIL = "salam@purevesting.com";
const FROM = "Purevesting website <ask@purevesting.com>";
const WAIT_MS = 10000;

// Are the two public values and the secret key in place?
export function isSetUp(settings, env) {
  return /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(settings.projectUrl) &&
    /^sb_publishable_/.test(settings.publicKey) && /^sb_secret_/.test(env.SUPABASE_SECRET_KEY || "");
}

// Asks Supabase as the site's owner. The secret key goes in "apikey" only.
// (worker/members.js uses these two as well.)
export function askWithSecret(settings, env, path, method, body) {
  const headers = { apikey: env.SUPABASE_SECRET_KEY };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return fetch(settings.projectUrl + path, {
    method: method, headers: headers, signal: AbortSignal.timeout(WAIT_MS),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// (The tests hand in their own settings. Cloudflare uses the real ones.)
export async function handleDelete(request, env, tools, settings = AccountSettings) {
  if (request.method !== "POST" || !settings.openSince || !isSetUp(settings, env)) {
    return tools.answerJson({ ok: false, message: "Not found" }, 404);
  }
  if (tools.fromAnotherWebsite(request)) return tools.answerJson({ ok: false }, 403);

  // 1. WHO IS ASKING? The page sends the person's own pass. Supabase says
  //    whose it is. The page never says whom to delete, so nobody can name
  //    somebody else.
  const pass = request.headers.get("Authorization") || "";
  if (!/^Bearer [\w.-]{20,4000}$/.test(pass)) return tools.answerJson({ ok: false }, 401);
  const who = await fetch(settings.projectUrl + "/auth/v1/user", {
    headers: { apikey: settings.publicKey, Authorization: pass }, signal: AbortSignal.timeout(WAIT_MS),
  });
  if (!who.ok) return tools.answerJson({ ok: false }, who.status >= 500 ? 502 : 401);
  const id = (await who.json()).id;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return tools.answerJson({ ok: false }, 502);

  // 2. DELETE THE SIGN-IN. The database deletes the profile and every saved
  //    thing with it (supabase/schema.sql, rule 6). 404: already deleted.
  const gone = await askWithSecret(settings, env, "/auth/v1/admin/users/" + id, "DELETE");
  if (!gone.ok && gone.status !== 404) return tools.answerJson({ ok: false }, 502);

  // 3. LOOK THAT NOTHING IS LEFT, before telling the person it is done.
  for (const question of ["/rest/v1/saved?select=id&limit=1&user_id=eq." + id, "/rest/v1/profiles?select=id&id=eq." + id]) {
    const left = await askWithSecret(settings, env, question, "GET");
    if (!left.ok || (await left.json()).length > 0) {
      console.error("An account was not deleted completely");
      return tools.answerJson({ ok: false }, 502);
    }
  }
  return tools.answerJson({ ok: true });
}

// Once a day (worker/index.js, WATCH_CRON). It starts by itself as soon as
// the three values are in place, also before the login is open.
export async function checkAccounts(env, tools, settings = AccountSettings) {
  if (!isSetUp(settings, env)) return;
  let answers = false;
  // Supabase wants "a few" visits a day before it counts a project as in use.
  for (let visit = 0; visit < 5; visit++) {
    try {
      const answer = await askWithSecret(settings, env, "/rest/v1/profiles?select=id&limit=1", "GET");
      await answer.text();
      if (answer.ok) answers = true;
    } catch (problem) { /* the next visit tries again */ }
  }
  if (answers || !env.RESEND_API_KEY) return;
  await tools.sendEmail({
    from: FROM, to: [OUR_EMAIL], subject: "[Accounts] The accounts' database does not answer",
    text: "I looked at it five times just now, and it did not answer once.\n\n" +
      (settings.openSince ? "Until it does, nobody can sign in, and saved things do not travel between phones. What people saved on their phone still works.\n\n" : "") +
      "What to do: open https://supabase.com/dashboard and look at the project. If it says \"Paused\", press \"Resume project\".\n\n" +
      "If that does not help, open a new Claude Code chat for purevesting-website, paste this and send it:\n\n" +
      "The accounts' database at Supabase does not answer the helper. Read README.md (\"How the login works\"), find out why, " +
      "and tell me what to click.",
  }, env);
}
