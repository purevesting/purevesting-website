/* ==========================================================================
   TESTS FOR THE NOTIFICATIONS — worker/schedule.js, worker/sender.js and the
   /api/push/ addresses of worker/index.js (9 Dec 2026)
   Run every test with:   node --test tests/

   Like tests/worker.test.js, the helper runs here on this computer: the
   database is a real SQLite database in memory set up by worker/schema.sql,
   and the phone makers' push services are pretend (the test says what each
   answers and keeps what was sent). The encryption itself is checked in
   tests/push.test.js.

   What is checked:
     1. THE MESSAGE LIST (notifications.txt): a good message, India time
        turned into the right moment, notes and blank lines ignored, and
        every kind of mistake left out with a plain sentence.
     2. TURNING ON: a good phone is saved and gets one welcome note it can
        open; the same phone again gets no second welcome; bad addresses,
        another website's post and a phone that cannot be reached are refused
        and nothing is kept; with the setup unfinished the key address says 503.
     3. TURNING OFF: the phone's row is deleted.
     4. THE SENDER: nothing due means no database and no outside call; a due
        message reaches every phone once; it goes out in rounds that stay
        under Cloudflare's free limit of 50 calls; a message is never sent
        twice, a late one is skipped, a phone that has gone is forgotten,
        a failed one is kept, and two wake-ups together cannot double send.
     5. THE TIMERS: the every-minute timer runs the sender and the monthly
        timer still runs only the clean-up.
     6. The export shows the send log and how many phones are on the list,
        and never a phone's address.
     7. The file you edit, worker/notifications.txt, has no mistakes in it.
   Needs Node 22 or newer ("node:sqlite"); on older Node these tests say so
   and skip. Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SITE = path.join(__dirname, '..');
const SCHEMA = fs.readFileSync(path.join(SITE, 'worker', 'schema.sql'), 'utf8');

let DatabaseSync = null;
try { ({ DatabaseSync } = require('node:sqlite')); } catch (problem) { /* skipped below */ }
const canRun = DatabaseSync !== null;
if (!canRun) console.log('# tests/notifications.test.js skipped: it needs Node 22 or newer (node:sqlite).');
const check = canRun ? test : test.skip;

const load = (name) => import(pathToFileURL(path.join(SITE, 'worker', name)).href);


// ---------- A pretend D1 that also counts its calls ----------------------

class PretendStatement {
  constructor(d1, sql, values) { this.d1 = d1; this.sql = sql; this.values = values || []; }
  bind(...values) { return new PretendStatement(this.d1, this.sql, values); }
  async run() { return this.runNow(); }
  async all() { return this.runNow(); }
  runNow() {
    this.d1.calls++;
    const statement = this.d1.db.prepare(this.sql);
    if (/^\s*select/i.test(this.sql)) return { results: statement.all(...this.values), meta: { changes: 0 } };
    const done = statement.run(...this.values);
    return { results: [], meta: { changes: Number(done.changes), last_row_id: Number(done.lastInsertRowid) } };
  }
}
class PretendD1 {
  constructor() { this.db = new DatabaseSync(':memory:'); this.db.exec(SCHEMA); this.calls = 0; }
  prepare(sql) { return new PretendStatement(this, sql); }
  async batch(statements) { return statements.map((statement) => statement.runNow()); }
  rows(sql) { return this.db.prepare(sql).all().map((row) => ({ ...row })); }
}


// ---------- The helper, loaded as Cloudflare would -----------------------

let helper = null;
async function loadHelper() {
  if (helper) return helper;
  const { register } = require('node:module');
  const hook = "export async function load(url, context, next) {" +
    " if (url.endsWith('.txt')) { const { readFileSync } = await import('node:fs');" +
    " return { format: 'module', shortCircuit: true," +
    " source: 'export default ' + JSON.stringify(readFileSync(new URL(url), 'utf8')) }; }" +
    " return next(url, context); }";
  register('data:text/javascript,' + encodeURIComponent(hook));
  helper = (await import(pathToFileURL(path.join(SITE, 'worker', 'index.js')).href)).default;
  return helper;
}


// ---------- Pretend phones, our keys, and a pretend push service ---------

// A pretend phone: the letters a browser sends when notifications are turned on.
async function pretendPhone(number) {
  const { toBase64Url } = await load('push.js');
  const keys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const secret = crypto.getRandomValues(new Uint8Array(16));
  return {
    keys, secret,
    endpoint: 'https://fcm.googleapis.com/fcm/send/phone-' + number,
    p256dh: toBase64Url(await crypto.subtle.exportKey('raw', keys.publicKey)),
    auth: toBase64Url(secret),
    asBrowserSends() { return { endpoint: this.endpoint, keys: { p256dh: this.p256dh, auth: this.auth } }; },
  };
}

// Our own keys, made the way scripts/make-push-keys.js makes them.
let ourPair = null;
async function ourKeys() {
  if (ourPair) return ourPair;
  const { toBase64Url } = await load('push.js');
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  ourPair = {
    VAPID_PUBLIC_KEY: toBase64Url(await crypto.subtle.exportKey('raw', pair.publicKey)),
    VAPID_PRIVATE_KEY: (await crypto.subtle.exportKey('jwk', pair.privateKey)).d,
  };
  return ourPair;
}

async function newEnv(extra) {
  return Object.assign({ DB: new PretendD1() }, await ourKeys(), extra || {});
}

// Replaces fetch. `answers` maps an endpoint to a status (default 201).
// Keeps every send.
function pretendPushService(answers) {
  const original = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), init });
    const status = (answers && answers[String(url)]) || 201;
    if (status === 'throw') throw new Error('no internet');
    return new Response(null, { status });
  };
  return { sent, stop: () => { globalThis.fetch = original; } };
}

// The phone's side: opens a sent message, gives { title, body, url }.
async function openLikeThePhone(phone, request) {
  const body = new Uint8Array(request.init.body);
  const hkdf = async (salt, secret, info, length) => new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']), length * 8));
  const text = (s) => new TextEncoder().encode(s);
  const cat = (...p) => Uint8Array.from(p.flatMap((x) => Array.from(x)));
  const salt = body.slice(0, 16);
  const ourPublic = body.slice(21, 21 + body[20]);
  const theirKey = await crypto.subtle.importKey('raw', ourPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, phone.keys.privateKey, 256));
  const phonePublic = new Uint8Array(await crypto.subtle.exportKey('raw', phone.keys.publicKey));
  const mixed = await hkdf(phone.secret, shared, cat(text('WebPush: info\0'), phonePublic, ourPublic), 32);
  const lockKey = await hkdf(salt, mixed, text('Content-Encoding: aes128gcm\0'), 16);
  const oneTime = await hkdf(salt, mixed, text('Content-Encoding: nonce\0'), 12);
  const opened = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: oneTime },
    await crypto.subtle.importKey('raw', lockKey, 'AES-GCM', false, ['decrypt']), body.slice(21 + body[20])));
  return JSON.parse(new TextDecoder().decode(opened.slice(0, -1)));
}

const SITE_ORIGIN = 'https://purevesting.com';

async function post(env, address, payload, headers) {
  const worker = await loadHelper();
  const response = await worker.fetch(new Request(SITE_ORIGIN + address, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json', Origin: SITE_ORIGIN }, headers || {}),
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  }), env);
  const text = await response.text();
  let body = null;
  try { body = JSON.parse(text); } catch (problem) { body = text; }
  return { status: response.status, body };
}

async function get(env, address) {
  const worker = await loadHelper();
  const response = await worker.fetch(new Request(SITE_ORIGIN + address), env);
  return { status: response.status, text: await response.text() };
}

// India time written the way notifications.txt writes it, as a moment.
async function indiaTime(text) { return (await load('schedule.js')).readWhen(text); }

// One message of the list, as the file writes it.
function block(when, title) {
  return 'When: ' + when + '\nTitle: ' + (title || 'Is EPF halal?') + '\nText: The short answer.\nOpen: /instruments/epf/\n';
}


// ==========================================================================
// 1. THE MESSAGE LIST
// ==========================================================================

test('a good message is read, and India time becomes the right moment', async () => {
  const { parseMessages } = await load('schedule.js');
  const { messages, problems } = parseMessages(block('2026-12-12 21:00'));
  assert.deepEqual(problems, []);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].id, '2026-12-12 21:00');
  assert.equal(messages[0].title, 'Is EPF halal?');
  assert.equal(messages[0].body, 'The short answer.');
  assert.equal(messages[0].url, '/instruments/epf/');
  // 21:00 in India is 15:30 UTC.
  assert.equal(new Date(messages[0].when).toISOString(), '2026-12-12T15:30:00.000Z');
  // 00:10 in India is 18:40 UTC the day before.
  assert.equal(new Date(await indiaTime('2026-12-12 00:10')).toISOString(), '2026-12-11T18:40:00.000Z');
});

test('notes, blank lines, other capitals and Windows line endings are fine; the list comes out oldest first', async () => {
  const { parseMessages } = await load('schedule.js');
  const file = '# a note\r\n\r\n\r\n' + block('2026-12-14 21:00', 'Second').replace(/\n/g, '\r\n') +
    '\r\n# another note\r\nwhen: 2026-12-12 21:00\r\nTITLE: First\r\ntext: Words.\r\n';
  const { messages, problems } = parseMessages(file);
  assert.deepEqual(problems, []);
  assert.deepEqual(messages.map((m) => m.title), ['First', 'Second']);
  assert.equal(messages[0].url, '/', 'no Open: line means the home page');
});

test('every kind of mistake leaves that message out, with a plain sentence, and the others still go', async () => {
  const { parseMessages, MAX_TITLE, MAX_TEXT } = await load('schedule.js');
  const bad = [
    ['2026-02-31 21:00', 'a day that does not exist', block('2026-02-31 21:00')],
    ['2026-12-12 25:00', 'an hour that does not exist', block('2026-12-12 25:00')],
    ['2026-12-12 9pm', 'a time not in the 24-hour form', block('2026-12-12 9pm')],
    ['(no date)', 'a message with no When:', 'Title: x\nText: y\n'],
    ['2026-12-12 21:00', 'no Title:', 'When: 2026-12-12 21:00\nText: y\n'],
    ['2026-12-12 21:00', 'no Text:', 'When: 2026-12-12 21:00\nTitle: x\n'],
    ['2026-12-12 21:00', 'a title that is too long', 'When: 2026-12-12 21:00\nTitle: ' + 'a'.repeat(MAX_TITLE + 1) + '\nText: y\n'],
    ['2026-12-12 21:00', 'a text that is too long', 'When: 2026-12-12 21:00\nTitle: x\nText: ' + 'a'.repeat(MAX_TEXT + 1) + '\n'],
    ['2026-12-12 21:00', 'an Open: that leaves the site', 'When: 2026-12-12 21:00\nTitle: x\nText: y\nOpen: https://example.com/\n'],
    ['2026-12-12 21:00', 'an Open: that is a link to another site written //', 'When: 2026-12-12 21:00\nTitle: x\nText: y\nOpen: //example.com/\n'],
    ['2026-12-12 21:00', 'a line nobody understands', 'When: 2026-12-12 21:00\nTitle: x\nText: y\nColour: red\n'],
    ['2026-12-12 21:00', 'two Title: lines', 'When: 2026-12-12 21:00\nTitle: x\nTitle: z\nText: y\n'],
  ];
  for (const [label, why, file] of bad) {
    const { messages, problems } = parseMessages(file + '\n' + block('2027-01-01 21:00', 'Good one'));
    assert.deepEqual(messages.map((m) => m.title), ['Good one'], why);
    assert.equal(problems.length, 1, why);
    assert.ok(problems[0].startsWith(label + ':'), why + ' → ' + problems[0]);
  }
  // Two messages at the same minute: the second is left out.
  const twice = parseMessages(block('2026-12-12 21:00', 'One') + '\n' + block('2026-12-12 21:00', 'Two'));
  assert.deepEqual(twice.messages.map((m) => m.title), ['One']);
  assert.equal(twice.problems.length, 1);
});

test('the title and text limits are the ones the phone can show', async () => {
  const { MAX_TITLE, MAX_TEXT } = await load('schedule.js');
  assert.equal(MAX_TITLE, 50);
  assert.equal(MAX_TEXT, 120);
});


// ==========================================================================
// 2. TURNING ON
// ==========================================================================

check('with the setup unfinished, the key address says 503 and subscribing is refused', async () => {
  const phone = await pretendPhone(1);
  for (const missing of ['DB', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY']) {
    const env = await newEnv();
    delete env[missing];
    const key = await get(env, '/api/push/key');
    assert.equal(key.status, 503, missing);
    assert.deepEqual(JSON.parse(key.text), { ok: false });
    const service = pretendPushService();
    try {
      assert.equal((await post(env, '/api/push/subscribe', phone.asBrowserSends())).status, 503, missing);
      assert.equal(service.sent.length, 0);
    } finally { service.stop(); }
  }
});

check('the key address gives the public key, and never the private one', async () => {
  const env = await newEnv();
  const key = await get(env, '/api/push/key');
  assert.equal(key.status, 200);
  assert.deepEqual(JSON.parse(key.text), { ok: true, key: env.VAPID_PUBLIC_KEY });
  assert.ok(!key.text.includes(env.VAPID_PRIVATE_KEY));
});

check('a good phone is saved, gets one welcome note it can open, and nothing else is kept', async () => {
  const env = await newEnv();
  const service = pretendPushService();
  try {
    const phone = await pretendPhone(1);
    const answer = await post(env, '/api/push/subscribe', phone.asBrowserSends());
    assert.equal(answer.status, 200);
    assert.deepEqual(answer.body, { ok: true, welcome: true });

    const rows = env.DB.rows('SELECT endpoint, p256dh, auth, added_at FROM push_subscriptions');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].endpoint, phone.endpoint);
    assert.equal(rows[0].p256dh, phone.p256dh);
    assert.equal(rows[0].auth, phone.auth);
    assert.deepEqual(Object.keys(rows[0]).sort(), ['added_at', 'auth', 'endpoint', 'p256dh'], 'no name, email, city or page');

    assert.equal(service.sent.length, 1);
    assert.equal(service.sent[0].url, phone.endpoint);
    const welcome = await openLikeThePhone(phone, service.sent[0]);
    assert.equal(welcome.title, 'Notifications are on');
    assert.equal(welcome.url, '/app/#notifications');
    assert.ok(welcome.body.length > 0 && welcome.body.length <= 120);
  } finally { service.stop(); }
});

check('the same phone again is refreshed and gets no second welcome', async () => {
  const env = await newEnv();
  const service = pretendPushService();
  try {
    const phone = await pretendPhone(1);
    await post(env, '/api/push/subscribe', phone.asBrowserSends());
    const again = await post(env, '/api/push/subscribe', phone.asBrowserSends());
    assert.deepEqual(again.body, { ok: true, welcome: false });
    assert.equal(env.DB.rows('SELECT * FROM push_subscriptions').length, 1);
    assert.equal(service.sent.length, 1, 'only the first welcome');
  } finally { service.stop(); }
});

check('a phone whose address the browser changed by itself ("quiet") is kept, with no welcome', async () => {
  const env = await newEnv();
  const service = pretendPushService();
  try {
    const phone = await pretendPhone(1);
    const answer = await post(env, '/api/push/subscribe', { ...phone.asBrowserSends(), quiet: true });
    assert.deepEqual(answer.body, { ok: true, welcome: false });
    assert.equal(env.DB.rows('SELECT * FROM push_subscriptions').length, 1);
    assert.equal(service.sent.length, 0);
  } finally { service.stop(); }
});

check('rubbish, other push addresses and a post from another website save nothing and send nothing', async () => {
  const env = await newEnv();
  const service = pretendPushService();
  try {
    const phone = await pretendPhone(1);
    const good = phone.asBrowserSends();
    const cases = [
      [{ ...good, endpoint: 'https://evil.example/push' }, undefined, 400],
      [{ ...good, endpoint: 'http://fcm.googleapis.com/x' }, undefined, 400],
      [{ ...good, keys: { ...good.keys, auth: 'AAAA' } }, undefined, 400],
      [{ endpoint: good.endpoint }, undefined, 400],
      ['not json', undefined, 400],
      ['x'.repeat(5000), undefined, 400],
      [good, { Origin: 'https://evil.example' }, 403],
    ];
    for (const [payload, headers, status] of cases) {
      assert.equal((await post(env, '/api/push/subscribe', payload, headers)).status, status, JSON.stringify(payload).slice(0, 60));
    }
    assert.equal(env.DB.rows('SELECT * FROM push_subscriptions').length, 0);
    assert.equal(service.sent.length, 0);
    assert.equal((await get(env, '/api/push/subscribe')).status, 405, 'GET is not a way in');
  } finally { service.stop(); }
});

check('a phone that cannot be reached is not kept, and the visitor is told it did not work', async () => {
  for (const status of [410, 404, 401, 500, 'throw']) {
    const env = await newEnv();
    const phone = await pretendPhone(1);
    const service = pretendPushService({ [phone.endpoint]: status });
    try {
      const answer = await post(env, '/api/push/subscribe', phone.asBrowserSends());
      assert.equal(answer.status, 502, String(status));
      assert.deepEqual(answer.body, { ok: false });
      assert.equal(env.DB.rows('SELECT * FROM push_subscriptions').length, 0, String(status));
    } finally { service.stop(); }
  }
});


// ==========================================================================
// 3. TURNING OFF
// ==========================================================================

check('turning off deletes the phone\'s row; other phones stay; an unknown phone is no problem', async () => {
  const env = await newEnv();
  const service = pretendPushService();
  try {
    const one = await pretendPhone(1);
    const two = await pretendPhone(2);
    await post(env, '/api/push/subscribe', one.asBrowserSends());
    await post(env, '/api/push/subscribe', two.asBrowserSends());
    assert.deepEqual((await post(env, '/api/push/unsubscribe', { endpoint: one.endpoint })).body, { ok: true });
    assert.deepEqual(env.DB.rows('SELECT endpoint FROM push_subscriptions').map((r) => r.endpoint), [two.endpoint]);
    assert.equal((await post(env, '/api/push/unsubscribe', { endpoint: 'https://fcm.googleapis.com/never' })).status, 200);
    assert.equal((await post(env, '/api/push/unsubscribe', { nothing: 1 })).status, 400);
    assert.equal((await post(env, '/api/push/unsubscribe', { endpoint: two.endpoint }, { Origin: 'https://evil.example' })).status, 403);
    assert.equal(env.DB.rows('SELECT * FROM push_subscriptions').length, 1);
  } finally { service.stop(); }
});


// ==========================================================================
// 4. THE SENDER
// ==========================================================================

// Puts n pretend phones straight into the table (without a welcome).
async function addPhones(env, n) {
  const phones = [];
  for (let i = 1; i <= n; i++) {
    const phone = await pretendPhone(i);
    env.DB.db.prepare('INSERT INTO push_subscriptions (endpoint, p256dh, auth) VALUES (?, ?, ?)').run(phone.endpoint, phone.p256dh, phone.auth);
    phones.push(phone);
  }
  return phones;
}

const NINE_PM = '2026-12-12 21:00';

check('nothing due: no database call and no outside call, and a message not due yet is left alone', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  await addPhones(env, 3);
  env.DB.calls = 0;
  const service = pretendPushService();
  try {
    await sendDueNotifications(env, await indiaTime('2026-12-12 20:59'), block(NINE_PM));
    await sendDueNotifications(env, await indiaTime(NINE_PM), '# only notes\n');
    await sendDueNotifications(env, await indiaTime(NINE_PM), '');
    assert.equal(env.DB.calls, 0);
    assert.equal(service.sent.length, 0);
  } finally { service.stop(); }
});

check('with the keys or database missing the sender does nothing and does not crash', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const service = pretendPushService();
  try {
    for (const missing of ['DB', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY']) {
      const env = await newEnv();
      delete env[missing];
      await sendDueNotifications(env, await indiaTime(NINE_PM), block(NINE_PM));
    }
    assert.equal(service.sent.length, 0);
  } finally { service.stop(); }
});

check('a due message reaches every phone once, in words each phone can open, and the log says so', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  const phones = await addPhones(env, 5);
  const service = pretendPushService();
  try {
    const now = await indiaTime(NINE_PM);
    await sendDueNotifications(env, now, block(NINE_PM));
    assert.equal(service.sent.length, 5);
    // The notes go out side by side, so they may arrive in any order: each
    // is matched to its phone by address, and only that phone can open it.
    for (const phone of phones) {
      const mine = service.sent.find((one) => one.url === phone.endpoint);
      assert.ok(mine, phone.endpoint);
      assert.deepEqual(await openLikeThePhone(phone, mine),
        { title: 'Is EPF halal?', body: 'The short answer.', url: '/instruments/epf/' });
    }
    const [log] = env.DB.rows('SELECT * FROM push_sends');
    assert.equal(log.message_id, NINE_PM);
    assert.equal(log.sent, 5);
    assert.equal(log.gone + log.failed, 0);
    assert.equal(log.done, 1, 'fewer than a full round: finished at once');

    // The next minutes: nothing more goes out.
    await sendDueNotifications(env, now + 60000, block(NINE_PM));
    await sendDueNotifications(env, now + 120000, block(NINE_PM));
    assert.equal(service.sent.length, 5);
  } finally { service.stop(); }
});

check('rounds of 35: 80 phones take three wake-ups, each inside the free limit of 50 calls, nobody twice', async () => {
  const { sendDueNotifications, PHONES_PER_ROUND } = await load('sender.js');
  assert.equal(PHONES_PER_ROUND, 35);
  const env = await newEnv();
  await addPhones(env, 80);
  const service = pretendPushService();
  try {
    const start = await indiaTime(NINE_PM);
    const perWakeUp = [];
    for (let minute = 0; minute < 5; minute++) {
      const sentBefore = service.sent.length;
      env.DB.calls = 0;
      await sendDueNotifications(env, start + minute * 60000, block(NINE_PM));
      perWakeUp.push(service.sent.length - sentBefore);
      assert.ok(env.DB.calls + (service.sent.length - sentBefore) <= 50,
        'wake-up ' + minute + ' used ' + (env.DB.calls + service.sent.length - sentBefore) + ' calls');
    }
    assert.deepEqual(perWakeUp, [35, 35, 10, 0, 0]);
    assert.equal(new Set(service.sent.map((s) => s.url)).size, 80, 'every phone once');
    assert.equal(env.DB.rows('SELECT done FROM push_sends')[0].done, 1);
  } finally { service.stop(); }
});

check('a round that is an exact multiple of 35 still ends by itself', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  await addPhones(env, 35);
  const service = pretendPushService();
  try {
    const start = await indiaTime(NINE_PM);
    await sendDueNotifications(env, start, block(NINE_PM));
    assert.equal(env.DB.rows('SELECT done FROM push_sends')[0].done, 0);
    await sendDueNotifications(env, start + 60000, block(NINE_PM));
    assert.equal(env.DB.rows('SELECT done FROM push_sends')[0].done, 1);
    assert.equal(service.sent.length, 35);
  } finally { service.stop(); }
});

check('a phone that has gone is forgotten, a failed one is kept and counted, the others get the note', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  const phones = await addPhones(env, 4);
  const service = pretendPushService({ [phones[1].endpoint]: 410, [phones[2].endpoint]: 404, [phones[3].endpoint]: 503 });
  try {
    await sendDueNotifications(env, await indiaTime(NINE_PM), block(NINE_PM));
    const [log] = env.DB.rows('SELECT * FROM push_sends');
    assert.equal(log.sent, 1);
    assert.equal(log.gone, 2);
    assert.equal(log.failed, 1);
    assert.deepEqual(env.DB.rows('SELECT endpoint FROM push_subscriptions ORDER BY id').map((r) => r.endpoint),
      [phones[0].endpoint, phones[3].endpoint]);
  } finally { service.stop(); }
});

check('a message more than 3 hours late is skipped, never sent late; one within 3 hours still goes', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  await addPhones(env, 2);
  const service = pretendPushService();
  try {
    const start = await indiaTime(NINE_PM);
    await sendDueNotifications(env, start + 3 * 3600 * 1000 + 60000, block(NINE_PM));
    assert.equal(service.sent.length, 0);
    assert.equal(env.DB.rows('SELECT * FROM push_sends').length, 0);
    await sendDueNotifications(env, start + 3 * 3600 * 1000, block(NINE_PM));
    assert.equal(service.sent.length, 2);
  } finally { service.stop(); }
});

check('two messages due together go out one after the other, oldest first', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  await addPhones(env, 2);
  const service = pretendPushService();
  try {
    const list = block('2026-12-12 21:00', 'First') + '\n' + block('2026-12-12 21:05', 'Second');
    const now = await indiaTime('2026-12-12 21:06');
    await sendDueNotifications(env, now, list);
    await sendDueNotifications(env, now + 60000, list);
    await sendDueNotifications(env, now + 120000, list);
    assert.deepEqual(env.DB.rows('SELECT message_id, sent, done FROM push_sends ORDER BY message_id'), [
      { message_id: '2026-12-12 21:00', sent: 2, done: 1 },
      { message_id: '2026-12-12 21:05', sent: 2, done: 1 },
    ]);
    assert.equal(service.sent.length, 4);
  } finally { service.stop(); }
});

check('two wake-ups at the same moment cannot send to the same phones twice', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  await addPhones(env, 10);
  const service = pretendPushService();
  try {
    const now = await indiaTime(NINE_PM);
    await Promise.all([
      sendDueNotifications(env, now, block(NINE_PM)),
      sendDueNotifications(env, now, block(NINE_PM)),
    ]);
    assert.equal(new Set(service.sent.map((s) => s.url)).size, service.sent.length, 'no phone twice');
    assert.equal(service.sent.length, 10);
  } finally { service.stop(); }
});

check('a phone that turned on after the message started still gets it, and one that turned off does not', async () => {
  const { sendDueNotifications } = await load('sender.js');
  const env = await newEnv();
  const phones = await addPhones(env, 70);
  const service = pretendPushService();
  try {
    const start = await indiaTime(NINE_PM);
    await sendDueNotifications(env, start, block(NINE_PM));                       // phones 1–35
    env.DB.db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(phones[40].endpoint);   // turned off
    await sendDueNotifications(env, start + 60000, block(NINE_PM));               // 36–70 except one
    assert.equal(service.sent.length, 69);
    assert.ok(!service.sent.some((s) => s.url === phones[40].endpoint));
  } finally { service.stop(); }
});


// ==========================================================================
// 5. THE TIMERS
// ==========================================================================

check('the every-minute timer runs the sender; the monthly timer still runs only the clean-up', async () => {
  const worker = await loadHelper();
  const env = await newEnv();
  env.DB.db.prepare("INSERT INTO questions (topic, question, email, asked_at) VALUES ('Zakat', 'old', 'a@b.co', datetime('now', '-12 months'))").run();
  const service = pretendPushService();
  try {
    const waiting = [];
    const context = { waitUntil: (promise) => waiting.push(promise) };
    // Every minute: the real notifications.txt has nothing due (its examples are notes), so nothing goes out.
    await worker.scheduled({ cron: '* * * * *' }, env, context);
    await Promise.all(waiting);
    assert.equal(service.sent.length, 0);
    assert.equal(env.DB.rows('SELECT * FROM questions').length, 1, 'the sender never cleans up');
    // Monthly: the old question goes.
    await worker.scheduled({ cron: '17 3 1 * *' }, env, context);
    await Promise.all(waiting);
    assert.equal(env.DB.rows('SELECT * FROM questions').length, 0);
  } finally { service.stop(); }
});

check('the monthly clean-up still works on a database made before the notification tables', async () => {
  const worker = await loadHelper();
  const env = await newEnv();
  env.DB.db.exec('DROP TABLE push_sends; DROP TABLE push_subscriptions;');
  env.DB.db.prepare("INSERT INTO questions (topic, question, email, asked_at) VALUES ('Zakat', 'old', 'a@b.co', datetime('now', '-12 months'))").run();
  const waiting = [];
  await worker.scheduled({ cron: '17 3 1 * *' }, env, { waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);
  assert.equal(env.DB.rows('SELECT * FROM questions').length, 0);
});

check('the monthly clean-up forgets send-log rows older than 400 days only', async () => {
  const worker = await loadHelper();
  const env = await newEnv();
  env.DB.db.exec("INSERT INTO push_sends (message_id, started_at) VALUES ('old', datetime('now', '-401 days')), ('new', datetime('now', '-399 days'))");
  const waiting = [];
  await worker.scheduled({ cron: '17 3 1 * *' }, env, { waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);
  assert.deepEqual(env.DB.rows('SELECT message_id FROM push_sends'), [{ message_id: 'new' }]);
});


// ==========================================================================
// 6. THE EXPORT AND THE COUNTS
// ==========================================================================

check('/api/export?table=push shows the send log and the phone count, and never an address', async () => {
  const env = await newEnv({ EXPORT_KEY: 'export-key-0123456789abc' });
  const phones = await addPhones(env, 3);
  env.DB.db.exec("INSERT INTO push_sends (message_id, sent, gone, failed, done) VALUES ('2026-12-12 21:00', 2, 1, 0, 1)");
  const wrong = await get(env, '/api/export?key=nope&table=push');
  assert.equal(wrong.status, 404);
  const right = await get(env, '/api/export?key=export-key-0123456789abc&table=push');
  assert.equal(right.status, 200);
  assert.match(right.text, /"message_id","started_at_utc","sent","gone","failed","done"/);
  assert.match(right.text, /"\(phones on the list now\)","","3"/);
  assert.match(right.text, /"2026-12-12 21:00","[^"]+","2","1","0","yes"/);
  for (const phone of phones) assert.ok(!right.text.includes(phone.endpoint));
});

check('the six new counter names are accepted, and unknown ones still are not', async () => {
  const env = await newEnv();
  for (const name of ['install_shown', 'install_yes', 'notify_shown', 'notify_on', 'notify_off', 'notify_open']) {
    assert.equal((await post(env, '/api/count', { name, page: '/zakat/' })).status, 204, name);
  }
  assert.equal((await post(env, '/api/count', { name: 'notify_everything', page: '/zakat/' })).status, 400);
  assert.equal(env.DB.rows("SELECT name FROM counts WHERE name LIKE 'notify%' OR name LIKE 'install%'").length, 6);
});


// ==========================================================================
// 7. THE FILE YOU EDIT
// ==========================================================================

test('worker/notifications.txt has no mistakes in it, and its examples are only notes', async () => {
  const { parseMessages } = await load('schedule.js');
  const file = fs.readFileSync(path.join(SITE, 'worker', 'notifications.txt'), 'utf8');
  const { problems } = parseMessages(file);
  assert.deepEqual(problems, []);
  // The two examples in the file's own explanation start with "#": a copy
  // of them with the "#" taken off must read as good messages.
  const uncommented = file.split('\n').filter((line) => /^# (When|Title|Text|Open):/.test(line)).map((line) => line.slice(2)).join('\n');
  const examples = parseMessages(uncommented.replace(/(Open:.*)\n(When:)/g, '$1\n\n$2'));
  assert.deepEqual(examples.problems, []);
  assert.ok(examples.messages.length >= 2);
});
