/* ==========================================================================
   TESTS FOR THE MAP'S HELPER — worker/places.js (step 3.2)
   Run every test with:   node --test tests/

   Like tests/worker.test.js: a real small SQLite database in memory, with
   Turnstile (the human check), Resend (email) and the site's files pretended.
   What is checked:
     1. A suggestion is saved and only waits; a bad one is refused.
     2. One report does not hide a place, two people do, one person twice
        does not; you get exactly one email.
     3. The autopilot's door needs its key, and "checked" shows a place again.
     4. The monthly email has only last month in it, and the clean-up never
        deletes an open report.
     5. When the helper is not set up, or the new tables are missing, the
        visitor gets the plain message and the old clean-up still runs.
   Needs Node 22 or newer. Not published (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const WORKER = path.join(__dirname, '..', 'worker');
const SCHEMA = fs.readFileSync(path.join(WORKER, 'schema.sql'), 'utf8');
let DatabaseSync = null;
try { ({ DatabaseSync } = require('node:sqlite')); } catch (problem) { /* skipped below */ }
const check = DatabaseSync ? test : test.skip;

// ---------- The pretend Cloudflare ----------

function statement(db, sql, values) {
  const run = () => {
    const prepared = db.prepare(sql);
    if (/^\s*select/i.test(sql)) return { results: prepared.all(...values), meta: { changes: 0 } };
    const done = prepared.run(...values);
    return { results: [], meta: { changes: Number(done.changes), last_row_id: Number(done.lastInsertRowid) } };
  };
  return { bind: (...more) => statement(db, sql, more), run: async () => run(), all: async () => run(), runNow: run };
}
function newDatabase(schema) {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  return {
    prepare: (sql) => statement(db, sql, []),
    batch: async (list) => list.map((one) => one.runNow()),
    rows: (sql) => db.prepare(sql).all().map((row) => ({ ...row })),
    exec: (sql) => db.exec(sql),
  };
}

const MAP_KEY = 'map-key-0123456789abcdef';
const PAGES = ['/map/place/example-society/', '/map/place/other-trust/'];
function newEnv(changes) {
  return Object.assign({
    DB: newDatabase(SCHEMA), TURNSTILE_SECRET: 'secret-for-tests', RESEND_API_KEY: 're_test', MAP_KEY,
    ASSETS: { fetch: async (request) => new Response('', { status: PAGES.includes(new URL(request.url).pathname) ? 200 : 404 }) },
  }, changes || {});
}

let helper = null;
async function loadHelper() {
  if (helper) return helper;
  const { register } = require('node:module');
  const hook = "export async function load(url, context, next) { if (url.endsWith('.txt')) {" +
    " const { readFileSync } = await import('node:fs'); return { format: 'module', shortCircuit: true," +
    " source: 'export default ' + JSON.stringify(readFileSync(new URL(url), 'utf8')) }; } return next(url, context); }";
  register('data:text/javascript,' + encodeURIComponent(hook));
  helper = (await import(pathToFileURL(path.join(WORKER, 'index.js')).href)).default;
  return helper;
}

// Runs one test with pretend Turnstile and Resend. `emails` collects the emails.
async function withServices(work, settings) {
  const original = globalThis.fetch;
  const emails = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('turnstile')) return Response.json({ success: !(settings && settings.robot) });
    if (String(url) === 'https://api.resend.com/emails') { emails.push(JSON.parse(init.body)); return Response.json({ id: '1' }); }
    throw new Error('unknown address ' + url);
  };
  try { await work(emails); } finally { globalThis.fetch = original; }
}

async function call(env, address, options) {
  const o = options || {};
  const headers = { Origin: o.origin || 'https://purevesting.com', 'CF-Connecting-IP': o.ip || '203.0.113.7' };
  if (o.key) headers.Authorization = 'Bearer ' + o.key;
  const response = await (await loadHelper()).fetch(new Request('https://purevesting.com' + address, {
    method: o.body ? 'POST' : 'GET', headers, body: o.body ? JSON.stringify(o.body) : undefined,
  }), env);
  return { status: response.status, body: await response.json() };
}
const suggest = (env, changes, more) => call(env, '/api/place/suggest', Object.assign({
  body: Object.assign({ name: 'Example Society', city: 'Hyderabad', contact: 'example.org', regNo: '', token: 't' }, changes) }, more));
const report = (env, place, ip, reason) => call(env, '/api/place/report', { ip, body: { place, reason: reason || 'closed', token: 't' } });
const hidden = async (env) => (await call(env, '/api/place/hidden')).body.places;
const forgetTheWait = (env) => env.DB.exec('DELETE FROM ask_limits');
async function firstOfTheMonth(env) {
  const waiting = [];
  await (await loadHelper()).scheduled({ cron: '17 3 1 * *' }, env, { waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);
}

// ---------- 1. Suggestions ----------

check('map: a suggestion is saved, waits to be checked, and keeps nothing about the person', () => withServices(async () => {
  const env = newEnv();
  assert.deepEqual((await suggest(env, { regNo: 'TS/123' })).body, { ok: true });
  const rows = env.DB.rows('SELECT * FROM place_suggestions');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].reg_no, 'TS/123');
  assert.equal(rows[0].done, 0);
  assert.deepEqual(Object.keys(rows[0]), ['id', 'sent_at', 'name', 'city', 'contact', 'reg_no', 'done']);
}));

check('map: a suggestion with a gap, from another website, or too soon is refused', () => withServices(async () => {
  const env = newEnv();
  for (const gap of [{ name: ' ' }, { city: '' }, { contact: '' }]) assert.equal((await suggest(env, gap)).status, 400);
  assert.equal((await suggest(env, {}, { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await suggest(env)).status, 200);          // the gaps above did not cost the turn
  assert.equal((await suggest(env)).status, 429);
  assert.equal(env.DB.rows('SELECT * FROM place_suggestions').length, 1);
}));

check('map: a robot can neither suggest nor report', () => withServices(async () => {
  const env = newEnv();
  assert.equal((await suggest(env)).status, 400);
  assert.equal((await report(env, 'example-society', '203.0.113.1')).status, 400);
  assert.equal(env.DB.rows('SELECT * FROM place_suggestions').length + env.DB.rows('SELECT * FROM place_reports').length, 0);
}, { robot: true }));

// ---------- 2. Reports ----------

check('map: two people hide a place, and you get one email', () => withServices(async (emails) => {
  const env = newEnv();
  await report(env, 'example-society', '203.0.113.1', 'closed');
  assert.deepEqual(await hidden(env), []);
  assert.equal(emails.length, 0);
  await report(env, 'example-society', '203.0.113.2', 'money');
  assert.deepEqual(await hidden(env), ['example-society']);
  await report(env, 'example-society', '203.0.113.3', 'other');
  assert.equal(emails.length, 1);
  assert.match(emails[0].subject, /Hidden: example-society/);
  assert.match(emails[0].text, /It is closed[\s\S]*Asked for money upfront/);
  assert.equal(JSON.stringify(env.DB.rows('SELECT * FROM place_reports')).includes('203.0.113'), false);
}));

check('map: one person reporting twice, even from a changing long address, counts once', () => withServices(async () => {
  const env = newEnv();
  await report(env, 'example-society', '2001:db8:1:2::5');
  forgetTheWait(env);
  assert.equal((await report(env, 'example-society', '2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd')).status, 200);
  assert.deepEqual(await hidden(env), []);
  await report(env, 'example-society', '2001:db8:1:3::5');
  assert.deepEqual(await hidden(env), ['example-society']);
}));

check('map: a report needs a real place and one of the four reasons', () => withServices(async () => {
  const env = newEnv();
  for (const place of ['not-there', '../ask', '', null, 'A B']) assert.equal((await report(env, place, '203.0.113.1')).status, 400);
  for (const reason of ['toString', 'rude', 7]) assert.equal((await report(env, 'other-trust', '203.0.113.1', reason)).status, 400);
  assert.equal(env.DB.rows('SELECT * FROM place_reports').length, 0);
}));

// ---------- 3. The autopilot's door ----------

check('map: the autopilot door needs the key, and changes all or nothing', () => withServices(async () => {
  const env = newEnv();
  await suggest(env);
  assert.equal((await call(env, '/api/place/work')).status, 404);
  assert.equal((await call(env, '/api/place/work', { key: 'wrong-key-0123456789' })).status, 404);
  assert.equal((await call(newEnv({ MAP_KEY: undefined }), '/api/place/work', { key: 'undefined' })).status, 404);
  const work = (await call(env, '/api/place/work', { key: MAP_KEY })).body;
  assert.equal(work.suggestions[0].name, 'Example Society');

  const bad = { suggestionsDone: [1], news: [{ place: 'other-trust', what: 'sold' }] };
  assert.equal((await call(env, '/api/place/work', { key: MAP_KEY, body: bad })).status, 400);
  assert.equal((await call(env, '/api/place/work', { key: MAP_KEY })).body.suggestions.length, 1);
  await call(env, '/api/place/work', { key: MAP_KEY, body: { suggestionsDone: [1] } });
  assert.equal((await call(env, '/api/place/work', { key: MAP_KEY })).body.suggestions.length, 0);
}));

check('map: a place that is checked again shows again, and can be reported again', () => withServices(async (emails) => {
  const env = newEnv();
  await report(env, 'example-society', '203.0.113.1');
  await report(env, 'example-society', '203.0.113.2');
  await call(env, '/api/place/work', { key: MAP_KEY, body: { placesChecked: ['example-society', 'other-trust'] } });
  assert.deepEqual(await hidden(env), []);
  assert.deepEqual(env.DB.rows('SELECT DISTINCT who FROM place_reports'), [{ who: '' }]);
  assert.deepEqual(env.DB.rows("SELECT place FROM place_news WHERE what = 'shown'"), [{ place: 'example-society' }]);
  forgetTheWait(env);
  await report(env, 'example-society', '203.0.113.1');
  await report(env, 'example-society', '203.0.113.2');
  assert.deepEqual(await hidden(env), ['example-society']);
  assert.equal(emails.length, 2);
}));

// ---------- 4. The monthly email and the clean-up ----------

check('map: the monthly email holds last month only, and an open report is never deleted', () => withServices(async (emails) => {
  const env = newEnv();
  const last = "datetime('now', 'start of month', '-3 days')";
  const old = "datetime('now', '-13 months')";
  env.DB.exec(`INSERT INTO place_suggestions (sent_at, name, city, contact, done) VALUES
      (${last}, 'Last Month Trust', 'Hyderabad', 'x', 0), (datetime('now'), 'This Month Trust', 'Hyderabad', 'x', 0), (${old}, 'Old Trust', 'Hyderabad', 'x', 1);
    INSERT INTO place_reports (sent_at, place, reason, who, open) VALUES
      (${last}, 'other-trust', 'money', 'a', 1), (${old}, 'example-society', 'closed', 'a', 1), (${old}, 'example-society', 'closed', 'b', 1), (${old}, 'other-trust', 'closed', '', 0);
    INSERT INTO place_news (at, place, what, detail) VALUES (${last}, 'other-trust', 'badge', 'now Registered');`);
  await firstOfTheMonth(env);
  assert.equal(emails.length, 1);
  assert.deepEqual(emails[0].to, ['salam@purevesting.com']);
  assert.match(emails[0].text, /New suggestions: 2\n- Last Month Trust, Hyderabad, contact: x\n- This Month Trust, Hyderabad, contact: x/);
  assert.match(emails[0].text, /^WHAT TO DO: open a new Claude Code chat/);
  assert.match(emails[0].text, /hidden from the map because people reported them.*: example-society/);
  assert.match(emails[0].text, /Reports: 1\n- other-trust: Asked for money upfront/);
  assert.match(emails[0].text, /Places that changed badge: 1\n- other-trust \(now Registered\)/);
  assert.match(emails[0].text, /Hidden by reports right now: 1\n- example-society/);
  assert.doesNotMatch(emails[0].text, /Old Trust/);
  assert.equal(env.DB.rows('SELECT * FROM place_suggestions').length, 2);
  assert.equal(env.DB.rows('SELECT * FROM place_reports').length, 3);
  // Once sent, a suggestion does not come back in the next email.
  assert.equal(env.DB.rows('SELECT * FROM place_suggestions WHERE done = 0').length, 0);
}));

check('map: a month with nothing to say sends no email', () => withServices(async (emails) => {
  await firstOfTheMonth(newEnv());
  assert.equal(emails.length, 0);
}));

check('second watchman: an old gold rate sends one email a week, a fresh one none', () => withServices(async (emails) => {
  const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const wake = async (days) => {
    const waiting = [];
    const env = newEnv({ ASSETS: { fetch: async () => new Response(JSON.stringify({ as_of: daysAgo(days) })) } });
    await (await loadHelper()).scheduled({ cron: '47 5 * * *' }, env, { waitUntil: (promise) => waiting.push(promise) });
    await Promise.all(waiting);
  };
  for (const days of [1, 4, 7, 9, 14]) await wake(days);
  assert.equal(emails.length, 0);
  await wake(8);
  await wake(15);
  assert.equal(emails.length, 2);
  assert.match(emails[0].subject, /It has stopped: the gold rate is 8 days old/);
  assert.match(emails[0].text, /paste this and send it/);
}));

check('second watchman: a notification that never went out is told, one that did is not', () => withServices(async (emails) => {
  const { checkSender } = await import(pathToFileURL(path.join(WORKER, 'watch.js')).href);
  const env = newEnv({ VAPID_PRIVATE_KEY: 'k' });
  env.DB.exec("INSERT INTO push_sends (message_id, done) VALUES ('2027-01-04 21:30', 1)");
  const file = 'When: 2027-01-04 21:30\nTitle: Sent one\nText: a\nOpen: /zakat/\n\nWhen: 2027-01-05 21:30\nTitle: Lost one\nText: b\nOpen: /zakat/\n';
  const tools = { sendEmail: async (message) => { emails.push(message); return true; } };
  const nextMorning = (day) => Date.parse(day + 'T05:47:00Z');
  await checkSender(env, tools, nextMorning('2027-01-05'), file);
  assert.equal(emails.length, 0);
  await checkSender(env, tools, nextMorning('2027-01-06'), file);
  assert.equal(emails.length, 1);
  assert.match(emails[0].text, /2027-01-05 21:30 {2}Lost one/);
}));

check('second watchman: a question whose email never went out is sent once', () => withServices(async (emails) => {
  const env = newEnv({ ASSETS: { fetch: async () => new Response('{"as_of":"' + new Date().toISOString().slice(0, 10) + '"}') } });
  env.DB.exec(`INSERT INTO questions (asked_at, topic, question, email, notified) VALUES
    (datetime('now', '-1 day'), 'Zakat', 'Missed one', 'a@example.com', 0), (datetime('now', '-1 day'), 'Zakat', 'Seen one', 'b@example.com', 1),
    (datetime('now'), 'Zakat', 'Being saved now', 'c@example.com', 0)`);
  for (let i = 0; i < 2; i++) {
    const waiting = [];
    await (await loadHelper()).scheduled({ cron: '47 5 * * *' }, env, { waitUntil: (promise) => waiting.push(promise) });
    await Promise.all(waiting);
  }
  assert.equal(emails.length, 1);
  assert.match(emails[0].text, /Missed one/);
}));

// ---------- 5. Not set up yet ----------

check('map: not set up, or the new tables missing: a plain message, and the old clean-up still runs', () => withServices(async (emails) => {
  const notReady = await suggest(newEnv({ RESEND_API_KEY: undefined }));
  assert.equal(notReady.status, 503);
  assert.match(notReady.body.message, /salam@purevesting\.com/);

  const env = newEnv({ DB: newDatabase(SCHEMA.split('-- THE HALAL MAP (step 3.2)')[0]) });
  assert.equal((await suggest(env)).status, 500);
  assert.equal((await call(env, '/api/place/hidden')).status, 500);
  env.DB.exec("INSERT INTO questions (asked_at, topic, question, email) VALUES (datetime('now', '-13 months'), 'Zakat', 'q', 'a@example.com')");
  await firstOfTheMonth(env);
  assert.equal(env.DB.rows('SELECT * FROM questions').length, 0);
  assert.equal(emails.length, 0);
}));
