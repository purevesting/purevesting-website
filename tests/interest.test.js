/* ==========================================================================
   TESTS FOR THE INTEREST MATHS — assets/calc/interest.js
   Run every test with:   node --test tests/
   (from the purevesting-website folder; Node 18 or newer, nothing to
   install). Each test prints "ok" or "not ok", then a count at the end.

   What is checked:
     1. The step 1.3 test: 412 + 398 + 455 + 431 = 1,696.
     2. A row typed with commas, spaces, a ₹ sign or paise.
     3. Empty rows and anything that is not a number count as 0.
     4. Paise add up exactly (no tiny computer errors).
     5. The total is written with Indian commas, paise only when there
        are some.
     6. The page loads the maths before its screen code.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Interest = require('../assets/calc/interest.js');
const SITE = path.join(__dirname, '..');


/* 1. THE STEP 1.3 TEST ==================================================== */

test('four interest lines: 412 + 398 + 455 + 431 = 1,696', () => {
  assert.equal(Interest.addUp(['412', '398', '455', '431']), 1696);
  assert.equal(Interest.formatRupees(Interest.addUp(['412', '398', '455', '431'])), '₹1,696');
});


/* 2. HOW A ROW MAY BE TYPED =============================================== */

test('a row may have commas, spaces, a ₹ sign or paise', () => {
  assert.equal(Interest.amountIn('1,234'), 1234);
  assert.equal(Interest.amountIn(' ₹ 412 '), 412);
  assert.equal(Interest.amountIn('398.75'), 398.75);
  assert.equal(Interest.amountIn('.5'), 0.5);
  assert.equal(Interest.amountIn(455), 455);
});


/* 3. ROWS THAT ARE NOT AMOUNTS ============================================ */

test('empty rows and anything that is not an amount count as 0', () => {
  ['', '   ', null, undefined, 'abc', '-412', '4.1.2', '12a', '.'].forEach((typed) => {
    assert.equal(Interest.amountIn(typed), 0, 'typed: ' + typed);
  });
  assert.equal(Interest.addUp(['412', '', 'abc', '398']), 810);
  assert.equal(Interest.addUp([]), 0);
  assert.equal(Interest.addUp(), 0);
});


/* 4. PAISE ================================================================ */

test('paise add up exactly', () => {
  assert.equal(Interest.addUp(['0.1', '0.2']), 0.3);
  assert.equal(Interest.addUp(['412.37', '398.21', '455.09', '431.33']), 1697);
  assert.equal(Interest.addUp(['100.10', '200.25']), 300.35);
});


/* 5. WRITING THE TOTAL ==================================================== */

test('the total is written with Indian commas, paise only when there are some', () => {
  assert.equal(Interest.formatRupees(0), '₹0');
  assert.equal(Interest.formatRupees(999), '₹999');
  assert.equal(Interest.formatRupees(1696), '₹1,696');
  assert.equal(Interest.formatRupees(123456.5), '₹1,23,456.50');
  assert.equal(Interest.formatRupees(300.35), '₹300.35');
  assert.equal(Interest.formatRupees(1234567.05), '₹12,34,567.05');
});


/* 6. THE PAGE ============================================================= */

test('the page loads the maths before its screen code', () => {
  const page = fs.readFileSync(path.join(SITE, 'interest-to-give-away', 'index.html'), 'utf8');
  const maths = page.indexOf('src="/assets/calc/interest.js"');
  const screen = page.indexOf('src="/assets/tools/interest-page.js"');
  assert.ok(maths > 0, 'the page loads interest.js');
  assert.ok(screen > maths, 'interest-page.js comes after interest.js');
});
