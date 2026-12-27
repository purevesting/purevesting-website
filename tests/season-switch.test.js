/* ==========================================================================
   TESTS FOR THE RAMADAN SWITCH — scripts/season_switch.py (step 1.4)
   Run every test with:   node --test tests/
   (Node 18 or newer, and Python 3, which the checker needs anyway.)

   What is checked, on a copy of the pages (the real ones are never
   touched):
     1. Today the switch is off, and the real pages are off.
     2. Two weeks before Ramadan 2027 it switches on: the banner on three
        pages and the tile on the home page lose their comment marks.
     3. After Eid it switches off, and the pages are byte for byte as
        they were.
     4. Running it twice changes nothing the second time.
     5. (Step 6.1) The app's four shortcuts change with it, in manifest.json:
        zakat first in the season, and back after Eid.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');
const SCRIPT = path.join(SITE, 'scripts', 'season_switch.py');
const PAGES = ['index.html', 'tools/index.html', 'learn/index.html', 'join/index.html', 'manifest.json'];

// A fresh copy of the four pages and manifest.json in a temporary folder.
function copySite() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'season-'));
  PAGES.forEach((page) => {
    fs.mkdirSync(path.dirname(path.join(folder, page)), { recursive: true });
    fs.copyFileSync(path.join(SITE, page), path.join(folder, page));
  });
  return folder;
}

function run(folder, ...args) {
  return execFileSync('python3', [SCRIPT, '--site', folder, ...args], { encoding: 'utf8' });
}

function read(folder, page) {
  return fs.readFileSync(path.join(folder, page), 'utf8');
}

// True when the block's first line after START is "<!--" (switched off).
function isOff(text, name) {
  const lines = text.split('\n').map((line) => line.trim());
  const start = lines.indexOf('<!-- ' + name + ' START -->');
  assert.ok(start >= 0, name + ' is on the page');
  return lines[start + 1] === '<!--';
}

test('today (30 Nov 2026) the switch is off, and the real pages are off', () => {
  const folder = copySite();
  assert.match(run(folder, '--today', '2026-11-30'), /already OFF/);
  assert.ok(isOff(read(SITE, 'index.html'), 'SEASON BANNER'));
  assert.ok(isOff(read(SITE, 'index.html'), 'SEASON TILE'));
  assert.ok(isOff(read(SITE, 'tools/index.html'), 'SEASON BANNER'));
  assert.ok(isOff(read(SITE, 'learn/index.html'), 'SEASON BANNER'));
});

test('on 25 Jan 2027 it switches on; after Eid it switches off, exactly as before', () => {
  const folder = copySite();
  const before = PAGES.map((page) => read(folder, page));

  assert.match(run(folder, '--today', '2027-01-25'), /ON/);
  assert.ok(!isOff(read(folder, 'index.html'), 'SEASON BANNER'));
  assert.ok(!isOff(read(folder, 'index.html'), 'SEASON TILE'));
  assert.ok(!isOff(read(folder, 'tools/index.html'), 'SEASON BANNER'));
  assert.ok(!isOff(read(folder, 'learn/index.html'), 'SEASON BANNER'));
  assert.ok(read(folder, 'index.html').includes('<a class="tile tile-season" href="/zakat-calculator/">'));
  assert.ok(isOff(read(folder, 'join/index.html'), 'SEASON JOIN LINE'), 'the /join/ line stays off for now');

  assert.match(run(folder, '--today', '2027-02-20'), /already ON/);

  assert.match(run(folder, '--today', '2027-03-12'), /OFF/);
  PAGES.forEach((page, i) => assert.equal(read(folder, page), before[i], page + ' is as it was'));
});

test('the day before switching on, it stays off', () => {
  const folder = copySite();
  assert.match(run(folder, '--today', '2027-01-24'), /already OFF/);
});

test('the app\'s four shortcuts: zakat first in the season, the usual four after it', () => {
  const folder = copySite();
  const shortcuts = () => JSON.parse(read(folder, 'manifest.json')).shortcuts.map((one) => one.url);
  const usual = ['/screener/', '/zakat-calculator/', '/loan-calculator/', '/sip-calculator/'];

  run(folder, '--today', '2026-12-27');
  assert.deepEqual(shortcuts(), usual);
  run(folder, '--today', '2027-01-25');
  assert.deepEqual(shortcuts(), ['/zakat-calculator/', '/zakat/nisab-today/', '/interest-to-give-away/', '/screener/']);
  shortcuts().forEach((page) => assert.ok(fs.existsSync(path.join(SITE, page, 'index.html')), page + ' is a real page'));
  run(folder, '--today', '2027-03-12');
  assert.deepEqual(shortcuts(), usual);
});
