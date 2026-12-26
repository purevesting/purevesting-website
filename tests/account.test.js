/* ==========================================================================
   TESTS FOR THE LOGIN (step 5.3)
   assets/tools/account.js, worker/account.js, partials/login.html and the
   part of scripts/build_site.py that opens and closes it.
   Run every test with:   node --test tests/

   What is checked:
     1. Who wins when two phones differ, and that nothing on a phone is lost
        at the first sign-in.
     2. What may never be sent: a PAN, a long number, a huge thing.
     3. "Delete my account": "Not found" while the login is closed, nobody can
        name somebody else, the secret key goes only where it must, and it
        never says "done" when something is left.
     4. The daily look: five visits, and an email only when nobody answers.
     5. The switch: closed, no page knows the login; open, the card, the
        scripts and the privacy words are there; closed again, all is as
        before. A secret key in the settings file stops everything.
   The rules inside the database have their own file, account-rules.test.js.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { planSync, readyToSend } = require('../assets/tools/account.js');

const SITE = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');


// ---------- 1. Who wins --------------------------------------------------

const OLD = '2026-12-01T10:00:00.000Z', MID = '2026-12-02T10:00:00.000Z', NEW = '2026-12-03T10:00:00.000Z';
const zakat = (at, cash) => ({ kind: 'zakat', key: 'one', data: { cash: cash || 1 }, at });
const company = (symbol, at) => ({ kind: 'company', key: symbol, data: { symbol }, at });

// The plan, with only the names: { send: ['zakat/one'], … } without the empty lists.
function plan(here, there, synced) {
  const found = planSync(here, there, synced || {}), short = {};
  Object.keys(found).forEach((list) => {
    if (found[list].length) short[list] = found[list].map((thing) => thing.kind + '/' + thing.key);
  });
  return short;
}

test('the newer copy wins, whichever side it is on; the same copy travels nowhere', () => {
  assert.deepEqual(plan([zakat(NEW)], [zakat(OLD)], { 'zakat/one': OLD }), { send: ['zakat/one'] });
  assert.deepEqual(plan([zakat(OLD)], [zakat(NEW)], { 'zakat/one': OLD }), { fetch: ['zakat/one'] });
  assert.deepEqual(plan([zakat(MID)], [zakat(MID)], { 'zakat/one': MID }), {});
  // Supabase writes the same moment in its own way.
  assert.deepEqual(plan([zakat(MID)], [zakat('2026-12-02T10:00:00+00:00')], {}), {});
});

test('the first sign-in takes nothing off: what is only here is sent, what is only there is fetched', () => {
  const found = plan([company('INFY', OLD), zakat(OLD)], [company('TCS', NEW)], {});
  assert.deepEqual(found, { send: ['company/INFY', 'zakat/one'], fetch: ['company/TCS'] });
});

test('at the first sign-in, an older copy that differs is kept aside too', () => {
  assert.deepEqual(plan([zakat(OLD, 5)], [zakat(NEW, 9)], {}), { fetch: ['zakat/one'], older: ['zakat/one'] });
  assert.deepEqual(plan([zakat(OLD, 5)], [zakat(NEW, 5)], {}), { fetch: ['zakat/one'] });
});

test('taken off on one phone, it goes from the other; saved again since, it stays', () => {
  const both = { 'company/INFY': MID };
  assert.deepEqual(plan([], [company('INFY', MID)], both), { takeOffThere: ['company/INFY'] });
  assert.deepEqual(plan([company('INFY', MID)], [], both), { takeOffHere: ['company/INFY'] });
  assert.deepEqual(plan([], [company('INFY', NEW)], both), { fetch: ['company/INFY'] });
  assert.deepEqual(plan([company('INFY', NEW)], [], both), { send: ['company/INFY'] });
});


// ---------- 2. What may never be sent ------------------------------------

test('a PAN or a long number in the pasted list of stocks stays on the phone', () => {
  const list = { kind: 'stocks', key: 'one', at: NEW, data: { names: ['TCS', 'ABCDE1234F', 'my pan abcde1234f', 'Ravi 1234 5678 9012', '5241-1234-5678-9012', 'INFY 50'], savedOn: '2026-12-03' } };
  assert.deepEqual(readyToSend(list).data, { names: ['TCS', 'INFY 50'], savedOn: '2026-12-03' });
  assert.equal(list.data.names.length, 6, 'the list on the phone is not touched');
});

test('any other thing with a PAN in it, or a huge one, is not sent at all', () => {
  assert.equal(readyToSend({ kind: 'debt', key: 'one', at: NEW, data: { rows: [{ name: 'ABCDE1234F' }] } }), null);
  assert.equal(readyToSend({ kind: 'debt', key: 'one', at: NEW, data: { rows: 'x'.repeat(60001) } }), null);
  assert.deepEqual(readyToSend(zakat(NEW, 1234567890123)), { kind: 'zakat', key: 'one', data: { cash: 1234567890123 }, updated_at: NEW });
});


// ---------- 3 and 4. The helper ------------------------------------------

const SETTINGS = { openSince: '2027-01-15', projectUrl: 'https://testproject.supabase.co', publicKey: 'sb_publishable_test' };
const ENV = { SUPABASE_SECRET_KEY: 'sb_secret_test', RESEND_API_KEY: 're_test' };
const ID = '11111111-2222-4333-8444-555555555555';
const PASS = 'Bearer aaaaaaaaaa.bbbbbbbbbb.cccccccccc';

const helper = () => import(pathToFileURL(path.join(SITE, 'worker', 'account.js')).href);
const tools = (emails) => ({
  answerJson: (body, status) => new Response(JSON.stringify(body), { status: status || 200 }),
  fromAnotherWebsite: (request) => request.headers.get('Origin') === 'https://elsewhere.example',
  sendEmail: async (message) => { emails.push(message); return true; },
});

// A pretend Supabase. `changes` replaces an answer: { 'DELETE /auth/v1/admin/users/…': [500, {}] }.
async function withSupabase(changes, job) {
  const original = globalThis.fetch, calls = [];
  const answers = Object.assign({
    'GET /auth/v1/user': [200, { id: ID }],
    ['DELETE /auth/v1/admin/users/' + ID]: [200, {}],
    ['GET /rest/v1/saved?select=id&limit=1&user_id=eq.' + ID]: [200, []],
    ['GET /rest/v1/profiles?select=id&id=eq.' + ID]: [200, []],
    'GET /rest/v1/profiles?select=id&limit=1': [200, []],
  }, changes);
  globalThis.fetch = async (url, init) => {
    const name = (init.method || 'GET') + ' ' + String(url).replace(SETTINGS.projectUrl, '');
    calls.push({ name, headers: init.headers });
    if (!answers[name]) throw new Error('an address the test does not know: ' + name);
    return new Response(JSON.stringify(answers[name][1]), { status: answers[name][0] });
  };
  try { return { result: await job(), calls }; } finally { globalThis.fetch = original; }
}

async function askToDelete(changes, options) {
  const { handleDelete } = await helper();
  const o = Object.assign({ method: 'POST', headers: { Authorization: PASS }, env: ENV, settings: SETTINGS }, options);
  const request = new Request('https://purevesting.com/api/account/delete', { method: o.method, headers: o.headers });
  const { result, calls } = await withSupabase(changes, () => handleDelete(request, o.env, tools([]), o.settings));
  return { status: result.status, calls, body: await result.text() };
}

test('while the login is closed or half set up, "Delete my account" is not found, and nothing is asked', async () => {
  for (const options of [
    { settings: Object.assign({}, SETTINGS, { openSince: '' }) },
    { settings: Object.assign({}, SETTINGS, { projectUrl: 'PASTE-THE-PROJECT-URL-HERE' }) },
    { env: {} }, { method: 'GET' },
  ]) {
    const answer = await askToDelete({}, options);
    assert.equal(answer.status, 404);
    assert.equal(answer.calls.length, 0);
  }
});

test('it deletes the person whose pass it is, looks that nothing is left, and keeps the secret key apart', async () => {
  const answer = await askToDelete();
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.calls.map((call) => call.name), [
    'GET /auth/v1/user', 'DELETE /auth/v1/admin/users/' + ID,
    'GET /rest/v1/saved?select=id&limit=1&user_id=eq.' + ID, 'GET /rest/v1/profiles?select=id&id=eq.' + ID,
  ]);
  // The person's pass goes with the public key; the secret key goes alone.
  assert.deepEqual(answer.calls[0].headers, { apikey: SETTINGS.publicKey, Authorization: PASS });
  answer.calls.slice(1).forEach((call) => assert.deepEqual(call.headers, { apikey: ENV.SUPABASE_SECRET_KEY }));
  assert.ok(!answer.body.includes('secret'));
});

test('no pass, a wrong pass, or another website: nothing is deleted', async () => {
  const nothingDeleted = (answer) => assert.ok(!answer.calls.some((call) => call.name.startsWith('DELETE')));
  for (const [changes, options, status] of [
    [{}, { headers: {} }, 401],
    [{}, { headers: { Authorization: PASS, Origin: 'https://elsewhere.example' } }, 403],
    [{ 'GET /auth/v1/user': [401, {}] }, {}, 401],
    [{ 'GET /auth/v1/user': [200, { id: '../../everyone' }] }, {}, 502],
  ]) {
    const answer = await askToDelete(changes, options);
    assert.equal(answer.status, status);
    nothingDeleted(answer);
  }
});

test('it never says "done" when the delete failed or a row is left', async () => {
  assert.equal((await askToDelete({ ['DELETE /auth/v1/admin/users/' + ID]: [500, {}] })).status, 502);
  assert.equal((await askToDelete({ ['GET /rest/v1/saved?select=id&limit=1&user_id=eq.' + ID]: [200, [{ id: 1 }]] })).status, 502);
  // Already deleted, from another phone: that is done.
  assert.equal((await askToDelete({ ['DELETE /auth/v1/admin/users/' + ID]: [404, {}] })).status, 200);
});

test('the daily look: five visits, an email only when nobody answers, nothing before it is set up', async () => {
  const { checkAccounts } = await helper();
  const look = async (changes, env, settings) => {
    const emails = [];
    const { calls } = await withSupabase(changes, () => checkAccounts(env, tools(emails), settings));
    return { visits: calls.length, emails };
  };
  const closed = Object.assign({}, SETTINGS, { openSince: '' });
  assert.deepEqual(await look({}, ENV, closed), { visits: 5, emails: [] }, 'it keeps the database awake before the login opens too');
  const down = await look({ 'GET /rest/v1/profiles?select=id&limit=1': [540, {}] }, ENV, SETTINGS);
  assert.equal(down.emails.length, 1);
  assert.match(down.emails[0].text, /Resume project/);
  assert.ok(!JSON.stringify(down.emails).includes('sb_secret'));
  assert.deepEqual(await look({}, {}, SETTINGS), { visits: 0, emails: [] });
});


// ---------- 5. The switch --------------------------------------------------

// Runs the page maker's own code on /me/, /privacy/ and a page with a Save
// button, with these settings. Gives back { pages } or { stopped: why }.
const PYTHON = `
import json, sys
from pathlib import Path
sys.path.insert(0, sys.argv[1])
import build_site
build_site.SITE = Path(sys.argv[2])
try:
    login = build_site.read_login()
    pages = json.load(sys.stdin)
    print(json.dumps({"pages": {name: build_site.put_login_in(text, name, login) for name, text in pages.items()}}))
except build_site.Stop as problem:
    print(json.dumps({"stopped": str(problem)}))
`;
function pageMaker(values, pages) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'login-'));
  let settings = read('assets/tools/account-settings.js');
  Object.entries(Object.assign({ openSince: '', projectUrl: '', publicKey: '' }, values)).forEach(([name, value]) => {
    settings = settings.replace(new RegExp('^(\\s*' + name + ':\\s*)\'.*?\'', 'm'), (_, start) => start + "'" + value + "'");
  });
  fs.mkdirSync(path.join(folder, 'assets/tools'), { recursive: true });
  fs.mkdirSync(path.join(folder, 'partials'));
  fs.writeFileSync(path.join(folder, 'assets/tools/account-settings.js'), settings);
  fs.copyFileSync(path.join(SITE, 'partials/login.html'), path.join(folder, 'partials/login.html'));
  const done = spawnSync('python3', ['-c', PYTHON, path.join(SITE, 'scripts'), folder], { input: JSON.stringify(pages), encoding: 'utf8' });
  fs.rmSync(folder, { recursive: true });
  assert.equal(done.status, 0, done.stderr);
  return JSON.parse(done.stdout);
}
const PAGES = {};
['me/index.html', 'privacy/index.html', 'screener/index.html', 'zakat/index.html'].forEach((file) => { PAGES[file] = read(file).replace(/\r\n/g, '\n'); });

test('closed: no page loads the login or speaks of it. Open: everything is there. Closed again: as before', () => {
  const closed = pageMaker({}, PAGES).pages;
  Object.entries(closed).forEach(([file, text]) => assert.doesNotMatch(text, /account(-settings)?\.js"|id="me-account"|id="account"/, file));
  assert.match(closed['me/index.html'], /No account\./);
  assert.match(closed['privacy/index.html'], /has no accounts/);

  const open = pageMaker(SETTINGS, closed).pages;
  const scripts = '<script src="/assets/tools/my-store.js"></script>\n<script src="/assets/tools/account-settings.js"></script>\n<script src="/assets/tools/account.js"></script>\n';
  ['me/index.html', 'screener/index.html'].forEach((file) => assert.ok(open[file].includes(scripts), file));
  assert.equal(open['zakat/index.html'], closed['zakat/index.html'], 'a page with no Save button never changes');
  ['id="me-account"', 'id="me-sign-in"', 'id="me-delete"'].forEach((part) => assert.equal(open['me/index.html'].split(part).length, 2, part));
  assert.doesNotMatch(open['me/index.html'], /No account\./);
  assert.doesNotMatch(open['privacy/index.html'], /no accounts/i);
  ['id="account"', 'id="account-where"', 'id="account-rights"', 'Mumbai', 'Data Protection Board of India'].forEach((part) => assert.ok(open['privacy/index.html'].includes(part), part));
  assert.match(open['me/index.html'], /<script type="application\/json" id="pv-answer">.*"delete my account"\]}/);
  assert.deepEqual(pageMaker(SETTINGS, open).pages, open, 'a second run changes nothing');

  // Everything but the date on /privacy/ goes back.
  const again = pageMaker({}, open).pages;
  ['me/index.html', 'screener/index.html'].forEach((file) => assert.equal(again[file], closed[file], file));
});

test('open: the privacy page prints the day the login opened, unless its own day is later', () => {
  const open = pageMaker(Object.assign({}, SETTINGS, { openSince: '2099-01-15' }), PAGES).pages['privacy/index.html'];
  assert.match(open, /Last updated <time datetime="2099-01-15">15 January 2099<\/time>/);
  assert.match(open, /"dateModified": "2099-01-15"/);
  const later = open.replace(/2099-01-15/g, '2099-03-01');
  assert.match(pageMaker(Object.assign({}, SETTINGS, { openSince: '2099-01-15' }), { 'privacy/index.html': later }).pages['privacy/index.html'], /datetime="2099-03-01"/);
});

test('the page maker stops for a secret key, a missing value or a wrong date', () => {
  const stopped = (values) => pageMaker(Object.assign({}, SETTINGS, values), PAGES).stopped;
  assert.match(stopped({ publicKey: 'sb_secret_abcdef123456' }), /SECRET key/);
  assert.match(stopped({ openSince: '', publicKey: 'sb_secret_abcdef123456' }), /SECRET key/);
  assert.match(stopped({ projectUrl: 'PASTE-THE-PROJECT-URL-HERE' }), /projectUrl/);
  assert.match(stopped({ publicKey: '' }), /publicKey/);
  assert.match(stopped({ openSince: 'yes' }), /openSince/);
});

test('every id me-page.js needs for the login is in partials/login.html', () => {
  const words = read('partials/login.html');
  ['me-account', 'me-account-status', 'me-sign-in', 'me-email-form', 'me-email', 'me-google', 'me-again', 'me-use-link', 'me-agree', 'me-mix', 'me-leave-keep', 'me-leave-clear', 'me-delete']
    .forEach((id) => assert.ok(words.includes('id="' + id + '"'), id));
});

test('the sign-in email holds the one address Supabase must fill in, and supabase/ stays off the site', () => {
  const email = read('supabase/sign-in-email.html');
  assert.ok(email.includes('href="{{ .SiteURL }}/me/#token_hash={{ .TokenHash }}&amp;type=email"'));
  assert.match(read('.assetsignore'), /^supabase\/$/m);
});
