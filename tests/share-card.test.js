/* ==========================================================================
   TESTS FOR THE ZAKAT SHARE PICTURE — assets/share-card.js (step 1.4)
   Run every test with:   node --test tests/
   (from the purevesting-website folder; Node 18 or newer, nothing to
   install). Each test prints "ok" or "not ok", then a count at the end.

   What is checked:
     1. The picture's words: "I worked out my zakat. Have you?" and
        purevesting.com/zakat.
     2. NO amount unless "Show my amount" is on — and none when it is on
        but there is no amount.
     3. With the switch on, the amount exactly as the page writes it.
     4. The three sizes: 1200 × 630, 1080 × 1080, 1080 × 1920.
     5. The page: the switch is off at the start, Save never keeps it,
        and share-card.js is fetched only when it is needed (step 6.1).
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ShareCard = require('../assets/share-card.js');
const SITE = path.join(__dirname, '..');


/* 1. THE WORDS ============================================================ */

test('the picture says "I worked out my zakat. Have you?" and purevesting.com/zakat', () => {
  const words = ShareCard.zakatWords('₹2,500', false);
  assert.equal(words.firstLine, 'I worked out my zakat.');
  assert.equal(words.secondLine, 'Have you?');
  assert.equal(words.address, 'purevesting.com/zakat');
});


/* 2. NO AMOUNT UNLESS ASKED =============================================== */

test('no amount when "Show my amount" is off', () => {
  assert.equal(ShareCard.zakatWords('₹2,500', false).amount, null);
  assert.equal(ShareCard.zakatWords('₹2,500').amount, null);
  assert.equal(ShareCard.zakatWords('₹1,800 to ₹2,500', 'yes').amount, null);   // only true turns it on
});

test('no amount when the switch is on but nothing was worked out', () => {
  assert.equal(ShareCard.zakatWords('', true).amount, null);
  assert.equal(ShareCard.zakatWords(null, true).amount, null);
});

test('with the switch off, no figure is anywhere in the words', () => {
  const words = ShareCard.zakatWords('₹2,500', false);
  const everything = Object.values(words).join(' ');
  assert.ok(!everything.includes('₹'), everything);
  assert.ok(!/\d/.test(everything), everything);
});


/* 3. THE AMOUNT, WHEN ASKED =============================================== */

test('with the switch on, the amount as the page writes it', () => {
  assert.equal(ShareCard.zakatWords('₹2,500', true).amount, '₹2,500');
  assert.equal(ShareCard.zakatWords(' ₹1,800 to ₹2,500 ', true).amount, '₹1,800 to ₹2,500');
});


/* 4. THE THREE SIZES ====================================================== */

test('three sizes: 1200 × 630, 1080 × 1080, 1080 × 1920', () => {
  assert.deepEqual(ShareCard.ZAKAT_SIZES, {
    wide: { width: 1200, height: 630 },
    square: { width: 1080, height: 1080 },
    story: { width: 1080, height: 1920 }
  });
});


/* 5. THE PAGE ============================================================= */

test('the calculator page: "Show my amount" is off at the start, and Save never keeps it', () => {
  const page = fs.readFileSync(path.join(SITE, 'zakat-calculator', 'index.html'), 'utf8');
  const box = page.match(/<input[^>]*id="share-amount"[^>]*>/);
  assert.ok(box, 'the "Show my amount" switch is on the page');
  assert.ok(!/\bchecked\b/.test(box[0]), 'it is not ticked in the HTML');

  const screen = fs.readFileSync(path.join(SITE, 'assets', 'tools', 'zakat-page.js'), 'utf8');
  assert.ok(screen.includes("amountSwitch.checked = false"), 'the screen code turns it off when the page opens');
  assert.ok(screen.includes("input.closest('.share-panel')"), 'Save skips the share picture\'s choices');

  // Since step 6.1 the drawing code is not in the first load: the screen code
  // fetches it when the visitor starts filling in, or taps Share.
  assert.ok(!page.includes('<script src="/assets/share-card.js">'), 'share-card.js is not in the first load');
  assert.ok(screen.includes("'/assets/share-card.js'"), 'the screen code fetches share-card.js when it is needed');
});
