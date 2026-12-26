/* ==========================================================================
   TESTS FOR "WHAT I GAVE" (step 5.4)
   assets/calc/giving.js, and the gifts and the kept Riba Check in
   assets/tools/my-store.js
   Run every test with:   node --test tests/

   What is checked:
     1. A year's lines and totals, to the paisa, newest first.
     2. The years to choose from.
     3. Reading what was typed, and what is wrong with a gift.
     4. Saving, taking off, the file, and odd things in a file.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const Giving = require('../assets/calc/giving.js');
const MyStore = require('../assets/tools/my-store.js');

const GIFTS = [
  { id: 'a', day: '2026-03-12', what: 'zakat', amount: 18500 },
  { id: 'b', day: '2026-04-05', what: 'interest', amount: 0.1 },
  { id: 'c', day: '2026-06-30', what: 'interest', amount: 0.2 },
  { id: 'd', day: '2025-12-31', what: 'purification', amount: 640 }
];

function useStorage() {
  const kept = new Map();
  global.window = { localStorage: { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) } };
}

test('a year: only its own lines, newest first, each kind added up to the paisa', () => {
  const year = Giving.yearOf(GIFTS, 2026);
  assert.deepEqual(year.gifts.map((gift) => gift.id), ['c', 'b', 'a']);
  assert.deepEqual([year.zakat, year.purification, year.interest, year.all], [18500, 0, 0.3, 18500.3]);
  assert.deepEqual(GIFTS.map((gift) => gift.id), ['a', 'b', 'c', 'd'], 'the list given in is not touched');
  assert.equal(Giving.yearOf([], 2026).all, 0);
});

test('the years: this year is always there, each once, newest first', () => {
  assert.deepEqual(Giving.years(GIFTS, '2027-01-02'), [2027, 2026, 2025]);
  assert.deepEqual(Giving.years([], '2027-01-02'), [2027]);
});

test('what was typed: commas, spaces and ₹ are fine; words, minus and huge numbers are 0', () => {
  [['2,500', 2500], [' ₹ 1,00,000.50 ', 100000.5], ['.5', 0.5], ['', 0], ['abc', 0], ['-5', 0], ['1e9', 0], ['99999999999', 0]]
    .forEach(([typed, amount]) => assert.equal(Giving.amountIn(typed), amount, typed));
});

test('a gift needs a kind, an amount, and a day that has come', () => {
  const problem = (change) => Giving.problemWith(Object.assign({ what: 'zakat', amount: 5, day: '2026-12-26' }, change), '2026-12-26');
  assert.equal(problem({}), '');
  assert.equal(problem({ what: 'other' }), 'what');
  assert.equal(problem({ amount: 0 }), 'amount');
  assert.equal(problem({ day: '2026-12-27' }), 'day');
  assert.equal(problem({ day: '' }), 'day');
});

test('saving: a gift is written down, taken off and put back; each is its own thing for the account', () => {
  useStorage();
  assert.equal(MyStore.addGift({ day: '2026-03-12', what: 'zakat', amount: 18500 }), true);
  const [gift] = MyStore.gifts();
  assert.equal(gift.amount, 18500);
  assert.deepEqual(MyStore.things().map((thing) => [thing.kind, thing.key]), [['gift', gift.id]]);
  assert.equal(MyStore.removeGift(gift.id), true);
  assert.deepEqual(MyStore.gifts(), []);
  assert.equal(MyStore.addGift(gift), true);
  assert.equal(MyStore.gifts().length, 1);
});

test('the file: gifts and the Riba Check come back the same, odd lines are left out', () => {
  useStorage();
  MyStore.addGift({ day: '2026-03-12', what: 'zakat', amount: 18500 });
  MyStore.save('ribaCheck', { answers: 'sal=50000', plan: true });
  const file = JSON.parse(MyStore.toFile());
  (file.gifts || file.saved.gifts).push({ id: 'x', day: '2026-02-30', what: 'zakat', amount: 1 }, { id: 'y', day: '2026-02-03', what: '<b>', amount: 1 }, null);
  useStorage();
  assert.ok(MyStore.bringBack(MyStore.readFile(JSON.stringify(file))));
  assert.equal(MyStore.gifts().length, 1);
  assert.equal(MyStore.read('ribaCheck').answers, 'sal=50000');
});
