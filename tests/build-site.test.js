/* ==========================================================================
   TESTS FOR THE PAGE MAKER — scripts/build_site.py (step 2.1; the bottom bar
   was added to it in step 2.2; the answers file in step 2.3)
   Run every test with:   node --test tests/
   (Node 18 or newer, and Python 3, which the checker needs anyway.)

   The page maker copies partials/header.html, partials/footer.html and
   partials/bottom-bar.html into every page, between the marker lines
   (<!-- HEADER START --> … <!-- HEADER END -->, and the same for FOOTER and
   BOTTOM BAR). What is checked:
     1. The real site is up to date: nothing is waiting to be copied. (If
        this fails, someone changed a partial and forgot to run
        python3 scripts/build_site.py.)
     2. On a copy of the site with empty marker pairs, it fills all three
        parts, and leaves everything outside the markers exactly as it was.
     3. Running it twice changes nothing the second time. --check changes
        nothing, and says which pages would change.
     4. All or nothing: if one page has a marker doubled or missing, nothing
        at all is written, and the message names the page.
     5. A page with Windows line endings stays all Windows line endings.
     6. A partial that is empty or missing is refused.
     7. The menu and the bottom bar say what step 2.2 asked for: six menu
        words in order, five tabs in order, the four rooms first in the
        footer.
   8. (Step 2.3) The answers file, assets/data/answers.json, the one search
      box reads: made from each page's pv-answer block, the newest month of
      data/shariah-history.csv, data/stock-names.csv and
      data/search-words.csv; the same every time; and a page with no
      pv-answer block, or a wrong one, stops everything and is named.
   9. (Step 2.7) "People asked": data/asked.csv makes /asked/<slug>/ for each
      line and the list page /asked/; every line also lands in the answers
      file; the list is newest first and grouped by room; and a bad line
      (a long question, a school's name, a link to a page that does not
      exist, a date that is not a date …) stops everything and is named,
      with its line number.
  10. (Step 3.3) The missing list: data/missing.csv makes /map/missing/ and
      one search answer for each line; a wrong line stops everything.
  11. SHOW_THE_MAP: off hides the map's pages, on shows them.
  12. (Step 3.2) A hidden place is off the map; the two forms are off or on.
   Tests 2 to 6 work on a copy in a temporary folder; the real pages are
   never touched. The page maker ends a normal run by running the checker on
   that small copy, whose pages are bare on purpose, so these tests read the
   files and the words it prints, not the checker's verdict. Not published on
   the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');
const SCRIPT = path.join(SITE, 'scripts', 'build_site.py');

// What a small copy of the site needs for the page maker to run in it.
const FILES_IT_NEEDS = [
  '.assetsignore',
  'scripts/build_site.py',
  'scripts/check_site.py',
  'scripts/check_places.py',   // the three badges are spelled there (step 3.1)
  'partials/header.html',
  'partials/footer.html',
  'partials/bottom-bar.html',
  // Step 2.7: the "People asked" pages are made from these two templates.
  'templates/asked.html',
  'templates/asked-index.html',
  // Step 3.1: the halal map.
  'templates/map.html',
  'templates/map-city.html',
  'templates/map-place.html',
  'templates/map-parts.html',
  'templates/map-all-india.html',   // step 3.5: "Works all over India"
  // Step 3.3: /map/missing/ is made from this one.
  'templates/map-missing.html',
];

// A page's own short answer, as every page keeps it in its <head> (step 2.3).
const ANSWER_BLOCK = '<script type="application/json" id="pv-answer">{"q":"Is EPF halal?","a":"Scholars differ","sign":"differ","room":"save","words":["pf","epf"]}</script>';

// A small page with empty marker pairs, like _template.html has.
const EMPTY_PAGE = `<!doctype html>
<html lang="en">
<head>
<title>A test page</title>
${ANSWER_BLOCK}
</head>

<body>

<!-- HEADER START -->
<!-- HEADER END -->

<main>
  <h1>Hello</h1>
</main>

<!-- FOOTER START -->
<!-- FOOTER END -->

<script src="/assets/site.js"></script>

<!-- BOTTOM BAR START -->
<!-- BOTTOM BAR END -->

</body>
</html>
`;

// The three small data files the answers file is made from. Two months in
// the history, so a test can see that only the newest one counts.
const HISTORY = `month,date_of_data,symbol,company,on_list
2026-09,2026-09-30,ETERNAL,Eternal Ltd.,0
2026-10,2026-10-30,ETERNAL,Eternal Ltd.,1
2026-10,2026-10-30,RELIANCE,Reliance Industries Ltd.,0
2026-10,2026-10-30,TCS,Tata Consultancy Services Ltd.,1
`;
const STOCK_NAMES = `old_name,symbol,note
Zomato,ETERNAL,
Gone Ltd,NOSUCHSYMBOL,
`;
const SEARCH_WORDS = `word,means
byaj,riba
pf,EPF
`;

// Runs the page maker of a site folder. Returns its exit code and what it said.
function run(folder, ...args) {
  const script = path.join(folder, 'scripts', 'build_site.py');
  const result = spawnSync('python3', [script, ...args], { encoding: 'utf8' });
  return { code: result.status, out: result.stdout + result.stderr };
}

// A small site: the files the page maker needs, and the pages given as { path: text }.
// The header line of data/asked.csv (step 2.7). A small site starts with no question.
const ASKED_HEADER = 'slug,question,short_answer,sign,room,full_answer,links,date,video\n';

// The header line of data/places.csv (step 3.1). A small site starts with no place.
const PLACES_HEADER = fs.readFileSync(path.join(SITE, 'data', 'places.csv'), 'utf8').split(/\r?\n/)[0] + '\n';

// SHOW_THE_MAP in scripts/build_site.py hides or shows the map. A small site
// always starts with it on, so these tests pass whichever way MAS has it.
function setTheMap(folder, on) {
  const script = path.join(folder, 'scripts', 'build_site.py');
  const text = fs.readFileSync(script, 'utf8');
  assert.match(text, /^SHOW_THE_MAP = (True|False)$/m);
  fs.writeFileSync(script, text.replace(/^SHOW_THE_MAP = (True|False)$/m, 'SHOW_THE_MAP = ' + (on ? 'True' : 'False')));
}

// Step 3.3: the header line of data/missing.csv, and one good line. A small
// site starts with an empty list, which still makes /map/missing/.
const MISSING_HEADER = 'slug,name,means,question,short_answer,room,search_words,true_today,meanwhile,meanwhile_link,checked_on,source_1,source_1_link,source_2,source_2_link\n';
const MISSING_LINE = 'islamic-bank,An Islamic bank,A bank without interest.,Is there an Islamic bank in India?,"No, not yet",save,islamic bank;Halal Bank,The list has none.,See the home page,/,2026-12-22,The list,https://example.com/list,,\n';

// The three list pages every small site gets, even from empty lists.
const MADE_EVERY_TIME = ['/asked/', '/map/', '/map/missing/'];

function makeSite(pages, askedCsv = ASKED_HEADER, placesCsv = PLACES_HEADER, missingCsv = MISSING_HEADER) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'build-site-'));
  FILES_IT_NEEDS.forEach((rel) => {
    fs.mkdirSync(path.dirname(path.join(folder, rel)), { recursive: true });
    fs.copyFileSync(path.join(SITE, rel), path.join(folder, rel));
  });
  setTheMap(folder, true);
  fs.mkdirSync(path.join(folder, 'data'), { recursive: true });
  fs.writeFileSync(path.join(folder, 'data', 'shariah-history.csv'), HISTORY);
  fs.writeFileSync(path.join(folder, 'data', 'stock-names.csv'), STOCK_NAMES);
  fs.writeFileSync(path.join(folder, 'data', 'search-words.csv'), SEARCH_WORDS);
  fs.writeFileSync(path.join(folder, 'data', 'asked.csv'), askedCsv);
  fs.writeFileSync(path.join(folder, 'data', 'places.csv'), placesCsv);
  fs.writeFileSync(path.join(folder, 'data', 'missing.csv'), missingCsv);
  Object.entries(pages).forEach(([page, text]) => {
    fs.mkdirSync(path.dirname(path.join(folder, page)), { recursive: true });
    fs.writeFileSync(path.join(folder, page), text);
  });
  return folder;
}

// Reads a file byte for byte (no line-ending changes).
function read(folder, page) {
  return fs.readFileSync(path.join(folder, page), 'utf8');
}

function count(text, piece) {
  return text.split(piece).length - 1;
}

test('the real site is up to date: no file is waiting for the page maker', () => {
  const result = spawnSync('python3', [SCRIPT, '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.ok(!/WOULD CHANGE/.test(result.stdout), result.stdout);
});

test('it fills the header, footer and bottom bar, and leaves the rest alone', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'about/index.html': EMPTY_PAGE });
  const result = run(folder);
  assert.match(result.out, /Header, footer and bottom bar: 5 pages looked at, 5 changed/, result.out);

  ['index.html', 'about/index.html'].forEach((page) => {
    const text = read(folder, page);
    assert.equal(count(text, '<header class="site-header">'), 1, page + ': one header');
    assert.equal(count(text, '<footer class="site-footer">'), 1, page + ': one footer');
    assert.equal(count(text, 'class="bottom-bar"'), 1, page + ': one bottom bar');

    // Each part sits between its own markers, and the bar is the last thing before </body>.
    const headerAt = text.indexOf('<header class="site-header">');
    assert.ok(text.indexOf('<!-- HEADER START -->') < headerAt && headerAt < text.indexOf('<!-- HEADER END -->'));
    const footerAt = text.indexOf('<footer class="site-footer">');
    assert.ok(text.indexOf('<!-- FOOTER START -->') < footerAt && footerAt < text.indexOf('<!-- FOOTER END -->'));
    const barAt = text.indexOf('class="bottom-bar"');
    assert.ok(text.indexOf('<!-- BOTTOM BAR START -->') < barAt && barAt < text.indexOf('<!-- BOTTOM BAR END -->'));
    assert.ok(text.indexOf('<!-- BOTTOM BAR END -->') < text.indexOf('</body>'));

    // What is outside the markers is exactly as it was.
    assert.ok(text.includes('<title>A test page</title>'));
    assert.ok(text.includes('<main>\n  <h1>Hello</h1>\n</main>'));
    assert.ok(text.includes('<script src="/assets/site.js"></script>'));
  });
});

test('running it twice changes nothing; --check changes nothing and says what would change', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'zakat/index.html': EMPTY_PAGE });

  const before = read(folder, 'index.html');
  const waiting = run(folder, '--check');
  assert.equal(waiting.code, 1, '--check answers 1 when files would change');
  assert.match(waiting.out, /WOULD CHANGE index\.html/);
  assert.match(waiting.out, /WOULD CHANGE zakat\/index\.html/);
  assert.equal(read(folder, 'index.html'), before, '--check wrote nothing');

  run(folder);
  const afterFirst = [read(folder, 'index.html'), read(folder, 'zakat/index.html')];

  const second = run(folder);
  assert.match(second.out, /Nothing to change/, second.out);
  assert.equal(read(folder, 'index.html'), afterFirst[0]);
  assert.equal(read(folder, 'zakat/index.html'), afterFirst[1]);
  assert.equal(run(folder, '--check').code, 0, 'nothing is waiting any more');
});

test('all or nothing: a page with a doubled marker stops everything, and is named', () => {
  const doubled = EMPTY_PAGE.replace('<!-- FOOTER START -->', '<!-- FOOTER START -->\n<!-- FOOTER START -->');
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'bad/index.html': doubled });
  const result = run(folder);
  assert.equal(result.code, 1);
  assert.match(result.out, /bad\/index\.html/);
  assert.match(result.out, /nothing changed/i);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE, 'the good page was not touched either');
  assert.equal(read(folder, 'bad/index.html'), doubled);
  assert.equal(run(folder, '--check').code, 2, '--check says the page maker cannot work it out');
});

test('all or nothing: a page with the bottom bar markers missing stops everything', () => {
  const missing = EMPTY_PAGE.replace('<!-- BOTTOM BAR START -->\n<!-- BOTTOM BAR END -->\n', '');
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'old/index.html': missing });
  const result = run(folder);
  assert.equal(result.code, 1);
  assert.match(result.out, /old\/index\.html/);
  assert.match(result.out, /BOTTOM BAR START/);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE);
});

test('a page with Windows line endings stays all Windows line endings', () => {
  const windows = EMPTY_PAGE.replace(/\n/g, '\r\n');
  const folder = makeSite({ 'index.html': windows, 'unix/index.html': EMPTY_PAGE });
  run(folder);

  const text = read(folder, 'index.html');
  assert.ok(text.includes('<header class="site-header">'));
  assert.ok(!/[^\r]\n/.test(text), 'every line of the Windows page ends with \\r\\n');
  assert.ok(!read(folder, 'unix/index.html').includes('\r'), 'the other page has no \\r at all');
  assert.equal(run(folder, '--check').code, 0, 'a second run finds nothing to change');
});

test('a partial that is empty, or missing, is refused and nothing is written', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  fs.writeFileSync(path.join(folder, 'partials', 'bottom-bar.html'), '\n');
  const empty = run(folder);
  assert.equal(empty.code, 1);
  assert.match(empty.out, /partials\/bottom-bar\.html is empty/);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE);

  fs.copyFileSync(path.join(SITE, 'partials', 'bottom-bar.html'), path.join(folder, 'partials', 'bottom-bar.html'));
  fs.rmSync(path.join(folder, 'partials', 'footer.html'));
  const missingFile = run(folder);
  assert.equal(missingFile.code, 1);
  assert.match(missingFile.out, /partials\/footer\.html is missing/);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE);
});

test('the menu has the four rooms, then Tools and Learn, and the Join button', () => {
  const header = read(SITE, 'partials/header.html');
  const words = [...header.matchAll(/<div class="nav-item[^"]*">\s*<a href="([^"]+)">([^<]+)<\/a>/g)]
    .map((match) => [match[1], match[2]]);
  assert.deepEqual(words.slice(0, 6), [
    ['/riba/', 'Loans &amp; riba'],
    ['/save/', 'Save &amp; bank'],
    ['/invest/', 'Invest'],
    ['/zakat/', 'Zakat'],
    ['/tools/', 'Tools'],
    ['/learn/', 'Learn'],
  ]);
  assert.deepEqual(words[6], ['/join/', 'Join'], 'the Join button comes after the six words');
  assert.match(header, /<div class="nav-item nav-me">\s*<a href="\/me\/">[\s\S]*?<\/svg>Me<\/a>/, 'a small Me link with its icon (step 5.1)');
  assert.match(header, /<a class="pill-phone" href="\/join\/">Join<\/a>/, 'a phone gets the Join pill beside the logo');
});

test('the bottom bar has five plain links: Home, Search, Tools, Me, Ask', () => {
  const bar = read(SITE, 'partials/bottom-bar.html');
  const tabs = [...bar.matchAll(/<a class="bottom-tab" href="([^"]+)">[\s\S]*?<span>([^<]+)<\/span>/g)]
    .map((match) => [match[1], match[2]]);
  assert.deepEqual(tabs, [
    ['/', 'Home'],
    ['/search/', 'Search'],     // the one box (step 2.3)
    ['/tools/', 'Tools'],
    ['/me/', 'Me'],             // what the visitor saved (step 5.1)
    ['/ask/', 'Ask'],
  ]);
  assert.equal(count(bar, '<svg'), 5, 'each tab has one icon');
  assert.equal(count(bar, 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'), 5, 'icons are 2px lines with round ends');
});

test('the footer has the four rooms first, then the other links', () => {
  const footer = read(SITE, 'partials/footer.html');
  const nav = footer.slice(footer.indexOf('<nav class="footer-nav"'), footer.indexOf('</nav>', footer.indexOf('<nav class="footer-nav"')));
  const links = [...nav.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((match) => match[1]);
  assert.deepEqual(links.slice(0, 4), ['/riba/', '/save/', '/invest/', '/zakat/']);
  assert.deepEqual(links.slice(4, 8), ['/tools/', '/learn/', '/videos/', '/ask/']);
  assert.ok(links.includes('/privacy/'));
});


/* 8. THE ANSWERS FILE (step 2.3) ======================================== */

const ANSWERS = 'assets/data/answers.json';

function answers(folder) {
  return JSON.parse(read(folder, ANSWERS));
}

test('answers file: made from each page\'s pv-answer block, with its address', () => {
  const folder = makeSite({ 'instruments/epf/index.html': EMPTY_PAGE });
  const result = run(folder);
  assert.match(result.out, /answers\.json: 4 pages and 3 companies, rewritten/, result.out);
  const made = answers(folder);
  // (The three list pages are made in every site, even with nothing in them.)
  assert.deepEqual(made.pages.filter((page) => !MADE_EVERY_TIME.includes(page.url)), [{
    url: '/instruments/epf/', q: 'Is EPF halal?', a: 'Scholars differ', sign: 'differ',
    room: 'save', words: ['pf', 'epf']
  }]);
});

test('answers file: companies come from the NEWEST month only, with names tidied', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  run(folder);
  const made = answers(folder);
  assert.equal(made.asOf, '2026-10-30');
  assert.equal(made.companies.length, 3);
  // Eternal is off the list in September and on it in October: October counts. "Ltd." is dropped.
  assert.deepEqual(made.companies[0], ['Eternal', 'ETERNAL', 1, [['Zomato', '']]]);
  assert.deepEqual(made.companies[1], ['Reliance Industries', 'RELIANCE', 0]);
});

test('answers file: "changes" lists each company whose answer moved, with the month (for /me/)', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  run(folder);
  // ETERNAL joined the list. RELIANCE and TCS are new in the second month:
  // one came in off the list, one came in on it.
  assert.deepEqual(answers(folder).changes, [
    ['ETERNAL', '2026-10', 1], ['RELIANCE', '2026-10', 0], ['TCS', '2026-10', 1]
  ]);
});

test('answers file: extra search words are copied; an old name for a missing symbol is a note, not a stop', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  const result = run(folder);
  assert.deepEqual(answers(folder).extra, { byaj: 'riba', pf: 'epf' });
  assert.match(result.out, /NOSUCHSYMBOL is not in the newest month/, result.out);
  assert.ok(fs.existsSync(path.join(folder, ANSWERS)));
});

test('answers file: {in} and {all} in an answer become the counts of the newest month', () => {
  const counted = EMPTY_PAGE.replace('"a":"Scholars differ"', '"a":"{in} of {all} pass"');
  const folder = makeSite({ 'halal-stocks/index.html': counted });
  run(folder);
  assert.equal(answers(folder).pages.find((page) => page.url === '/halal-stocks/').a, '2 of 3 pass');
});

test('answers file: the same every time. A second run changes nothing, and --check agrees', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'zakat/index.html': EMPTY_PAGE });
  run(folder);
  const first = read(folder, ANSWERS);
  const second = run(folder);
  assert.match(second.out, /Nothing to change/, second.out);
  assert.equal(read(folder, ANSWERS), first);
  assert.equal(run(folder, '--check').code, 0);
});

test('answers file: --check says it is waiting when the file is missing', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  const waiting = run(folder, '--check');
  assert.equal(waiting.code, 1);
  assert.match(waiting.out, /WOULD CHANGE assets\/data\/answers\.json/);
  assert.ok(!fs.existsSync(path.join(folder, ANSWERS)), '--check wrote nothing');
});

test('answers file: a page with no pv-answer block stops everything, and is named', () => {
  const bare = EMPTY_PAGE.replace(ANSWER_BLOCK + '\n', '');
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'newpage/index.html': bare });
  const result = run(folder);
  assert.equal(result.code, 1);
  assert.match(result.out, /newpage\/index\.html has no short answer/, result.out);
  assert.match(result.out, /nothing changed/i);
  assert.ok(!fs.existsSync(path.join(folder, ANSWERS)));
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE, 'the good page was not touched either');
});

test('answers file: 404.html and offline/ need no pv-answer block', () => {
  const bare = EMPTY_PAGE.replace(ANSWER_BLOCK + '\n', '');
  const folder = makeSite({ 'index.html': EMPTY_PAGE, '404.html': bare, 'offline/index.html': bare });
  const result = run(folder);
  assert.equal(result.code === 0 || result.code === 1, true);
  assert.equal(answers(folder).pages.filter((page) => !MADE_EVERY_TIME.includes(page.url)).length, 1, 'only the page with a block is in the file');
});

test('answers file: a wrong sign, room, long answer or bad JSON is refused and says which', () => {
  const cases = [
    [ANSWER_BLOCK.replace('"sign":"differ"', '"sign":"maybe"'), /"sign" must be one of/],
    [ANSWER_BLOCK.replace('"room":"save"', '"room":"bank"'), /"room" must be one of/],
    [ANSWER_BLOCK.replace('Scholars differ', 'Scholars differ about this one a lot'), /"a" is 7 words; it must be 2 to 5/],
    [ANSWER_BLOCK.replace('"a":"Scholars differ",', ''), /"a" is missing/],
    [ANSWER_BLOCK.replace('"words":["pf","epf"]', '"words":["pf","epf"'), /is not valid JSON/],
    [ANSWER_BLOCK.replace('Is EPF halal?', 'What does Deoband say?'), /names "Deoband"/],
    [ANSWER_BLOCK.replace('Scholars differ', 'Best stocks today'), /advice words "best stocks"/i],
  ];
  cases.forEach(([block, expected]) => {
    const folder = makeSite({ 'bad/index.html': EMPTY_PAGE.replace(ANSWER_BLOCK, block) });
    const result = run(folder);
    assert.equal(result.code, 1, block);
    assert.match(result.out, /bad\/index\.html|pv-answer block of bad\/index\.html/, result.out);
    assert.match(result.out, expected, result.out);
    assert.ok(!fs.existsSync(path.join(folder, ANSWERS)), 'nothing was written');
  });
});

test('answers file: two pv-answer blocks on one page are refused', () => {
  const folder = makeSite({ 'bad/index.html': EMPTY_PAGE.replace(ANSWER_BLOCK, ANSWER_BLOCK + '\n' + ANSWER_BLOCK) });
  const result = run(folder);
  assert.equal(result.code, 1);
  assert.match(result.out, /has 2 pv-answer blocks/, result.out);
});

test('answers file: a missing data file stops it, and says which', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  fs.rmSync(path.join(folder, 'data', 'search-words.csv'));
  const result = run(folder);
  assert.equal(result.code, 1);
  assert.match(result.out, /data\/search-words\.csv is missing/, result.out);
});

test('the real answers file: made by the page maker from the real pages, every page in it', () => {
  const real = JSON.parse(read(SITE, ANSWERS));
  assert.ok(real.pages.length >= 39, 'a page for each hand-written page: ' + real.pages.length);
  assert.equal(real.companies.length, 501);
  assert.ok(real.pages.every((page) => page.url.startsWith('/') && page.words.length > 0));
  // Nothing in it names a school, a council or a board (house rule 1).
  assert.ok(!/Deoband|Hanafi|Shafi|AAOIFI|Fiqh Academy/i.test(JSON.stringify(real.pages)));
});


/* ==========================================================================
   9. PEOPLE ASKED (step 2.7) — data/asked.csv makes /asked/ and /asked/<slug>/
   ========================================================================== */

// One good line of data/asked.csv, as a function so a test can change one part.
function askedLine(change = {}) {
  const line = Object.assign({
    slug: 'epf-interest',
    question: 'Is the interest on my EPF halal?',
    short_answer: 'Scholars differ',
    sign: 'differ',
    room: 'save',
    full_answer: 'Some fatwas say it is not riba. | Others say it is, so give it away.',
    links: '/instruments/epf/',
    date: '2026-12-01',
    video: ''
  }, change);
  const cell = (text) => '"' + String(text).replace(/"/g, '""') + '"';
  return ['slug', 'question', 'short_answer', 'sign', 'room', 'full_answer', 'links', 'date', 'video']
    .map((name) => cell(line[name])).join(',') + '\n';
}

// A small site with the EPF page (so a link to it is real) and these lines.
function askedSite(...lines) {
  return makeSite({ 'instruments/epf/index.html': EMPTY_PAGE }, ASKED_HEADER + lines.join(''));
}

test('people asked: a line makes its own page, in the answer-page pattern', () => {
  const folder = askedSite(askedLine());
  const result = run(folder);
  assert.ok(!/Stopped, nothing changed/.test(result.out), result.out);
  const page = read(folder, 'asked/epf-interest/index.html');
  assert.ok(page.startsWith('<!-- MADE BY scripts/build_site.py'), 'it says a script made it');
  assert.match(page, /<h1>Is the interest on my EPF halal\?<\/h1>/);
  assert.match(page, /class="sign sign-differ"/);
  assert.match(page, /<\/span>Scholars differ<\/p>/);
  // "|" starts a new paragraph.
  assert.match(page, /<p>Some fatwas say it is not riba\.<\/p>/);
  assert.match(page, /<p>Others say it is, so give it away\.<\/p>/);
  // The link is a card, and the closed Sources part names it. Its words are the page's own question.
  assert.match(page, /class="do-card" href="\/instruments\/epf\/"[\s\S]*Is EPF halal\?/);
  assert.match(page, /<details class="source sources"/);
  // The header, footer and bottom bar were put in.
  assert.equal(count(page, '<header class="site-header">'), 1);
  assert.equal(count(page, '<nav class="bottom-bar"'), 1);
  assert.match(page, /<time datetime="2026-12-01">1 December 2026<\/time>/);
});

test('people asked: every line is also in the answers file, so the one box finds it', () => {
  const folder = askedSite(askedLine());
  run(folder);
  const found = answers(folder).pages.find((page) => page.url === '/asked/epf-interest/');
  assert.ok(found, 'the question is in answers.json');
  assert.equal(found.q, 'Is the interest on my EPF halal?');
  assert.equal(found.a, 'Scholars differ');
  assert.equal(found.sign, 'differ');
  assert.equal(found.room, 'save');
  // Only "asked": a question about EPF must never rank above the EPF page itself (the real-file search tests check that).
  assert.deepEqual(found.words, ['asked']);
});

test('people asked: the list page groups by room, in the rooms\' order, newest first', () => {
  const folder = askedSite(
    askedLine({ slug: 'old-save', question: 'Old question about saving', date: '2026-11-01' }),
    askedLine({ slug: 'zakat-one', question: 'A zakat question', room: 'zakat', sign: 'note', date: '2026-11-20' }),
    askedLine({ slug: 'new-save', question: 'New question about saving', date: '2026-12-02' }));
  run(folder);
  const list = read(folder, 'asked/index.html');
  const place = (words) => list.indexOf(words);
  assert.ok(place('Save &amp; bank') > 0 && place('Save &amp; bank') < place('Zakat &amp; giving'), 'Save before Zakat');
  assert.ok(place('New question about saving') < place('Old question about saving'), 'newest first');
  assert.ok(place('New question about saving') < place('A zakat question'), 'the Save group comes before the Zakat group');
  assert.equal(count(list, 'class="tile"'), 3);
  assert.ok(!/<h2 id="riba">/.test(list), 'a room with no question is left out');
  assert.equal(count(list, '<h2 id='), 2, 'one heading for each room that has a question');
});

test('people asked: an empty list still makes /asked/, and says so kindly', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  run(folder);
  assert.match(read(folder, 'asked/index.html'), /No question is answered here yet/);
});

test('people asked: a line marked EXAMPLE is kept out of Google and out of sitemap.xml', () => {
  const folder = askedSite(askedLine({ slug: 'example-one', question: 'EXAMPLE — delete: Is EPF halal?' }));
  const result = run(folder);
  assert.match(result.out, /still has example rows/, result.out);
  assert.match(read(folder, 'asked/example-one/index.html'), /<meta name="robots" content="noindex">/);
  assert.ok(!/asked\/example-one/.test(read(folder, 'sitemap.xml')));
  assert.match(read(folder, 'sitemap.xml'), /https:\/\/purevesting\.com\/asked\//);
});

test('people asked: a video link shows as a picture that links to YouTube', () => {
  const folder = askedSite(askedLine({ video: 'https://youtu.be/dk3aXayWY9Y?si=abc' }));
  run(folder);
  const page = read(folder, 'asked/epf-interest/index.html');
  assert.match(page, /href="https:\/\/www\.youtube\.com\/watch\?v=dk3aXayWY9Y"/);
  assert.match(page, /src="https:\/\/i\.ytimg\.com\/vi\/dk3aXayWY9Y\/hqdefault\.jpg"/);
});

test('people asked: after a "no", the cards say what people do instead', () => {
  const folder = askedSite(askedLine({ sign: 'no', short_answer: 'It is riba' }));
  run(folder);
  assert.match(read(folder, 'asked/epf-interest/index.html'), /What people do instead/);
});

test('people asked: the same every time. A second run changes nothing', () => {
  const folder = askedSite(askedLine());
  run(folder);
  const again = run(folder, '--check');
  assert.equal(again.code, 0, again.out);
  assert.ok(!/WOULD CHANGE/.test(again.out), again.out);
});

// Each bad line stops everything, writes nothing, and says which line and what.
const BAD_LINES = [
  ['a question over 80 letters', askedLine({ question: 'Q'.repeat(81) }), /line 2: the question is 81 letters/],
  ['a short answer of one word', askedLine({ short_answer: 'Differ' }), /line 2: short_answer is 1 word/],
  ['a short answer of six words', askedLine({ short_answer: 'one two three four five six' }), /line 2: short_answer is 6 words/],
  ['a sign that does not exist', askedLine({ sign: 'maybe' }), /line 2: sign must be one of/],
  ['a room that does not exist', askedLine({ room: 'garden' }), /line 2: room must be one of/],
  ['a full answer over 120 words', askedLine({ full_answer: 'word '.repeat(121) }), /line 2: full_answer is 121 words/],
  ['a school of thought named', askedLine({ full_answer: 'The Hanafi school says so.' }), /line 2: it names "Hanafi"/],
  ['an advice word', askedLine({ full_answer: 'We recommend this, and it is guaranteed.' }), /line 2: it uses the advice words/],
  ['a slug with capitals', askedLine({ slug: 'Epf Interest' }), /line 2: slug "Epf Interest" must be small letters/],
  ['no link at all', askedLine({ links: '' }), /line 2: links is empty/],
  ['a link to a page that does not exist', askedLine({ links: '/no-such-page/' }), /line 2: \/no-such-page\/ is not a page of this site/],
  ['a date that is not a date', askedLine({ date: '8 December' }), /line 2: date must be like 2026-12-08/],
  ['a date in the future', askedLine({ date: '2099-01-01' }), /line 2: the date 2099-01-01 is in the future/],
  ['a video that is not YouTube', askedLine({ video: 'https://example.com/v' }), /line 2: video must be a YouTube link/],
];

BAD_LINES.forEach(([what, line, said]) => {
  test('people asked: ' + what + ' stops everything and is named', () => {
    const folder = askedSite(line);
    const result = run(folder);
    assert.equal(result.code, 1, result.out);
    assert.match(result.out, /Stopped, nothing changed/, result.out);
    assert.match(result.out, said, result.out);
    assert.ok(!fs.existsSync(path.join(folder, 'asked')), 'nothing was written');
  });
});

test('people asked: the same slug twice is refused, on the second line', () => {
  const folder = askedSite(askedLine(), askedLine());
  const result = run(folder);
  assert.equal(result.code, 1, result.out);
  assert.match(result.out, /line 3: slug "epf-interest" is there twice/, result.out);
});

test('people asked: a line may link to another question of the list', () => {
  const folder = askedSite(askedLine(), askedLine({ slug: 'second', question: 'A second question', links: '/asked/epf-interest/' }));
  const result = run(folder);
  assert.ok(!/Stopped, nothing changed/.test(result.out), result.out);
  assert.match(read(folder, 'asked/second/index.html'), /href="\/asked\/epf-interest\/"[\s\S]*Is the interest on my EPF halal\?/);
});

test('people asked: a missing column in the file stops it, and says which', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE }, 'slug,question\nx,y\n');
  const result = run(folder);
  assert.equal(result.code, 1, result.out);
  assert.match(result.out, /data\/asked\.csv must have the columns/, result.out);
});

test('people asked: the real list: both example rows make a page, and /learn/ links to /asked/', () => {
  const real = fs.readFileSync(path.join(SITE, 'data', 'asked.csv'), 'utf8');
  const lines = real.trim().split('\n');
  assert.equal(lines[0], 'slug,question,short_answer,sign,room,full_answer,links,date,video');
  assert.ok(lines.length >= 3, 'the header and the two example rows');
  assert.ok(fs.existsSync(path.join(SITE, 'asked', 'index.html')));
  assert.match(read(SITE, 'learn/index.html'), /<a class="tile" href="\/asked\/">/);
});


/* ==========================================================================
   THE HALAL MAP (step 3.1) — data/places.csv makes /map/, one page for each
   city and one for each place.
   ========================================================================== */

// One good line of data/places.csv, as a function so a test can change one part.
function placeLine(change = {}) {
  const place = {
    slug: 'noor-society', name: 'Noor Credit Society', official_name: 'Noor Credit Society Ltd', type: 'cooperative',
    can_do: 'save; borrow', about: 'Members save here.', state: 'Telangana', city: 'Hyderabad', area: 'Malakpet',
    registration_number: 'TS/1', badge: 'Listed', checked_on: '2026-12-22', found_on: '2026-12-20',
    sources: 'Its own page https://example.org/noor', ...change,
  };
  return PLACES_HEADER.trim().split(',').map((column) => '"' + (place[column] || '').replace(/"/g, '""') + '"').join(',') + '\n';
}

function mapSite(...lines) {
  return makeSite({ 'index.html': EMPTY_PAGE }, ASKED_HEADER, PLACES_HEADER + lines.join(''));
}

// Step 2.9 (MAS, 23 Dec 2026): one short line, no list of what was not found.
const CAREFUL_WORDS = /not checked yet|yourself|vouch|does not hold|did not find|found no/i;
// The page without the shared menu: since step 4.3 every menu has the line
// "Check a company yourself", which is not the map's own words.
const withoutMenu = (page) => page.replace(/<!-- HEADER START -->[\s\S]*?<!-- HEADER END -->/, '');

test('the halal map: a line makes a place page, a city page and the map', () => {
  const folder = mapSite(placeLine(), placeLine({ slug: 'amal-trust', name: 'Amal Trust', type: 'trust', can_do: 'give', area: 'Begumpet' }));
  const result = run(folder);
  assert.equal(count(result.out, 'Stopped'), 0, result.out);

  const society = read(folder, 'map/place/noor-society/index.html');
  assert.doesNotMatch(withoutMenu(society), CAREFUL_WORDS);
  assert.match(society, /<p class="place-badge">\s*<span class="meta">Found online 20 Dec 2026<\/span>/);
  assert.ok(society.includes('Not a bank. Savings here are not insured.'));
  assert.ok(society.includes('https://www.google.com/maps/search/?api=1&amp;query=Noor+Credit+Society'));
  assert.ok(!society.includes('The cost, in their words'), 'an empty cell shows nothing');

  const trust = read(folder, 'map/place/amal-trust/index.html');
  assert.doesNotMatch(withoutMenu(trust), CAREFUL_WORDS);
  assert.ok(!trust.includes('Not a bank'), 'only a cooperative gets this line');

  const city = read(folder, 'map/telangana/hyderabad/index.html');
  assert.equal(count(city, '<article'), 2);
  assert.ok(city.indexOf('Amal Trust') < city.indexOf('Noor Credit Society'), 'A to Z');
  assert.equal(count(city, 'Found online 20 Dec 2026'), 2);
  // The design of step 3.6: each card names the buildings it fits, and each building its number.
  assert.match(city, /<article class="place-card" data-for="give" data-place="amal-trust">/);
  assert.match(city, /data-need-count="save">1 place</);
  assert.match(city, /data-need-count="help"><\/span>/, 'a building with nothing shows no number');
  assert.doesNotMatch(withoutMenu(city), CAREFUL_WORDS);

  const map = read(folder, 'map/index.html');
  assert.match(map, /data-near-cards data-city=""/, 'the map opens on no city: the phone or the visitor chooses');
  assert.deepEqual(JSON.parse(read(folder, 'assets/data/map-cities.json')).cities, [['Hyderabad', 'Telangana', '/map/telangana/hyderabad/', 2]]);
  assert.match(map, /href="\/map\/telangana\/hyderabad\/"/);
  assert.doesNotMatch(withoutMenu(map), CAREFUL_WORDS);
  assert.ok(!map.includes('How we check a place'), 'no place has a badge, so no badge is explained');
  assert.equal(run(folder, '--check').code, 0, 'a second run changes nothing');
});

/* 9b. BRINGING THE RESEARCH TO THE MAP (step 3.5) ========================= */

const SERVICES_HEADER = fs.readFileSync(path.join(SITE, 'data', 'place-services.csv'), 'utf8').split(/\r?\n/)[0] + '\n';
function serviceLine(change = {}) {
  const service = {
    database_id: 'noor', service: 'loan', need: 'borrow', name: 'Small loan', who_can_join: 'Members of 3 months', where: 'Telangana',
    largest_amount: '₹20,000', fee: 'Not published, ask them.', papers_needed: 'Photo and address proof',
    how_to_join: '1) Go to the office.|2) Fill in the form.', link: 'https://example.org/loan', ...change,
  };
  return SERVICES_HEADER.trim().split(',').map((column) => '"' + (service[column] || '').replace(/"/g, '""') + '"').join(',') + '\n';
}
function servicesSite(places, services) {
  const folder = mapSite(...places);
  fs.writeFileSync(path.join(folder, 'data', 'place-services.csv'), SERVICES_HEADER + services.join(''));
  return folder;
}

test('a place page shows who can join, the fee, the papers, the steps, the hours and when each source was seen', () => {
  const folder = servicesSite([placeLine({ database_id: 'noor', phone: '040 1234567', timings: '10 am to 5 pm',
    how_to_join: '1) Visit the office.|2) Pay ₹100.', other_offices: 'Begumpet: 2 Main Road', about: '',
    sources: 'About it https://example.org/noor 2026-12-18 | Small loan https://example.org/loan' })], [serviceLine()]);
  const result = run(folder);
  const page = read(folder, 'map/place/noor-society/index.html');
  assert.match(page, /<ol class="place-steps">\s*<li>Visit the office\.<\/li>\s*<li>Pay ₹100\.<\/li>/, result.out);
  ['Small loan', 'Members of 3 months', 'Not published, ask them.', 'Photo and address proof', '₹20,000', 'Open: 10 am to 5 pm',
    '<li>Fill in the form.</li>', 'Other offices in Hyderabad', 'Begumpet: 2 Main Road', 'Found online 20 Dec 2026']
    .forEach((words) => assert.ok(page.includes(words), words));
  assert.match(page, /datetime="2026-12-18">18 December 2026<\/time>/, 'its own day');
  assert.match(page, /datetime="2026-12-20">20 December 2026<\/time>/, 'else the day we found the place');
  assert.doesNotMatch(withoutMenu(page), CAREFUL_WORDS);
});

test('a place page: one link for each email, and "their website" only for their own or a government one', () => {
  const links = ['https://www.example.org/loan', 'https://scheme.goa.gov.in/loan', 'https://news.example.com/loan'];
  const folder = servicesSite([placeLine({ database_id: 'noor', website: 'https://example.org', email: 'a@example.org; b@example.org' })],
    links.map((link, number) => serviceLine({ service: 'loan-' + number, link })));
  const result = run(folder);
  const page = read(folder, 'map/place/noor-society/index.html');
  assert.ok(page.includes('href="mailto:a@example.org"') && page.includes('href="mailto:b@example.org"'), result.out);
  assert.equal(count(page, 'See it on their website'), 2);
  assert.match(page, /news\.example\.com\/loan"[^>]*>Read more about it/);
});

test('a government scheme with no office gets no Google Maps link, and no empty "How to reach them"', () => {
  const folder = servicesSite([placeLine({ type: 'government', can_do: 'get help', about: '', area: '', database_id: 'noor' })], [serviceLine({ need: 'help' })]);
  const result = run(folder);
  const page = read(folder, 'map/place/noor-society/index.html');
  assert.ok(!page.includes('google.com/maps') && !page.includes('How to reach them'), result.out);
  assert.match(page, /class="place-facts" id="join"/, 'the button on its card still leads somewhere');
});

test('a place that works all over India gets the page /map/all-india/ and the big tile, and no city page', () => {
  const folder = servicesSite([placeLine(), placeLine({ slug: 'far-loans', name: 'Far Loans', official_name: 'Far Loans', type: 'charity', can_do: 'borrow',
    works_in: 'all India', state: 'Goa', city: 'Panaji', about: '', database_id: 'far' })], [serviceLine({ database_id: 'far' })]);
  const result = run(folder);
  assert.match(read(folder, 'map/all-india/index.html'), /href="\/map\/place\/far-loans\/"/, result.out);
  const map = read(folder, 'map/index.html');
  assert.match(map, /<a class="near-india" href="\/map\/all-india\/">/);
  assert.ok(!fs.existsSync(path.join(folder, 'map', 'goa')), 'its head office makes no city page');
  assert.ok(read(folder, 'sitemap.xml').includes('https://purevesting.com/map/all-india/<'));
  assert.equal(run(folder, '--check').code, 0, 'a second run changes nothing');
});

test('nothing works all over India: no page, no tile, and no link to it', () => {
  const folder = mapSite(placeLine());
  run(folder);
  assert.ok(!fs.existsSync(path.join(folder, 'map', 'all-india')));
  ['map/index.html', 'map/telangana/hyderabad/index.html', 'sitemap.xml', ANSWERS]
    .forEach((file) => assert.ok(!read(folder, file).includes('all-india'), file));
  assert.match(read(folder, 'map/index.html'), /href="#any-city">See what works all over India</);
});

test('a service with a wrong word or an unknown need stops everything', () => {
  [[{ who_can_join: 'The best place for members' }, /no praise and no promise/], [{ need: 'shop' }, /need/]]
    .forEach(([change, message]) => {
      const result = run(servicesSite([placeLine({ database_id: 'noor' })], [serviceLine(change)]));
      assert.equal(result.code, 1, JSON.stringify(change));
      assert.match(result.out, message);
    });
});

test('the halal map: the real sheet has no private_notes column (this repo is public)', () => {
  assert.ok(!PLACES_HEADER.includes('private_notes'));
});

test('the halal map: places and cities are in the search box answers, never with a "yes" sign', () => {
  const folder = mapSite(placeLine());
  run(folder);
  const pages = answers(folder).pages.filter((page) => page.url.startsWith('/map/') && !page.url.startsWith('/map/missing/'));
  assert.deepEqual(pages.map((page) => page.url).sort(), ['/map/', '/map/place/noor-society/', '/map/telangana/hyderabad/']);
  assert.ok(pages.every((page) => page.sign === 'none'));
});

test('the halal map: a date Excel turned round (22-12-2026) is still read', () => {
  const folder = mapSite(placeLine({ badge: 'Visited by Moin', checked_on: '21-12-2026' }));
  run(folder);
  assert.ok(read(folder, 'map/index.html').includes('id="how-we-check"'), 'a badge on the map is explained');
  assert.match(read(folder, 'map/place/noor-society/index.html'), /Visited 21 Dec 2026/);
});

[
  ['a badge with other words', { badge: 'Trusted' }, /badge must be one of/],
  ['a visited badge with no date', { badge: 'Visited by Moin', checked_on: '' }, /needs its date in checked_on/],
  ['a cooperative called a bank', { about: 'A bank for all.' }, /Never call a cooperative a bank/],
  ['a word of praise', { about: 'The best place.' }, /no praise and no promise/],
  ['a source with no link', { sources: 'I heard it' }, /sources must be like/],
  ['a latitude alone', { latitude: '17.38' }, /go together/],
  ['a state spelled wrong', { state: 'Telengana' }, /the state "Telengana" \(Hyderabad\) is not one of India's states/],
  ['a card line that is too long', { card_save: 'Save here. '.repeat(12) }, /card_save is \d+ letters long/],
  ['an unknown type', { type: 'club' }, /type must be one of/],
].forEach(([what, change, message]) => {
  test('the halal map: ' + what + ' stops everything and is named', () => {
    const folder = mapSite(placeLine(change));
    const result = run(folder);
    assert.equal(result.code, 1);
    assert.match(result.out, message);
    assert.ok(!fs.existsSync(path.join(folder, 'map')), 'nothing was made');
  });
});


/* 10. THE MISSING LIST (step 3.3): data/missing.csv → /map/missing/ ====== */

test('missing list: each line makes a folded line and an answer in the search box', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE }, ASKED_HEADER, PLACES_HEADER, MISSING_HEADER + MISSING_LINE);
  run(folder);
  const page = read(folder, 'map/missing/index.html');
  assert.equal(count(page, 'class="source fold missing-card"'), 1);
  assert.ok(page.includes('id="islamic-bank"'));
  assert.ok(page.includes('<a href="https://example.com/list">The list</a>. Checked <time datetime="2026-12-22">22 December 2026</time>'));
  assert.match(page, /href="\/join\/">Tell me when it exists/);
  const answer = JSON.parse(read(folder, 'assets/data/answers.json')).pages.find((one) => one.url === '/map/missing/#islamic-bank');
  assert.deepEqual(answer, { url: '/map/missing/#islamic-bank', q: 'Is there an Islamic bank in India?', a: 'No, not yet', sign: 'no', room: 'save', words: ['islamic bank', 'halal bank'] });
});

test('missing list: a wrong line stops everything, and is named with its line number', () => {
  const wrongLines = [
    [MISSING_LINE.replace('2026-12-22', '22/12/2026'), /missing\.csv, line 2: checked_on must be like/],
    [MISSING_LINE.replace('2026-12-22', '2999-01-01'), /line 2: checked_on is in the future/],
    [MISSING_LINE.replace(',/,', ',/nowhere/,'), /line 2: \/nowhere\/ is not a page of this site/],
    [MISSING_LINE.replace('https://example.com/list', ''), /line 2: source_1_link is empty/],
    [MISSING_LINE.replace('The list has none.', 'We recommend a bank.'), /line 2: it says "We recommend"/],
    [MISSING_LINE + MISSING_LINE, /line 3: slug "islamic-bank" must be/]
  ];
  wrongLines.forEach(([lines, message]) => {
    const folder = makeSite({ 'index.html': EMPTY_PAGE }, ASKED_HEADER, PLACES_HEADER, MISSING_HEADER + lines);
    const result = run(folder);
    assert.notEqual(result.code, 0);
    assert.match(result.out, message);
    assert.equal(fs.existsSync(path.join(folder, 'map')), false, 'nothing is written');
  });
});


/* 11. THE MAP, HIDDEN OR SHOWN (23 Dec 2026): SHOW_THE_MAP ================ */

const MAP_PAGES = ['map/index.html', 'map/missing/index.html', 'map/telangana/hyderabad/index.html', 'map/place/noor-society/index.html'];
const NOINDEX = '<meta name="robots" content="noindex">';

test('the map switched off: its pages are made, but not for Google, the sitemap or the search box', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE }, ASKED_HEADER, PLACES_HEADER + placeLine(), MISSING_HEADER + MISSING_LINE);
  setTheMap(folder, false);
  run(folder);
  MAP_PAGES.forEach((page) => assert.equal(count(read(folder, page), NOINDEX), 1, page));
  assert.ok(!read(folder, 'sitemap.xml').includes('/map/'));
  assert.ok(!read(folder, ANSWERS).includes('/map/'));
});

test('the map switched on: all of that is there', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE }, ASKED_HEADER, PLACES_HEADER + placeLine(), MISSING_HEADER + MISSING_LINE);
  run(folder);
  MAP_PAGES.forEach((page) => {
    assert.equal(count(read(folder, page), NOINDEX), 0, page);
    const address = '/' + page.replace('index.html', '');
    assert.ok(read(folder, 'sitemap.xml').includes('https://purevesting.com' + address + '<'), address);
    assert.ok(read(folder, ANSWERS).includes('"' + address + '"'), address);
  });
});

test('the real site: while the map is off, no page outside map/ links to it, and the app does not save it', () => {
  if (/^SHOW_THE_MAP = True$/m.test(fs.readFileSync(SCRIPT, 'utf8'))) return;     // shown: nothing to hide
  const pages = fs.readdirSync(SITE, { recursive: true }).map(String).map((file) => file.split(path.sep).join('/'))
    .filter((file) => file.endsWith('.html') && !/^(map|templates|node_modules|\.git)\//.test(file));
  assert.ok(pages.length > 50, 'the pages were found');
  // (sw.js too: /offline/ lists every page the app has saved.)
  pages.concat('sw.js', 'sitemap.xml', 'assets/data/answers.json', 'assets/site.js', 'assets/app-prompts.js', 'manifest.json')
    .forEach((file) => assert.ok(!/["'.]\/map\/|purevesting\.com\/map\//.test(read(SITE, file)), file + ' leads to the map'));
});


/* 12. A HIDDEN PLACE, AND THE MAP'S TWO FORMS (step 3.2) ================== */

const AMAL = { slug: 'amal-trust', name: 'Amal Trust', type: 'trust', can_do: 'give' };
const HIDDEN = { hidden: '2027-01-05: the official list no longer shows it' };
const KEY = 'a-test-site-key';
const PRIVACY_CARD = EMPTY_PAGE.replace('</body>', '<div id="map-forms"></div></body>');

test('a hidden place is off the map, the city page and the search box; its own page says so', () => {
  const folder = mapSite(placeLine(HIDDEN), placeLine(AMAL));
  const result = run(folder);
  assert.equal(count(result.out, 'Stopped'), 0, result.out);
  ['map/index.html', 'map/telangana/hyderabad/index.html', ANSWERS, 'sitemap.xml']
    .forEach((file) => assert.ok(!read(folder, file).includes('noor-society'), file));
  assert.equal(JSON.parse(read(folder, 'assets/data/map-cities.json')).cities[0][3], 1);
  const page = read(folder, 'map/place/noor-society/index.html');
  assert.match(page, /hidden from the map while we check it again/);
  assert.equal(count(page, 'noindex'), 1);
  assert.ok(!page.includes('google.com/maps') && !page.includes('TS/1'), 'its details are gone');
  assert.ok(!page.includes('official list no longer'), 'the reason is not shown to visitors');
});

test('a city whose only place is hidden: the map is empty, the city page stays and says so', () => {
  const folder = mapSite(placeLine(HIDDEN));
  assert.equal(count(run(folder).out, 'Stopped'), 0);
  assert.match(read(folder, 'map/index.html'), /Nothing listed yet/);
  assert.doesNotMatch(read(folder, 'map/index.html'), /\b0 (places?|cit)/);
  assert.ok(!read(folder, 'map/index.html').includes('href="/map/telangana/hyderabad/"'));
  assert.match(read(folder, 'map/telangana/hyderabad/index.html'), /Nothing found here yet/);
  assert.ok(!read(folder, ANSWERS).includes('hyderabad'));
});

// Switches the two forms on in a small site, with these two pages beside it.
function sitePlusForms(askKey, privacy) {
  const folder = makeSite({
    'index.html': EMPTY_PAGE, 'privacy/index.html': privacy,
    'ask/index.html': EMPTY_PAGE.replace('</body>', '<form data-turnstile-key="' + askKey + '"></form></body>'),
  }, ASKED_HEADER, PLACES_HEADER + placeLine());
  const script = path.join(folder, 'scripts', 'build_site.py');
  fs.writeFileSync(script, fs.readFileSync(script, 'utf8').replace(/^MAP_FORMS_ON = \w+$/m, 'MAP_FORMS_ON = True'));
  return folder;
}

test('the two forms: off, a link to /ask/ stands there and no form code is on the page', () => {
  const folder = mapSite(placeLine());
  const script = path.join(folder, 'scripts', 'build_site.py');
  fs.writeFileSync(script, fs.readFileSync(script, 'utf8').replace(/^MAP_FORMS_ON = \w+$/m, 'MAP_FORMS_ON = False'));
  run(folder);
  ['map/index.html', 'map/telangana/hyderabad/index.html', 'map/place/noor-society/index.html'].forEach((file) => {
    const page = read(folder, file);
    assert.match(page, /class="map-form-link"><a class="place-more" href="\/ask\/"/, file);
    assert.ok(!/data-map-form|map-forms\.js|map-hidden\.js/.test(page), file);
  });
});

test('the two forms: on, each page has its form, starting hidden, with the Ask form\'s key', () => {
  const folder = sitePlusForms(KEY, PRIVACY_CARD);
  assert.equal(count(run(folder).out, 'Stopped'), 0);
  const map = read(folder, 'map/index.html');
  assert.ok(map.includes('data-map-form="/api/place/suggest" data-turnstile-key="' + KEY + '" hidden'));
  const place = read(folder, 'map/place/noor-society/index.html');
  assert.ok(place.includes('data-map-form="/api/place/report" data-turnstile-key="' + KEY + '" hidden'));
  assert.ok(place.includes('name="place" value="noor-society"'));
  assert.deepEqual([...place.matchAll(/name="reason" value="(\w+)"/g)].map((found) => found[1]), ['closed', 'wrong', 'money', 'other']);
});

test('the two forms cannot be switched on without the key, or without the words on /privacy/', () => {
  assert.match(run(sitePlusForms('PASTE-THE-TURNSTILE-SITE-KEY-HERE', PRIVACY_CARD)).out, /site key is not in ask\/index\.html/);
  assert.match(run(sitePlusForms(KEY, PRIVACY_CARD.replace('<div id', '<!-- <div id').replace('</div>', '</div> -->'))).out, /still inside comment marks/);
});
