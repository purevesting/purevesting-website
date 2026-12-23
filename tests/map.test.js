/* ==========================================================================
   TESTS FOR INDIA AS SQUARES (step 3.3)
   Run all the tests with:  node --test tests/

   1. The small sums in assets/calc/map.js: which places fit Save / Borrow /
      Give, which colour a square gets, and which cities match what is typed.
   2. The page maker's side (states_for_map in scripts/build_site.py): every
      state, A to Z, with its square, its cities and its counts.
   3. data/state-squares.csv: 36 squares, none on top of another.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const IndiaMap = require('../assets/calc/map.js');
const SITE = path.join(__dirname, '..');


/* 1. THE SMALL SUMS ====================================================== */

const places = [
  { does: ['save', 'borrow'], badge: 'registered' },
  { does: ['give'], badge: 'listed' },
  { does: ['save'], badge: 'visited' }
];

test('Save, Borrow and Give keep only the places where you can do that', () => {
  assert.equal(IndiaMap.placesFor(places, 'all').length, 3);
  assert.equal(IndiaMap.placesFor(places, 'save').length, 2);
  assert.deepEqual(IndiaMap.placesFor(places, 'give'), [places[1]]);
});

test('A square: visited beats registered, registered beats listed, and empty is none', () => {
  assert.equal(IndiaMap.lookOf(places), 'visited');
  assert.equal(IndiaMap.lookOf(places.slice(0, 2)), 'registered');
  assert.equal(IndiaMap.lookOf([places[1]]), 'listed', 'a place nobody checked must never turn a square blue');
  assert.equal(IndiaMap.lookOf([]), 'none');
});

test('Counts in words', () => {
  assert.equal(IndiaMap.placesInWords(0), 'Nothing yet');
  assert.equal(IndiaMap.placesInWords(1), '1 place');
  assert.equal(IndiaMap.placesInWords(11), '11 places');
  assert.equal(IndiaMap.squareInWords('Goa', [places[1]]), 'Goa: 1 place, not checked yet');
  assert.equal(IndiaMap.squareInWords('Goa', []), 'Goa: Nothing yet');
});

const cities = [
  { name: 'Hyderabad', state: 'Telangana' },
  { name: 'Warangal', state: 'Telangana' },
  { name: 'Bengaluru', state: 'Karnataka' },
  { name: 'New Delhi', state: 'Delhi' }
];
const names = (typed, most) => IndiaMap.findCities(cities, typed, most).map((city) => city.name);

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


/* 2 and 3. THE PAGE MAKER'S SIDE ========================================= */

// Runs a few lines of Python with the page maker loaded, and reads the JSON
// they print. -B: leave no __pycache__ behind.
function askPython(lines) {
  const code = `import sys, json\nsys.path.insert(0, 'scripts')\nimport build_site as b\n${lines}`;
  const result = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', '-c', code],
    { cwd: SITE, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('data/state-squares.csv has 36 squares and no mistake', () => {
  const { squares, problems } = askPython('print(json.dumps({"squares": b.read_state_squares(), "problems": b.problems}))');
  assert.deepEqual(problems, []);
  assert.equal(squares.length, 36);
  assert.equal(new Set(squares.map((s) => `${s.row}-${s.column}`)).size, 36);
});

test('The states come A to Z with their cities, counts and colour; a wrong state is named', () => {
  const { india, problems } = askPython(`
def city(state, name, *badges):
    return dict(state=state, city=name, places=[dict(name=badge, badge_key=badge, action_keys=["save"]) for badge in badges])
india = b.states_for_map([city("Bihar", "Patna", "listed"), city("Goa", "Panaji", "visited", "listed"), city("Telangana", "Hyderabad", "registered"),
                          city("Telangana", "Warangal", "listed"), city("Telengana", "Lost city", "listed")])
print(json.dumps({"india": india, "problems": b.problems}))`);
  const state = (name) => india.find((s) => s.name === name);
  assert.equal(india.length, 36);
  assert.deepEqual(india.map((s) => s.name), india.map((s) => s.name).sort());
  assert.deepEqual(state('Telangana').cities.map((c) => c.city), ['Hyderabad', 'Warangal']);
  assert.equal(state('Telangana').count_words, '2 places');
  assert.deepEqual(['Telangana', 'Goa', 'Bihar', 'Kerala'].map((n) => state(n).look), ['registered', 'visited', 'listed', 'none']);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Telengana.*Lost city/);
});
