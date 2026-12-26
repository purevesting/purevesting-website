/* ==========================================================================
   TESTS FOR THE MEMBERSHIP (step 5.4)
   worker/members.js, assets/tools/members-settings.js, partials/members.html
   and the part of scripts/build_site.py that opens and closes it.
   Run every test with:   node --test tests/

   What is checked:
     1. The switch: closed (as it is in GitHub), no page knows the membership.
        Open, the page, the member's part and the privacy words are there.
        Closed again, all is as before. Half filled in stops everything.
     2. MAS's page: "Not found" while closed, nothing without the password,
        and "Switch on" sends the exact day and one email.
     3. The emails: one per member, never twice, tried again when the post
        office is closed, none while closed.
     4. Only a member's own things travel, and nothing free became paid.
   The rules inside the database are in account-rules.test.js, the sums in
   giving.test.js. Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { mayTravel } = require('../assets/tools/account.js');
const MembersSettings = require('../assets/tools/members-settings.js');

const SITE = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8').replace(/\r\n/g, '\n');
const LOGIN = { openSince: '2027-01-15', projectUrl: 'https://testproject.supabase.co', publicKey: 'sb_publishable_test' };


// ---------- 1. The switch --------------------------------------------------

const PYTHON = `
import json, sys
from pathlib import Path
sys.path.insert(0, sys.argv[1])
import build_site as b
b.SITE = Path(sys.argv[2])
try:
    login, membership, swaps = b.read_login(), b.read_membership(), b.read_swaps(b.MEMBERS_WORDS)
    pages = json.load(sys.stdin)
    print(json.dumps({"membership": membership, "pages": {name: b.put_members_in(text, name, login, membership, swaps, "2099-05-01") for name, text in pages.items()}}))
except b.Stop as problem:
    print(json.dumps({"stopped": str(problem)}))
`;
function pageMaker(members, pages, login = LOGIN) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'members-'));
  const fill = (file, values) => Object.entries(values).reduce((text, [name, value]) =>
    text.replace(new RegExp('^(\\s*' + name + ':\\s*)\'.*?\'', 'm'), (_, start) => start + "'" + value + "'"), read(file));
  fs.mkdirSync(path.join(folder, 'assets/tools'), { recursive: true });
  fs.mkdirSync(path.join(folder, 'partials'));
  fs.writeFileSync(path.join(folder, 'assets/tools/account-settings.js'), fill('assets/tools/account-settings.js', login));
  fs.writeFileSync(path.join(folder, 'assets/tools/members-settings.js'), fill('assets/tools/members-settings.js', Object.assign({ price: '', link: '' }, members)));
  ['login', 'members'].forEach((name) => fs.copyFileSync(path.join(SITE, 'partials/' + name + '.html'), path.join(folder, 'partials/' + name + '.html')));
  const done = spawnSync('python3', ['-c', PYTHON, path.join(SITE, 'scripts'), folder], { input: JSON.stringify(pages), encoding: 'utf8' });
  fs.rmSync(folder, { recursive: true });
  assert.equal(done.status, 0, done.stderr);
  return JSON.parse(done.stdout);
}
const PAGES = {};
['me/index.html', 'plan/index.html', 'privacy/index.html', 'zakat/index.html'].forEach((file) => { PAGES[file] = read(file); });
const OPEN = { price: '1234', link: 'https://pay.example/members' };

test('in GitHub: open and half open never happens by accident; closed, no page speaks of it', () => {
  const { price, link } = MembersSettings;
  assert.equal(MembersSettings.isOpen(), price !== '' && link !== '');
  assert.equal(fs.existsSync(path.join(SITE, 'members/index.html')), MembersSettings.isOpen());
  if (MembersSettings.isOpen()) return;
  Object.entries(PAGES).forEach(([file, text]) => assert.doesNotMatch(text, /href="\/members\/"|members(-me|-settings)?\.(js|css)"|id="members"/, file));
  assert.ok(!read('sitemap.xml').includes('/members/'));
  assert.ok(!read('assets/data/answers.json').includes('/members/'));
});

test('open: the member\'s part, the scripts and the privacy words are there. Closed again: as before', () => {
  const closed = pageMaker({}, PAGES).pages;
  const { pages: open, membership } = pageMaker(OPEN, closed);
  assert.deepEqual(membership, [{ price: '1,234', link: OPEN.link }]);
  assert.equal(open['zakat/index.html'], closed['zakat/index.html']);
  ['id="me-join"', 'id="me-giving"', 'id="me-riba"', '/assets/members.css', '/assets/tools/members-me.js', '/assets/calc/giving.js']
    .forEach((part) => assert.equal(open['me/index.html'].split(part).length, 2, part));
  assert.ok(open['me/index.html'].indexOf('members-me.js') > open['me/index.html'].indexOf('me-page.js'));
  assert.match(open['plan/index.html'], /members-settings\.js"><\/script>\n<script src="\/assets\/tools\/riba-plan-page\.js/);
  assert.match(open['privacy/index.html'], /If you are a member/);
  assert.match(open['privacy/index.html'], /whether you opened the full plan/);
  assert.match(open['privacy/index.html'], /Last updated <time datetime="2099-05-01">1 May 2099<\/time>/);
  assert.deepEqual(pageMaker(OPEN, open).pages, open, 'a second run changes nothing');
  const again = pageMaker({}, open).pages;
  ['me/index.html', 'plan/index.html'].forEach((file) => assert.equal(again[file], closed[file], file));
  assert.doesNotMatch(again['privacy/index.html'], /If you are a member/);
});

test('half filled in, a wrong price or link, or no login: the page maker stops and says why', () => {
  const stopped = (members, login) => pageMaker(members, PAGES, login).stopped;
  assert.match(stopped({ price: '100' }), /link must be/);
  assert.match(stopped({ link: OPEN.link }), /price must be/);
  assert.match(stopped({ price: '₹100', link: OPEN.link }), /price must be/);
  assert.match(stopped({ price: '100', link: 'http://pay.example' }), /link must be/);
  assert.match(stopped(OPEN, Object.assign({}, LOGIN, { openSince: '' })), /before the login/);
});

test('every id members-me.js needs is in partials/members.html', () => {
  const words = read('partials/members.html');
  const ids = [...read('assets/tools/members-me.js').matchAll(/(?:byId|show|setText)\('([a-z-]+)'/g)].map((found) => found[1]);
  assert.ok(ids.length > 20);
  ids.filter((id) => !id.endsWith('-')).forEach((id) => assert.ok(words.includes('id="' + id + '"'), id));
  ['zakat', 'purification', 'interest'].forEach((kind) => assert.ok(words.includes('id="me-give-' + kind + '"'), kind));
  assert.doesNotMatch(read('assets/tools/members-me.js'), /innerHTML|localStorage|fetch\(/);
});


// ---------- 2 and 3. The helper --------------------------------------------

const ENV = { SUPABASE_SECRET_KEY: 'sb_secret_test', RESEND_API_KEY: 're_test', EXPORT_KEY: 'a-long-test-password-1' };
const IS_OPEN = { account: LOGIN, isOpen: () => true }, IS_CLOSED = { account: LOGIN, isOpen: () => false };
const NOW = Date.parse('2026-12-26T06:00:00Z');
const helper = () => import(pathToFileURL(path.join(SITE, 'worker', 'members.js')).href);
const PERSON = 'aisha@example.com';

const tools = (emails, works = true) => ({
  fromAnotherWebsite: (request) => request.headers.get('Origin') === 'https://elsewhere.example',
  keyIsRight: async (given, secret) => given === secret,
  sendEmail: async (message) => { emails.push(message); return works; },
});

// A pretend database: `answers` says what each function gives back.
async function withDatabase(answers, job) {
  const original = globalThis.fetch, calls = [];
  globalThis.fetch = async (url, init) => {
    const name = String(url).replace(LOGIN.projectUrl + '/rest/v1/', '').replace('rpc/', '');
    calls.push({ name: name.split('?')[0], values: init.body ? JSON.parse(init.body) : null, headers: init.headers });
    const answer = answers[name.split('?')[0]];
    if (answer === 'down') throw new Error('down');
    return new Response(answer === undefined ? '' : JSON.stringify(answer), { status: 200 });
  };
  try { return { result: await job(), calls }; } finally { globalThis.fetch = original; }
}

async function mas(form, options) {
  const o = Object.assign({ answers: {}, settings: IS_OPEN, env: ENV, headers: {}, method: 'POST', works: true }, options);
  const { handleMembers } = await helper(), emails = [];
  const request = new Request('https://purevesting.com/api/members', o.method === 'GET' ? { headers: o.headers } :
    { method: o.method, body: new URLSearchParams(form).toString(), headers: o.headers });
  const { result, calls } = await withDatabase(o.answers, () => handleMembers(request, o.env, tools(emails, o.works), NOW, o.settings));
  return { status: result.status, page: await result.text(), headers: result.headers, calls, emails };
}
const KEY = { key: ENV.EXPORT_KEY };

test('MAS\'s page: not found while closed, half set up, without a password in Cloudflare, or from another website', async () => {
  for (const options of [
    { settings: IS_CLOSED }, { settings: { account: Object.assign({}, LOGIN, { openSince: '' }), isOpen: () => true } },
    { env: Object.assign({}, ENV, { EXPORT_KEY: undefined }) }, { env: Object.assign({}, ENV, { SUPABASE_SECRET_KEY: undefined }) },
    { headers: { Origin: 'https://elsewhere.example' } }, { method: 'PUT' },
  ]) {
    const answer = await mas(Object.assign({ do: 'on', email: PERSON, until: '2027-12-26' }, KEY), options);
    assert.equal(answer.status, 404);
    assert.equal(answer.calls.length, 0);
  }
});

test('no password or a wrong one: nothing is asked, nothing is changed, no phone is remembered', async () => {
  for (const key of ['', 'wrong']) {
    const answer = await mas({ do: 'on', email: PERSON, until: '2027-12-26', key });
    assert.equal(answer.status, 403);
    assert.equal(answer.calls.length, 0);
    assert.equal(answer.headers.get('Set-Cookie'), null);
  }
});

test('look, then switch on: the exact day, one email, and the next tap changes nothing', async () => {
  const look = await mas(Object.assign({ do: 'look', email: '  Aisha@Example.com ' }, KEY), { answers: { member_state: { account: false, until: null } } });
  assert.deepEqual(look.calls.map((call) => [call.name, call.values]), [['member_state', { address: PERSON }]]);
  assert.deepEqual(look.calls[0].headers, { apikey: ENV.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' });
  assert.match(look.page, /Not a member\..*No sign-in with this email yet/);
  assert.match(look.page, /name="until" value="2027-12-26"><button type="submit" class="button">Switch on until 26 December 2027/);
  assert.equal(look.emails.length, 0);

  // The phone is remembered: a cookie that is not the password.
  const cookie = look.headers.get('Set-Cookie');
  assert.match(cookie, /Path=\/api\/members; Max-Age=\d+; Secure; HttpOnly; SameSite=Strict/);
  assert.ok(!cookie.includes(ENV.EXPORT_KEY));
  const headers = { Cookie: cookie.split(';')[0] };

  const on = await mas({ do: 'on', email: PERSON, until: '2027-12-26' }, { headers, answers: { set_member: { account: true, until: '2027-12-26', changed: true } } });
  assert.deepEqual(on.calls[0].values, { address: PERSON, last_day: '2027-12-26' });
  assert.match(on.page, /Switched on\. An email told them\./);
  assert.deepEqual(on.emails.map((email) => email.to), [[PERSON]]);
  assert.match(on.emails[0].text, /until 26 December 2027/);

  const twice = await mas({ do: 'on', email: PERSON, until: '2027-12-26' }, { headers, answers: { set_member: { account: true, until: '2027-12-26', changed: false } } });
  assert.equal(twice.emails.length, 0);
  // A member's next year starts where this one ends.
  assert.match(twice.page, /One more year, until 26 December 2028/);
});

test('switch off sends an empty day and no email; odd emails and odd days are refused; nothing typed runs as code', async () => {
  const off = await mas(Object.assign({ do: 'off', email: PERSON }, KEY), { answers: { set_member: { account: true, until: null, changed: true } } });
  assert.deepEqual(off.calls[0].values, { address: PERSON, last_day: null });
  assert.equal(off.emails.length, 0);
  for (const until of ['', '2026-12-26', '2099-01-01', '2027-02-30', 'tomorrow']) {
    const answer = await mas(Object.assign({ do: 'on', email: PERSON, until }, KEY));
    assert.equal(answer.status, 404, until);
    assert.equal(answer.calls.length, 0);
  }
  const odd = await mas(Object.assign({ do: 'look', email: '"><script>alert(1)</script>' }, KEY));
  assert.equal(odd.status, 400);
  assert.doesNotMatch(odd.page, /<script/);
});

test('the page never says "on" when the database did not answer or the email failed', async () => {
  const down = await mas(Object.assign({ do: 'on', email: PERSON, until: '2027-12-26' }, KEY), { answers: { set_member: 'down' } });
  assert.equal(down.status, 502);
  assert.doesNotMatch(down.page, /Switched on/);
  const noEmail = await mas(Object.assign({ do: 'on', email: PERSON, until: '2027-12-26' }, KEY), { works: false, answers: { set_member: { account: true, until: '2027-12-26', changed: true } } });
  assert.match(noEmail.page, /did not go out/);
});

test('a year later: the same day, and 29 February becomes 28', async () => {
  const { yearAfter } = await helper();
  assert.equal(yearAfter('2026-12-26'), '2027-12-26');
  assert.equal(yearAfter('2028-02-29'), '2029-02-28');
});


async function tell(members, options) {
  const o = Object.assign({ settings: IS_OPEN, works: true }, options);
  const { tellMembers } = await helper(), emails = [];
  const env = Object.assign({ ASSETS: { fetch: async () => new Response(read('assets/data/answers.json')) } }, ENV);
  const { calls } = await withDatabase({ members_to_tell: members }, () => tellMembers(env, tools(emails, o.works), NOW, o.settings));
  return { calls, emails };
}

// Two real companies of today's list: what was saved is made to differ.
function twoCompanies() {
  const MePage = require('../assets/tools/me-page.js');
  const list = MePage.prepareList(JSON.parse(read('assets/data/answers.json')));
  const look = (symbol) => MePage.checkCompany({ symbol, name: symbol, answer: 'unknown', asOf: '' }, list, '2026-12-26').answer;
  const answer = look('INFY'), other = answer === 'in' ? 'out' : 'in';
  return {
    asOf: list.asOf,
    changed: { key: 'INFY', symbol: 'INFY', name: 'Infosys', answer: other, asOf: '2026-01-30' },
    same: { key: 'TCS', symbol: 'TCS', name: 'TCS', answer: look('TCS'), asOf: '2026-01-30' }, now: answer
  };
}

test('the emails: only to a member whose company changed, marked before they go, with the way to stop them', async () => {
  const { changed, same, asOf, now } = twoCompanies();
  const { calls, emails } = await tell([{ person: 'p1', email: PERSON, companies: [changed, same] }, { person: 'p2', email: 'b@example.com', companies: [same] }]);
  assert.deepEqual(calls.map((call) => call.name), ['members_waiting', 'members_to_tell', 'mark_told']);
  assert.deepEqual(calls[1].values, { list_day: asOf, most: 15 });
  assert.equal(calls[2].values.answers.length, 3);
  assert.deepEqual(calls[2].values.answers[0], { person: 'p1', key: 'INFY', answer: now, as_of: asOf });
  assert.equal(emails.length, 1);
  assert.deepEqual(emails[0].to, [PERSON]);
  assert.match(emails[0].subject, /Infosys/);
  assert.match(emails[0].text, /switch that stops these emails:\nhttps:\/\/purevesting\.com\/me\//);
  assert.doesNotMatch(emails[0].text, /\b(buy|sell|hold|avoid|recommend|target|guaranteed)\b/i);
  assert.ok(!emails[0].text.includes('TCS'));
});

test('the post office is closed: the marks go back, so the next run tries again', async () => {
  const { changed } = twoCompanies();
  const { calls } = await tell([{ person: 'p1', email: PERSON, companies: [changed] }], { works: false });
  assert.deepEqual(calls.map((call) => call.name), ['members_waiting', 'members_to_tell', 'mark_told', 'mark_told']);
  assert.deepEqual(calls[3].values.answers, [{ person: 'p1', key: 'INFY', answer: changed.answer, as_of: changed.asOf }]);
});

test('closed, or nobody to tell: no email, and closed asks nobody anything', async () => {
  assert.equal((await tell([], { settings: IS_CLOSED })).calls.length, 0);
  const quiet = await tell([]);
  assert.equal(quiet.emails.length, 0);
  assert.ok(!quiet.calls.some((call) => call.name === 'mark_told'));
});


// ---------- 4. Who may send what, and what stays free ----------------------

test('only a member sends gifts and the Riba Check; everything that was free still travels for everyone', () => {
  ['gift', 'ribaCheck'].forEach((kind) => {
    assert.equal(mayTravel({ kind }, false), false, kind);
    assert.equal(mayTravel({ kind }, true), true, kind);
  });
  ['zakat', 'interest', 'debt', 'stocks', 'company', 'zakatDate'].forEach((kind) => assert.equal(mayTravel({ kind }, false), true, kind));
});
