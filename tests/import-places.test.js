/* ==========================================================================
   TESTS FOR THE IMPORT (scripts/import_places.py, step 3.5).
   Run all tests:  node --test tests/

   THE PROOF MAS ASKED FOR. This website's repo can be read by anyone, and
   the database cannot. So each test makes a small made-up database, where
   everything that must stay private holds a word starting with "SECRET".
   Then it runs the real script and looks for that word in everything the
   script wrote, in everything the page maker made from it, and in the list
   of files the script opened.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');
const OPENED = 'FILES OPENED: ';

/* 1. A MADE-UP DATABASE ==================================================== */

const COLUMNS = {
  progress: ['batch', 'area', 'kind', 'status', 'date', 'organisations_found', 'notes'],
  organisations: ['id', 'name', 'other_names', 'type', 'registration_law', 'registration_number', 'registration_date',
    'registered_where', 'head_office', 'home_city', 'website', 'social_pages', 'year_started', 'members', 'members_date',
    'branches', 'branches_date', 'money_lent', 'money_lent_date', 'shariah_side', 'trouble_found', 'trouble_checked_on',
    'newest_sign_of_life', 'sign_of_life_date', 'confidence', 'why', 'publish', 'notes', 'a_new_column'],
  branches: ['branch_id', 'organisation_id', 'state', 'district', 'city', 'area', 'full_address', 'pin', 'latitude',
    'longitude', 'office_phone', 'email', 'timings', 'checked_on', 'notes'],
  services: ['service_id', 'organisation_id', 'service', 'service_name', 'who_can_use', 'area', 'smallest_amount',
    'largest_amount', 'fee', 'papers_needed', 'how_to_join', 'link', 'checked_on', 'notes'],
  sources: ['file', 'row_id', 'column', 'link', 'proving_line', 'date_seen', 'source_type', 'read_as'],
};
const cell = (text) => '"' + String(text || '').replace(/"/g, '""') + '"';
const sheet = (columns, rows) => [columns.join(',')].concat(rows.map((row) => columns.map((name) => cell(row[name])).join(','))).join('\n') + '\n';

// One organisation with one office and one service. Every private column of it
// says SECRET. A test changes only the part it is about.
function organisation(id, { state = 'Kerala', city = 'Kochi', org = {}, branch = {}, service = {}, sources = [] } = {}) {
  const day = '2026-12-20';
  return {
    organisations: [{
      id, name: 'Noor Society of ' + id, type: 'cooperative society', registration_law: 'Societies Act', registration_number: 'KL/1',
      home_city: city, website: 'https://' + id + '.example.org', shariah_side: 'It says it takes no interest.', confidence: 'medium',
      publish: 'yes', members: 'SECRET members', money_lent: 'SECRET money', social_pages: 'SECRET social',
      trouble_found: 'SECRET trouble', newest_sign_of_life: 'SECRET sign', why: 'SECRET why', notes: 'SECRET notes',
      a_new_column: 'SECRET new column', ...org,
    }],
    branches: [{
      branch_id: id + '--head-office', organisation_id: id, state, city, area: 'Main Road', full_address: '1 Main Road, ' + city,
      office_phone: '0484 1234567', checked_on: day, notes: 'SECRET branch notes', ...branch,
    }],
    services: [{
      service_id: id + '--loan', organisation_id: id, service: 'borrow', service_name: 'Small loan', who_can_use: 'Members', area: state,
      fee: 'not published', papers_needed: 'One photo', how_to_join: 'Visit the office. Fill in the form.',
      link: 'https://' + id + '.example.org/loan', checked_on: day, notes: 'SECRET service notes', ...service,
    }],
    sources: [
      { file: 'organisations', row_id: id, column: 'name', link: 'https://' + id + '.example.org/about', date_seen: day, source_type: 'own website', proving_line: 'SECRET line' },
      { file: 'organisations', row_id: id, column: 'trouble_found', link: 'https://news.example.org/SECRET-trouble', date_seen: day, source_type: 'news', proving_line: 'SECRET line' },
      { file: 'organisations', row_id: id, column: 'notes', link: 'https://news.example.org/SECRET-note', date_seen: day, source_type: 'news', proving_line: 'SECRET line' },
      ...sources,
    ],
  };
}

const BATCHES = [['0', 'National lists (all India)', 'checked'], ['5', 'Kerala', 'researched'], ['2', 'Maharashtra', 'checking'], ['6', 'Bihar', 'not started']];

// Writes the database into a new folder, beside a small copy of the site.
function makeFolders(organisations, { batches = BATCHES, places = '' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pv-import-'));
  const database = path.join(root, 'purevesting-database');
  const site = path.join(root, 'purevesting-website');
  fs.mkdirSync(path.join(database, 'data'), { recursive: true });
  fs.mkdirSync(path.join(database, 'private'));
  fs.writeFileSync(path.join(database, 'private', 'contacts.csv'), 'organisation_id,best_office_contact,notes\nkerala-good,SECRET person,SECRET contact note\n');
  const tables = { progress: batches.map(([batch, area, status]) => ({ batch, area, status, notes: 'SECRET batch notes' })) };
  ['organisations', 'branches', 'services', 'sources'].forEach((name) => { tables[name] = organisations.flatMap((one) => one[name]); });
  Object.entries(tables).forEach(([name, rows]) => fs.writeFileSync(path.join(database, 'data', name + '.csv'), sheet(COLUMNS[name], rows)));

  ['scripts', 'data', 'assets/data', 'partials'].forEach((folder) => fs.mkdirSync(path.join(site, folder), { recursive: true }));
  fs.cpSync(path.join(SITE, 'templates'), path.join(site, 'templates'), { recursive: true });
  ['import_places.py', 'build_site.py', 'check_places.py', 'check_site.py'].forEach((name) =>
    fs.copyFileSync(path.join(SITE, 'scripts', name), path.join(site, 'scripts', name)));
  fs.writeFileSync(path.join(site, 'data', 'places.csv'), PLACES_HEADER + '\n' + places);
  return { site, database };
}
const PLACES_HEADER = fs.readFileSync(path.join(SITE, 'data', 'places.csv'), 'utf8').split(/\r?\n/)[0];
const ourLine = (place) => PLACES_HEADER.split(',').map((name) => cell(place[name])).join(',') + '\n';

// Runs the script, and also writes down every file of the database it opens
// (Python tells us through an "audit hook": the script cannot hide one).
function importPlaces({ site, database }, ...options) {
  const code = `
import runpy, sys
opened = []
def watch(event, args):
    if event == "open" and "purevesting-database" in str(args[0]):
        opened.append(str(args[0]).replace("\\\\", "/").split("purevesting-database/")[-1])
sys.addaudithook(watch)
sys.argv = sys.argv[1:]
try:
    runpy.run_path(sys.argv[0], run_name="__main__")
except SystemExit as end:
    print("${OPENED}" + ",".join(sorted(set(opened))))
    sys.exit(end.code)
`;
  const run = spawnSync('python3', ['-c', code, path.join(site, 'scripts', 'import_places.py'), '--database', database, ...options],
    { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  return { status: run.status, out: run.stdout + run.stderr, opened: (run.stdout.split(OPENED)[1] || '').trim().split(',') };
}

// The lines of a sheet the script wrote, as [{column: words}].
function lines({ site }, name) {
  const run = spawnSync('python3', ['-c', 'import csv, json, sys\nprint(json.dumps(list(csv.DictReader(open(sys.argv[1], encoding="utf-8", newline="")))))',
    path.join(site, 'data', name)], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
}
const ids = (folders) => lines(folders, 'places.csv').map((line) => line.database_id);

// Every file in the site folder that is not one of its own scripts or templates.
function everythingWritten({ site }) {
  return fs.readdirSync(site, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile()).map((file) => path.join(file.parentPath || file.path, file.name))
    .filter((file) => !/[\\/](scripts|templates)[\\/]/.test(file.slice(site.length)))
    .map((file) => file + '\n' + fs.readFileSync(file, 'utf8')).join('\n');
}


/* 2. WHAT MUST NEVER BE COPIED ============================================= */

test('the import never copies contacts, notes, trouble findings or a new column, and never opens private/', () => {
  const folders = makeFolders([organisation('kerala-good')]);
  const run = importPlaces(folders);
  assert.equal(run.status, 0, run.out);
  assert.deepEqual(ids(folders), ['kerala-good'], 'the good place is copied');
  assert.deepEqual(run.opened, ['data/branches.csv', 'data/organisations.csv', 'data/progress.csv', 'data/services.csv', 'data/sources.csv'],
    'these five files and no other');
  assert.ok(!everythingWritten(folders).includes('SECRET'), 'nothing private is in the two sheets');
  assert.ok(!run.out.includes('SECRET'), 'and nothing private is printed');
});

test('nothing private reaches the pages, the search box or the sitemap either', () => {
  const folders = makeFolders([organisation('kerala-good'), organisation('kerala-low', { org: { name: 'SECRET low', confidence: 'low' } })]);
  assert.equal(importPlaces(folders).status, 0);
  // What the page maker needs beside the two sheets: the real lists, which are
  // public, and empty ones.
  ['.assetsignore', 'partials/header.html', 'partials/footer.html', 'partials/bottom-bar.html', 'data/shariah-history.csv',
    'data/stock-names.csv', 'data/search-words.csv'].forEach((file) => fs.copyFileSync(path.join(SITE, file), path.join(folders.site, file)));
  ['asked.csv', 'missing.csv'].forEach((name) =>
    fs.writeFileSync(path.join(folders.site, 'data', name), fs.readFileSync(path.join(SITE, 'data', name), 'utf8').split(/\r?\n/)[0] + '\n'));
  const made = spawnSync('python3', [path.join(folders.site, 'scripts', 'build_site.py')], { encoding: 'utf8' });
  assert.ok(fs.existsSync(path.join(folders.site, 'map', 'place', 'good-kochi')), made.stdout + made.stderr);
  const page = fs.readFileSync(path.join(folders.site, 'map', 'place', 'good-kochi', 'index.html'), 'utf8');
  assert.match(page, /Small loan/);
  assert.match(page, /Not published, ask them\./);
  assert.match(page, /<li>Visit the office\.<\/li>\s*<li>Fill in the form\.<\/li>/);
  assert.ok(!everythingWritten(folders).includes('SECRET'));
});

test('low confidence, "do not publish" and "may be closed" are never copied, wherever they are written', () => {
  const refused = {
    'kerala-low': { org: { confidence: 'low' } },
    'kerala-no-word': { org: { confidence: '' } },
    'kerala-no': { org: { publish: 'do not publish' } },
    'kerala-no-because': { org: { publish: 'do not publish: ask first' } },
    'kerala-empty-publish': { org: { publish: '' } },
    'kerala-closed-life': { org: { newest_sign_of_life: 'may be closed' } },
    'kerala-closed-why': { org: { why: 'The phone is dead. May be closed.' } },
    'kerala-closed-publish': { org: { publish: 'may be closed' } },
    'kerala-closed-notes': { org: { notes: 'It MAY BE CLOSED.' } },
  };
  const folders = makeFolders([organisation('kerala-good'), organisation('kerala-high', { org: { confidence: 'high' } }),
    ...Object.entries(refused).map(([id, change]) => organisation(id, change))]);
  const run = importPlaces(folders);
  assert.equal(run.status, 0, run.out);
  assert.deepEqual(ids(folders).sort(), ['kerala-good', 'kerala-high']);
  const written = everythingWritten(folders);
  Object.keys(refused).forEach((id) => assert.ok(!written.includes(id), id + ' is nowhere'));
});

test('only a batch marked "researched" or "checked" is copied', () => {
  const statuses = { researched: true, checked: true, checking: false, 'not started': false, researching: false, '': false };
  Object.entries(statuses).forEach(([status, copied]) => {
    const folders = makeFolders([organisation('kerala-good')], { batches: [['0', 'National lists (all India)', status], ['5', 'Kerala', status]] });
    assert.equal(importPlaces(folders).status, 0);
    assert.equal(ids(folders).length, copied ? 1 : 0, '"' + status + '"');
  });
});

test('a service for all India waits for the national list too', () => {
  const everywhere = organisation('kerala-wide', { service: { area: 'all India' } });
  const waiting = makeFolders([everywhere], { batches: [['0', 'National lists (all India)', 'checking'], ['5', 'Kerala', 'checked']] });
  importPlaces(waiting);
  assert.deepEqual(ids(waiting), []);
  const ready = makeFolders([everywhere]);
  importPlaces(ready);
  assert.deepEqual(lines(ready, 'places.csv').map((line) => line.works_in), ['all India']);
});

test('a place that only the national list found waits for it, also when its state is ready', () => {
  const one = [organisation('bihar-al-khair', { state: 'Bihar', city: 'Patna' })];
  const withNational = (status) => [['0', 'National lists (all India)', status], ['6', 'Bihar', 'researched']];
  const waiting = makeFolders(one, { batches: withNational('checking') });
  const run = importPlaces(waiting);
  assert.equal(run.status, 0, run.out);
  assert.equal(lines(waiting, 'places.csv').length, 0);
  assert.match(run.out, /waits for National lists/);
  const ready = makeFolders(one, { batches: withNational('checked') });
  importPlaces(ready);
  assert.equal(lines(ready, 'places.csv').length, 1);
});

test('"No Shariah claim" never turns into a Shariah check on the page', () => {
  const place = makeFolders([
    organisation('kerala-none', { org: { shariah_side: 'No Shariah claim. A minister said the loans are interest-free.' } }),
    organisation('kerala-says', { city: 'Aluva', org: { shariah_side: 'They say it is interest-free. No outside check is named.' } }),
    organisation('kerala-grant', { city: 'Kollam', org: { shariah_side: 'Government grants. No Shariah claim.' } }),
    organisation('kerala-silent', { city: 'Thrissur', org: { shariah_side: 'They do not say halal or Shariah. They say it is interest-free.' } }),
    organisation('kerala-half', { city: 'Kannur', org: { shariah_side: 'They keep zakat in its own account; no Shariah board is named.' } }),
  ]);
  importPlaces(place);
  assert.deepEqual(lines(place, 'places.csv').map((line) => line.shariah_check_as_they_say),
    ['', 'They say it is interest-free.', '', '', 'They keep zakat in its own account.']);
});

test('what MAS took off a page stays off: an address, a PDF in Sources', () => {
  const pdf = { file: 'organisations', row_id: 'gujarat-al-ameen-lokhit-trust', column: 'name', link: 'https://trust.example.org/list.pdf', date_seen: '2026-12-20', source_type: 'own website' };
  const place = makeFolders([
    organisation('gujarat-wbvf-bharuch', { state: 'Gujarat', city: 'Bharuch' }),
    organisation('gujarat-al-ameen-lokhit-trust', { state: 'Gujarat', city: 'Ahmedabad', sources: [pdf] }),
  ], { batches: [['0', 'National lists (all India)', 'checking'], ['10', 'Gujarat', 'researched']] });
  importPlaces(place);
  const [first, second] = lines(place, 'places.csv');
  assert.equal(first.address, '');
  assert.notEqual(first.phone, '');
  assert.notEqual(second.address, '');
  assert.match(second.sources, /example\.org\/about/);
  assert.doesNotMatch(second.sources, /\.pdf/);
});

test('one service that is closed now is left out, and its note is never shown', () => {
  const good = organisation('kerala-good');
  good.services.push({ ...good.services[0], service_id: 'kerala-good--old', service_name: 'Old loan', notes: 'CLOSED since June. SECRET reason' });
  const folders = makeFolders([good]);
  const run = importPlaces(folders);
  assert.deepEqual(lines(folders, 'place-services.csv').map((line) => line.name), ['Small loan']);
  assert.ok(!run.out.includes('SECRET'));
});


test('"CLOSED" also counts in the name of a service, and in the note about a place with one service', () => {
  const inName = organisation('kerala-name', { service: { service_name: 'Money for girls (2026-27 forms CLOSED)' } });
  const inNote = organisation('kerala-note', { city: 'Aluva', org: { notes: 'CLOSED NOW: the next forms come later. SECRET' } });
  // The note may be about the other service, so a place with two keeps both.
  const two = organisation('kerala-two', { city: 'Kollam', org: { notes: 'The study loan is CLOSED. SECRET' } });
  two.services.push({ ...two.services[0], service_id: 'kerala-two--gift', service_name: 'Gift' });
  // A reminder for the researcher does not close anything today.
  const reminder = organisation('kerala-reminder', { city: 'Thrissur', org: { notes: 'After that date change OPEN to CLOSED. SECRET' } });
  const folders = makeFolders([inName, inNote, two, reminder]);
  const run = importPlaces(folders);
  assert.deepEqual(ids(folders).sort(), ['kerala-reminder', 'kerala-two']);
  assert.equal(lines(folders, 'place-services.csv').length, 3);
  assert.ok(!run.out.includes('SECRET'));
});

test('a place whose own name the house rules do not allow stays off, and MAS is told', () => {
  const folders = makeFolders([organisation('kerala-good'), organisation('kerala-named', { org: { name: 'Darul Example Fund' } })]);
  const run = importPlaces(folders);
  assert.deepEqual(ids(folders), ['kerala-good']);
  assert.match(run.out, /because of its name[^]*Darul Example Fund/);
});

test('a place that waits for MAS is not copied', () => {
  const waits = organisation('jharkhand-state-livelihood-promotion-society', { state: 'Jharkhand', city: 'Ranchi' });
  const folders = makeFolders([waits, organisation('jharkhand-other', { state: 'Jharkhand', city: 'Dhanbad' })],
    { batches: [['0', 'National lists (all India)', 'checked'], ['15', 'Jharkhand', 'researched']] });
  const run = importPlaces(folders);
  assert.deepEqual(ids(folders), ['jharkhand-other']);
  assert.match(run.out, /WAITS FOR A YES FROM MAS/);
});


/* 3. THE BADGE ============================================================= */

test('"Registered" only when an official record has the same name and the same number', () => {
  const official = (change) => ({ sources: [{ file: 'organisations', row_id: 'kerala-good', column: 'registration_number', source_type: 'official',
    link: 'https://registrar.example.gov.in/list', proving_line: 'Noor Society of kerala-good, KL/1', date_seen: '2026-12-21', ...change }] });
  const badge = (change) => {
    const folders = makeFolders([organisation('kerala-good', change)]);
    assert.equal(importPlaces(folders).status, 0);
    return lines(folders, 'places.csv')[0].badge;
  };
  assert.equal(badge(official({})), 'Registered · checked online');
  assert.equal(badge({}), 'Listed', 'no official record');
  assert.equal(badge(official({ proving_line: 'Noor Society of kerala-good, KL/2' })), 'Listed', 'another number');
  assert.equal(badge(official({ proving_line: 'Noor Trust, KL/1' })), 'Listed', 'another name');
  assert.equal(badge(official({ source_type: 'news' })), 'Listed', 'a newspaper is not a record');
  assert.equal(badge(official({ link: 'https://kerala-good.example.org/certificate' })), 'Listed', 'its own website is not a record');
  assert.equal(badge(official({ column: 'trouble_found' })), 'Listed', 'a trouble finding is not a record');
});


/* 4. RUNNING IT AGAIN ====================================================== */

test('a second run changes nothing; --check never writes', () => {
  const folders = makeFolders([organisation('kerala-good')]);
  const before = everythingWritten(folders);
  importPlaces(folders, '--check');
  assert.equal(everythingWritten(folders), before, '--check');
  importPlaces(folders);
  const after = everythingWritten(folders);
  assert.match(importPlaces(folders).out, /Nothing is new/);
  assert.equal(everythingWritten(folders), after);
});

test('a line written by hand is taken over: its address, the visited badge and "hidden" stay', () => {
  const places = ourLine({ slug: 'noor', name: 'Noor', official_name: 'Noor Society of kerala-good', type: 'cooperative', can_do: 'borrow',
    state: 'Kerala', city: 'Kochi', badge: 'Visited by Moin', checked_on: '2026-12-01', hidden: 'MAS: wait', sources: 'Site https://example.org', found_on: '2026-12-01' })
    + ourLine({ slug: 'by-hand', name: 'By Hand', type: 'trust', can_do: 'give', state: 'Kerala', city: 'Kochi', found_on: '2026-12-01' });
  const folders = makeFolders([organisation('kerala-good')], { places });
  importPlaces(folders);
  const [taken, byHand, ...more] = lines(folders, 'places.csv');
  assert.deepEqual(more, []);
  assert.deepEqual([taken.slug, taken.name, taken.badge, taken.checked_on, taken.hidden, taken.database_id, taken.phone],
    ['noor', 'Noor', 'Visited by Moin', '2026-12-01', 'MAS: wait', 'kerala-good', '0484 1234567']);
  assert.deepEqual([byHand.slug, byHand.hidden], ['by-hand', ''], 'the other line is left alone');
});

test('a place the database no longer allows is hidden, and comes back when it is allowed again', () => {
  const folders = makeFolders([organisation('kerala-good')]);
  importPlaces(folders);
  const publish = (word) => fs.writeFileSync(path.join(folders.database, 'data', 'organisations.csv'),
    sheet(COLUMNS.organisations, organisation('kerala-good', { org: { publish: word } }).organisations));
  publish('do not publish');
  importPlaces(folders);
  assert.match(lines(folders, 'places.csv')[0].hidden, /the database no longer lists it$/);
  publish('yes');
  importPlaces(folders);
  assert.equal(lines(folders, 'places.csv')[0].hidden, '');
});

test('while a batch is checked again, its places stay as they are', () => {
  const folders = makeFolders([organisation('kerala-good')]);
  importPlaces(folders);
  const before = everythingWritten(folders);
  fs.writeFileSync(path.join(folders.database, 'data', 'progress.csv'), sheet(COLUMNS.progress, [{ area: 'Kerala', status: 'checking' }]));
  importPlaces(folders);
  assert.equal(everythingWritten(folders), before);
});


/* 5. THE WORDS ============================================================= */

test('sentences the house rules do not allow are cut, and a cooperative is never called a bank', () => {
  const folders = makeFolders([organisation('kerala-good', {
    service: { who_can_use: 'Any member. We could not read the second page. Our bank serves all.', papers_needed: 'Bank cheque and photo' },
  })]);
  importPlaces(folders);
  const [service] = lines(folders, 'place-services.csv');
  assert.equal(service.who_can_join, 'Any member.');
  assert.equal(service.papers_needed, 'Bank cheque and photo');
});

test('the fee and the steps are written for a visitor', () => {
  // (A trust keeps its steps beside each service; a cooperative says them once, at the top.)
  const service = (change) => {
    const folders = makeFolders([organisation('kerala-good', { org: { type: 'trust' }, service: change })]);
    assert.equal(importPlaces(folders).status, 0);
    return lines(folders, 'place-services.csv')[0];
  };
  assert.equal(service({ fee: 'not published (it is a gift, not a loan)' }).fee, 'Not published, ask them.');
  assert.equal(service({ fee: 'They say interest-free. WARNING: after one year there is interest.' }).fee,
    'They say interest-free. After one year there is interest.');
  assert.equal(service({ how_to_join: 'OPEN until 15 January 2027. Apply online.' }).how_to_join, 'OPEN until 15 January 2027. Apply online.');
  assert.equal(service({ how_to_join: 'Visit the office. Fill in the form.' }).how_to_join, '1) Visit the office.|2) Fill in the form.');
});
