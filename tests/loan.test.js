/* ==========================================================================
   TESTS FOR THE LOAN MATHS — assets/calc/loan.js
   Run every test with:   node --test tests/
   (from the purevesting-website folder; Node 18 or newer, nothing to
   install). Each test prints "ok" or "not ok", then a count at the end.

   What is checked:
     1. The home loan on the page: ₹30 lakh, 8.5%, 20 years → ₹26,035.
     2. Any three numbers give back the fourth, for many loans.
     3. An EMI rounded to a whole rupee, as a bank writes it.
     4. Loans with no interest.
     5. Numbers that can't be right: each gives its own message.
     6. The month-by-month run ends at exactly 0.
     7. The time and the rate in words.
     8. The page loads the maths before its own script, and what is written
        in the page is what the maths gives.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Loan = require('../assets/calc/loan.js');
const PAGE = fs.readFileSync(path.join(__dirname, '..', 'loan-calculator', 'index.html'), 'utf8');

// True when two numbers are the same but for tiny computer errors.
function near(got, wanted, room) {
  assert.ok(Math.abs(got - wanted) <= room, got + ' should be ' + wanted);
}


/* 1. THE HOME LOAN ON THE PAGE ============================================ */

test('₹30 lakh at 8.5% for 20 years: EMI ₹26,035, interest ₹32,48,327', () => {
  const loan = Loan.answer('emi', { amount: 3000000, rate: 8.5, months: 240 });
  assert.equal(Math.round(loan.emi), 26035);
  assert.equal(Math.round(loan.interest), 3248327);
  assert.equal(Math.round(loan.total), 6248327);
});


/* 2. ANY THREE GIVE THE FOURTH ============================================ */

test('any three numbers give back the fourth', () => {
  for (const amount of [15000, 500000, 3000000, 20000000]) {
    for (const rate of [0.5, 8.5, 13, 42, 120]) {
      for (const months of [2, 9, 36, 88, 240, 360]) {
        const emi = Loan.findEmi(amount, rate, months);
        near(Loan.findAmount(emi, rate, months), amount, amount * 1e-9);
        // Past a certain point the EMI is only interest, and many times fit.
        if (emi > amount * rate / 1200 * 1.0001) {
          near(Loan.findRate(amount, emi, months), rate, 1e-6);
          assert.equal(Loan.findMonths(amount, rate, emi), months);
        }
      }
    }
  }
});


/* 3. AN EMI AS A BANK WRITES IT =========================================== */

test('a whole-rupee EMI, a little up or down, gives the same time and rate', () => {
  for (const emi of [26034, 26035]) {
    const time = Loan.answer('time', { amount: 3000000, rate: 8.5, emi: emi });
    assert.equal(time.months, 240);
    assert.equal(time.years[19].owed, 0);
    const rate = Loan.answer('rate', { amount: 3000000, emi: emi, months: 240 });
    assert.equal(Loan.formatRate(rate.rate), '8.5%');
  }
});

test('a phone: ₹60,000 paid back as 12 EMIs of ₹5,500 is about 18% a year', () => {
  const loan = Loan.answer('rate', { amount: 60000, emi: 5500, months: 12 });
  near(loan.rate, 17.97, 0.01);
  near(loan.interest, 6000, 0.01);
});

test('an EMI that does not fit a whole number of months: the last one is smaller', () => {
  const loan = Loan.answer('time', { amount: 100000, rate: 12, emi: 30000 });
  assert.equal(loan.months, 4);
  assert.ok(loan.total < 4 * 30000);
});


/* 4. NO INTEREST ========================================================== */

test('no interest: every way round', () => {
  assert.equal(Loan.findEmi(12000, 0, 12), 1000);
  assert.equal(Loan.findAmount(1000, 0, 12), 12000);
  assert.equal(Loan.findMonths(12000, 0, 1000), 12);
  assert.equal(Loan.findRate(12000, 1000, 12), 0);
  assert.equal(Loan.findRate(10000, 10000 / 3, 3), 0);
});


/* 5. NUMBERS THAT CAN'T BE RIGHT ========================================== */

test('each problem has its own name', () => {
  const problem = (find, known) => Loan.answer(find, known).problem;
  assert.equal(problem('emi', { amount: NaN, rate: 8, months: 12 }), 'amount');
  assert.equal(problem('emi', { amount: 0, rate: 8, months: 12 }), 'amount');
  assert.equal(problem('emi', { amount: 1000, rate: NaN, months: 12 }), 'rate');
  assert.equal(problem('emi', { amount: 1000, rate: 201, months: 12 }), 'rate');
  assert.equal(problem('emi', { amount: 1000, rate: 8, months: 0 }), 'time');
  assert.equal(problem('emi', { amount: 1000, rate: 8, months: 601 }), 'time');
  assert.equal(problem('rate', { amount: 1000, emi: NaN, months: 12 }), 'emi');
  assert.equal(problem('rate', { amount: 300000, emi: 5000, months: 36 }), 'pays-too-little');
  assert.equal(problem('rate', { amount: 100000, emi: 90000, months: 12 }), 'rate-too-high');
  assert.equal(problem('time', { amount: 3000000, rate: 8.5, emi: 21250 }), 'never-ends');
  assert.equal(problem('time', { amount: 3000000, rate: 8.5, emi: 21251 }), 'too-long');
});


/* 6. THE RUN ENDS AT ZERO ================================================= */

test('one row a year, a part year is a row too, and the last owes 0', () => {
  const loan = Loan.answer('emi', { amount: 500000, rate: 13, months: 30 });
  assert.equal(loan.years.length, 3);
  assert.equal(loan.years[2].owed, 0);
  near(loan.years.reduce((sum, year) => sum + year.paid, 0), loan.total, 0.001);
  near(loan.total, loan.emi * 30, 0.001);
});


/* 7. IN WORDS ============================================================= */

test('the time and the rate in words', () => {
  assert.equal(Loan.timeInWords(240), '20 years');
  assert.equal(Loan.timeInWords(13), '1 year 1 month');
  assert.equal(Loan.timeInWords(88), '7 years 4 months');
  assert.equal(Loan.timeInWords(9), '9 months');
  assert.equal(Loan.formatRate(8.49999), '8.5%');
  assert.equal(Loan.formatRate(17.9743), '17.97%');
});


/* 8. THE PAGE ============================================================= */

test('the page loads the maths before its own script', () => {
  const maths = PAGE.indexOf('<script src="/assets/calc/loan.js"></script>');
  assert.ok(maths > 0);
  assert.ok(maths < PAGE.indexOf('Loan.answer('));
});

test('the answer written in the page is the one the maths gives', () => {
  const loan = Loan.answer('emi', { amount: 3000000, rate: 8.5, months: 240 });
  const rupees = (x) => '₹' + Math.round(x).toLocaleString('en-IN');
  assert.ok(PAGE.includes('id="found-value">' + rupees(loan.emi) + '<'));
  assert.ok(PAGE.includes('id="answer-interest">' + rupees(loan.interest) + '<'));
  assert.ok(PAGE.includes('id="answer-total">' + rupees(loan.total) + '<'));
  loan.years.forEach((year, i) => {
    assert.ok(PAGE.includes('<tr><td>Year ' + (i + 1) + '</td><td class="num">' + rupees(year.paid) +
      '</td><td class="num">' + rupees(year.interest) + '</td><td class="num">' + rupees(year.owed) + '</td></tr>'));
  });
});
