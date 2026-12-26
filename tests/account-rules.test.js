/* ==========================================================================
   TESTS FOR THE RULES IN THE ACCOUNTS' DATABASE — supabase/schema.sql (5.3)
   Run every test with:   node --test tests/

   It starts a real, empty Postgres database on this computer (the kind
   Supabase uses), makes the few things Supabase would have made (the kinds of
   visitor, the list of sign-ins), runs supabase/schema.sql in it, and then
   tries to break each of the twelve rules at the top of that file.
   Aisha and Bilal are two people with an account.

   It needs Postgres 15 or newer on the computer. GitHub's computers have it.
   Without it these tests say so and skip.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCHEMA = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
const AISHA = '11111111-1111-4111-8111-111111111111', BILAL = '22222222-2222-4222-8222-222222222222';

// What Supabase has made already, as small as it can be.
const LIKE_SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, identity_data jsonb);
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, ip inet, user_agent text);
  create table auth.audit_log_entries (id uuid primary key default gen_random_uuid(), payload json, ip_address text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`;


// ---------- Starting and stopping the database ---------------------------

const BIN = ['/usr/lib/postgresql', '/opt/homebrew/opt', '/usr/local/opt'].flatMap((home) => {
  try { return fs.readdirSync(home).map((name) => path.join(home, name, 'bin')); } catch (problem) { return []; }
}).filter((bin) => fs.existsSync(path.join(bin, 'initdb')) && Number((bin.match(/(\d+)\/bin$/) || [])[1]) >= 15).pop();

// Postgres refuses to run as "root", so root runs it as "nobody" (65534).
const AS = process.getuid && process.getuid() === 0 ? { uid: 65534, gid: 65534 } : {};
let folder = null, why = '';

function command(name, args, input) {
  return spawnSync(path.join(BIN, name), args, Object.assign({ input, encoding: 'utf8', cwd: folder, timeout: 60000, env: { PATH: process.env.PATH, LC_ALL: 'C' } }, AS));
}

// Runs SQL, and gives back { out, problem }.
function sql(text) {
  const done = command('psql', ['-h', folder, '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt'], text);
  return { out: done.stdout.trim(), problem: done.stderr.split('\n').filter((line) => /ERROR/.test(line)).join('\n') };
}

function start() {
  if (!BIN) return 'Postgres 15 or newer is not on this computer';
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-'));
  if (AS.uid) fs.chownSync(folder, AS.uid, AS.gid);
  const data = path.join(folder, 'data');
  const made = command('initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '--no-sync', '-E', 'UTF8']);
  if (made.status !== 0) return 'the test database could not be made here';
  // It listens only inside its own folder, never on the network.
  const up = command('pg_ctl', ['-D', data, '-l', path.join(folder, 'log'), '-w', '-o', `-k ${folder} -c listen_addresses='' -c fsync=off`, 'start']);
  return up.status === 0 ? '' : 'the test database did not start here';
}

function stop() {
  if (!folder) return;
  command('pg_ctl', ['-D', path.join(folder, 'data'), '-m', 'immediate', 'stop']);
  fs.rmSync(folder, { recursive: true, force: true });
}

why = start();
process.on('exit', stop);
if (why) console.log('# tests/account-rules.test.js skipped: ' + why + '.');
const check = why ? test.skip : test;


// ---------- Small words for the tests --------------------------------------

// Runs SQL the way the site does, as this person (or as nobody: 'anon').
function as(person, text) {
  const role = person === 'anon' ? 'anon' : 'authenticated';
  return sql(`set role ${role}; set request.jwt.claim.sub = '${person === 'anon' ? '' : person}'; ${text}`);
}
const refused = (answer, words) => assert.match(answer.problem, words || /permission denied|row-level security|violates/, answer.out);
const zakatOf = (person) => sql(`select data->>'cash' from saved where kind = 'zakat' and user_id = '${person}'`).out;
const save = (cash, at) => `insert into saved (kind, data, updated_at) values ('zakat', '{"cash":${cash}}', '${at}')
  on conflict (user_id, kind, key) do update set data = excluded.data, updated_at = excluded.updated_at;`;

if (!why) {
  test('supabase/schema.sql runs, and a second time changes nothing', () => {
    assert.equal(sql(LIKE_SUPABASE).problem, '');
    assert.equal(sql('begin;' + SCHEMA + 'commit;').problem, '');
    sql(`insert into auth.users (id, email, raw_user_meta_data) values
      ('${AISHA}', 'aisha@example.com', '{"name":"Aisha Real Name","picture":"https://pic.example/a.jpg","email":"aisha@example.com"}'),
      ('${BILAL}', 'bilal@example.com', null);`);
    assert.equal(as(AISHA, 'select agree();').problem, '');
    assert.equal(as(AISHA, save(100, '2026-12-01')).problem, '');
    assert.equal(sql('begin;' + SCHEMA + 'commit;').problem, '');
    assert.equal(zakatOf(AISHA), '100');
  });
}

check('rule 1: someone who is not signed in can read nothing and change nothing', () => {
  ['select * from saved;', 'select * from profiles;', save(1, '2026-12-01'), 'delete from saved;', 'select agree();'].forEach((text) => refused(as('anon', text)));
});

check('rule 2: a person reads only their own profile, and cannot change it', () => {
  assert.equal(as(AISHA, 'select email from profiles;').out, 'aisha@example.com');
  ["update profiles set member_until = '2099-01-01';", "update profiles set consent_at = null;", "update profiles set email = 'x@example.com';",
    'delete from profiles;', `insert into profiles (id) values ('33333333-3333-4333-8333-333333333333');`].forEach((text) => refused(as(AISHA, text)));
});

check('rule 3: Bilal cannot read, change, delete or add one of Aisha\'s rows', () => {
  as(BILAL, 'select agree();');
  assert.equal(as(BILAL, 'select count(*) from saved;').out, '0', 'he sees no row at all');
  assert.equal(as(BILAL, `select count(*) from saved where user_id = '${AISHA}';`).out, '0', 'also when he asks for hers');
  assert.equal(as(BILAL, "update saved set data = '{}' returning id;").out, '');
  assert.equal(as(BILAL, 'delete from saved returning id;').out, '');
  refused(as(BILAL, `insert into saved (user_id, kind, data) values ('${AISHA}', 'debt', '{}');`), /row-level security/);
  // His own row cannot be handed to her either.
  as(BILAL, save(7, '2026-12-01'));
  refused(as(BILAL, `update saved set user_id = '${AISHA}', kind = 'debt';`), /row-level security/);
  assert.equal(zakatOf(AISHA), '100', 'hers is as it was');
  assert.equal(zakatOf(BILAL), '7');
});

check('rule 4: nothing is saved before the person agreed, and the date is kept once', () => {
  const person = '44444444-4444-4444-8444-444444444444';
  sql(`insert into auth.users (id, email) values ('${person}', 'new@example.com');`);
  refused(as(person, save(1, '2026-12-01')), /row-level security/);
  const first = as(person, 'select agree();').out;
  assert.match(first, /^20\d\d-/);
  assert.equal(as(person, 'select agree();').out, first);
  assert.equal(as(person, save(1, '2026-12-01')).problem, '');
});

check('rule 5: the newer copy wins, and nobody can stamp a day to come', () => {
  as(AISHA, save(300, '2026-12-05'));
  as(AISHA, save(200, '2026-12-03'));
  assert.equal(zakatOf(AISHA), '300');
  as(AISHA, save(400, '2099-01-01'));
  assert.equal(sql(`select updated_at <= now() from saved where user_id = '${AISHA}' and kind = 'zakat'`).out, 't');
});

check('no PAN, no long number in the pasted list, no unknown kind, nothing huge', () => {
  const add = (kind, data) => as(AISHA, `insert into saved (kind, data) values ('${kind}', '${data}');`);
  refused(add('stocks', '{"names":["ABCDE1234F"]}'), /saved_no_pan/);
  refused(add('debt', '{"name":"abcde1234f"}'), /saved_no_pan/);
  refused(add('stocks', '{"names":["Ravi 1234 5678 9012"]}'), /saved_no_long_number/);
  refused(add('bank', '{}'), /saved_kind/);
  refused(add('debt', '{"x":"' + 'y'.repeat(60001) + '"}'), /saved_size/);
  assert.equal(add('stocks', '{"names":["TCS","INFY 50"]}').problem, '');
});

check('a person can hold 800 things, not more', () => {
  const many = as(BILAL, "insert into saved (kind, key, data) select 'company', 'C' || n, '{}' from generate_series(1, 900) n;");
  assert.match(many.problem, /Too many saved things/);
});

// ---------- The membership (step 5.4) ----------------------------------------

const gift = (key) => `insert into saved (kind, key, data) values ('gift', '${key}', '{"day":"2026-03-12","what":"zakat","amount":2500}');`;
const secret = (text) => sql(`set role service_role; ${text}`);
const inDays = (n) => sql(`select today_in_india() + ${n}`).out;

check('rule 10: only a member adds a gift or a Riba Check; after it ends they can read and delete, not add', () => {
  refused(as(AISHA, gift('G1')), /row-level security/);
  refused(as(AISHA, "insert into saved (kind, data) values ('ribaCheck', '{}');"), /row-level security/);
  // Turning one of her own free things into a member's thing does not work either.
  refused(as(AISHA, "update saved set kind = 'ribaCheck' where kind = 'zakat';"), /row-level security/);

  secret(`select set_member('AISHA@example.com', '${inDays(0)}');`);
  assert.equal(as(AISHA, gift('G1') + gift('G2')).problem, '', 'the last day still counts');
  assert.equal(as(BILAL, "select count(*) from saved where kind = 'gift';").out, '0', 'Bilal does not see it');

  secret(`select set_member('aisha@example.com', '${inDays(-1)}');`);
  refused(as(AISHA, gift('G3')), /row-level security/);
  refused(as(AISHA, "update saved set data = '{}' where kind = 'gift';"), /row-level security/);
  assert.equal(as(AISHA, "select count(*) from saved where kind = 'gift';").out, '2');
  assert.equal(as(AISHA, "delete from saved where kind = 'gift' and key = 'G2' returning key;").out, 'G2');
  assert.equal(as(AISHA, save(300, '2026-12-05')).problem, '', 'what is free stays free');
  as(AISHA, "delete from saved where kind = 'gift';");
});

check('rule 11: nobody but the secret key switches a member on, or sees who paid', () => {
  [AISHA, 'anon'].forEach((person) => [
    "select set_member('aisha@example.com', '2099-01-01');", "select member_state('bilal@example.com');", 'select * from members_waiting;',
    "insert into members_waiting values ('aisha@example.com', '2099-01-01');", "select * from members_to_tell('2099-01-01', 10);", "select mark_told('[]');",
  ].forEach((text) => refused(as(person, text), /permission denied/)));
});

check('switching on: twice is once, off is off, and someone who pays first is a member when they sign in', () => {
  const on = (email, day) => JSON.parse(secret(`select set_member('${email}', ${day ? `'${day}'` : 'null'});`).out);
  const year = inDays(365);
  assert.deepEqual(on('bilal@example.com', year), { account: true, until: year, changed: true });
  assert.deepEqual(on('bilal@example.com', year), { account: true, until: year, changed: false });
  assert.deepEqual(on('bilal@example.com', ''), { account: true, until: null, changed: true });

  assert.deepEqual(on('Farah@Example.com', year), { account: false, until: year, changed: true });
  assert.deepEqual(on('farah@example.com', year), { account: false, until: year, changed: false });
  const FARAH = '55555555-5555-4555-8555-555555555555';
  sql(`insert into auth.users (id, email) values ('${FARAH}', 'farah@example.com');`);
  assert.equal(as(FARAH, 'select member_until, is_member() from profiles;').out, year + '|t');
  assert.equal(sql('select count(*) from members_waiting').out, '0', 'the waiting line is gone');
});

check('rule 12: a person switches only their own emails', () => {
  assert.equal(as(AISHA, 'select set_news_emails(false);').out, 'f');
  assert.equal(sql("select string_agg(email, ',') from profiles where not news_emails").out, 'aisha@example.com');
  refused(as('anon', 'select set_news_emails(false);'), /permission denied/);
  assert.equal(as(AISHA, 'select set_news_emails(true);').out, 't');
});

check('the emails: members with an older answer are found once, and no phone takes the mark for a newer copy', () => {
  sql(`delete from saved where kind = 'company';`);
  const company = `insert into saved (kind, key, data, updated_at) values ('company', 'INFY', '{"symbol":"INFY","name":"Infosys","answer":"in","asOf":"2026-10-30"}', '2026-11-02');`;
  as(AISHA, company); as(BILAL, company);
  const toTell = () => secret("select email, companies from members_to_tell('2026-11-30', 10);").out;
  assert.equal(toTell(), '', 'neither is a member');
  secret(`select set_member('aisha@example.com', '${inDays(30)}');`);
  assert.equal(toTell(), 'aisha@example.com|[{"key": "INFY", "asOf": "2026-10-30", "name": "Infosys", "answer": "in", "symbol": "INFY"}]');
  as(AISHA, 'select set_news_emails(false);');
  assert.equal(toTell(), '', 'she switched the emails off');
  as(AISHA, 'select set_news_emails(true);');

  assert.equal(secret(`select mark_told('[{"person":"${AISHA}","key":"INFY","answer":"out","as_of":"2026-11-30"}]');`).problem, '');
  assert.equal(toTell(), '');
  assert.equal(sql(`select data->>'answer', updated_at::date from saved where user_id = '${AISHA}' and key = 'INFY'`).out, 'out|2026-11-02');
  assert.equal(sql(`select data->>'answer' from saved where user_id = '${BILAL}' and key = 'INFY'`).out, 'in', 'his is untouched');
  sql(`delete from saved where kind = 'company'; delete from auth.users where email = 'farah@example.com';`);
});

check('rules 7 and 9: no name, no picture, no diary of sign-ins, no internet address', () => {
  assert.equal(sql(`select raw_user_meta_data from auth.users where id = '${AISHA}'`).out, '{"email": "aisha@example.com"}');
  sql(`insert into auth.identities (user_id, identity_data) values ('${AISHA}', '{"email":"aisha@example.com","full_name":"Aisha","avatar_url":"x"}');
    insert into auth.sessions (user_id, ip, user_agent) values ('${AISHA}', '203.0.113.7', 'A phone');
    insert into auth.audit_log_entries (payload, ip_address) values ('{"actor":"aisha@example.com"}', '203.0.113.7');`);
  assert.equal(sql('select identity_data from auth.identities').out, '{"email": "aisha@example.com"}');
  assert.equal(sql('select coalesce(ip::text, user_agent) is null from auth.sessions').out, 't');
  assert.equal(sql('select count(*) from auth.audit_log_entries').out, '0');
});

check('rules 6 and 8: deleting the sign-in leaves no row behind, and touches nobody else', () => {
  assert.equal(sql(`set role service_role; select count(*) from saved where user_id = '${AISHA}'`).out, '2', 'the secret key sees her rows');
  sql(`delete from auth.users where id = '${AISHA}';`);
  ['auth.users where id', 'auth.identities where user_id', 'auth.sessions where user_id', 'profiles where id', 'saved where user_id']
    .forEach((place) => assert.equal(sql(`select count(*) from ${place} = '${AISHA}'`).out, '0', place));
  assert.equal(zakatOf(BILAL), '7');
});
