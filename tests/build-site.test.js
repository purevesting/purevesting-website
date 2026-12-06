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
  'partials/header.html',
  'partials/footer.html',
  'partials/bottom-bar.html',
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
function makeSite(pages) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'build-site-'));
  FILES_IT_NEEDS.forEach((rel) => {
    fs.mkdirSync(path.dirname(path.join(folder, rel)), { recursive: true });
    fs.copyFileSync(path.join(SITE, rel), path.join(folder, rel));
  });
  fs.mkdirSync(path.join(folder, 'data'), { recursive: true });
  fs.writeFileSync(path.join(folder, 'data', 'shariah-history.csv'), HISTORY);
  fs.writeFileSync(path.join(folder, 'data', 'stock-names.csv'), STOCK_NAMES);
  fs.writeFileSync(path.join(folder, 'data', 'search-words.csv'), SEARCH_WORDS);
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
  assert.match(result.out, /Header, footer and bottom bar: 2 pages looked at, 2 changed/, result.out);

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
  assert.match(header, /<a class="pill-phone" href="\/join\/">Join<\/a>/, 'a phone gets the Join pill beside the logo');
});

test('the bottom bar has five plain links: Home, Search, Tools, Learn, Ask', () => {
  const bar = read(SITE, 'partials/bottom-bar.html');
  const tabs = [...bar.matchAll(/<a class="bottom-tab" href="([^"]+)">[\s\S]*?<span>([^<]+)<\/span>/g)]
    .map((match) => [match[1], match[2]]);
  assert.deepEqual(tabs, [
    ['/', 'Home'],
    ['/search/', 'Search'],     // the one box (step 2.3)
    ['/tools/', 'Tools'],
    ['/learn/', 'Learn'],
    ['/ask/', 'Ask'],
  ]);
  assert.equal(count(bar, '<svg'), 5, 'each tab has one icon');
  assert.equal(count(bar, 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'), 5, 'icons are 2px lines with round ends');
});

test('the footer has the four rooms first, then the other links', () => {
  const footer = read(SITE, 'partials/footer.html');
  const nav = footer.slice(footer.indexOf('<nav class="footer-nav"'), footer.indexOf('</nav>', footer.indexOf('<nav class="footer-nav"')));
  const links = [...nav.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map((match) => match[1]);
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
  assert.match(result.out, /answers\.json: 1 pages and 3 companies, rewritten/, result.out);
  const made = answers(folder);
  assert.deepEqual(made.pages, [{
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
  assert.equal(answers(folder).pages[0].a, '2 of 3 pass');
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
  assert.equal(answers(folder).pages.length, 1, 'only the page with a block is in the file');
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
