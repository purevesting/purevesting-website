/* ==========================================================================
   TESTS FOR THE HELPER — worker/index.js (step 2.7)
   Run every test with:   node --test tests/

   The helper is a Cloudflare Worker. Here it runs on this computer, with
   no internet and no Cloudflare account:
     - the database (D1) is a real SQLite database kept in memory (Node's
       own "node:sqlite"), set up by worker/schema.sql, the same file you
       paste into Cloudflare;
     - Cloudflare Turnstile and Resend are pretend: the test says what each
       would answer, and keeps what the helper sent them.
   What is checked:
     1. /api/ask: a good question is saved with its topic and date, you get
        one email (topic first in the subject, "Reply" goes to the asker),
        the asker gets the automatic reply in the words of
        worker/auto-reply.txt, and "ask_sent" is counted.
     2. The reply with no first name has no "[name]" and no stray space.
     3. Nothing is saved for a robot, a wrong topic, a bad email,
        an empty or a too-long question, or a post from another
        website; one question a minute for one address, and a failed
        question gives the turn back.
     4. If Resend fails the visitor gets the plain message with your email
        address, and the saved row says it was not emailed. If the database
        fails, the email to you still goes, and says so.
     5. /api/count: only the fixed names, only a clean page address (never
        "?q=…"), adds up per day.
     6. /api/export: "not found" without the right key (or with a key
        shorter than 16 letters), the CSV with the right one, formulas
        defused, quotes doubled, nothing kept in any cache.
     7. The monthly clean-up deletes questions older than 11 months (so none
        is kept longer than the 12 months the privacy page says, even though
        it runs only once a month), keeps younger ones, and does nothing
        (without a crash) when the database is not switched on yet.
     8. Any other /api/ address says "not found".
   Needs Node 22 or newer ("node:sqlite"); on older Node these tests say
   so and skip. Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SITE = path.join(__dirname, '..');
const SCHEMA = fs.readFileSync(path.join(SITE, 'worker', 'schema.sql'), 'utf8');
const AUTO_REPLY = fs.readFileSync(path.join(SITE, 'worker', 'auto-reply.txt'), 'utf8');

// Node 22 or newer has node:sqlite. Older Node: say so, and skip.
let DatabaseSync = null;
try { ({ DatabaseSync } = require('node:sqlite')); } catch (problem) { /* skipped below */ }
const canRun = DatabaseSync !== null;
if (!canRun) console.log('# tests/worker.test.js skipped: it needs Node 22 or newer (node:sqlite).');
const check = canRun ? test : test.skip;


// ---------- A pretend D1, made of a real SQLite database ----------------

// What D1 gives back from run() and all(): { results, meta: { changes, last_row_id } }.
class PretendStatement {
  constructor(db, sql, values) { this.db = db; this.sql = sql; this.values = values || []; }
  bind(...values) { return new PretendStatement(this.db, this.sql, values); }
  async run() { return this.runNow(); }
  async all() { return this.runNow(); }
  runNow() {
    const statement = this.db.prepare(this.sql);
    if (/^\s*select/i.test(this.sql)) {
      return { results: statement.all(...this.values), meta: { changes: 0 } };
    }
    const done = statement.run(...this.values);
    return { results: [], meta: { changes: Number(done.changes), last_row_id: Number(done.lastInsertRowid) } };
  }
}

class PretendD1 {
  constructor() { this.db = new DatabaseSync(':memory:'); this.db.exec(SCHEMA); }
  prepare(sql) { return new PretendStatement(this.db, sql); }
  async batch(statements) { return statements.map((statement) => statement.runNow()); }
  rows(sql) { return this.db.prepare(sql).all().map((row) => ({ ...row })); }
}


// ---------- The helper itself, loaded as Cloudflare would --------------

// worker/index.js imports ./auto-reply.txt as text. Cloudflare's tool does
// that for a real deploy; here a tiny hook does the same.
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


// ---------- Pretend Turnstile and Resend ---------------------------------

// Replaces the global fetch for one test. `answers` says what each service
// answers; `sent` collects what the helper sent them.
function pretendServices(answers) {
  const original = globalThis.fetch;
  const sent = { turnstile: [], emails: [] };
  const settings = Object.assign({ human: true, resendStatus: 200 }, answers || {});
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://challenges.cloudflare.com/turnstile/v0/siteverify')) {
      sent.turnstile.push({ secret: init.body.get('secret'), response: init.body.get('response'), remoteip: init.body.get('remoteip') });
      return new Response(JSON.stringify({ success: settings.human }), { status: 200 });
    }
    if (String(url) === 'https://api.resend.com/emails') {
      const message = JSON.parse(init.body);
      sent.emails.push({ message, authorization: init.headers.Authorization });
      return new Response(JSON.stringify(settings.resendStatus === 200 ? { id: 'email-' + sent.emails.length } : { name: 'error' }),
        { status: settings.resendStatus });
    }
    throw new Error('The helper called an address the test does not know: ' + url);
  };
  return { sent, stop: () => { globalThis.fetch = original; } };
}

const SECRETS = { TURNSTILE_SECRET: 'turnstile-secret-for-tests', RESEND_API_KEY: 're_test_key', EXPORT_KEY: 'export-key-0123456789abc' };
const SITE_ORIGIN = 'https://purevesting.com';

function newEnv(extra) { return Object.assign({ DB: new PretendD1() }, SECRETS, extra || {}); }

// A good question; `changes` replaces parts of it.
function goodQuestion(changes) {
  return Object.assign({
    question: 'I am salaried and my employer cuts PF. Is that halal?',
    email: 'aisha@example.com', topic: 'PF or NPS', name: 'Aisha', who: 'salaried', city: 'Pune',
    token: 'good-token',
  }, changes || {});
}

// Sends a POST to the helper and gives back { status, body }.
async function post(env, address, payload, headers) {
  const worker = await loadHelper();
  const request = new Request(SITE_ORIGIN + address, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json', Origin: SITE_ORIGIN, 'CF-Connecting-IP': '203.0.113.7' }, headers || {}),
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });
  const response = await worker.fetch(request, env);
  const text = await response.text();
  let body = null;
  try { body = JSON.parse(text); } catch (problem) { body = text; }
  return { status: response.status, body, response };
}

async function get(env, address) {
  const worker = await loadHelper();
  const response = await worker.fetch(new Request(SITE_ORIGIN + address), env);
  // text() drops a byte-order mark, so the raw first bytes are kept too.
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { status: response.status, text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes), firstBytes: Array.from(bytes.slice(0, 3)), response };
}


// ==========================================================================
// 1. A GOOD QUESTION
// ==========================================================================

check('a good question is saved, you are emailed, and the asker gets the automatic reply', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    const answer = await post(env, '/api/ask', goodQuestion());
    assert.equal(answer.status, 200);
    assert.deepEqual(answer.body, { ok: true });

    // Saved, with its topic and the date.
    const rows = env.DB.rows('SELECT * FROM questions');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].topic, 'PF or NPS');
    assert.equal(rows[0].question, 'I am salaried and my employer cuts PF. Is that halal?');
    assert.equal(rows[0].email, 'aisha@example.com');
    assert.equal(rows[0].who, 'salaried');
    assert.equal(rows[0].city, 'Pune');
    assert.match(rows[0].asked_at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    assert.equal(rows[0].notified, 1);
    assert.equal(rows[0].replied, 1);

    // Turnstile was asked with the secret, the token and the address.
    assert.deepEqual(services.sent.turnstile, [{ secret: SECRETS.TURNSTILE_SECRET, response: 'good-token', remoteip: '203.0.113.7' }]);

    // Two emails, both with the key, both plain text.
    assert.equal(services.sent.emails.length, 2);
    for (const { message, authorization } of services.sent.emails) {
      assert.equal(authorization, 'Bearer re_test_key');
      assert.equal(typeof message.text, 'string');
      assert.equal(message.html, undefined);
    }
    const toYou = services.sent.emails.map((e) => e.message).find((m) => m.to[0] === 'salam@purevesting.com');
    const toAsker = services.sent.emails.map((e) => e.message).find((m) => m.to[0] === 'aisha@example.com');

    // The email to you: the topic first in the subject; "Reply" goes to the asker.
    assert.equal(toYou.subject, '[PF or NPS] New question from Aisha');
    assert.equal(toYou.reply_to, 'aisha@example.com');
    assert.match(toYou.from, /@purevesting\.com>$/);
    assert.match(toYou.text, /Topic: PF or NPS/);
    assert.match(toYou.text, /I am salaried and my employer cuts PF/);

    // The automatic reply: Moin's words, with the name in.
    assert.equal(toAsker.reply_to, 'salam@purevesting.com');
    assert.match(toAsker.from, /<salam@purevesting\.com>$/);
    assert.equal(toAsker.subject, 'Your question has reached me');
    assert.match(toAsker.text, /^Wa alaikum salam Aisha\./);
    assert.ok(toAsker.text.includes('Your question has reached me. I read every question myself and I reply within 48 hours.'));
    assert.ok(toAsker.text.includes('— Moin, Purevesting.'));
    assert.ok(!toAsker.text.includes('[name]'));
    assert.ok(!toAsker.text.startsWith('Subject:'));

    // "ask_sent" counted, with no person in it.
    const counts = env.DB.rows('SELECT name, page, n FROM counts');
    assert.deepEqual(counts, [{ name: 'ask_sent', page: '/ask/', n: 1 }]);
  } finally { services.stop(); }
});

// Step 2.9 (MAS, 23 Dec 2026): the form has no ticks. This one would fail if
// the helper asked for one again, or if the page grew a tick box.
check('no tick is needed: the page has none, and an older database or page still works', async () => {
  const page = fs.readFileSync(path.join(SITE, 'ask', 'index.html'), 'utf8');
  const form = page.slice(page.indexOf('id="ask-form"'), page.indexOf('</form>'));
  const boxes = (form.match(/type="checkbox"[^>]*>/g) || []).filter((box) => !box.includes('botcheck'));
  assert.deepEqual(boxes, []);

  // A database made before the ticks went has two more columns, and a page
  // saved on a phone may still send the two old fields.
  const env = newEnv();
  await env.DB.prepare('ALTER TABLE questions ADD COLUMN may_show INTEGER NOT NULL DEFAULT 0').run();
  await env.DB.prepare('ALTER TABLE questions ADD COLUMN agreed INTEGER NOT NULL DEFAULT 1').run();
  const services = pretendServices();
  try {
    const answer = await post(env, '/api/ask', goodQuestion({ mayShow: false, agree: false }));
    assert.equal(answer.status, 200);
    assert.equal(env.DB.rows('SELECT * FROM questions').length, 1);
  } finally { services.stop(); }
});

check('the words of the reply come from worker/auto-reply.txt, unchanged', () => {
  // MAS's words (the file may lay them out in lines). The careful PS went on
  // 23 Dec 2026 (step 2.9).
  const flat = AUTO_REPLY.replace(/\s+/g, ' ');
  assert.ok(flat.includes('Wa alaikum salam [name]. Your question has reached me. I read every question myself and I reply within 48 hours. — Moin, Purevesting.'));
});

check('with no first name the reply has no "[name]" and no stray space', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    await post(env, '/api/ask', goodQuestion({ name: '' }));
    const toAsker = services.sent.emails.map((e) => e.message).find((m) => m.to[0] === 'aisha@example.com');
    assert.match(toAsker.text, /^Wa alaikum salam\./);
    assert.ok(!toAsker.text.includes('[name]'));
    const toYou = services.sent.emails.map((e) => e.message).find((m) => m.to[0] === 'salam@purevesting.com');
    assert.equal(toYou.subject, '[PF or NPS] New question from a reader');
  } finally { services.stop(); }
});

check('each of the eight topics is accepted, and "I am…" and the city are optional', async () => {
  const topics = ['Loan or debt', 'Halal bank', 'Where to invest', 'PF or NPS', 'Insurance', 'Zakat', 'Work from home', 'Other'];
  const services = pretendServices();
  try {
    for (const topic of topics) {
      const env = newEnv();
      const answer = await post(env, '/api/ask', goodQuestion({ topic, who: '', city: '', name: '' }));
      assert.equal(answer.status, 200, topic);
      assert.equal(env.DB.rows('SELECT topic, who, city FROM questions')[0].topic, topic);
    }
  } finally { services.stop(); }
});


// ==========================================================================
// 2. WHAT IS REFUSED
// ==========================================================================

const refused = [
  ['an unknown topic', { topic: 'Cars' }, /pick a topic/],
  ['no topic', { topic: '' }, /pick a topic/],
  ['an email that is not an email', { email: 'not-an-email' }, /email address/],
  ['no email', { email: '' }, /email address/],
  ['an empty question', { question: '   ' }, /write your question/],
  ['a question of 3,001 letters', { question: 'a'.repeat(3001) }, /longer than 3,000/],
];
for (const [label, changes, words] of refused) {
  check('refused, and nothing saved or sent: ' + label, async () => {
    const env = newEnv();
    const services = pretendServices();
    try {
      const answer = await post(env, '/api/ask', goodQuestion(changes));
      assert.equal(answer.status, 400);
      assert.equal(answer.body.ok, false);
      assert.match(answer.body.message, words);
      assert.ok(answer.body.message.includes('salam@purevesting.com'), 'every message carries the email address');
      assert.equal(env.DB.rows('SELECT * FROM questions').length, 0);
      assert.equal(services.sent.emails.length, 0);
    } finally { services.stop(); }
  });
}

check('a question of exactly 3,000 letters is accepted', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    const answer = await post(env, '/api/ask', goodQuestion({ question: 'a'.repeat(3000) }));
    assert.equal(answer.status, 200);
  } finally { services.stop(); }
});

check('a robot (Turnstile says no) is refused, and nothing is saved or sent', async () => {
  const env = newEnv();
  const services = pretendServices({ human: false });
  try {
    const answer = await post(env, '/api/ask', goodQuestion());
    assert.equal(answer.status, 400);
    assert.match(answer.body.message, /human check/);
    assert.ok(answer.body.message.includes('salam@purevesting.com'));
    assert.equal(env.DB.rows('SELECT * FROM questions').length, 0);
    assert.equal(services.sent.emails.length, 0);
  } finally { services.stop(); }
});

check('no human-check token at all is refused without asking Turnstile', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    const answer = await post(env, '/api/ask', goodQuestion({ token: '' }));
    assert.equal(answer.status, 400);
    assert.equal(services.sent.turnstile.length, 0);
  } finally { services.stop(); }
});

check('a post from another website is refused', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    const answer = await post(env, '/api/ask', goodQuestion(), { Origin: 'https://evil.example' });
    assert.equal(answer.status, 403);
    assert.equal(env.DB.rows('SELECT * FROM questions').length, 0);
  } finally { services.stop(); }
});

check('not JSON, or not a post, is refused', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    assert.equal((await post(env, '/api/ask', 'just words')).status, 400);
    assert.equal((await post(env, '/api/ask', '[1,2]')).status, 400);
    assert.equal((await get(env, '/api/ask')).status, 405);
  } finally { services.stop(); }
});

check('one question a minute from one address; another address is fine', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    assert.equal((await post(env, '/api/ask', goodQuestion())).status, 200);
    const second = await post(env, '/api/ask', goodQuestion({ question: 'A second one' }));
    assert.equal(second.status, 429);
    assert.match(second.body.message, /One question a minute/);
    assert.ok(second.body.message.includes('salam@purevesting.com'));
    const other = await post(env, '/api/ask', goodQuestion({ question: 'From someone else' }), { 'CF-Connecting-IP': '198.51.100.9' });
    assert.equal(other.status, 200);
    assert.equal(env.DB.rows('SELECT * FROM questions').length, 2);

    // Only a scrambled code of the address is kept, never the address.
    const kept = env.DB.rows('SELECT who FROM ask_limits').map((row) => row.who).join(' ');
    assert.ok(!kept.includes('203.0.113.7') && !kept.includes('198.51.100.9'));
    assert.match(kept, /^[0-9a-f]{64} [0-9a-f]{64}$/);

    // A minute later the same address may ask again.
    env.DB.db.prepare('UPDATE ask_limits SET at = at - 61').run();
    assert.equal((await post(env, '/api/ask', goodQuestion({ question: 'A minute later' }))).status, 200);
  } finally { services.stop(); }
});


// ==========================================================================
// 3. WHEN SOMETHING FAILS
// ==========================================================================

check('if Resend fails: the plain message with your address, the row says "not emailed", and the turn is given back', async () => {
  const env = newEnv();
  const services = pretendServices({ resendStatus: 500 });
  try {
    const answer = await post(env, '/api/ask', goodQuestion());
    assert.equal(answer.status, 502);
    assert.equal(answer.body.ok, false);
    assert.ok(answer.body.message.includes('salam@purevesting.com'));
    assert.ok(!/error|exception|stack|undefined/i.test(answer.body.message));
    const row = env.DB.rows('SELECT notified, replied FROM questions')[0];
    assert.deepEqual({ ...row }, { notified: 0, replied: 0 });
    assert.equal(env.DB.rows('SELECT * FROM ask_limits').length, 0, 'the turn is given back');
    assert.equal(env.DB.rows('SELECT * FROM counts').length, 0, 'a failed question is not counted as sent');
  } finally { services.stop(); }
});

check('if only the automatic reply fails, the question still counts as sent', async () => {
  const env = newEnv();
  const original = globalThis.fetch;
  const services = pretendServices();
  const pretend = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url) === 'https://api.resend.com/emails' && JSON.parse(init.body).to[0] === 'aisha@example.com') {
      return new Response('{}', { status: 422 });
    }
    return pretend(url, init);
  };
  try {
    const answer = await post(env, '/api/ask', goodQuestion());
    assert.equal(answer.status, 200);
    const row = env.DB.rows('SELECT notified, replied FROM questions')[0];
    assert.deepEqual({ ...row }, { notified: 1, replied: 0 });
  } finally { globalThis.fetch = original; services.stop(); }
});

check('if the database fails to save, the email to you still goes, and says it is the only copy', async () => {
  const env = newEnv();
  env.DB.db.exec('DROP TABLE questions');
  const services = pretendServices();
  try {
    const answer = await post(env, '/api/ask', goodQuestion());
    assert.equal(answer.status, 200);
    const toYou = services.sent.emails.map((e) => e.message).find((m) => m.to[0] === 'salam@purevesting.com');
    assert.match(toYou.text, /Saved in the database: NO/);
  } finally { services.stop(); }
});

check('a missing secret or database says "not working right now" and sends nothing', async () => {
  const services = pretendServices();
  try {
    for (const missing of ['RESEND_API_KEY', 'TURNSTILE_SECRET', 'DB']) {
      const env = newEnv();
      delete env[missing];
      const answer = await post(env, '/api/ask', goodQuestion());
      assert.equal(answer.status, 503, missing);
      assert.match(answer.body.message, /not working right now/);
      assert.ok(answer.body.message.includes('salam@purevesting.com'));
    }
    assert.equal(services.sent.emails.length, 0);
  } finally { services.stop(); }
});

check('Turnstile or Resend being unreachable gives the plain message, never a crash', async () => {
  const env = newEnv();
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('no internet'); };
  try {
    const answer = await post(env, '/api/ask', goodQuestion());
    assert.equal(answer.status, 400);
    assert.ok(answer.body.message.includes('salam@purevesting.com'));
  } finally { globalThis.fetch = original; }
});


// ==========================================================================
// 4. COUNTING
// ==========================================================================

check('/api/count adds up per day, per name and per page', async () => {
  const env = newEnv();
  for (let i = 0; i < 3; i++) assert.equal((await post(env, '/api/count', { name: 'tool_result', page: '/zakat-calculator/' })).status, 204);
  assert.equal((await post(env, '/api/count', { name: 'join_tap', page: '/' })).status, 204);
  assert.equal((await post(env, '/api/count', { name: 'tool_result', page: '/loan-calculator/' })).status, 204);
  const rows = env.DB.rows('SELECT name, page, n FROM counts ORDER BY name, page');
  assert.deepEqual(rows.map((r) => ({ ...r })), [
    { name: 'join_tap', page: '/', n: 1 },
    { name: 'tool_result', page: '/loan-calculator/', n: 1 },
    { name: 'tool_result', page: '/zakat-calculator/', n: 3 },
  ]);
  assert.match(env.DB.rows('SELECT day FROM counts')[0].day, /^\d{4}-\d{2}-\d{2}$/);
});

check('all six names on the fixed list are counted', async () => {
  const env = newEnv();
  for (const name of ['tool_result', 'share_tap', 'join_tap', 'search_miss', 'want_this', 'ask_sent']) {
    assert.equal((await post(env, '/api/count', { name, page: '/' })).status, 204, name);
  }
  assert.equal(env.DB.rows('SELECT * FROM counts').length, 6);
});

check('the Riba Check counts keep the spot a visitor came from (22 Dec 2026)', async () => {
  const env = newEnv();
  assert.equal((await post(env, '/api/count', { name: 'rck_visit', page: '/from/home-card' })).status, 204);
  assert.equal((await post(env, '/api/count', { name: 'rck_tap', page: '/from/home-card' })).status, 204);
  assert.equal((await post(env, '/api/count', { name: 'rck_pop', page: '/from/popup' })).status, 204);
  assert.equal((await post(env, '/api/count', { name: 'rck_visit', page: '/from/?x=1' })).status, 400);
  assert.equal(env.DB.rows('SELECT * FROM counts').length, 3);
});

check('/api/count refuses a name off the list, a messy page address, and other websites', async () => {
  const env = newEnv();
  const refusedPosts = [
    { name: 'hack', page: '/' },
    { name: '', page: '/' },
    { name: 'tool_result', page: '/search/?q=zakat on my savings' },
    { name: 'tool_result', page: '/search/?q=zakat' },
    { name: 'tool_result', page: '/a#b' },
    { name: 'tool_result', page: 'https://evil.example/' },
    { name: 'tool_result', page: '/' + 'a'.repeat(200) },
    { name: 'tool_result' },
    { name: 'tool_result', page: 5 },
  ];
  for (const payload of refusedPosts) {
    assert.equal((await post(env, '/api/count', payload)).status, 400, JSON.stringify(payload).slice(0, 60));
  }
  assert.equal((await post(env, '/api/count', 'not json')).status, 400);
  assert.equal((await post(env, '/api/count', { name: 'join_tap', page: '/' }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await get(env, '/api/count')).status, 405);
  assert.equal(env.DB.rows('SELECT * FROM counts').length, 0);
});

check('/api/count keeps no person: only day, name, page and a number', () => {
  const env = newEnv();
  const columns = env.DB.rows('PRAGMA table_info(counts)').map((c) => c.name);
  assert.deepEqual(columns, ['day', 'name', 'page', 'n']);
});


// ==========================================================================
// 5. THE EXPORT
// ==========================================================================

check('/api/export says "not found" without the right key', async () => {
  const env = newEnv();
  for (const address of ['/api/export', '/api/export?key=', '/api/export?key=wrong', '/api/export?key=export-key-0123456789ab']) {
    const answer = await get(env, address);
    assert.equal(answer.status, 404, address);
    assert.equal(answer.text, 'Not found');
  }
  // A secret that is missing or too short never matches, even when the key says the same.
  const short = newEnv({ EXPORT_KEY: 'short' });
  assert.equal((await get(short, '/api/export?key=short')).status, 404);
  const none = newEnv(); delete none.EXPORT_KEY;
  assert.equal((await get(none, '/api/export?key=')).status, 404);
  assert.equal((await get(none, '/api/export?key=undefined')).status, 404);
});

check('/api/export gives the questions as CSV, safe for a spreadsheet', async () => {
  const env = newEnv();
  const services = pretendServices();
  try {
    await post(env, '/api/ask', goodQuestion({ question: '=HYPERLINK("http://evil.example","click")', name: '+Aisha' }));
    await post(env, '/api/ask', goodQuestion({ question: 'He said "yes", and then\nwent home', email: 'b@example.com' }), { 'CF-Connecting-IP': '198.51.100.9' });
  } finally { services.stop(); }

  const answer = await get(env, '/api/export?key=' + SECRETS.EXPORT_KEY);
  assert.equal(answer.status, 200);
  assert.match(answer.response.headers.get('content-type'), /^text\/csv/);
  assert.equal(answer.response.headers.get('cache-control'), 'no-store');
  assert.equal(answer.response.headers.get('x-robots-tag'), 'noindex');
  assert.deepEqual(answer.firstBytes, [0xEF, 0xBB, 0xBF], 'starts with the mark Excel needs');
  assert.equal(answer.text.charCodeAt(0), 0xFEFF);
  const lines = answer.text.slice(1).split('\r\n');
  assert.equal(lines[0], '"id","asked_at_utc","topic","question","name","email","who","city","notified","replied"');
  // Newest first. A formula is defused with a '. A quote is doubled; a line break stays inside its cell.
  assert.ok(answer.text.includes('"He said ""yes"", and then\nwent home"'));
  assert.ok(answer.text.includes('"\'=HYPERLINK(""http://evil.example"",""click"")"'));
  assert.ok(answer.text.includes('"\'+Aisha"'));
  assert.ok(answer.text.includes('"PF or NPS"'));
  assert.ok(answer.text.includes('"Pune","yes","yes"'), 'city, notified, replied');
  assert.equal(answer.text.indexOf('b@example.com') < answer.text.indexOf('aisha@example.com'), true, 'newest first');
});

check('/api/export?table=counts gives the counts as CSV', async () => {
  const env = newEnv();
  await post(env, '/api/count', { name: 'share_tap', page: '/zakat/gold/' });
  await post(env, '/api/count', { name: 'share_tap', page: '/zakat/gold/' });
  const answer = await get(env, '/api/export?table=counts&key=' + SECRETS.EXPORT_KEY);
  assert.equal(answer.status, 200);
  const lines = answer.text.slice(1).trim().split('\r\n');
  assert.equal(lines[0], '"day","name","page","n"');
  assert.match(lines[1], /^"\d{4}-\d{2}-\d{2}","share_tap","\/zakat\/gold\/","2"$/);
});


// ==========================================================================
// 6. THE MONTHLY CLEAN-UP, AND THE REST
// ==========================================================================

check('the monthly clean-up deletes questions older than 11 months and keeps younger ones', async () => {
  const env = newEnv();
  const insert = env.DB.db.prepare("INSERT INTO questions (asked_at, topic, question, email) VALUES (datetime('now', ?), 'Zakat', ?, 'x@example.com')");
  insert.run('-13 months', 'thirteen months');
  insert.run('-12 months', 'twelve months');
  insert.run('-11 months', 'eleven months, a day over');   // set just below
  env.DB.db.prepare("UPDATE questions SET asked_at = datetime('now', '-11 months', '-1 day') WHERE question LIKE 'eleven%'").run();
  insert.run('-10 months', 'ten months');
  insert.run('-1 day', 'yesterday');
  env.DB.db.prepare("INSERT INTO ask_limits (who, at) VALUES ('abc', 1)").run();

  const worker = await loadHelper();
  const waiting = [];
  await worker.scheduled({ cron: '17 3 1 * *' }, env, { waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);

  const kept = env.DB.rows('SELECT question FROM questions ORDER BY id').map((r) => r.question);
  assert.deepEqual(kept, ['ten months', 'yesterday']);
  assert.equal(env.DB.rows('SELECT * FROM ask_limits').length, 0);
});

check('the monthly clean-up does not crash while the database is not switched on yet', async () => {
  const worker = await loadHelper();
  const waiting = [];
  await worker.scheduled({ cron: '17 3 1 * *' }, {}, { waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);   // it must finish quietly: no database, nothing to do
});

check('wrangler.jsonc: the four timers (monthly clean-up, every-minute sender, daily second watchman, emails to members) and only /api/* wakes the helper', () => {
  const text = fs.readFileSync(path.join(SITE, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const config = JSON.parse(text);
  assert.deepEqual(config.assets.run_worker_first, ['/api/*']);
  assert.equal(config.main, 'worker/index.js');
  assert.deepEqual(config.triggers.crons, ['17 3 1 * *', '* * * * *', '47 5 * * *', '23 3-11 * * *']);
  // The helper tells the sender's timer from the clean-up's by its text.
  const helperCode = fs.readFileSync(path.join(SITE, 'worker', 'index.js'), 'utf8');
  assert.match(helperCode, /const SEND_CRON = "\* \* \* \* \*";/);
  assert.equal(config.vars, undefined, 'no vars block: it would delete a secret of the same name');
});

check('any other /api/ address says "not found"', async () => {
  const env = newEnv();
  for (const address of ['/api/', '/api/nothing', '/api/ask/extra', '/api']) {
    const answer = await get(env, address);
    assert.equal(answer.status, 404, address);
  }
});

check('a trailing slash is fine: /api/count/ works like /api/count', async () => {
  const env = newEnv();
  assert.equal((await post(env, '/api/count/', { name: 'join_tap', page: '/' })).status, 204);
});
