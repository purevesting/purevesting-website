/* ==========================================================================
   TESTS FOR THE RIBA CHECK MATHS — assets/calc/riba-check.js and
   assets/calc/riba-settings.js
   Run every test with:   node --test tests/
   (from the purevesting-website folder; Node 18 or newer, nothing to
   install). Each test prints "ok" or "not ok", then a count at the end.

   What is checked:
     1. The settings file: every rate is there, and is a real number.
     2. Reading the link: the page's own test link, "?" and "#", spaces and
        commas and ₹, blank answers, answers that cannot be read, names,
        "Yes, all / Some / No / Not sure" and how the credit card is paid.
     3. The test link, figure by figure. The expected numbers come from a
        second, separate calculation (in Python) written straight from the
        brief, not from this JavaScript: "Asha" pays ₹1,49,644 a year in
        riba, receives ₹26,645, and so on. "About" means within 1 rupee.
     4. One loan by hand: the owed amount worked back from an EMI, and the
        interest over the next 12 months.
     5. Odd answers: no loans, no salary, half-filled loans, a family loan
        only, the edges of the EMI-pressure lights.
     6. The saving: the same loans give the same answer as the Debt Planner
        (assets/calc/debt.js); loans paid with interest only; no free money;
        and 300 random sets of loans, which must never save less than 0.
     7. Writing numbers: ₹1,49,644, 24.5%, 8.5%.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');

const RibaCheck = require('../assets/calc/riba-check.js');
const RibaSettings = require('../assets/calc/riba-settings.js');
const Debt = require('../assets/calc/debt.js');


/* THE TEST LINK ============================================================ */

// The made-up person "Asha". This is the link MAS opens to try the page. It
// lives in tests/riba-test-link.js, with the two other test links; the same
// words are in README.md (riba-check-page.test.js makes sure they match).
const { ASHA_LINK, ALL_KEYS, TEST_DAY } = require('./riba-test-link.js');

const readLink = (link) => RibaCheck.readAnswers(link);
// The page counts the EMIs paid up to today, so the tests pretend it is 8 December 2026.
const reportFor = (link) => RibaCheck.analyse(readLink(link), RibaSettings, TEST_DAY);

// "Within a little" for the figures worked out in the second calculation.
function near(actual, expected, within) {
  const allowed = within === undefined ? 1 : within;
  assert.ok(
    Math.abs(actual - expected) <= allowed,
    actual + ' is not within ' + allowed + ' of ' + expected
  );
}

const loanOf = (report, id) => report.loans.find((loan) => loan.id === id);
const areaOf = (report, id) => report.areas.find((area) => area.id === id);


/* 1. THE SETTINGS ========================================================= */

test('settings: every rate is there and is a number above 0', () => {
  const needed = [
    'homeLoan', 'personalLoan', 'carLoan', 'educationLoan', 'businessLoan',
    'loanApp', 'creditCard', 'buyNowPayLater',
    'savingsAccount', 'fixedDeposit', 'recurringDeposit', 'ppf', 'sukanyaSamriddhi',
    'postOffice', 'sovereignGoldBond', 'debtFunds', 'moneyLent', 'epf'
  ];
  needed.forEach((name) => {
    assert.equal(typeof RibaSettings.rates[name], 'number', name + ' is missing');
    assert.ok(RibaSettings.rates[name] > 0 && RibaSettings.rates[name] < 100, name + ' looks wrong');
  });
});

test('settings: the rates in the brief', () => {
  const r = RibaSettings.rates;
  assert.deepEqual(
    [r.homeLoan, r.personalLoan, r.carLoan, r.educationLoan, r.businessLoan],
    [8.5, 14, 10, 10.5, 14]
  );
  assert.deepEqual([r.loanApp, r.creditCard, r.buyNowPayLater], [33, 42, 15]);
  assert.deepEqual(
    [r.savingsAccount, r.fixedDeposit, r.recurringDeposit, r.ppf, r.sukanyaSamriddhi,
     r.postOffice, r.sovereignGoldBond, r.debtFunds, r.moneyLent, r.epf],
    [2.75, 7, 6.7, 7.1, 8.2, 7.7, 2.5, 7, 12, 8.25]
  );
});

test('settings: a believable-rate band for each loan told in four numbers', () => {
  const kinds = ['homeLoan', 'personalLoan', 'carLoan', 'educationLoan', 'businessLoan', 'loanApp'];
  kinds.forEach((kind) => {
    const [lowest, highest] = RibaSettings.rateBands[kind];
    assert.ok(lowest > 0 && highest > lowest, kind);
    assert.ok(RibaSettings.rates[kind] >= lowest && RibaSettings.rates[kind] <= highest, kind + ': the typical rate is in its own band');
  });
});

test('settings: the limits, the timing, the coupon and the date', () => {
  assert.deepEqual(RibaSettings.pressure, { lightBelow: 20, heavyAbove: 40 });
  assert.equal(RibaSettings.freeMoneyShare, 50);
  assert.equal(RibaSettings.analysingSeconds, 7);
  assert.equal(RibaSettings.couponCode, 'RIBA49');
  assert.equal(RibaSettings.couponDays, 7);
  assert.equal(RibaSettings.paidRupees, 49);
  assert.match(RibaSettings.ratesAsOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(RibaSettings.ratesAsOf)));
  assert.equal(typeof RibaSettings.planLink, 'string');
  assert.ok(RibaSettings.planLink.length > 0);
  assert.ok(RibaSettings.longestPlanMonths >= 120);
});


/* 2. READING THE LINK ===================================================== */

test('link: the test link is read in full', () => {
  const answers = readLink(ASHA_LINK);
  assert.equal(answers.found, true);
  assert.equal(answers.name, 'Asha', 'the form gives the full name, "Asha Khan"; the page uses the first word');
  assert.equal(answers.num.sal, 60000);
  assert.equal(answers.num.exp, 25000);
  assert.equal(answers.num.home_amt, 1400000);
  assert.equal(answers.num.home_emi, 12000);
  assert.equal(answers.num.home_yrs, 20);
  assert.equal(answers.num.home_start, 2021);
  assert.equal(answers.num.pl_amt, 200000);
  assert.equal(answers.num.pl_yrs, 5);
  assert.equal(answers.num.pl_start, 2024);
  assert.equal(answers.num.car_emi, 0, 'a question not ticked comes through empty: it counts as 0');
  assert.equal(answers.num.gold_int, 1500);
  assert.equal(answers.num.sav_int, 0);
  assert.equal(answers.num.fam_amt, 50000);
  assert.equal(answers.num.epf, 450000);
  assert.equal(answers.mfShariah, 'some');
  assert.deepEqual(answers.cardPay, { kind: 'minimum' });
  assert.deepEqual(answers.unreadable, []);
});

test('link: "?" and "#" in front, or nothing, all work the same', () => {
  const plain = readLink('name=Asha&sal=60000');
  assert.deepEqual(readLink('?name=Asha&sal=60000'), plain);
  assert.deepEqual(readLink('#name=Asha&sal=60000'), plain);
  assert.deepEqual(readLink('#?name=Asha&sal=60000'), plain);
});

test('link: names of answers can be in any case; the first one counts', () => {
  const answers = readLink('SAL=50000&Sal=70000&NAME=Zoya');
  assert.equal(answers.num.sal, 50000);
  assert.equal(answers.name, 'Zoya');
});

test('link: spaces ("+" and %20), commas, the ₹ sign', () => {
  const answers = readLink(
    'name=Mohammed+Ali%20Khan&sal=%E2%82%B91%2C20%2C000&exp=%E2%82%B9+30,000&home_amt=%E2%82%B914,00,000&home_emi=10000&home_yrs=20'
  );
  assert.equal(answers.name, 'Mohammed');
  assert.equal(answers.num.sal, 120000);
  assert.equal(answers.num.exp, 30000);
  assert.equal(answers.num.home_amt, 1400000);
  assert.deepEqual(answers.unreadable, []);
});

test('link: an empty link, or one with nothing we know, finds nothing', () => {
  [undefined, null, '', '?', '#', 'hello=world', '?x=1&y=2', 'name=Asha', 'sal=&exp=&fd='].forEach((link) => {
    const answers = readLink(link);
    assert.equal(answers.found, false, 'link: ' + link);
    assert.equal(RibaCheck.analyse(answers, RibaSettings).total, 0);
  });
});

test('link: a name alone is not enough, a number alone is', () => {
  assert.equal(readLink('name=Asha').found, false);
  assert.equal(readLink('fd=5000').found, true);
  assert.equal(readLink('mf_sh=Some').found, false);
});

test('link: answers that cannot be read count as 0 and are listed', () => {
  const answers = readLink('sal=fifty thousand&exp=-500&fd=1e5&rd=12abc&sgb=99999999999999999&ppf=5000');
  assert.equal(answers.found, true);
  assert.deepEqual(answers.unreadable.sort(), ['exp', 'fd', 'rd', 'sal', 'sgb']);
  assert.equal(answers.num.sal, 0);
  assert.equal(answers.num.exp, 0);
  assert.equal(answers.num.ppf, 5000);
});

test('link: "None", "Nil", "No" or "N/A" in a money box is 0 and is not a mistake', () => {
  const answers = readLink('sal=50000&home_emi=None&pl_emi=nil&fd=No&sav=N/A&epf=Not applicable&lic=no loan&cc_amt=None');
  assert.equal(answers.found, true);
  assert.deepEqual(answers.unreadable, []);
  assert.equal(answers.num.sal, 50000);
  assert.equal(answers.num.home_emi, 0);
  assert.equal(answers.num.fd, 0);
  assert.equal(answers.num.epf, 0);
});

test('link: the credit card question — "None" means no card, "Full bill every month" means full', () => {
  assert.deepEqual(readLink('cc_amt=0&cc_pay=None').cardPay, { kind: '' });
  assert.deepEqual(readLink('cc_pay=No credit card').cardPay, { kind: '' });
  assert.equal(readLink('cc_amt=40000&cc_pay=Full bill every month').cardPay.kind, 'full');
  assert.equal(readLink('cc_amt=40000&cc_pay=It changes every month').cardPay.kind, 'changes');
});

test('link: a person who has nothing gets five clean areas and no riba', () => {
  const report = reportFor('name=Sana&sal=50000&exp=20000&home_emi=None&cc_pay=None&sav=None&fd=None&mf=None&epf=None&lic=None');
  assert.equal(report.ribaPay, 0);
  assert.equal(report.ribaReceive, 0);
  assert.equal(report.areasWithRiba, 0);
});

test('link: pay-later months are whole numbers, never more than 600', () => {
  const answers = readLink('bnpl_m=179.6');
  assert.equal(answers.num.bnpl_m, 180);
  assert.equal(readLink('bnpl_m=5000').num.bnpl_m, 600);
  assert.deepEqual(readLink('bnpl_m=abc').unreadable, ['bnpl_m']);
});

test('link: years may have a decimal, a start year is a number, and rubbish is listed', () => {
  const answers = readLink('home_yrs=0.5&home_start=2023&pl_start=9999&car_yrs=5000&biz_yrs=twenty');
  assert.equal(answers.num.home_yrs, 0.5);
  assert.equal(answers.num.home_start, 2023);
  assert.equal(answers.num.pl_start, 0);
  assert.equal(answers.num.car_yrs, 0);
  assert.deepEqual(answers.unreadable.sort(), ['biz_yrs', 'car_yrs', 'pl_start']);
});

test('link: the old names (home_m, home_r, pl_m, pl_r, car_m, car_r, biz_m, biz_r, edu_r) are no longer read', () => {
  const answers = readLink('home_m=180&home_r=9&pl_m=24&pl_r=15&car_m=30&car_r=11&biz_m=36&biz_r=14&edu_r=10');
  assert.equal(answers.found, false);
  assert.deepEqual(answers.unreadable, []);
});

test('link: a broken % code does not stop the page', () => {
  const answers = readLink('name=100%&sal=60000&fd=%E0%A4%A');
  assert.equal(answers.num.sal, 60000);
  assert.equal(answers.name, '100%');
  assert.deepEqual(answers.unreadable, ['fd']);
});

test('link: the name is the first word, cleaned and cut at 30 characters', () => {
  assert.equal(readLink('sal=1&name=%20%20Asha%20%20Khan%20').name, 'Asha');
  assert.equal(readLink('sal=1&name=Mohammed%20Asif%20Khan').name, 'Mohammed');
  assert.equal(readLink('sal=1&name=Zoya').name, 'Zoya');
  assert.equal(readLink('sal=1&name=A%00B%0AC').name, 'A', 'control characters are spaces');
  assert.ok(!/[<>]/.test(readLink('sal=1&name=<b>Asha</b>').name), 'never a tag');
  const long = readLink('sal=1&name=' + 'x'.repeat(40) + '%20Khan').name;
  assert.equal(long.length, 30);
});

test('link: "Are your funds halal-screened?" in its four choices (and other wordings)', () => {
  const ask = (text) => readLink('mf=1&mf_sh=' + encodeURIComponent(text)).mfShariah;
  assert.equal(ask('Yes All Halal'), 'all');
  assert.equal(ask('Some'), 'some');
  assert.equal(ask('No'), 'no');
  assert.equal(ask('Not Sure'), 'unsure');
  assert.equal(ask('yes'), 'all');
  assert.equal(ask('Yes, some'), 'some');
  assert.equal(ask("I don't know"), 'unsure');
  assert.equal(ask('banana'), 'unsure');
  assert.equal(readLink('mf=1').mfShariah, '', 'not ticked comes through empty');
});

test('link: how the credit card is paid — the four choices', () => {
  const ask = (text) => readLink('cc_amt=1&cc_pay=' + encodeURIComponent(text)).cardPay;
  assert.deepEqual(ask('Full bill every month'), { kind: 'full' });
  assert.deepEqual(ask('Only the minimum due'), { kind: 'minimum' });
  assert.deepEqual(ask('Part of the bill'), { kind: 'part' });
  assert.deepEqual(ask('It changes every month'), { kind: 'changes' });
  assert.deepEqual(ask('More than the minimum'), { kind: 'part' });
  assert.deepEqual(readLink('cc_amt=1').cardPay, { kind: '' });
});


/* 3. THE TEST LINK, FIGURE BY FIGURE ======================================= */

test('Asha: each loan — the rate worked out, what is owed, the interest in the next year', () => {
  const report = reportFor(ASHA_LINK);
  assert.deepEqual(report.loans.map((loan) => loan.id), ['home', 'personal', 'gold', 'card', 'payLater']);

  // The figures in this test come from a second, separate calculation in
  // Python that runs each loan month by month (no formula in common).
  const home = loanOf(report, 'home');
  near(home.rate, 8.33078, 0.001);
  near(home.balance, 1209875.66, 0.01);
  near(home.interestYear, 99103.49, 0.01);
  assert.equal(home.rateWorked, true, '₹14,00,000 repaid by 240 EMIs of ₹12,000 is about 8.33% a year');
  assert.equal(home.estimated, false, 'rate and start year both came from the answers');
  assert.deepEqual(home.adjusted, []);

  const personal = loanOf(report, 'personal');
  near(personal.rate, 17.27374, 0.001);
  near(personal.balance, 121115.73, 0.01);
  near(personal.interestYear, 17673.92, 0.01);
  assert.equal(personal.rateWorked, true);

  const gold = loanOf(report, 'gold');
  assert.equal(gold.balance, 100000);
  assert.equal(gold.interestYear, 18000);
  assert.equal(gold.rate, 18);

  const card = loanOf(report, 'card');
  assert.equal(card.balance, 40000);
  assert.equal(card.interestYear, 16800);
  assert.equal(card.monthly, 0, 'a card payment is not added to the EMIs');

  const payLater = loanOf(report, 'payLater');
  assert.equal(payLater.balance, 4000);
  assert.equal(payLater.interestYear, 600);
});

test('Asha: the riba she pays, receives, and the total', () => {
  const report = reportFor(ASHA_LINK);
  assert.equal(report.ribaPay, 152177);
  assert.equal(report.ribaReceive, 26645);
  assert.equal(report.total, 178822);
  near(report.percentOfSalary, 24.8364, 0.001);
  assert.equal(RibaCheck.formatPercent(report.percentOfSalary), '24.8%');
  assert.equal(report.received.map((item) => item.id).join(','), 'savings,fixedDeposit,ppf');
  assert.equal(report.received[0].interestYear, 4125);
});

test('Asha: EMI pressure is 33% and amber', () => {
  const report = reportFor(ASHA_LINK);
  assert.equal(report.pressure.monthlyPayments, 19500);
  assert.equal(report.pressure.percent, 32.5);
  assert.equal(report.pressure.shown, 33);
  assert.equal(report.pressure.light, 'amber');
});

test('Asha: the five areas and their lights', () => {
  const report = reportFor(ASHA_LINK);
  assert.deepEqual(
    report.areas.map((area) => area.id + ':' + area.light),
    ['loans:red', 'savings:red', 'investments:red', 'insurance:amber', 'salary:amber']
  );
  assert.equal(report.areasWithRiba, 3);
  assert.equal(report.areasToAsk, 2);
  assert.equal(areaOf(report, 'investments').fundsNeedCheck, true);
  assert.equal(areaOf(report, 'loans').familyLoan, 50000);
  assert.equal(areaOf(report, 'insurance').premiumsPerYear, 54000);
  assert.equal(report.familyLoan, 50000);
});

test('Asha: where scholars differ — EPF, premiums and the chit fund, kept out of the total', () => {
  const report = reportFor(ASHA_LINK);
  assert.deepEqual(
    report.differ.map((item) => item.id),
    ['epf', 'lic', 'term', 'health', 'chit']
  );
  assert.equal(report.differ[0].interestYear, 37125);
  assert.equal(areaOf(report, 'salary').epfInterestYear, 37125);
  assert.equal(report.total, 178822, 'the total has no EPF in it');
});

test('Asha: the saving — free money 15,500, extra 7,750, interest saved about ₹10,20,425', () => {
  const report = reportFor(ASHA_LINK);
  assert.equal(report.save.state, 'saving');
  assert.equal(report.save.freeMoney, 15500);
  assert.equal(report.save.extra, 7750);
  near(report.save.interestSaved, 1020424.833, 1);
  assert.equal(report.save.horizonMonths, 174);
  assert.equal(report.save.planEndsIn, 66);
  assert.deepEqual(report.save.costliest, { id: 'card', rate: 42 });
});

test('Asha: the steps are: stop the card, the costliest loan first, give away the interest', () => {
  const report = reportFor(ASHA_LINK);
  assert.deepEqual(
    report.steps,
    [{ id: 'stopCard' }, { id: 'closeCostliest', loanId: 'card' }, { id: 'purify' }]
  );
  assert.deepEqual(report.notes, []);
  assert.deepEqual(report.unreadable, []);
  assert.equal(report.name, 'Asha');
});


/* 4. ONE LOAN BY HAND ====================================================== */

test('loan: what is owed, worked back from the EMI', () => {
  // ₹1,00,000 at 12% for 12 months has an EMI of ₹8,884.88 (the school formula).
  near(RibaCheck.balanceFromEmi(8884.88, 12, 12), 100000, 1);
  // With no interest the EMIs simply add up.
  assert.equal(RibaCheck.balanceFromEmi(1000, 4, 0), 4000);
  // Nothing without an EMI or without months.
  assert.equal(RibaCheck.balanceFromEmi(0, 12, 12), 0);
  assert.equal(RibaCheck.balanceFromEmi(1000, 0, 12), 0);
});

test('loan: the interest over the next 12 months', () => {
  // 12 payments of 8,884.88 pay back 1,00,000 and the rest is interest.
  near(RibaCheck.interestOver(100000, 8884.88, 12, 12), 12 * 8884.88 - 100000, 0.5);
  // A loan that ends in 4 months only adds interest for 4 months.
  const owed = RibaCheck.balanceFromEmi(10000, 4, 12);
  near(owed, 39019.66, 0.01);
  near(RibaCheck.interestOver(owed, 10000, 12, 12), 4 * 10000 - owed, 0.01);
  assert.equal(RibaCheck.interestOver(0, 1000, 12, 12), 0);
  assert.equal(RibaCheck.interestOver(100000, 5000, 0, 12), 60000 - 60000, 'no interest, no riba');
});

test('loan: working back from the EMI and then running the months ends at 0', () => {
  [[12000, 180, 8.5], [5000, 24, 15], [3500, 30, 11], [20000, 60, 14]].forEach(([emi, months, rate]) => {
    const owed = RibaCheck.balanceFromEmi(emi, months, rate);
    near(RibaCheck.interestOver(owed, emi, rate, months), emi * months - owed, 0.001);
  });
});

test('loan: the rate is worked out from the amount, the EMI and the years', () => {
  const home = loanOf(reportFor('sal=1&home_amt=1400000&home_emi=12000&home_yrs=20&home_start=2021'), 'home');
  near(home.rate, 8.33078, 0.001);
  assert.equal(home.rateWorked, true);
  assert.equal(home.rateGiven, false);
  assert.equal(home.estimated, false);
  assert.equal(home.monthly, 12000);
});

test('loan: years typed as months (60 instead of 5) and a two-digit start year still work', () => {
  const normal = loanOf(reportFor('sal=1&pl_amt=200000&pl_emi=5000&pl_yrs=5&pl_start=2024'), 'personal');
  const months = loanOf(reportFor('sal=1&pl_amt=200000&pl_emi=5000&pl_yrs=60&pl_start=2024'), 'personal');
  const short = loanOf(reportFor('sal=1&pl_amt=200000&pl_emi=5000&pl_yrs=5&pl_start=24'), 'personal');
  assert.equal(months.balance, normal.balance);
  assert.equal(short.balance, normal.balance);
});

test('loan: the usual rate for each kind of loan when the numbers give no rate', () => {
  // An EMI and the years, but no amount: nothing to work a rate out from.
  const report = reportFor(
    'sal=100000&home_emi=10000&home_yrs=8&pl_emi=10000&pl_yrs=8&car_emi=10000&car_yrs=8' +
    '&edu_amt=100000&edu_emi=5000&biz_emi=10000&biz_yrs=8&app_amt=10000&app_emi=2000'
  );
  assert.deepEqual(
    report.loans.map((loan) => loan.id + ':' + loan.rate + ':' + loan.rateWorked),
    ['home:8.5:false', 'personal:14:false', 'car:10:false', 'education:10.5:false', 'business:14:false', 'loanApp:33:false']
  );
  report.loans.forEach((loan) => assert.equal(loan.estimated, true));
});

test('loan: numbers that do not fit — the EMI is too small for the amount', () => {
  // ₹10,00,000 cannot be repaid by 240 EMIs of ₹3,000: the typical 8.5% is used.
  const home = loanOf(reportFor('sal=1&home_amt=1000000&home_emi=3000&home_yrs=20&home_start=2020'), 'home');
  assert.equal(home.rate, 8.5);
  assert.equal(home.rateWorked, false);
  assert.deepEqual(home.adjusted, ['rate']);
  near(home.balance, 288543.84, 0.01);
  near(home.interestYear, 24068.50, 0.01);
});

test('loan: numbers that do not fit — a start year in the future', () => {
  // Taken as half way through: 120 of 240 EMIs paid. (The rate still comes from the numbers.)
  const home = loanOf(reportFor('sal=1&home_amt=1400000&home_emi=12000&home_yrs=20&home_start=2031'), 'home');
  assert.deepEqual(home.adjusted, ['dates']);
  assert.equal(home.estimated, true);
  near(home.balance, 974955.95, 0.01);
  near(home.interestYear, 78768.02, 0.01);
});

test('loan: numbers that do not fit — a loan the start year says ended long ago', () => {
  // 10 years from 2005 ended in 2015. Taken as half way through, at the typical rate.
  const home = loanOf(reportFor('sal=1&home_amt=1400000&home_emi=12000&home_yrs=10&home_start=2005'), 'home');
  assert.deepEqual(home.adjusted, ['rate', 'dates']);
  near(home.balance, 584894.19, 0.01);
  near(home.interestYear, 45954.73, 0.01);
});

test('loan: a loan the start year says ended less than half a year ago still has its last EMI', () => {
  // 3 months from 2026: the form gives only the year, so the date can be 6 months out.
  const app = loanOf(reportFor('sal=1&app_amt=5000&app_emi=1800&app_yrs=0.25&app_start=2026'), 'loanApp');
  assert.deepEqual(app.adjusted, []);
  near(app.balance, 1731.62, 0.01);
  near(app.interestYear, 68.38, 0.01);
  near(app.rate, 47.388, 0.01);
});

test('loan: numbers that do not fit — the amount typed in lakhs', () => {
  const lakhs = loanOf(reportFor('sal=1&home_amt=14&home_emi=12000&home_yrs=20&home_start=2021'), 'home');
  const full = loanOf(reportFor('sal=1&home_amt=1400000&home_emi=12000&home_yrs=20&home_start=2021'), 'home');
  assert.deepEqual(lakhs.adjusted, ['lakhs']);
  assert.equal(lakhs.balance, full.balance);
  assert.equal(lakhs.interestYear, full.interestYear);
});

test('loan: numbers that do not fit — an amount smaller than one EMI is ignored', () => {
  // ₹5,000 with an EMI of ₹12,000 cannot be right (and 5,000 is not lakhs): the EMI and years decide.
  const home = loanOf(reportFor('sal=1&pl_amt=5000&pl_emi=12000&pl_yrs=5&pl_start=2024'), 'personal');
  assert.deepEqual(home.adjusted, ['amount']);
  assert.equal(home.rate, 14);
  assert.ok(home.balance > 5000, 'no longer held down by the wrong amount');
});

test('loan: missing numbers — only an EMI cannot be worked out and is listed', () => {
  const report = reportFor('sal=60000&car_emi=8000');
  const car = loanOf(report, 'car');
  assert.equal(car.missing, 'details');
  assert.equal(car.interestYear, 0);
  assert.equal(car.monthly, 8000, 'the EMI still counts for the pressure');
  assert.deepEqual(report.notes, [{ id: 'car', missing: 'details' }]);
});

test('loan: missing numbers — an EMI and the years, but no amount', () => {
  const car = loanOf(reportFor('sal=1&car_emi=8000&car_yrs=5&car_start=2024'), 'car');
  assert.equal(car.rate, 10);
  assert.equal(car.estimated, true);
  near(car.balance, 211576.35, 0.01);
  near(car.interestYear, 17630.26, 0.01);
});

test('loan: missing numbers — an amount only, or an amount and the years but no EMI', () => {
  const amountOnly = loanOf(reportFor('sal=1&biz_amt=500000'), 'business');
  assert.equal(amountOnly.balance, 500000);
  assert.equal(amountOnly.interestYear, 70000, 'the whole amount at the typical 14%');
  assert.equal(amountOnly.monthly, 0);
  const noEmi = loanOf(reportFor('sal=1&biz_amt=500000&biz_yrs=5&biz_start=2024'), 'business');
  assert.deepEqual(noEmi.adjusted, ['emi']);
  near(noEmi.monthly, 11634, 1); // a typical EMI worked out: ₹5,00,000 over 60 months at 14%
  near(noEmi.balance, 293063.11, 0.01);
  near(noEmi.interestYear, 34450.67, 0.01);
});

test('loan: only the years or only a start year is not a loan', () => {
  const report = reportFor('sal=1&pl_yrs=5&pl_start=2024&fd=1000');
  assert.equal(report.loans.length, 0);
});

test('loan: education — an EMI, or no EMI yet', () => {
  const withEmi = loanOf(reportFor('sal=1&edu_amt=800000&edu_emi=12000&edu_yrs=7&edu_start=2022'), 'education');
  near(withEmi.rate, 6.81, 0.01);
  assert.equal(withEmi.rateWorked, true);
  near(withEmi.balance, 330163.73, 0.01);
  near(withEmi.interestYear, 18618.84, 0.01);
  const noEmiYet = loanOf(reportFor('sal=1&edu_amt=800000&edu_emi=0&edu_yrs=7&edu_start=2025'), 'education');
  assert.equal(noEmiYet.balance, 800000);
  assert.equal(noEmiYet.interestYear, 84000, 'no EMI yet: the typical 10.5% on the amount');
  assert.equal(noEmiYet.monthly, 0);
  assert.deepEqual(noEmiYet.adjusted, []);
});

test('loan: gold loan and private lender — the interest paid each month × 12', () => {
  const report = reportFor('sal=1&gold_amt=100000&gold_int=1500&pvt_amt=50000&pvt_int=2500');
  assert.equal(loanOf(report, 'gold').interestYear, 18000);
  assert.equal(loanOf(report, 'private').interestYear, 30000);
  assert.equal(loanOf(report, 'private').rate, 60);
  assert.equal(report.ribaPay, 48000);
  assert.equal(report.pressure.monthlyPayments, 4000);
});

test('loan: unpaid card 42% and pay later 15% on what is left; a loan app starts from 33%', () => {
  const report = reportFor('sal=1&app_amt=10000&app_emi=2000&cc_amt=50000&cc_pay=Part%20of%20the%20bill&bnpl_emi=2500&bnpl_m=6');
  assert.equal(loanOf(report, 'loanApp').rate, 33);
  assert.equal(loanOf(report, 'card').interestYear, 21000);
  assert.equal(loanOf(report, 'payLater').balance, 15000);
  assert.equal(loanOf(report, 'payLater').interestYear, 2250);
  assert.equal(report.ribaPay, Math.round(loanOf(report, 'loanApp').interestYear + 21000 + 2250));
  assert.equal(report.pressure.monthlyPayments, 4500, 'the card payment is not counted');
});

test('loan: every card answer but "Full bill every month" carries interest on cc_amt', () => {
  ['Only the minimum due', 'Part of the bill', 'It changes every month'].forEach((how) => {
    const report = reportFor('sal=50000&cc_amt=30000&cc_pay=' + encodeURIComponent(how));
    assert.equal(loanOf(report, 'card').interestYear, 12600, how);
    assert.equal(loanOf(report, 'card').monthly, 0, how);
    assert.equal(report.cardPaidInFull, false, how);
  });
  assert.equal(loanOf(reportFor('sal=50000&cc_amt=30000'), 'card').interestYear, 12600, 'not answered: use cc_amt');
});

test('loan: a card paid in full every month is clean — no interest, even if an amount comes with it', () => {
  const report = reportFor('sal=50000&cc_pay=Full%20bill%20every%20month&cc_amt=&fd=1000');
  assert.equal(loanOf(report, 'card'), undefined);
  assert.equal(report.cardPaidInFull, true);
  assert.equal(areaOf(report, 'loans').light, 'green');
  assert.equal(areaOf(report, 'loans').cardPaidInFull, true);
  const withAmount = reportFor('sal=50000&cc_pay=Full%20bill%20every%20month&cc_amt=20000');
  assert.equal(loanOf(withAmount, 'card'), undefined, 'paid in full means no interest');
  assert.equal(withAmount.ribaPay, 0);
});

test('loan: a family loan has no riba and is not counted', () => {
  const report = reportFor('sal=50000&fam_amt=200000');
  assert.equal(report.loans.length, 0);
  assert.equal(report.ribaPay, 0);
  assert.equal(report.familyLoan, 200000);
  assert.equal(areaOf(report, 'loans').light, 'green');
});


/* 5. ODD ANSWERS ========================================================== */

test('odd: half-filled loans are listed in notes, not guessed', () => {
  const report = reportFor(
    'sal=60000&home_emi=12000&pl_yrs=5&pl_start=2024&gold_amt=100000&app_emi=2000&bnpl_emi=1000&edu_emi=4000'
  );
  assert.deepEqual(
    report.notes.slice().sort((a, b) => a.id.localeCompare(b.id)),
    [
      { id: 'education', missing: 'details' },
      { id: 'gold', missing: 'interest' },
      { id: 'home', missing: 'details' },
      { id: 'loanApp', missing: 'details' },
      { id: 'payLater', missing: 'months' }
    ]
  );
  assert.equal(report.ribaPay, 0, 'nothing could be worked out, so nothing is added');
  assert.equal(report.pressure.monthlyPayments, 12000 + 4000 + 2000 + 1000, 'but the EMIs given are counted');
  assert.equal(areaOf(report, 'loans').light, 'red', 'there are loans, so the area is not green');
});

test('odd: no salary — no percent, no pressure light, no saving', () => {
  const report = reportFor('home_emi=12000&home_yrs=15&fd=100000');
  assert.equal(report.hasSalary, false);
  assert.equal(report.percentOfSalary, null);
  assert.equal(report.pressure.shown, null);
  assert.equal(report.pressure.light, null);
  assert.notEqual(report.save.state, 'saving');
  assert.equal(report.save.reason, 'noFreeMoney');
  assert.equal(report.save.state, 'purify');
  assert.equal(report.ribaReceive, 7000);
});

test('odd: everything empty gives zeros and no riba, and does not stop', () => {
  const report = reportFor('sal=40000&exp=15000');
  assert.equal(report.total, 0);
  assert.equal(report.areasWithRiba, 0);
  assert.equal(report.areasToAsk, 0);
  assert.deepEqual(report.areas.map((area) => area.light), ['green', 'green', 'green', 'green', 'green']);
  assert.equal(report.pressure.shown, 0);
  assert.equal(report.pressure.light, 'green');
  assert.equal(report.save.state, 'none');
  assert.equal(report.save.reason, 'noLoans');
  assert.equal(report.percentOfSalary, 0);
});

test('odd: no loans — the big number is the riba received that needs purification', () => {
  const report = reportFor('sal=60000&exp=20000&sav=100000&fd=300000');
  assert.equal(report.save.state, 'purify');
  assert.equal(report.save.reason, 'noLoans');
  assert.equal(report.save.purifyAmount, 2750 + 21000);
  assert.equal(report.ribaPay, 0);
  assert.equal(areaOf(report, 'loans').light, 'green');
  assert.equal(areaOf(report, 'savings').light, 'red');
  assert.deepEqual(report.steps.map((step) => step.id), ['purify', 'realRates', 'staysClean']);
});

test('odd: loans but no free money — the saving is not shown, and we say why', () => {
  const report = reportFor('sal=40000&exp=30000&pl_emi=12000&pl_yrs=3&fd=100000');
  assert.equal(report.save.freeMoney, -2000);
  assert.equal(report.save.state, 'purify');
  assert.equal(report.save.reason, 'noFreeMoney');
  assert.deepEqual(report.steps[0], { id: 'listLoans' });
});

test('odd: loans, no free money and nothing received gives state "none"', () => {
  const report = reportFor('sal=40000&exp=30000&pl_emi=12000&pl_yrs=3');
  assert.equal(report.save.state, 'none');
  assert.equal(report.save.reason, 'noFreeMoney');
});

test('odd: loans whose details are missing cannot be compared, and we say why', () => {
  const report = reportFor('sal=90000&exp=20000&home_emi=12000');
  assert.equal(report.save.reason, 'noDetails');
  assert.equal(report.save.state, 'none');
});

test('pressure: the lights follow the whole number that is shown', () => {
  const lightFor = (emi, salary) => {
    const pressure = reportFor('sal=' + salary + '&pl_emi=' + emi + '&pl_yrs=2').pressure;
    return pressure.shown + ':' + pressure.light;
  };
  assert.equal(lightFor(1940, 10000), '19:green');
  assert.equal(lightFor(1950, 10000), '20:amber', '19.5% shows as 20% and is amber');
  assert.equal(lightFor(2000, 10000), '20:amber');
  assert.equal(lightFor(4000, 10000), '40:amber');
  assert.equal(lightFor(4040, 10000), '40:amber', '40.4% shows as 40% and is amber');
  assert.equal(lightFor(4050, 10000), '41:red');
  assert.equal(lightFor(9000, 10000), '90:red');
  assert.equal(lightFor(0, 10000), '0:green');
});

test('pressure: it uses the limits in the settings file', () => {
  const strict = Object.assign({}, RibaSettings, { pressure: { lightBelow: 10, heavyAbove: 25 } });
  const answers = readLink('sal=10000&pl_emi=3000&pl_yrs=2');
  assert.equal(RibaCheck.analyse(answers, strict, TEST_DAY).pressure.light, 'red');
  assert.equal(RibaCheck.analyse(answers, RibaSettings, TEST_DAY).pressure.light, 'amber');
});

test('received: the savings account uses the interest typed, or else the usual rate', () => {
  const typed = reportFor('sal=1&sav=100000&sav_int=3300');
  assert.equal(typed.ribaReceive, 3300);
  assert.equal(typed.received[0].estimated, false);
  const usual = reportFor('sal=1&sav=100000');
  assert.equal(usual.ribaReceive, 2750);
  assert.equal(usual.received[0].estimated, true);
  const onlyInterest = reportFor('sal=1&sav_int=500');
  assert.equal(onlyInterest.ribaReceive, 500);
});

test('received: every kind at its rate', () => {
  const report = reportFor(
    'sal=1&sav=100000&fd=100000&rd=100000&ppf=100000&ssy=100000&po=100000&sgb=100000&debt=100000&lent=100000'
  );
  assert.deepEqual(
    report.received.map((item) => item.id + ':' + Math.round(item.interestYear)),
    [
      'savings:2750', 'fixedDeposit:7000', 'recurringDeposit:6700', 'ppf:7100',
      'sukanya:8200', 'postOffice:7700', 'goldBond:2500', 'debtFunds:7000', 'moneyLent:12000'
    ]
  );
  assert.equal(report.ribaReceive, 60950);
  assert.equal(areaOf(report, 'savings').interestYear, 2750 + 7000 + 6700 + 7100 + 8200 + 7700);
  assert.equal(areaOf(report, 'investments').interestYear, 2500 + 7000 + 12000);
});

test('areas: investments are red unless every fund and share is halal-screened', () => {
  const light = (extra) => areaOf(reportFor('sal=1&' + extra), 'investments').light;
  assert.equal(light('mf=80000&mf_sh=Yes%20All%20Halal'), 'green');
  assert.equal(light('mf=80000&mf_sh=Some'), 'red');
  assert.equal(light('mf=80000&mf_sh=No'), 'red');
  assert.equal(light('mf=80000&mf_sh=Not%20sure'), 'red');
  assert.equal(light('mf=80000'), 'red', 'not answered is not "Yes All Halal"');
  assert.equal(light('mf_sh=Some'), 'green', 'no funds, nothing to check');
  assert.equal(light('debt=10000'), 'red', 'bonds and debt funds earn interest');
  assert.equal(light('lent=10000'), 'red');
  assert.equal(light('sgb=10000'), 'red');
});

test('areas: the amber ones — chit fund, policies, EPF and NPS', () => {
  const lights = (extra) => reportFor('sal=1&' + extra).areas.map((area) => area.light).join(',');
  assert.equal(lights('chit=1000'), 'green,amber,green,green,green');
  assert.equal(lights('chit=1000&fd=1000'), 'green,red,green,green,green');
  assert.equal(lights('ulip=50000'), 'green,green,green,amber,green');
  assert.equal(lights('unk=5000'), 'green,green,green,amber,green');
  assert.equal(lights('child=5000'), 'green,green,green,amber,green');
  assert.equal(lights('nps=100000'), 'green,green,green,green,amber');
  assert.equal(lights('epf=100000'), 'green,green,green,green,amber');
});

test('areas: the number of areas with riba and the number to ask about', () => {
  const report = reportFor('sal=1&pl_emi=3000&pl_yrs=2&epf=1000&lic=2000');
  assert.equal(report.areasWithRiba, 1);
  assert.equal(report.areasToAsk, 2);
});

test('differ: NPS is listed with its balance and premiums are added up', () => {
  const report = reportFor('sal=1&nps=200000&lic=10000&ulip=20000&term=5000&health=7000&child=3000&unk=1000');
  assert.deepEqual(
    report.differ.map((item) => item.id + ':' + item.kind + ':' + item.amount),
    [
      'nps:balance:200000', 'lic:premium:10000', 'ulip:premium:20000', 'term:premium:5000',
      'health:premium:7000', 'child:premium:3000', 'unknownPolicy:premium:1000'
    ]
  );
  assert.equal(report.premiumsPerYear, 46000);
  assert.equal(areaOf(report, 'salary').epfInterestYear, 0);
});

test('steps: always the three most useful, never more', () => {
  const ids = (link) => reportFor(link).steps.map((step) => step.id).join(',');
  // card, saving, purify: the brief's three
  assert.equal(ids(ASHA_LINK), 'stopCard,closeCostliest,purify');
  // fund check and scholars come after purify
  assert.equal(
    ids('sal=60000&exp=20000&fd=100000&mf=50000&mf_sh=No&lic=10000'),
    'purify,checkFunds,askScholar'
  );
  // nothing at all: two small steps
  assert.equal(ids('sal=60000&exp=20000'), 'staysClean,askMe');
  // loans with no free money
  assert.equal(ids('sal=30000&exp=20000&pl_emi=12000&pl_yrs=2'), 'listLoans,realRates,staysClean');
});


/* 6. THE SAVING =========================================================== */

// The loans a report works with, in the shape the Debt Planner reads.
function debtLoansOf(report) {
  return report.loans.map((loan, index) => ({
    index: index, kind: loan.id, owed: loan.balance, rate: loan.rate, pay: loan.monthly
  }));
}

test('saving: for plain EMI loans it is the same as the Debt Planner\'s', () => {
  // free money = 90,000 − 30,000 − (12,000 + 5,000 + 3,500) = 39,500, so extra = 19,750
  const report = reportFor(
    'sal=90000&exp=30000&home_amt=1400000&home_emi=12000&home_yrs=20&home_start=2021' +
    '&pl_amt=200000&pl_emi=5000&pl_yrs=5&pl_start=2024&car_amt=150000&car_emi=3500&car_yrs=5&car_start=2023'
  );
  assert.equal(report.save.state, 'saving');
  assert.equal(report.save.extra, 19750);
  const plan = Debt.plan(debtLoansOf(report), report.save.extra);
  assert.equal(plan.never, false);
  near(report.save.interestSaved, plan.interestSaved, 0.01);
  assert.equal(report.save.planEndsIn, plan.months);
  assert.equal(report.save.costliest.id, 'personal');
  near(report.save.costliest.rate, 17.274, 0.001);
});

test('saving: the same, with a small extra that does not finish the home loan early', () => {
  const report = reportFor(
    'sal=40000&exp=15000&home_amt=1500000&home_emi=12000&home_yrs=20&home_start=2023' +
    '&car_amt=130000&car_emi=4000&car_yrs=3&car_start=2025'
  );
  assert.equal(report.save.freeMoney, 9000);
  assert.equal(report.save.extra, 4500);
  const plan = Debt.plan(debtLoansOf(report), 4500);
  near(report.save.interestSaved, plan.interestSaved, 0.01);
  assert.equal(report.save.planEndsIn, plan.months);
  assert.equal(report.save.horizonMonths, plan.ownOnly.months);
});

test('saving: a gold loan paid with interest only is closed by the extra', () => {
  // Gold: ₹1,00,000 at 18%, interest ₹1,500 a month and nothing else. Free money
  // 18,500 → extra 9,250. Alone it never closes. With the plan it closes in
  // 11 months. The figure below is from the separate Python calculation.
  const report = reportFor('sal=40000&exp=20000&gold_amt=100000&gold_int=1500');
  assert.equal(report.save.state, 'saving');
  assert.equal(report.save.freeMoney, 18500);
  assert.equal(report.save.extra, 9250);
  assert.equal(report.save.planEndsIn, 11);
  assert.equal(report.save.horizonMonths, 11, 'no other loan closes alone, so the plan decides');
  near(report.save.interestSaved, 7985.178, 1);
  assert.deepEqual(report.save.costliest, { id: 'gold', rate: 18 });
});

test('saving: loans are paid costliest first, and the same rate takes the smaller amount first', () => {
  // No amounts, so both loans take the typical rate: personal 14% and business 14%.
  const same = reportFor('sal=100000&exp=10000&pl_emi=6000&pl_yrs=5&biz_emi=9000&biz_yrs=3');
  assert.equal(same.loans[0].rate, same.loans[1].rate);
  const smaller = same.loans[0].balance < same.loans[1].balance ? same.loans[0].id : same.loans[1].id;
  assert.equal(same.save.costliest.id, smaller);
  // A loan app starts from 33%, so it is dearer than the personal loan's 14%.
  const dearer = reportFor('sal=100000&exp=10000&pl_emi=6000&pl_yrs=5&app_amt=10000&app_emi=2000');
  assert.equal(dearer.save.costliest.id, 'loanApp');
});

test('saving: the share of free money comes from the settings file', () => {
  const link = 'sal=50000&exp=20000&pl_emi=5000&pl_yrs=5';
  const half = RibaCheck.analyse(readLink(link), RibaSettings, TEST_DAY);
  const quarter = RibaCheck.analyse(readLink(link), Object.assign({}, RibaSettings, { freeMoneyShare: 25 }), TEST_DAY);
  assert.equal(half.save.extra, 12500);
  assert.equal(quarter.save.extra, 6250);
  assert.ok(half.save.interestSaved > quarter.save.interestSaved);
});

test('saving: a plan that cannot end within the longest months is compared up to that month', () => {
  // ₹50 lakh with interest ₹20,000 a month (4.8% a year) and an extra of only ₹50 a
  // month never closes in 30 years. The figure is from the separate Python calculation.
  const report = reportFor('sal=20100&exp=0&gold_amt=5000000&gold_int=20000');
  assert.equal(report.save.state, 'saving');
  assert.equal(report.save.planEndsIn, null);
  assert.equal(report.save.horizonMonths, RibaSettings.longestPlanMonths);
  near(report.save.interestSaved, 22107.374, 1);
});

// A small fixed list of "random" numbers, so the same test runs every time.
function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

test('saving: 300 random sets of EMI loans — never below 0, and always like the Debt Planner', () => {
  const random = makeRandom(8122026);
  const pick = (low, high) => Math.round(low + random() * (high - low));
  for (let round = 0; round < 300; round++) {
    const parts = ['sal=' + pick(40000, 200000), 'exp=' + pick(5000, 25000)];
    ['home', 'pl', 'car', 'biz'].forEach((kind) => {
      if (random() < 0.6) {
        parts.push(kind + '_emi=' + pick(2000, 15000), kind + '_yrs=' + pick(1, 20), kind + '_start=' + pick(2010, 2026));
        if (random() < 0.7) parts.push(kind + '_amt=' + pick(100000, 3000000));
      }
    });
    const report = reportFor(parts.join('&'));
    if (report.save.state !== 'saving') continue;
    assert.ok(report.save.interestSaved >= 0, 'round ' + round + ': ' + parts.join('&'));
    assert.notEqual(report.save.planEndsIn, null, 'round ' + round);
    const plan = Debt.plan(debtLoansOf(report), report.save.extra);
    near(report.save.interestSaved, plan.interestSaved, 0.01);
    assert.equal(report.save.planEndsIn, plan.months, 'round ' + round);
  }
});

test('never stops: 300 random answers, some of them rubbish', () => {
  const random = makeRandom(49);
  const names = ALL_KEYS;
  const values = [
    '', '0', '1', '999', '12000', '250000', '9999999', '8.5', '-4', 'abc', '1e9', '₹5,000', '%', '  ',
    '20', '0.5', '2023', '2031', '1850', '14', 'None', 'Full bill every month', 'Part of the bill'
  ];
  for (let round = 0; round < 300; round++) {
    const query = names
      .filter(() => random() < 0.5)
      .map((name) => name + '=' + encodeURIComponent(values[Math.floor(random() * values.length)]))
      .join('&');
    const report = reportFor(query);
    [report.ribaPay, report.ribaReceive, report.total, report.save.freeMoney].forEach((figure) => {
      assert.ok(Number.isFinite(figure), 'not a number for ' + query);
    });
    if (report.save.state === 'saving') {
      assert.ok(Number.isFinite(report.save.interestSaved) && report.save.interestSaved >= 0, query);
    }
    assert.ok(report.steps.length >= 1 && report.steps.length <= 3, query);
  }
});


/* 7. WRITING NUMBERS ====================================================== */

test('numbers: Indian commas and the ₹ sign', () => {
  assert.equal(RibaCheck.withIndianCommas(999), '999');
  assert.equal(RibaCheck.withIndianCommas(1000), '1,000');
  assert.equal(RibaCheck.withIndianCommas(123456), '1,23,456');
  assert.equal(RibaCheck.withIndianCommas(12345678), '1,23,45,678');
  assert.equal(RibaCheck.formatRupees(149643.63), '₹1,49,644');
  assert.equal(RibaCheck.formatRupees(0), '₹0');
  assert.equal(RibaCheck.formatRupees(0.4), '₹0');
  assert.equal(RibaCheck.formatRupees(1092651.357), '₹10,92,651');
  assert.equal(RibaCheck.formatRupees(-5000), '−₹5,000');
});

test('numbers: percent with one decimal at most, a rate with two', () => {
  assert.equal(RibaCheck.formatPercent(24.4846), '24.5%');
  assert.equal(RibaCheck.formatPercent(10), '10%');
  assert.equal(RibaCheck.formatPercent(0), '0%');
  assert.equal(RibaCheck.formatPercent(163.24), '163.2%');
  assert.equal(RibaCheck.formatRate(8.5), '8.5%');
  assert.equal(RibaCheck.formatRate(42), '42%');
  assert.equal(RibaCheck.formatRate(11.256), '11.26%');
});
