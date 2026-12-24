/* ==========================================================================
   TESTS FOR THE MAP'S SMALL SUMS (step 3.6)
   Run all the tests with:  node --test tests/

   1. assets/calc/map.js: the words of the heading, how many places fit each
      building, which building opens, and which cities match what is typed.
   2. The page maker (scripts/build_site.py) says the same words, and stops
      at a state that is spelled wrong.
   3. The real pages: never "0 places".
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HalalMap = require('../assets/calc/map.js');
const SITE = path.join(__dirname, '..');


/* 1. THE SMALL SUMS ====================================================== */

test('Counts in words: nothing at all for 0', () => {
  assert.equal(HalalMap.placesInWords(0), '');
  assert.equal(HalalMap.placesInWords(1), '1 place');
  assert.equal(HalalMap.placesInWords(11), '11 places');
});

test('The heading: a number, or "Nothing found … yet"', () => {
  assert.equal(HalalMap.headingFor('help', 4, 5, 'Hyderabad'), '4 places to get help in Hyderabad');
  assert.equal(HalalMap.headingFor('save', 1, 5, 'Hyderabad'), '1 place to save without interest in Hyderabad');
  assert.equal(HalalMap.headingFor('save', 0, 5, 'Hyderabad'), 'Nothing found to save without interest in Hyderabad yet');
  assert.equal(HalalMap.headingFor('save', 0, 0, 'Patna'), 'Nothing found in Patna yet');
});

test('How many places fit each building; a place can fit two', () => {
  assert.deepEqual(HalalMap.countNeeds([['help', 'give'], ['give'], ['save']]), { save: 1, borrow: 0, help: 1, give: 2 });
  assert.deepEqual(HalalMap.countNeeds([]), { save: 0, borrow: 0, help: 0, give: 0 });
});

test('A new city keeps the building that is on, or opens the fullest one', () => {
  assert.equal(HalalMap.bestNeed({ save: 5, borrow: 0, help: 1, give: 0 }, 'help'), 'help');
  assert.equal(HalalMap.bestNeed({ save: 1, borrow: 3, help: 0, give: 0 }, 'help'), 'borrow');
  assert.equal(HalalMap.bestNeed({ save: 0, borrow: 0, help: 0, give: 0 }, 'help'), 'help');
});

const cities = [
  { name: 'Hyderabad', state: 'Telangana', places: 5 },
  { name: 'Warangal', state: 'Telangana', places: 1 },
  { name: 'Bengaluru', state: 'Karnataka', places: 9 },
  { name: 'New Delhi', state: 'Delhi', places: 2 }
];
const names = (typed, most) => HalalMap.findCities(cities, typed, most).map((city) => city.name);

test('Type your city: the start of a name, a later word, an old name, or a state', () => {
  assert.deepEqual(names('hyd'), ['Hyderabad']);
  assert.deepEqual(names('  HYD '), ['Hyderabad'], 'capitals and spaces do not matter');
  assert.deepEqual(names('delhi'), ['New Delhi']);
  assert.deepEqual(names('bangal'), ['Bengaluru'], 'the old name works');
  assert.deepEqual(names('telan'), ['Hyderabad', 'Warangal']);
  assert.deepEqual(names('telan', 1), ['Hyderabad'], 'never more than asked');
  assert.deepEqual(names(''), []);
  assert.deepEqual(names('patna'), []);
});

test('Before anything is typed: the cities with the most places', () => {
  assert.deepEqual(HalalMap.biggestCities(cities, 2).map((city) => city.name), ['Bengaluru', 'Hyderabad']);
  assert.equal(cities[0].name, 'Hyderabad', 'the list itself keeps its order');
});


/* 2. THE PAGE MAKER'S SIDE =============================================== */

// Runs a few lines of Python with the page maker loaded, and reads the JSON
// they print. -B: leave no __pycache__ behind.
function askPython(lines) {
  const code = `import sys, json\nsys.path.insert(0, 'scripts')\nimport build_site as b\n${lines}`;
  const result = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', '-c', code],
    { cwd: SITE, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('The page maker writes the same headings as the screen code', () => {
  const cases = HalalMap.NEEDS.flatMap((need) => [[need, 0, 0], [need, 0, 3], [need, 1, 3], [need, 12, 30]]);
  const python = askPython(`
cases = json.loads('''${JSON.stringify(cases)}''')
print(json.dumps({"needs": list(b.PLACE_NEEDS), "headings": [b.need_heading(*case, "Pune") for case in cases]}))`);
  assert.deepEqual(python.needs, HalalMap.NEEDS);
  assert.deepEqual(python.headings, cases.map((one) => HalalMap.headingFor(...one, 'Pune')));
});

test('The two letters on a card, and a long list of areas made short', () => {
  const words = askPython(`print(json.dumps([b.two_letters(n) for n in ("Helping Hand Foundation", "FEED", "The House of Zakat")]
    + [b.short_area("Tolichowki, Charminar, Falaknuma, MS Maqta"), b.short_area("Begumpet")]))`);
  assert.deepEqual(words, ['HH', 'FE', 'HZ', 'Tolichowki, Charminar and 2 more', 'Begumpet']);
});


/* 3. THE REAL PAGES ====================================================== */

test('No page of the map says "0 places"', () => {
  fs.readdirSync(path.join(SITE, 'map'), { recursive: true }).map(String).filter((file) => file.endsWith('.html'))
    .forEach((file) => assert.doesNotMatch(fs.readFileSync(path.join(SITE, 'map', file), 'utf8'), /\b0 (places?|cit)/, file));
});
