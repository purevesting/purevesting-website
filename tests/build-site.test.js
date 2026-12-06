/* ==========================================================================
   TESTS FOR THE PAGE MAKER — scripts/build_site.py (step 2.2)
   Run every test with:   node --test tests/
   (Node 18 or newer, and Python 3, which the checker needs anyway.)

   The page maker copies partials/header.html, partials/footer.html and
   partials/bottom-bar.html into every page, between the marker lines
   (<!-- HEADER START --> … <!-- HEADER END -->, and the same for FOOTER and
   BOTTOM BAR). What is checked:
     1. The real site is up to date: nothing is waiting to be copied. (If
        this fails, someone changed a partial and forgot to run
        python3 scripts/build_site.py.)
     2. On a copy with empty marker pairs, it fills all three parts, and
        leaves everything outside the markers exactly as it was.
     3. Running it twice changes nothing the second time. --check changes
        nothing, and says which pages are out of date.
     4. All or nothing: if one page has a marker missing or doubled, nothing
        at all is written, and the message names the page.
     5. A page with Windows line endings stays all Windows line endings.
     6. A partial that is empty or is the wrong file is refused.
     7. The menu and the bottom bar say what step 2.2 asked for: six menu
        words in order, five tabs in order.
   Tests 2 to 6 work on a copy in a temporary folder; the real pages are
   never touched. Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');
const SCRIPT = path.join(SITE, 'scripts', 'build_site.py');
const PARTIALS = ['header.html', 'footer.html', 'bottom-bar.html'];

// A small page with empty marker pairs, like _template.html has.
const EMPTY_PAGE = `<!doctype html>
<html lang="en">
<head>
<title>A test page</title>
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

// Runs the page maker on a folder. Returns its exit code and what it said.
function run(folder, ...args) {
  const result = spawnSync('python3', [SCRIPT, '--site', folder, ...args], { encoding: 'utf8' });
  return { code: result.status, out: result.stdout + result.stderr };
}

// A temporary site: the real partials, and the pages given as { path: text }.
function makeSite(pages) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'build-site-'));
  fs.mkdirSync(path.join(folder, 'partials'));
  PARTIALS.forEach((name) => {
    fs.copyFileSync(path.join(SITE, 'partials', name), path.join(folder, 'partials', name));
  });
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

test('the real site is up to date: no page is waiting for the page maker', () => {
  const result = run(SITE, '--check');
  assert.equal(result.code, 0, result.out);
  assert.match(result.out, /already match the partials/);
});

test('it fills the header, footer and bottom bar, and leaves the rest alone', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'about/index.html': EMPTY_PAGE });
  const result = run(folder);
  assert.equal(result.code, 0, result.out);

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

test('running it twice changes nothing; --check changes nothing and says what is out of date', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'zakat/index.html': EMPTY_PAGE });

  const before = read(folder, 'index.html');
  const waiting = run(folder, '--check');
  assert.equal(waiting.code, 1, '--check says 1 when pages are out of date');
  assert.match(waiting.out, /OUT OF DATE\s+index\.html/);
  assert.match(waiting.out, /OUT OF DATE\s+zakat\/index\.html/);
  assert.equal(read(folder, 'index.html'), before, '--check wrote nothing');

  assert.equal(run(folder).code, 0);
  const afterFirst = [read(folder, 'index.html'), read(folder, 'zakat/index.html')];

  const second = run(folder);
  assert.equal(second.code, 0, second.out);
  assert.match(second.out, /already match/);
  assert.equal(read(folder, 'index.html'), afterFirst[0]);
  assert.equal(read(folder, 'zakat/index.html'), afterFirst[1]);
  assert.equal(run(folder, '--check').code, 0);
});

test('all or nothing: a page with a doubled marker stops everything, and is named', () => {
  const doubled = EMPTY_PAGE.replace('<!-- FOOTER START -->', '<!-- FOOTER START -->\n<!-- FOOTER START -->');
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'bad/index.html': doubled });
  const result = run(folder);
  assert.equal(result.code, 2);
  assert.match(result.out, /bad\/index\.html/);
  assert.match(result.out, /Nothing was written/);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE, 'the good page was not touched either');
  assert.equal(read(folder, 'bad/index.html'), doubled);
});

test('all or nothing: a page with a marker missing stops everything', () => {
  const missing = EMPTY_PAGE.replace('<!-- BOTTOM BAR START -->\n<!-- BOTTOM BAR END -->\n', '');
  const folder = makeSite({ 'index.html': EMPTY_PAGE, 'old/index.html': missing });
  const result = run(folder);
  assert.equal(result.code, 2);
  assert.match(result.out, /old\/index\.html/);
  assert.match(result.out, /BOTTOM BAR START/);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE);
});

test('a page with Windows line endings stays all Windows line endings', () => {
  const windows = EMPTY_PAGE.replace(/\n/g, '\r\n');
  const folder = makeSite({ 'index.html': windows, 'unix/index.html': EMPTY_PAGE });
  assert.equal(run(folder).code, 0);

  const text = read(folder, 'index.html');
  assert.ok(text.includes('<header class="site-header">'));
  assert.ok(!/[^\r]\n/.test(text), 'every line of the Windows page ends with \\r\\n');
  assert.ok(!read(folder, 'unix/index.html').includes('\r'), 'the other page has no \\r at all');
  assert.equal(run(folder, '--check').code, 0, 'a second run finds nothing to change');
});

test('a partial that is empty, or the wrong file, is refused and nothing is written', () => {
  const folder = makeSite({ 'index.html': EMPTY_PAGE });
  fs.writeFileSync(path.join(folder, 'partials', 'header.html'), '<p>not a header</p>\n');
  const result = run(folder);
  assert.equal(result.code, 2);
  assert.match(result.out, /header\.html does not contain/);
  assert.equal(read(folder, 'index.html'), EMPTY_PAGE);

  fs.rmSync(path.join(folder, 'partials', 'footer.html'));
  fs.writeFileSync(path.join(folder, 'partials', 'header.html'), read(SITE, 'partials/header.html'));
  const missingFile = run(folder);
  assert.equal(missingFile.code, 2);
  assert.match(missingFile.out, /footer\.html is missing/);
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
    ['/screener/', 'Search'],   // until /search/ arrives in step 2.3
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
