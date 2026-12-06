/* ==========================================================================
   TESTS FOR THE DEBT PLANNER MATHS — assets/calc/debt.js
   Run every test with:   node --test tests/
   (from the purevesting-website folder; Node 18 or newer, nothing to
   install). Each test prints "ok" or "not ok", then a count at the end.

   What is checked:
     1. The step 2.5 example, with 5,000 extra a month:
        22 months, about ₹55,857 interest, loans close in months 9, 21, 22.
     2. The same loans with their own payments only:
        37 months, about ₹1,08,638 interest, closing in 35, 37, 26.
     3. The difference: 15 months sooner, about ₹52,781 less interest.
     4. A loan that never ends: ₹1,00,000 at 42%, paying ₹3,000 a month.
     5. An extra that rescues a loan which never ends alone.
     6. The order the extra goes in, and the tie-break.
     7. The 600-month stop, and the loans just either side of it.
     8. Odd rows: blank, half-typed, 0%, a payment bigger than the balance.
     9. A check against the school formula for one loan.
    10. A check on 500 random sets of loans: the plan is never slower or
        dearer than own payments only.
    11. Month names, the row of squares, and writing numbers.
   "About" means within 1 rupee. Not published on the site (tests/ is in
   .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');

const Debt = require('../assets/calc/debt.js');


/* THREE LOANS FROM THE BRIEF ============================================== */

const BRIEF_ROWS = [
  { kind: 'Credit card',      owed: '60,000',   rate: '42', pay: '3,000' },
  { kind: 'Personal loan',    owed: '2,00,000', rate: '16', pay: '7,000' },
  { kind: 'Bike or car loan', owed: '80,000',   rate: '11', pay: '3,500' }
];
const briefLoans = () => Debt.readRows(BRIEF_ROWS).loans;

// "Within 1 rupee" for the figures in the brief.
function near(actual, expected, within) {
  assert.ok(
    Math.abs(actual - expected) <= (within === undefined ? 1 : within),
    actual + ' is not within ' + (within === undefined ? 1 : within) + ' of ' + expected
  );
}


/* 1. WITH 5,000 EXTRA ====================================================== */

test('first month: the interest on each loan is 2,100, 2,666.67 and 733.33', () => {
  const plan = Debt.plan(briefLoans(), 5000);
  near(plan.order[0].firstInterest, 2100, 0.01);
  near(plan.order[1].firstInterest, 2666.67, 0.01);
  near(plan.order[2].firstInterest, 733.33, 0.01);
  assert.equal(Debt.monthlyInterest(60000, 42), 2100);
});

test('with 5,000 extra: 22 months, about ₹55,857 interest, loans close in 9, 21, 22', () => {
  const plan = Debt.plan(briefLoans(), 5000);
  assert.equal(plan.never, false);
  assert.equal(plan.months, 22);
  near(plan.interestTotal, 55857);
  assert.deepEqual(plan.order.map((loan) => loan.closesIn), [9, 21, 22]);
});


/* 2. OWN PAYMENTS ONLY ===================================================== */

test('own payments only: 37 months, about ₹1,08,638 interest, loans close in 35, 37, 26', () => {
  const plan = Debt.plan(briefLoans(), 5000);
  assert.equal(plan.ownOnly.never, false);
  assert.equal(plan.ownOnly.months, 37);
  near(plan.ownOnly.interestTotal, 108638);
  assert.deepEqual(plan.order.map((loan) => loan.ownClosesIn), [35, 37, 26]);
});

test('the extra changes nothing about own payments only', () => {
  const none = Debt.plan(briefLoans(), 0).ownOnly;
  const lots = Debt.plan(briefLoans(), 50000).ownOnly;
  assert.deepEqual(none, lots);
});


/* 3. THE DIFFERENCE ======================================================== */

test('the difference: 15 months sooner and about ₹52,781 less interest', () => {
  const plan = Debt.plan(briefLoans(), 5000);
  assert.equal(plan.monthsSooner, 15);
  near(plan.interestSaved, 52781);
  assert.equal(plan.rescued, false);
});

test('the closing order is the highest rate first, numbered from 1', () => {
  const plan = Debt.plan(briefLoans(), 5000);
  assert.deepEqual(plan.order.map((loan) => loan.kind), ['Credit card', 'Personal loan', 'Bike or car loan']);
  assert.deepEqual(plan.order.map((loan) => loan.position), [1, 2, 3]);
  assert.deepEqual(plan.order.map((loan) => loan.rate), [42, 16, 11]);
});

test('typed in another order, the order still goes by rate; index says which row', () => {
  const rows = [BRIEF_ROWS[2], BRIEF_ROWS[0], BRIEF_ROWS[1]];
  const plan = Debt.plan(Debt.readRows(rows).loans, 5000);
  assert.deepEqual(plan.order.map((loan) => loan.rate), [42, 16, 11]);
  assert.deepEqual(plan.order.map((loan) => loan.index), [1, 2, 0]);
  assert.equal(plan.months, 22);
});

test('with 0 extra the payment of a closed loan is still passed on, so it is still sooner', () => {
  const plan = Debt.plan(briefLoans(), 0);
  assert.ok(plan.months < plan.ownOnly.months);
  assert.ok(plan.interestSaved > 0);
});


/* 4. A LOAN THAT NEVER ENDS ================================================ */

const NEVER_ROWS = [{ kind: 'Credit card', owed: '1,00,000', rate: '42', pay: '3,000' }];

test('₹1,00,000 at 42% paying ₹3,000: the interest is ₹3,500 a month, so it does not end', () => {
  const loans = Debt.readRows(NEVER_ROWS).loans;
  const plan = Debt.plan(loans, 0);
  assert.equal(plan.order[0].firstInterest, 3500);
  assert.ok(plan.order[0].firstInterest > loans[0].pay);
  assert.equal(plan.never, true);
  assert.equal(plan.months, null);
  assert.equal(plan.interestTotal, null);
  assert.equal(plan.order[0].closesIn, null);
  assert.equal(plan.order[0].neverEndsAlone, true);
  assert.equal(plan.monthsSooner, null);
  assert.equal(plan.interestSaved, null);
  assert.equal(Debt.neverEndsAlone(loans[0]), true);
});

test('paying exactly the interest never ends either', () => {
  const loan = Debt.readRows([{ kind: 'Other', owed: '1,00,000', rate: '42', pay: '3,500' }]).loans[0];
  assert.equal(Debt.neverEndsAlone(loan), true);
});

test('a payment above the interest ends', () => {
  const loan = Debt.readRows([{ kind: 'Other', owed: '1,00,000', rate: '42', pay: '4,000' }]).loans[0];
  assert.equal(Debt.neverEndsAlone(loan), false);
});


/* 5. AN EXTRA THAT RESCUES A LOAN ========================================== */

test('an extra that makes a never-ending loan end: a date, but no "less interest" figure', () => {
  const loans = Debt.readRows(NEVER_ROWS).loans;
  const plan = Debt.plan(loans, 2000);   // 3,000 + 2,000 is above the 3,500 interest
  assert.equal(plan.never, false);
  assert.ok(plan.months > 0 && plan.months < Debt.MAX_MONTHS);
  assert.equal(plan.rescued, true);
  assert.equal(plan.ownOnly.never, true);
  assert.equal(plan.monthsSooner, null);
  assert.equal(plan.interestSaved, null);
  assert.equal(plan.order[0].neverEndsAlone, true);
});

test('another loan closing can also rescue a loan that never ends alone', () => {
  // The small loan closes in month 1 and passes its payment on.
  const rows = [
    { kind: 'Credit card', owed: '1,00,000', rate: '42', pay: '3,000' },
    { kind: 'Other',       owed: '1,000',    rate: '0',  pay: '5,000' }
  ];
  const plan = Debt.plan(Debt.readRows(rows).loans, 0);
  assert.equal(plan.never, false);
  assert.equal(plan.rescued, true);
});


/* 6. THE TIE-BREAK ========================================================= */

test('the same rate: the smaller amount first, then the order typed', () => {
  const rows = [
    { kind: 'Credit card',   owed: '50,000', rate: '24', pay: '2,000' },
    { kind: 'Personal loan', owed: '30,000', rate: '24', pay: '2,000' },
    { kind: 'Loan app',      owed: '30,000', rate: '24', pay: '2,000' },
    { kind: 'Gold loan',     owed: '90,000', rate: '30', pay: '4,000' }
  ];
  const plan = Debt.plan(Debt.readRows(rows).loans, 1000);
  assert.deepEqual(plan.order.map((loan) => loan.kind), ['Gold loan', 'Personal loan', 'Loan app', 'Credit card']);
});


/* 7. THE 600-MONTH STOP ==================================================== */

test('the stop is 600 months (50 years)', () => {
  assert.equal(Debt.MAX_MONTHS, 600);
});

test('₹1,00,000 at 12%: paying ₹1,001 takes more than 600 months, so it does not end', () => {
  const loan = Debt.readRows([{ kind: 'Other', owed: '1,00,000', rate: '12', pay: '1,001' }]).loans[0];
  const plan = Debt.plan([loan], 0);
  assert.equal(plan.never, true);
  assert.equal(plan.months, null);
});

test('₹1,00,000 at 12%: paying ₹1,010 ends in 464 months, inside the stop', () => {
  const loan = Debt.readRows([{ kind: 'Other', owed: '1,00,000', rate: '12', pay: '1,010' }]).loans[0];
  const plan = Debt.plan([loan], 0);
  assert.equal(plan.never, false);
  assert.equal(plan.months, 464);   // ln(101) ÷ ln(1.01) = 463.8, rounded up
});

test('a huge rate does not break the sum', () => {
  const loan = Debt.readRows([{ kind: 'Loan app', owed: '1,00,000', rate: '1000', pay: '5,000' }]).loans[0];
  const plan = Debt.plan([loan], 0);
  assert.equal(plan.never, true);
  assert.equal(plan.months, null);
});


/* 8. ODD ROWS ============================================================== */

test('rows with nothing typed are skipped', () => {
  const read = Debt.readRows([{ kind: 'Credit card', owed: '', rate: '', pay: '' }, null, undefined, {}]);
  assert.deepEqual(read.loans, []);
  assert.deepEqual(read.unfinished, []);
  assert.deepEqual(Debt.readRows().loans, []);
});

test('a half-typed row is left out and says what is missing', () => {
  const read = Debt.readRows([
    { kind: 'Credit card', owed: '60,000', rate: '', pay: '' },
    { kind: 'Credit card', owed: '', rate: '42', pay: '3,000' },
    { kind: 'Credit card', owed: '60,000', rate: '42', pay: '' },
    { kind: 'Credit card', owed: '60,000', rate: '42', pay: '3,000' },
    { kind: 'Credit card', owed: 'abc', rate: '42', pay: '3,000' },
    { kind: 'Credit card', owed: '60,000', rate: 'abc', pay: '3,000' },
    { kind: 'Credit card', owed: '60,000', rate: '42', pay: '0' }
  ]);
  assert.equal(read.loans.length, 1);
  assert.equal(read.loans[0].index, 3);
  assert.deepEqual(read.unfinished, [
    { index: 0, missing: 'rate' },
    { index: 1, missing: 'owed' },
    { index: 2, missing: 'pay' },
    { index: 4, missing: 'owed' },
    { index: 5, missing: 'rate' },
    { index: 6, missing: 'pay' }
  ]);
});

test('a row with no name picked is called Loan 1, Loan 2… by its place', () => {
  const read = Debt.readRows([
    { kind: 'Gold loan', owed: '50,000', rate: '12', pay: '2,000' },
    { kind: '',          owed: '80,000', rate: '16', pay: '3,000' },
    { owed: '90,000', rate: '9', pay: '4,000' }
  ]);
  assert.deepEqual(read.loans.map((loan) => loan.kind), ['Gold loan', 'Loan 2', 'Loan 3']);
});

test('amounts may have commas, spaces or a ₹ sign; a rate may have a % sign or a decimal', () => {
  assert.equal(Debt.amountIn('1,23,456'), 123456);
  assert.equal(Debt.amountIn(' ₹ 3,000 '), 3000);
  assert.equal(Debt.amountIn('398.75'), 398.75);
  ['', '   ', null, undefined, 'abc', '-5', '4.1.2', '.'].forEach((typed) => {
    assert.equal(Debt.amountIn(typed), 0, 'typed: ' + typed);
  });
  assert.equal(Debt.rateIn('42'), 42);
  assert.equal(Debt.rateIn(' 11.5 % '), 11.5);
  assert.equal(Debt.rateIn('0'), 0);
  ['', '  ', null, undefined, 'abc', '-3', '1.2.3', '%', '1001'].forEach((typed) => {
    assert.equal(Debt.rateIn(typed), null, 'typed: ' + typed);
  });
});

test('a loan at 0% simply counts down', () => {
  const loans = Debt.readRows([{ kind: 'Other', owed: '12,000', rate: '0', pay: '1,000' }]).loans;
  const plan = Debt.plan(loans, 0);
  assert.equal(plan.months, 12);
  assert.equal(plan.interestTotal, 0);
});

test('a payment bigger than the balance closes the loan in month 1 and the rest moves on', () => {
  const rows = [
    { kind: 'Other',       owed: '500',    rate: '0',  pay: '3,000' },
    { kind: 'Credit card', owed: '10,000', rate: '24', pay: '1,000' }
  ];
  const plan = Debt.plan(Debt.readRows(rows).loans, 0);
  const small = plan.order.find((loan) => loan.kind === 'Other');
  const card = plan.order.find((loan) => loan.kind === 'Credit card');
  assert.equal(small.closesIn, 1);
  // Month 1 the card gets 1,000 + the 2,500 the small loan did not need,
  // and the whole 3,000 from month 2: far sooner than 1,000 a month.
  assert.ok(card.closesIn < card.ownClosesIn);
  assert.ok(card.closesIn <= 4);
});

test('a plan with no loans is empty, not an error', () => {
  const plan = Debt.plan([], 5000);
  assert.equal(plan.months, 0);
  assert.equal(plan.never, false);
  assert.deepEqual(plan.order, []);
  assert.equal(plan.monthsSooner, null);
  assert.equal(plan.interestSaved, null);
});

test('a negative or missing extra counts as 0', () => {
  const a = Debt.plan(briefLoans(), -500);
  const b = Debt.plan(briefLoans(), undefined);
  const c = Debt.plan(briefLoans(), 0);
  assert.equal(a.months, c.months);
  assert.equal(b.months, c.months);
});


/* 9. THE SCHOOL FORMULA ==================================================== */

test('one loan matches the school formula for months to pay off', () => {
  // months = ln(P / (P − O·m)) / ln(1 + m), rounded up, where O is the
  // amount owed, m the monthly rate and P the payment.
  [
    [100000, 12, 1010],
    [250000, 18, 6500],
    [40000, 30, 2500],
    [800000, 9, 9000],
    [15000, 36, 700]
  ].forEach(([owed, rate, pay]) => {
    const m = rate / 100 / 12;
    const expected = Math.ceil(Math.log(pay / (pay - owed * m)) / Math.log(1 + m) - 1e-9);
    const loan = { index: 0, kind: 'Other', owed, rate, pay };
    assert.equal(Debt.plan([loan], 0).months, expected, owed + ' at ' + rate + '% paying ' + pay);
  });
});


/* 10. RANDOM SETS OF LOANS ================================================= */

test('on 500 random sets, the plan is never slower or dearer than own payments only', () => {
  // A small fixed random-number maker, so the test gives the same answer every time.
  let seed = 12345;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let run = 0; run < 500; run++) {
    const count = 1 + Math.floor(random() * 5);
    const loans = [];
    for (let i = 0; i < count; i++) {
      const owed = Math.round(5000 + random() * 500000);
      const rate = Math.round(random() * 45 * 10) / 10;
      const interest = Debt.monthlyInterest(owed, rate);
      const pay = Math.round(interest * (1.05 + random() * 2) + 500);
      loans.push({ index: i, kind: 'Other', owed, rate, pay });
    }
    const extra = Math.round(random() * 10000);
    const plan = Debt.plan(loans, extra);
    if (plan.ownOnly.never) continue;
    assert.equal(plan.never, false, 'run ' + run);
    assert.ok(plan.months <= plan.ownOnly.months, 'run ' + run + ': months');
    assert.ok(plan.interestTotal <= plan.ownOnly.interestTotal + 0.000001, 'run ' + run + ': interest');
    plan.order.forEach((loan) => {
      assert.ok(loan.closesIn >= 1 && loan.closesIn <= plan.months, 'run ' + run + ': closing month');
    });
    assert.equal(Math.max.apply(null, plan.order.map((loan) => loan.closesIn)), plan.months);
  }
});


/* 11. MONTH NAMES, SQUARES, NUMBERS ======================================== */

test('month 1 is the month after today', () => {
  const today = new Date(2026, 11, 6);   // 6 December 2026
  assert.equal(Debt.monthName(today, 1).text, 'January 2027');
  assert.equal(Debt.monthName(today, 12).text, 'December 2027');
  assert.equal(Debt.monthName(today, 22).text, 'October 2028');
  assert.equal(Debt.monthName(today, 22).short, 'Oct 2028');
  assert.equal(Debt.monthName(new Date(2026, 0, 31), 1).text, 'February 2026');
  assert.equal(Debt.monthName(new Date(2026, 5, 15), 600).text, 'June 2076');
});

test('the squares: one per month, a loan marked in the month it closes', () => {
  const squares = Debt.monthSquares(Debt.plan(briefLoans(), 5000));
  assert.equal(squares.unit, 'month');
  assert.equal(squares.squares.length, 22);
  assert.deepEqual(squares.squares[8].closes, [1]);
  assert.deepEqual(squares.squares[20].closes, [2]);
  assert.deepEqual(squares.squares[21].closes, [3]);
  const marked = squares.squares.filter((square) => square.closes.length > 0).length;
  assert.equal(marked, 3);
  // How many loans had closed before each square: 0 until month 9, then 1, then 2.
  assert.equal(squares.squares[0].closedBefore, 0);
  assert.equal(squares.squares[8].closedBefore, 0);
  assert.equal(squares.squares[9].closedBefore, 1);
  assert.equal(squares.squares[20].closedBefore, 1);
  assert.equal(squares.squares[21].closedBefore, 2);
});

test('two loans closing in one month share a square', () => {
  const rows = [
    { kind: 'Other', owed: '1,000', rate: '0', pay: '1,000' },
    { kind: 'Other', owed: '2,000', rate: '0', pay: '2,000' }
  ];
  const plan = Debt.plan(Debt.readRows(rows).loans, 0);
  const squares = Debt.monthSquares(plan);
  assert.equal(squares.squares.length, 1);
  assert.deepEqual(squares.squares[0].closes, [1, 2]);
});

test('over 120 months a square is a year; a plan that never ends has no squares', () => {
  const longLoan = Debt.readRows([{ kind: 'Home loan', owed: '30,00,000', rate: '9', pay: '27,000' }]).loans;
  const longPlan = Debt.plan(longLoan, 0);
  const squares = Debt.monthSquares(longPlan);
  assert.ok(longPlan.months > 120);
  assert.equal(squares.unit, 'year');
  assert.equal(squares.squares.length, Math.ceil(longPlan.months / 12));
  assert.equal(Debt.monthSquares(Debt.plan(Debt.readRows(NEVER_ROWS).loans, 0)).squares.length, 0);
});

test('rupees are written whole, with Indian commas', () => {
  assert.equal(Debt.formatRupees(0), '₹0');
  assert.equal(Debt.formatRupees(999), '₹999');
  assert.equal(Debt.formatRupees(55856.6), '₹55,857');
  assert.equal(Debt.formatRupees(108638.36), '₹1,08,638');
  assert.equal(Debt.formatRupees(1234567.4), '₹12,34,567');
  assert.equal(Debt.formatRupees(-0.0000001), '₹0');
  assert.equal(Debt.withIndianCommas(1234567), '12,34,567');
  assert.equal(Debt.formatRate(42), '42%');
  assert.equal(Debt.formatRate(11.5), '11.5%');
  assert.equal(Debt.formatRate(16.004), '16%');
});


/* 12. THE SHARE PICTURE ==================================================== */

const fs = require('node:fs');
const path = require('node:path');
const ShareCard = require('../assets/share-card.js');
const SITE = path.join(__dirname, '..');

test('the debt picture says "I made my plan to be debt-free" and purevesting.com/debt-planner', () => {
  const words = ShareCard.debtWords();
  assert.equal(words.firstLine + ' ' + words.secondLine, 'I made my plan to be debt-free.');
  assert.equal(words.address, 'purevesting.com/debt-planner');
});

test('the debt picture has no amount: no ₹ and no digit in any of its words', () => {
  const everything = Object.values(ShareCard.debtWords()).join(' ');
  assert.ok(!everything.includes('₹'), everything);
  assert.ok(!/\d/.test(everything), everything);
  assert.equal(ShareCard.debtWords.length, 0, 'debtWords takes nothing, so no amount can get in');
});

test('the share sheet text is the sentence and the address, with no figure', () => {
  assert.equal(ShareCard.debtWords().shareText, 'I made my plan to be debt-free. https://purevesting.com/debt-planner');
});

test('the debt picture uses the same three sizes as the zakat picture', () => {
  assert.deepEqual(ShareCard.ZAKAT_SIZES.wide, { width: 1200, height: 630 });
  assert.deepEqual(ShareCard.ZAKAT_SIZES.square, { width: 1080, height: 1080 });
  assert.deepEqual(ShareCard.ZAKAT_SIZES.story, { width: 1080, height: 1920 });
});

test('the picture\'s squares fill as loans close: grey, then pale green, green where one closes', () => {
  assert.equal(ShareCard.debtSquares(16), 'llllllGttttGtttG');
  [12, 16, 20, 40].forEach((count) => {
    const colours = ShareCard.debtSquares(count);
    assert.equal(colours.length, count);
    assert.equal(colours.charAt(count - 1), 'G', 'the last square is green: the last loan closes');
    assert.equal((colours.match(/G/g) || []).length, 3);
    assert.ok(/^l+G/.test(colours), 'it starts grey, until the first loan closes');
  });
});


/* 13. THE PAGE ============================================================= */

const planner = fs.readFileSync(path.join(SITE, 'debt-planner', 'index.html'), 'utf8');

test('the page loads share-card.js, then the maths, then its screen code', () => {
  const shareCard = planner.indexOf('src="/assets/share-card.js"');
  const maths = planner.indexOf('src="/assets/calc/debt.js"');
  const screen = planner.indexOf('src="/assets/tools/debt-page.js"');
  assert.ok(shareCard > 0, 'the page loads share-card.js');
  assert.ok(maths > shareCard, 'debt.js comes after share-card.js');
  assert.ok(screen > maths, 'debt-page.js comes after debt.js');
});

test('the name list has the seven names, in the order of the brief', () => {
  const select = planner.slice(planner.indexOf('<select class="debt-kind"'), planner.indexOf('</select>'));
  const names = [...select.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map((match) => match[1]).slice(1);
  assert.deepEqual(names, ['Credit card', 'Personal loan', 'Loan app', 'Gold loan', 'Bike or car loan', 'Home loan', 'Other']);
});

test('the page has the words the brief asks for', () => {
  [
    'Add another loan',
    'Extra I can pay each month',
    'Close them in this order',
    'less interest',
    'Print my plan',
    'Keep paying every loan on time. This page only shows the arithmetic.',
    'Your numbers stay on this phone.',
    'Debt-free in'
  ].forEach((words) => assert.ok(planner.includes(words), words));
});

test('the call box is switched on: it opens /check-up/ and keeps the family line', () => {
  // Switched on in step 2.6. It must sit outside any comment, or nobody sees it.
  const outsideComments = planner.replace(/<!--[\s\S]*?-->/g, ' ');
  const start = outsideComments.indexOf('<div class="answer-call">');
  assert.ok(start > 0, 'the call box is live, not inside comment marks');
  const end = outsideComments.indexOf('</div>', start);
  const block = outsideComments.slice(start, end);
  assert.ok(block.toLowerCase().includes('go through it with me on a call'));
  assert.ok(block.includes('href="/check-up/"'), 'the button opens the check-up page');
  assert.ok(!block.includes('href="/ask/"'), 'it no longer points at /ask/');
  assert.ok(block.includes('A family that has already missed payments never pays for a check-up.'));
});

test('the call box stays hidden until a plan shows, and does not print (site.css)', () => {
  const css = fs.readFileSync(path.join(SITE, 'assets', 'site.css'), 'utf8');
  assert.ok(css.includes('#debt-result[hidden] ~ .answer-call { display: none; }'));
  const printStart = css.indexOf('@media print {\n  .answer-call { display: none; }');
  assert.ok(printStart > 0, 'the call box has a print rule that hides it');
});

test('Share offers sizes but no "Show my amount" switch', () => {
  assert.ok(planner.includes('name="share-size"'));
  assert.ok(!/Show my amount/i.test(planner));
  assert.ok(!planner.includes('id="share-amount"'));
});

test('the page never uses an advice word', () => {
  const text = planner
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  ['buy', 'sell', 'hold', 'avoid', 'recommend', 'tip', 'target', 'guaranteed', 'assured', 'insured'].forEach((word) => {
    assert.ok(!new RegExp('\\b' + word + '\\b', 'i').test(text), 'advice word on the page: ' + word);
  });
});
