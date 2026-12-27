/* ==========================================================================
   TESTS FOR OFFLINE USE AND THE FIRST LOAD (step 6.1, 27 Dec 2026)
   Run every test with:   node --test tests/

   What is checked:
     1. Every tool on /tools/ (and My Purevesting) is saved on the phone by
        sw.js, and is on the list on /offline/.
     2. Everything those pages need (scripts, stylesheet) is saved too.
     3. Every file in sw.js's list exists: one missing file and nothing at
        all would be saved.
     4. The light stylesheet has every rule of site.css, and every page
        uses it.
     5. manifest.json: every picture exists, at the size it says.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SITE = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');
const pageFile = (address) => path.join(address.slice(1), 'index.html');

// The two lists in sw.js, with the names (ZAKAT_URL …) swapped for addresses.
function swList(name) {
  const source = read('sw.js');
  const names = {};
  for (const found of source.matchAll(/^var ([A-Z]+_URL) = '([^']+)'/gm)) names[found[1]] = found[2];
  const list = source.match(new RegExp('var ' + name + ' = \\[([\\s\\S]*?)\\];'))[1];
  return list.split(',').map((one) => one.trim()).filter(Boolean)
    .map((one) => (one[0] === "'" ? one.slice(1, -1) : names[one]));
}
const SAVED = swList('PRECACHE');
const SAVED_PAGES = swList('PRECACHE_PAGES');

// The pages a page's own tiles lead to.
function tiles(file) {
  const main = read(file).match(/<main[\s\S]*<\/main>/)[0].replace(/<!--[\s\S]*?-->/g, '');
  return [...main.matchAll(/<a class="[^"]*\btile\b[^"]*" href="(\/[^"#?]*\/)"/g)].map((found) => found[1]);
}

// A tool is a page with its own calculator or checker. /tools/ also lists
// a few pages that are only for reading, which are saved once opened.
const TOOLS = ['/zakat-calculator/', '/zakat/nisab-today/', '/interest-to-give-away/', '/loan-calculator/',
  '/debt-planner/', '/sip-calculator/', '/purification-calculator/', '/screener/', '/check-a-stock/',
  '/check-my-stocks/', '/me/'];


test('every tool is saved on the phone, and listed on /offline/', () => {
  const offline = tiles('offline/index.html');
  for (const tool of TOOLS) {
    assert.ok(SAVED.includes(tool), tool + ' is not in PRECACHE (sw.js)');
    assert.ok(SAVED_PAGES.includes(tool), tool + ' is not in PRECACHE_PAGES (sw.js)');
    assert.ok(offline.includes(tool), tool + ' has no tile on /offline/');
  }
  assert.deepEqual([...offline].sort(), [...TOOLS].sort(), '/offline/ lists the tools and nothing else');
});

test('a page with a calculator on it is on the list above', () => {
  // A new tool page loads its sums from assets/calc/. The halal map does too,
  // but it fetches each city's places from the internet, so it is not on
  // the "works without internet" list.
  for (const address of tiles('tools/index.html')) {
    if (/<script[^>]* src="\/assets\/calc\//.test(read(pageFile(address))) && address !== '/map/') {
      assert.ok(TOOLS.includes(address), address + ' is a tool: add it here, to sw.js and to /offline/');
    }
  }
});

test('the scripts and the stylesheet of every tool are saved too', () => {
  for (const tool of TOOLS.concat('/offline/', '/tools/')) {
    const page = read(pageFile(tool)).replace(/<!--[\s\S]*?-->/g, '');
    const needs = [...page.matchAll(/<script[^>]* src="(\/[^"]+)"/g)].map((found) => found[1])
      .concat([...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((found) => found[1]));
    for (const file of needs) assert.ok(SAVED.includes(file), tool + ' needs ' + file + ', which sw.js does not save');
  }
});

test('every file on sw.js\'s list exists', () => {
  for (const address of SAVED) {
    const file = address.endsWith('/') ? pageFile(address) : address.slice(1);
    assert.ok(fs.existsSync(path.join(SITE, file)), address);
  }
  for (const address of SAVED_PAGES) assert.ok(SAVED.includes(address), address);
});

test('the light stylesheet has every rule of site.css, and every page uses it', () => {
  // Without comments and spaces the two files must be letter for letter the same.
  const bare = (css) => css.replace(/("[^"\n]*"|'[^'\n]*')|\/\*[\s\S]*?\*\//g, '$1').replace(/\s+/g, '');
  const full = read('assets/site.css');
  const light = read('assets/site.min.css');
  assert.equal(bare(light), bare(full), 'run python3 scripts/build_site.py');
  assert.ok(light.length < full.length * 0.8, 'it is lighter');
  for (const address of SAVED_PAGES.concat('/instruments/epf/', '/app/')) {
    const page = read(pageFile(address));
    assert.ok(page.includes('href="/assets/site.min.css"') && !page.includes('href="/assets/site.css"'), address);
  }
});

test('manifest.json: every picture exists, at the size it says', () => {
  // The size of a JPEG is in its "start of frame" part.
  const jpegSize = (file) => {
    const bytes = fs.readFileSync(path.join(SITE, file));
    for (let at = 2; at < bytes.length;) {
      const mark = bytes[at + 1];
      if (mark >= 0xc0 && mark <= 0xc3) return bytes.readUInt16BE(at + 7) + 'x' + bytes.readUInt16BE(at + 5);
      at += 2 + bytes.readUInt16BE(at + 2);
    }
    return '';
  };
  const manifest = JSON.parse(read('manifest.json'));
  assert.equal(manifest.shortcuts.length, 4);
  assert.ok(manifest.screenshots.filter((one) => one.form_factor === 'narrow').length >= 3, 'phone pictures');
  for (const picture of manifest.screenshots) assert.equal(jpegSize(picture.src.slice(1)), picture.sizes, picture.src);
});
