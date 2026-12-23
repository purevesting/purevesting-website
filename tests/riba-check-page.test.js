/* ==========================================================================
   TESTS FOR THE RIBA CHECK RESULT PAGE — its words, its page and its privacy
   Files looked at: assets/tools/riba-words.js, result/index.html,
   assets/tools/riba-check-page.js, assets/tools/riba-check-pdf.js, sw.js,
   README.md and assets/calc/riba-settings.js.
   Run every test with:   node --test tests/
   (from the purevesting-website folder; Node 18 or newer, nothing to
   install). Each test prints "ok" or "not ok", then a count at the end.
   The sums themselves are tested in riba-check.test.js; this file checks
   what the visitor READS and that nothing leaves the phone.

   What is checked:
     1. Every answer name in the link is read (all 57 of them).
     2. The words: the heading, the two cards, the five areas in their
        order, the locked plan and the coupon line, exactly as asked.
     3. The house rules, over every sentence the page can say: no advice
        words, no names of schools, councils or boards, no cooperative
        called a bank, no emoji, no "not advice" lines, no Hindi words the
        brief rules out, and no tags inside any sentence.
     4. The page (result/index.html): not for Google, only its name given as
        the referrer, not in the sitemap, scripts in the right order,
        nothing collected, nothing loaded from another website, and every
        place the script fills exists.
     5. Privacy: the service worker (sw.js) never answers for /result/, and
        the Riba Check scripts never use storage, the network or markup
        strings.
     6. README.md has the test link and the Tally link, with all 57 names.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RibaCheck = require('../assets/calc/riba-check.js');
const RibaSettings = require('../assets/calc/riba-settings.js');
const RibaWords = require('../assets/tools/riba-words.js');
const { ASHA_LINK, SIMPLE_LINK, FULL_LINK, ALL_KEYS, TEST_DAY } = require('./riba-test-link.js');

const SITE = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');

// The day the tests pretend it is, so the "Made on" line never changes and
// the loans' EMIs paid so far are always the same.
const TODAY = TEST_DAY;

// The words (the "view") for a link.
function viewFor(link) {
  const report = RibaCheck.analyse(RibaCheck.readAnswers(link), RibaSettings, TODAY);
  return RibaWords.build(report, RibaSettings, TODAY);
}

// The month names: none may ever appear in the pitch (the date stays hidden).
const MONTH_WORDS = ['January', 'February', 'March', 'April', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Links that make the page say different things.
const LINKS = {
  asha: ASHA_LINK,
  simple: SIMPLE_LINK,
  full: FULL_LINK,
  // Nothing owed: the big number is the riba to give away.
  noLoans: 'name=Noor&sal=50000&exp=20000&sav=200000&fd=100000&rd=30000&epf=300000',
  // Loans, but no salary typed.
  noSalary: 'name=Ali%20Khan&home_emi=10000&home_yrs=8&fd=50000',
  // Loans, but no free money left after expenses and EMIs.
  noFreeMoney: 'name=Sara%20Ali&sal=30000&exp=25000&pl_amt=200000&pl_emi=8000&pl_yrs=3&pl_start=2025',
  // Only a family loan, with nothing else.
  familyOnly: 'name=Imran&sal=40000&exp=20000&fam_amt=80000',
  // Loan details left out.
  halfFilled: 'name=Huda&sal=40000&exp=15000&home_emi=9000&car_yrs=2',
  // Numbers that do not fit: lakhs, a start year in the future, an EMI too small.
  noFit: 'name=Zara%20Sheikh&sal=60000&exp=20000&home_amt=14&home_emi=12000&home_yrs=20&home_start=2031' +
    '&pl_amt=1000000&pl_emi=3000&pl_yrs=20&pl_start=2020&cc_pay=Full%20bill%20every%20month',
  // A person who has none of it.
  noneEverywhere: 'name=Sana%20Fatima&sal=50000&exp=20000&home_emi=None&pl_emi=None&cc_pay=None&sav=None&fd=None',
  // Every funds answer.
  fundsSome: 'name=Yusuf&sal=70000&exp=30000&mf=100000&mf_sh=Not%20sure&nps=50000&child=12000'
};

// Every string inside a view (or any object), however deep.
function allStrings(value, found) {
  const list = found || [];
  if (typeof value === 'string') {
    list.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => allStrings(item, list));
  } else if (value && typeof value === 'object') {
    Object.keys(value).forEach((key) => allStrings(value[key], list));
  }
  return list;
}

// Every sentence the page can say: the views above, and the words in the
// page itself (<main>, without its scripts, styles and comments).
function pageText(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/)[0];
  return main
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PAGE_HTML = read('result/index.html');

function everySentence() {
  const sentences = [];
  Object.keys(LINKS).forEach((name) => {
    allStrings(viewFor(LINKS[name])).forEach((text) => sentences.push({ from: 'view "' + name + '"', text: text }));
  });
  sentences.push({ from: 'result/index.html', text: pageText(PAGE_HTML) });
  return sentences;
}


/* 1. EVERY ANSWER NAME IS READ ============================================ */

test('names: there are 57, with no repeats, and none of the old loan names is left', () => {
  assert.equal(ALL_KEYS.length, 57);
  assert.equal(new Set(ALL_KEYS).size, 57);
  ['home_m', 'home_r', 'pl_m', 'pl_r', 'car_m', 'car_r', 'biz_m', 'biz_r', 'edu_r'].forEach((old) => {
    assert.equal(ALL_KEYS.includes(old), false, old + ' was taken out of the form');
  });
  ['home', 'pl', 'car', 'edu', 'app', 'biz'].forEach((kind) => {
    ['amt', 'emi', 'yrs', 'start'].forEach((ending) => {
      assert.ok(ALL_KEYS.includes(kind + '_' + ending), kind + '_' + ending + ' is missing');
    });
  });
});

test('names: every answer name in the link is read by the page', () => {
  ALL_KEYS.forEach((key) => {
    if (key === 'name') {
      assert.equal(RibaCheck.readAnswers('name=Zoya').name, 'Zoya');
    } else if (key === 'mf_sh') {
      assert.equal(RibaCheck.readAnswers('mf_sh=Some').mfShariah, 'some', key);
    } else if (key === 'cc_pay') {
      assert.equal(RibaCheck.readAnswers('cc_pay=Only%20the%20minimum%20due').cardPay.kind, 'minimum', key);
    } else {
      // 12 is a fair amount, a fair number of years and a fair start year (a
      // number is read as typed; the loan sums clean it up later).
      const answers = RibaCheck.readAnswers(key + '=12');
      assert.equal(answers.found, true, key + ' is not read');
      assert.equal(answers.num[key], 12, key + ' is read as the wrong number');
      assert.deepEqual(answers.unreadable, [], key);
    }
  });
});


/* 2. THE WORDS ============================================================ */

test('words: the heading is "[Name], here is your Riba Check"', () => {
  const view = viewFor(ASHA_LINK);
  assert.equal(view.heading.lead + view.heading.accent, 'Asha, here is your Riba Check');
});

test('words: the heading with no name is still a sentence', () => {
  const view = viewFor('sal=50000&fd=100000');
  assert.equal(view.heading.lead + view.heading.accent, 'Here is your Riba Check');
});

test('words: the greeting uses the first word of the full name', () => {
  const heading = (link) => { const view = viewFor(link); return view.heading.lead + view.heading.accent; };
  assert.equal(heading('name=Asha%20Khan&fd=1000'), 'Asha, here is your Riba Check');
  assert.equal(heading('name=Mohammed%20Asif%20Ali%20Khan&fd=1000'), 'Mohammed, here is your Riba Check');
  assert.equal(viewFor('name=Asha%20Khan&fd=1000').fileName, 'riba-check-asha.pdf');
});

test('words: a card paid in full every month is said to be clean, in the loans area and in Sources', () => {
  const view = viewFor('name=Noor&sal=50000&cc_pay=Full%20bill%20every%20month&fd=1000');
  const loansRow = view.areas.rows[0];
  assert.equal(loansRow.light, 'green');
  assert.match(loansRow.line, /credit card is paid in full every month, so it is clean/);
  assert.ok(view.sources.yourLoans.some((line) => /Credit card: paid in full every month/.test(line)));
});

test('words: Sources says how each loan was worked out, and what was put right', () => {
  const asha = viewFor(ASHA_LINK).sources.yourLoans.join(' ');
  assert.match(asha, /Home loan: about ₹12,09,876 left, 8\.33% a year \(worked out from your numbers\)/);
  assert.match(asha, /Personal loan: about ₹1,21,116 left, 17\.27% a year/);
  const noFit = viewFor(LINKS.noFit).sources.yourLoans.join(' ');
  assert.match(noFit, /looked like lakhs/);
  assert.match(noFit, /start year and the years did not fit/);
  assert.match(noFit, /did not give a believable rate, so the typical rate was used/);
});

test('words: every answer that can be unreadable has a name in plain words', () => {
  const unreadable = viewFor('sal=x&exp=x&home_amt=x&home_yrs=x&home_start=x&edu_start=x&app_yrs=x&biz_amt=x');
  assert.equal(unreadable.notes.length, 1);
  assert.match(unreadable.notes[0], /monthly salary, monthly expenses, home loan amount, business loan amount, home loan years and 3 more/);
  ALL_KEYS.filter((key) => key !== 'name' && key !== 'cc_pay' && key !== 'mf_sh').forEach((key) => {
    assert.equal(typeof RibaWords.FIELD_NAMES[key], 'string', key + ' has no plain-words name');
  });
});

test('words: the two cards, the total, and the percent of the salary (the test link)', () => {
  const view = viewFor(ASHA_LINK);
  assert.equal(view.pay.label, 'Riba you pay');
  assert.equal(view.get.label, 'Riba you receive');
  assert.equal(view.pay.amount, '₹1,52,177');
  assert.equal(view.get.amount, '₹26,645');
  assert.equal(view.pay.unit, 'a year');
  assert.equal(view.total.amount, '₹1,78,822');
  assert.equal(view.total.share, '24.8% of your yearly salary');
  assert.equal(view.pressure.percent, '33%');
  assert.equal(view.pressure.word, 'Medium');
});

test('words: the five areas are always these five, in this order', () => {
  Object.keys(LINKS).forEach((name) => {
    const rows = viewFor(LINKS[name]).areas.rows;
    assert.deepEqual(rows.map((row) => row.name), ['Loans', 'Savings', 'Investments', 'Insurance', 'Salary'], name);
    assert.deepEqual(rows.map((row) => row.id), ['loans', 'savings', 'investments', 'insurance', 'salary'], name);
  });
});

test('words: each light has its own word, and the words are the three in the brief', () => {
  const wordOf = { red: 'Riba found', amber: 'Scholars differ', green: 'Clean' };
  Object.keys(LINKS).forEach((name) => {
    viewFor(LINKS[name]).areas.rows.forEach((row) => {
      assert.equal(row.word, wordOf[row.light], name + ' / ' + row.id);
    });
  });
});

test('words: the full plan shows ₹149 struck, ₹49 already paid, and "you pay ₹100"', () => {
  const pitch = viewFor(ASHA_LINK).pitch;
  assert.equal(pitch.plan.name, 'Loan & Riba Free Plan');
  assert.equal(pitch.plan.fullPrice, '₹149');
  assert.equal(pitch.plan.paid, '− ₹49 already paid');
  assert.equal(pitch.plan.price, '₹100');
  assert.equal(pitch.plan.priceLine, 'You pay ₹100');
  assert.equal(pitch.plan.tag, 'Your ₹49 already counts');
  assert.equal(pitch.pdf.price, 'Loan & Riba Free Plan: ₹149 − ₹49 already paid = ₹100');
  assert.equal(pitch.call.name, 'Plan + Call');
  assert.equal(pitch.call.price, '₹' + RibaSettings.callPrice);
  assert.equal(pitch.call.show, RibaSettings.showCallOption === true);
  assert.match(pitch.call.tag, new RegExp(RibaSettings.callMinutes + '-minute call'));
  assert.equal(pitch.coupon, 'On Topmate, use code RIBA49 within 7 days: ₹149 becomes ₹100.');
  assert.equal(pitch.barButton, 'Get my full plan →');
});

test('words: the Plan + Call box is switched by the settings file, and stays ready', () => {
  const on = Object.assign({}, RibaSettings, { showCallOption: true });
  const off = Object.assign({}, RibaSettings, { showCallOption: false });
  const report = RibaCheck.analyse(RibaCheck.readAnswers(ASHA_LINK), RibaSettings, TODAY);
  assert.equal(RibaWords.build(report, on, TODAY).pitch.call.show, true);
  assert.equal(RibaWords.build(report, off, TODAY).pitch.call.show, false);
  // The box is still in the page, only hidden.
  assert.match(read('result/index.html'), /id="rc-call-offer"/);
  assert.match(read('assets/tools/riba-check-page.js'), /rc-call-offer'\)\.hidden = !pitch\.call\.show/);
});

test('words: the plan prices, call length and both links come from the settings file', () => {
  const changed = Object.assign({}, RibaSettings, {
    planPrice: 199, callPrice: 599, callMinutes: 45, planLink: '/plan-x/', callLink: 'https://example.org/call'
  });
  const report = RibaCheck.analyse(RibaCheck.readAnswers(ASHA_LINK), changed, TODAY);
  const pitch = RibaWords.build(report, changed, TODAY).pitch;
  assert.equal(pitch.plan.fullPrice, '₹199');
  assert.equal(pitch.plan.price, '₹150');
  assert.equal(pitch.call.price, '₹599');
  assert.match(pitch.call.tag, /45-minute call/);
  assert.equal(pitch.plan.href, '/plan-x/');
  assert.equal(pitch.call.href, 'https://example.org/call');
  // The PDF link is a full address, whatever the setting looks like.
  assert.equal(pitch.pdf.href, 'https://purevesting.com/plan-x/');
});

test('words: the settings file holds both prices, the call length and both links in a sensible shape', () => {
  // Not the exact values: MAS changes them (the Topmate links, a new price).
  ['planPrice', 'callPrice', 'callMinutes'].forEach((name) => {
    assert.ok(Number.isInteger(RibaSettings[name]) && RibaSettings[name] > 0, name);
  });
  ['planLink', 'callLink'].forEach((name) => {
    assert.match(RibaSettings[name], /^(\/|https:\/\/)\S+$/, name);
  });
  if (RibaSettings.planLink === '/ask/' || RibaSettings.callLink === '/ask/') {
    console.log('Reminder: planLink and callLink are still /ask/. Put the Topmate links in assets/calc/riba-settings.js.');
  }
});

test('page: the teaser link never changes the address (the answers live after the #)', () => {
  const script = read('assets/tools/riba-check-page.js');
  assert.match(script, /function setUpTeaserLink/);
  assert.match(script, /event\.preventDefault\(\);\s*plan\.scrollIntoView/);
  assert.match(script, /setUpTeaserLink\(\);/);
});

test('words: the coupon line follows the settings (amount, code and days)', () => {
  const changed = Object.assign({}, RibaSettings, { paidRupees: 99, couponCode: 'TEST99', couponDays: 3 });
  const report = RibaCheck.analyse(RibaCheck.readAnswers(ASHA_LINK), changed, TODAY);
  const view = RibaWords.build(report, changed, TODAY);
  assert.equal(view.pitch.coupon, 'On Topmate, use code TEST99 within 3 days: ₹149 becomes ₹50.');
  assert.equal(view.pitch.plan.price, '₹50');
});

test('pitch: Asha has loans, so she is teased with a locked loan-free date and her own numbers', () => {
  const pitch = viewFor(ASHA_LINK).pitch;
  assert.equal(pitch.kind, 'loanFree');
  assert.equal(pitch.teaser.lead, 'You could be loan-free by');
  assert.equal(pitch.teaser.mask, '●●●●●●● 20●●');
  assert.match(pitch.teaser.tail, /₹10,20,425 of interest/);
  assert.equal(pitch.headline, 'Your ₹1,52,177 a year of riba can have an end date.');
  assert.deepEqual(pitch.items, [
    'Your exact loan-free date',
    'The order to close your loans',
    'The interest you save',
    'Purification and zakat, worked out',
    'Your next 3 steps, with dates'
  ]);
  // The peek shows her real loans, with the numbers as dots.
  const labels = pitch.peek.rows.map((row) => row.label);
  assert.ok(labels.includes('Home loan closes') && labels.includes('Personal loan closes') && labels.includes('Gold loan closes'));
  pitch.peek.rows.forEach((row) => assert.match(row.value, /●/, row.label));
});

test('pitch: the peek never blurs a number the page already shows in plain text', () => {
  [ASHA_LINK, LINKS.noLoans, 'name=Sana&sal=50000&exp=20000'].forEach((link) => {
    const view = viewFor(link);
    view.pitch.peek.rows.forEach((row) => {
      assert.equal(/Extra each month|To purify/.test(row.label), false, row.label);
    });
  });
});

test('pitch: the real loan-free date is never put into the words', () => {
  const view = viewFor(ASHA_LINK);
  const text = JSON.stringify(view.pitch);
  // Asha\'s plan closes in 66 months from 8 Dec 2026 = June 2032.
  assert.equal(/June 2032|2032/.test(text), false);
  MONTH_WORDS.forEach((month) => assert.equal(text.includes(month), false, month));
});

test('pitch: someone with no loans never sees a loan-free line', () => {
  const purify = viewFor(LINKS.noLoans).pitch;
  assert.equal(purify.kind, 'purify');
  assert.equal(purify.teaser.mask, '');
  assert.match(purify.teaser.tail, /needs purification/);
  assert.match(purify.teaser.tail, /zakat/);
  const clean = viewFor('name=Sana%20Fatima&sal=50000&exp=20000').pitch;
  assert.equal(clean.kind, 'clean');
  [purify, clean].forEach((pitch) => {
    assert.equal(/loan-free|close your loans|\bloans?\b/i.test(JSON.stringify([pitch.teaser, pitch.headline, pitch.sub, pitch.items, pitch.pdf.hook])), false, pitch.kind);
  });
  assert.ok(purify.items.some((item) => /give your riba away/.test(item)));
  assert.ok(clean.items.some((item) => /Zakat/.test(item)));
  assert.equal(clean.items.some((item) => /give your riba away/.test(item)), false);
});

test('pitch: loans but no free money (or no details) get a pitch with no loan-free date', () => {
  const noFree = viewFor(LINKS.noFreeMoney).pitch;
  assert.equal(noFree.kind, 'loans');
  assert.equal(noFree.teaser.mask, '');
  assert.equal(noFree.items.some((item) => /loan-free/.test(item)), false);
  assert.equal(/loan-free/.test(JSON.stringify([noFree.teaser, noFree.headline, noFree.pdf.hook])), false);
});

test('pitch: the three test links each get the right kind of pitch', () => {
  assert.equal(viewFor(ASHA_LINK).pitch.kind, 'loanFree');
  assert.equal(viewFor('name=Sana%20Fatima&sal=50000&exp=20000&sav=100000').pitch.kind, 'purify');
  assert.equal(viewFor('name=Sana%20Fatima&sal=50000&exp=20000').pitch.kind, 'clean');
  // Nothing in the link at all is handled before the pitch (the empty message).
  assert.equal(viewFor(FULL_LINK).pitch.kind !== undefined, true);
});

test('pitch: no advice words, no promises, no emoji in any pitch', () => {
  const banned = /\b(buy|sell|hold|avoid|best stocks?|recommend\w*|tip|tips|target|guaranteed?|assured|insured|fixed profit)\b/i;
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  [ASHA_LINK, SIMPLE_LINK, FULL_LINK, LINKS.noLoans, LINKS.noFreeMoney, 'name=Sana&sal=50000&exp=20000'].forEach((link) => {
    const text = JSON.stringify(viewFor(link).pitch);
    assert.equal(banned.test(text), false, link + ': ' + (text.match(banned) || [])[0]);
    assert.equal(emoji.test(text), false, link);
  });
});

test('page: the teaser is right after the total, and the green plan comes right after "Interest you could save"', () => {
  const at = (needle) => {
    const index = PAGE_HTML.indexOf(needle);
    assert.ok(index > 0, needle);
    return index;
  };
  assert.ok(at('id="rc-teaser"') > at('class="card rc-total"'), 'teaser after the total');
  assert.ok(at('id="rc-teaser"') < at('class="meta rc-asof"'), 'teaser before the "typical rates" line');
  assert.ok(at('id="rc-plan"') > at('id="rc-save"'), 'plan after the big number');
  assert.ok(at('id="rc-plan"') < at('id="rc-steps"'), 'plan before the 3 steps');
  assert.ok(at('id="rc-plan"') < at('id="sources"'), 'plan before Sources');
  assert.ok(at('id="rc-bar"') > at('id="sources"'), 'the phone bar is last');
});

test('page: the phone bar is only for a phone, starts hidden, and never hides the footer', () => {
  const css = read('assets/riba-check.css');
  assert.match(PAGE_HTML, /<div class="rc-bar" id="rc-bar" hidden>/);
  assert.match(css, /@media \(min-width: 46rem\)[\s\S]*\.rc-bar \{ display: none !important; \}/);
  assert.match(css, /\.rc-has-bar \.site-footer \{ padding-bottom:/);
  assert.match(css, /prefers-reduced-motion: no-preference\) \{\s*\.rc-bar:not\(\[hidden\]\) \{ animation/);
  assert.match(read('assets/tools/riba-check-page.js'), /bar\.hidden = !visible/);
});

test('page: nothing fades in on scroll (it can stay invisible and leave a big empty gap), and the plan keeps its top padding', () => {
  assert.equal(/class="[^"]*\breveal\b/.test(PAGE_HTML), false);
  assert.match(read('assets/riba-check.css'), /\.section\.rc-plan,\s*\.section\.rc-plan \+ \.section \{ padding-top: var\(--section\); \}/);
});

test('page: the plan section uses only the site colour names (no colour codes in the css)', () => {
  const css = read('assets/riba-check.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(css), false);
});

test('pitch: the PDF box has the personal line, the price, the code and a full web address', () => {
  const pdf = viewFor(ASHA_LINK).pitch.pdf;
  assert.match(pdf.hook, /loan-free by ●●●●●●● 20●●/);
  assert.match(pdf.price, new RegExp('₹' + RibaSettings.planPrice));
  assert.match(pdf.coupon, /RIBA49/);
  assert.equal(pdf.href, 'https://topmate.io/purevesting/2463342?coupon_code=RIBA49');
  assert.equal(pdf.linkText, 'Get my full plan: topmate.io/purevesting/2463342');
  assert.equal(pdf.help, 'Questions? salam@purevesting.com  ·  WhatsApp 9440013753');
});

test('words: the big number is the saving when there are loans, and the riba to give away when there are none', () => {
  const saving = viewFor(ASHA_LINK).save;
  assert.equal(saving.state, 'saving');
  assert.equal(saving.label, 'Interest you could save');
  assert.equal(saving.amount, '₹10,20,425');

  const purify = viewFor(LINKS.noLoans).save;
  assert.equal(purify.state, 'purify');
  assert.match(purify.label, /purification/i);
  assert.match(purify.amount, /^₹/);
});

test('words: with no salary typed, the saving text says so (it does not say the money is used up)', () => {
  const noSalary = viewFor(LINKS.noSalary).save.text;
  assert.match(noSalary, /salary was not in your answers/);
  assert.equal(/use all of your take-home/.test(noSalary), false);
  // When the money really is used up, that is what it says.
  const usedUp = viewFor(LINKS.noFreeMoney).save.text;
  assert.match(usedUp, /use all of your take-home/);
  // After either "no", a "Do this instead".
  assert.match(noSalary, /Do this instead/);
  assert.match(usedUp, /Do this instead/);
});

test('words: three steps, never more, and each one has a title and some words', () => {
  Object.keys(LINKS).forEach((name) => {
    const items = viewFor(LINKS[name]).steps.items;
    assert.ok(items.length >= 1 && items.length <= 3, name + ': ' + items.length + ' steps');
    items.forEach((step) => {
      assert.ok(step.title.length > 0, name);
      assert.ok(step.text.length > 0, name);
    });
  });
  assert.equal(viewFor(ASHA_LINK).steps.title, '3 steps you can take today');
});

test('words: every step that links goes to a page of this site', () => {
  Object.keys(LINKS).forEach((name) => {
    viewFor(LINKS[name]).steps.items.forEach((step) => {
      if (step.href === '') return;
      assert.match(step.href, /^\/[a-z0-9\-/]+\/$/, name + ': ' + step.href);
      assert.ok(fs.existsSync(path.join(SITE, step.href, 'index.html')), step.href + ' is not a page of the site');
    });
  });
});

test('words: the Sources part names the date of the rates and every rate that was used', () => {
  const view = viewFor(ASHA_LINK);
  assert.equal(view.sources.asOfIso, RibaSettings.ratesAsOf);
  assert.equal(view.sources.asOf, '8 December 2026');
  assert.ok(view.sources.rates.length >= 5, 'the rates used are listed');
  assert.ok(view.sources.method.length >= 3, 'the method is explained');
});

test('words: the PDF file name is always safe, whatever the name in the link', () => {
  const names = ['Asha', 'Zoya Khan', '../../etc/passwd', '<script>alert(1)</script>', 'نام', 'Ali  --  Raza', ''];
  names.forEach((name) => {
    const view = viewFor('name=' + encodeURIComponent(name) + '&sal=50000&fd=100000');
    assert.match(view.fileName, /^riba-check(-[a-z0-9]+)*\.pdf$/, JSON.stringify(name) + ' gave ' + view.fileName);
  });
  assert.equal(viewFor(ASHA_LINK).fileName, 'riba-check-asha.pdf');
});

test('words: the "made on" line uses the day it is made', () => {
  assert.equal(viewFor(ASHA_LINK).madeOn, 'Made on 8 December 2026');
});


/* 3. THE HOUSE RULES, OVER EVERY SENTENCE ================================= */

// CLAUDE.md, "Never" rule 2: advice words, as whole words (with endings).
const ADVICE_WORDS = /\b(buy(s|ing)?|sell(s|ing)?|hold(s|ing)?|avoid(s|ed|ing)?|recommend(s|ed|ation|ations)?|tips?|targets?|guaranteed|assured|insured)\b|best stocks|fixed profit|assured return|multibagger/i;

// CLAUDE.md, "Never" rule 1: no school, council, mufti or board in page text.
// (The same names as at the top of scripts/check_site.py, and a few more.)
const BANNED_NAMES = /deoband|darul|nadwa|barelvi|jamiat|ahle hadith|tasis|shariahcap|aaoifi|dow jones|hanafi|shafi|maliki|hanbali|fiqh|\bmuftis?\b|madras(a|ah)|\bcouncil\b|shari'?ah board|sharia board|supervisory board/i;

// CLAUDE.md, "Never" rule 7: "not advice" lines (one footer line is enough).
const NOT_ADVICE = /not (investment |financial )?advice|not a recommendation|education(al)? (content |purposes )?only|for education|disclaimer|consult (a|your) (financial|investment)/i;

// The brief: proper words, never these.
const RULED_OUT = /\b(karz|safai|andaza)\b/i;

test('rules: no advice words, anywhere', () => {
  everySentence().forEach((sentence) => {
    const hit = sentence.text.match(ADVICE_WORDS);
    assert.equal(hit, null, sentence.from + ' has the advice word "' + (hit && hit[0]) + '": ' + sentence.text.slice(0, 120));
  });
});

test('rules: no school of thought, council, mufti, board or standards body is named', () => {
  everySentence().forEach((sentence) => {
    const hit = sentence.text.match(BANNED_NAMES);
    assert.equal(hit, null, sentence.from + ' names "' + (hit && hit[0]) + '"');
  });
});

test('rules: a cooperative is never called a bank', () => {
  everySentence().forEach((sentence) => {
    const close = /co-?operative[^.]{0,60}\bbank|\bbank[^.]{0,60}co-?operative/i;
    assert.equal(close.test(sentence.text), false, sentence.from);
  });
});

test('rules: no "not advice" or disclaimer lines (the footer has the only one)', () => {
  everySentence().forEach((sentence) => {
    const hit = sentence.text.match(NOT_ADVICE);
    assert.equal(hit, null, sentence.from + ' has "' + (hit && hit[0]) + '"');
  });
});

test('rules: none of the three Hindi words the brief rules out', () => {
  everySentence().forEach((sentence) => {
    const hit = sentence.text.match(RULED_OUT);
    assert.equal(hit, null, sentence.from + ' has "' + (hit && hit[0]) + '"');
  });
});

test('rules: no emoji (the lights are drawn with colour and a word)', () => {
  everySentence().forEach((sentence) => {
    const hit = sentence.text.match(/\p{Extended_Pictographic}/u);
    assert.equal(hit, null, sentence.from + ' has an emoji: ' + (hit && hit[0]));
  });
});

test('rules: no tag, and no "&" code, inside any sentence of a view', () => {
  Object.keys(LINKS).forEach((name) => {
    allStrings(viewFor(LINKS[name])).forEach((text) => {
      assert.equal(/[<>]/.test(text), false, name + ': ' + text.slice(0, 80));
      assert.equal(/&[a-z#0-9]+;/i.test(text), false, name + ': ' + text.slice(0, 80));
    });
  });
});

test('rules: no price or return of a fund is shown (no NAV, CAGR or XIRR)', () => {
  // The rates are typical rates for kinds of money, not the return of any
  // one fund (CLAUDE.md, "Never" rule 3).
  everySentence().forEach((sentence) => {
    assert.equal(/\b(nav|returns? of|cagr|xirr)\b/i.test(sentence.text), false, sentence.from);
  });
});

test('rules: the brief\'s voice — "riba" and "scholars differ" are used, and the Hinglish is light', () => {
  const text = allStrings(viewFor(ASHA_LINK)).join(' ');
  assert.match(text, /riba/i);
  assert.match(text, /scholars differ/i);
  assert.doesNotMatch(text, /ask a scholar|estimate/i, 'step 2.9 (MAS, 23 Dec 2026): no careful lines in the report');
});


/* 4. THE PAGE ============================================================= */

test('page: Google is asked not to list it, and the address is never passed on', () => {
  assert.match(PAGE_HTML, /<meta name="robots" content="noindex"/);
  // "strict-origin": another website is told only "purevesting.com", never
  // the full address with the answers in it.
  assert.match(PAGE_HTML, /<meta name="referrer" content="strict-origin"/);
});

test('page: it is not in sitemap.xml, and robots.txt does not hide it from Google\'s noindex reading', () => {
  assert.equal(read('sitemap.xml').includes('/result/'), false);
  // A page blocked in robots.txt cannot be read, so Google would never see
  // its "noindex". Leave it open.
  assert.equal(/Disallow:\s*\/result/i.test(read('robots.txt')), false);
});

test('page: the scripts load in this order, and every file is there', () => {
  const scripts = [...PAGE_HTML.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(scripts, [
    '/assets/site.js',
    '/assets/calc/riba-settings.js',
    '/assets/calc/riba-check.js',
    '/assets/calc/riba-plan.js',
    '/assets/tools/riba-words.js',
    '/assets/tools/riba-check-pdf.js',
    '/assets/tools/riba-memory.js',
    '/assets/tools/riba-check-page.js'
  ]);
  scripts.forEach((src) => assert.ok(fs.existsSync(path.join(SITE, src)), src + ' is missing'));
  assert.match(PAGE_HTML, /<link rel="stylesheet" href="\/assets\/riba-check\.css">/);
  assert.ok(fs.existsSync(path.join(SITE, 'assets/riba-check.css')));
});

test('page: the analysing screen has the five steps from the brief', () => {
  const block = PAGE_HTML.match(/id="rc-checks"[\s\S]*?<\/ul>/)[0];
  const steps = [...block.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((match) => match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  assert.deepEqual(steps, [
    'Checking your loans…',
    'Calculating interest you pay…',
    'Checking savings and FDs…',
    'Scanning 5 riba areas…',
    'Preparing your report…'
  ]);
});

test('page: nothing personal is asked for — the only box is the plan code, and it is never sent', () => {
  const main = PAGE_HTML.match(/<main[\s\S]*?<\/main>/)[0];
  const boxes = [...main.matchAll(/<(input|textarea|select)\b[^>]*>/gi)].map((match) => match[0]);
  assert.equal(boxes.length, 1);
  assert.match(boxes[0], /id="rc-code-input"/);
  const forms = [...main.matchAll(/<form\b[^>]*>/gi)].map((match) => match[0]);
  assert.equal(forms.length, 1);
  // No address to send it to: the page's script checks it on the phone.
  assert.equal(/\b(action|method)=/i.test(forms[0]), false);
  assert.match(read('assets/tools/riba-check-page.js'), /form\.addEventListener\('submit', function \(event\) \{\s*event\.preventDefault\(\);/);
});

test('page: nothing is loaded from another website', () => {
  // Pictures, scripts, styles, frames: all from this site. (A plain link a
  // visitor taps, like YouTube in the footer, is not "loaded".)
  const loads = [
    ...PAGE_HTML.matchAll(/<(?:script|img|iframe|source|video|audio)\b[^>]*\bsrc="([^"]+)"/gi),
    ...PAGE_HTML.matchAll(/<link\b[^>]*\bhref="([^"]+)"[^>]*>/gi)
  ].map((match) => match[1]);
  assert.ok(loads.length >= 10);
  loads.forEach((address) => {
    const own = address.startsWith('/') || address.startsWith('https://purevesting.com/');
    assert.ok(own, 'loads from outside: ' + address);
  });
});

test('page: the empty message sends the visitor to purevesting.com', () => {
  const empty = PAGE_HTML.match(/id="rc-empty"[\s\S]*?<\/section>/)[0];
  assert.match(empty, /href="https:\/\/purevesting\.com\/"/);
  assert.match(empty, /Do this instead|Go to purevesting\.com/);
});

test('page: every place the script fills by name has a word in the view', () => {
  // <p data-text="pay.amount"></p> is filled from view.pay.amount.
  const paths = [...PAGE_HTML.matchAll(/\bdata-text="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(paths.length >= 30);
  ['asha', 'simple', 'full', 'noLoans', 'noSalary', 'noFreeMoney', 'familyOnly', 'fundsSome'].forEach((name) => {
    const view = viewFor(LINKS[name]);
    paths.forEach((where) => {
      // With nothing to put in the "where scholars differ" box, the whole box
      // is hidden by the page script, so it has no words.
      if (where.startsWith('differ.') && view.differ === null) return;
      const value = where.split('.').reduce((from, key) => (from === undefined || from === null ? undefined : from[key]), view);
      assert.ok(typeof value === 'string' || typeof value === 'number', name + ': "' + where + '" is not filled (' + typeof value + ')');
    });
  });
});

test('page: every id the page script looks for is in the page', () => {
  const script = read('assets/tools/riba-check-page.js');
  const wanted = [...script.matchAll(/getElementById\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(wanted.length >= 20);
  wanted.forEach((id) => {
    assert.ok(PAGE_HTML.includes('id="' + id + '"'), 'the page has no id="' + id + '"');
  });
});

test('page: the five area rows and the three words each one needs are there', () => {
  ['loans', 'savings', 'investments', 'insurance', 'salary'].forEach((id) => {
    const row = PAGE_HTML.match(new RegExp('<li[^>]*data-area="' + id + '"[\\s\\S]*?</li>'));
    assert.ok(row, id);
    ['name', 'word', 'line'].forEach((part) => assert.ok(row[0].includes('data-area-text="' + part + '"'), id + ' ' + part));
  });
});

test('page: the PDF button is a real button, with the words from the brief', () => {
  assert.match(PAGE_HTML, /<button[^>]*id="rc-pdf-button"[\s\S]*?Download my report \(PDF\)/);
});

test('page: it has no JavaScript-free way to see answers, so it says so and gives a way out', () => {
  assert.match(PAGE_HTML, /<noscript>[\s\S]*Please switch on JavaScript[\s\S]*purevesting\.com[\s\S]*<\/noscript>/);
});


/* 5. PRIVACY ============================================================== */

// Runs sw.js on its own (it only needs a few things to start) and gives back
// a function that says whether it would answer for a page address.
function serviceWorkerAnswersFor() {
  const handlers = {};
  const fakeSelf = {
    location: { origin: 'https://purevesting.com' },
    addEventListener: (type, handler) => { handlers[type] = handler; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() }
  };
  const never = () => new Promise(() => {});
  const context = vm.createContext({
    self: fakeSelf,
    URL: URL,
    fetch: never,
    caches: { match: () => Promise.resolve(undefined), open: () => Promise.resolve({ put: () => Promise.resolve() }), keys: () => Promise.resolve([]) },
    setTimeout: () => 0,
    console: console
  });
  vm.runInContext(read('sw.js'), context, { filename: 'sw.js' });
  assert.equal(typeof handlers.fetch, 'function', 'sw.js has no fetch rule');

  return function (address) {
    let answered = false;
    handlers.fetch({
      request: { method: 'GET', url: address, mode: 'navigate', destination: 'document' },
      respondWith: () => { answered = true; },
      waitUntil: () => {}
    });
    return answered;
  };
}

test('privacy: the service worker never answers for /result/ (so it never saves the answers in the link)', () => {
  const answers = serviceWorkerAnswersFor();
  assert.equal(answers('https://purevesting.com/result/?name=Asha&sal=60000&fd=200000'), false, 'the "?" link');
  assert.equal(answers('https://purevesting.com/result/#name=Asha&sal=60000&fd=200000'), false, 'the "#" link');
  assert.equal(answers('https://purevesting.com/result/'), false, 'the plain address');
  assert.equal(answers('https://purevesting.com/result?name=Asha&sal=60000'), false, 'no slash at the end');
  assert.equal(answers('https://purevesting.com/result/index.html?name=Asha'), false, 'index.html');
});

test('privacy: …and it still answers for the other pages (the test would pass for a broken worker otherwise)', () => {
  const answers = serviceWorkerAnswersFor();
  assert.equal(answers('https://purevesting.com/debt-planner/'), true);
  assert.equal(answers('https://purevesting.com/zakat-calculator/?x=1'), true);
  assert.equal(answers('https://purevesting.com/results/'), true, '/results/ is a different address');
});

test('privacy: sw.js does not list /result/ among the pages it saves', () => {
  const source = read('sw.js');
  const list = source.match(/var PRECACHE = \[[\s\S]*?\];/)[0];
  assert.equal(list.includes('result'), false);
});

// The code of the five Riba Check scripts, without its comments.
function codeOf(file) {
  return read(file)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
}

const RIBA_SCRIPTS = [
  'assets/calc/riba-settings.js',
  'assets/calc/riba-check.js',
  'assets/calc/riba-plan.js',
  'assets/tools/riba-words.js',
  'assets/tools/riba-check-pdf.js',
  'assets/tools/riba-check-page.js'
];

test('privacy: the Riba Check scripts never use the network, storage, cookies or a second page', () => {
  const forbidden = [
    [/\bfetch\s*\(/, 'fetch()'],
    [/XMLHttpRequest/, 'XMLHttpRequest'],
    [/sendBeacon/, 'sendBeacon'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bEventSource\b/, 'EventSource'],
    [/localStorage/, 'localStorage'],
    [/sessionStorage/, 'sessionStorage'],
    [/indexedDB/, 'indexedDB'],
    [/document\.cookie/, 'document.cookie'],
    [/\bcaches\b/, 'the cache store'],
    [/serviceWorker/, 'serviceWorker'],
    [/new Image\s*\(/, 'new Image() (a picture request)'],
    [/\.src\s*=/, 'setting .src (a request)'],
    [/setAttribute\(\s*['"]src['"]/, 'setAttribute("src")'],
    [/window\.open\s*\(/, 'window.open'],
    [/\blocation\.(?!hash\b|search\b)\w+\s*(=|\()/, 'moving to another address'],
    [/history\.(push|replace)State/, 'history.pushState / replaceState']
  ];
  // The one move allowed: a right plan code opens the full plan, /plan/, on
  // this same site, with the answers after the # (never sent to a server).
  const ONE_MOVE = "window.location.href = '/plan/#' + answersText() + '&code=' + encodeURIComponent(code);";
  assert.ok(codeOf('assets/tools/riba-check-page.js').includes(ONE_MOVE));
  RIBA_SCRIPTS.forEach((file) => {
    const code = codeOf(file).replace(ONE_MOVE, '');
    forbidden.forEach((rule) => {
      assert.equal(rule[0].test(code), false, file + ' uses ' + rule[1]);
    });
  });
});

test('privacy: the Riba Check scripts only put plain text on the page (no markup strings)', () => {
  const forbidden = [
    [/innerHTML/, 'innerHTML'],
    [/outerHTML/, 'outerHTML'],
    [/insertAdjacentHTML/, 'insertAdjacentHTML'],
    [/document\.write/, 'document.write'],
    [/\beval\s*\(/, 'eval()'],
    [/new Function\b/, 'new Function'],
    [/\bimport\s*\(/, 'import()']
  ];
  RIBA_SCRIPTS.forEach((file) => {
    const code = codeOf(file);
    forbidden.forEach((rule) => {
      assert.equal(rule[0].test(code), false, file + ' uses ' + rule[1]);
    });
  });
});

test('privacy: the page script reads the answers only from the address (hash or search)', () => {
  const code = codeOf('assets/tools/riba-check-page.js');
  assert.match(code, /location\.hash/);
  assert.match(code, /location\.search/);
});

test('privacy: no address of another website is written in any of the scripts', () => {
  RIBA_SCRIPTS.forEach((file) => {
    const found = codeOf(file).match(/https?:\/\/[^\s'"]+/g) || [];
    found.forEach((address) => {
      // http://www.w3.org/2000/svg and …/1999/xlink are the name tags a
      // drawing needs when a script makes one; no phone ever visits them.
      const nameTags = ['http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xlink'];
      // Topmate (where people pay) and WhatsApp (help) are links a visitor
      // taps, written only in the settings file. Nothing loads from them.
      const tapOnly = file === 'assets/calc/riba-settings.js' && /^https:\/\/(topmate\.io\/purevesting\/|wa\.me\/)/.test(address);
      const allowed = address.startsWith('https://purevesting.com') || nameTags.indexOf(address) >= 0 || tapOnly;
      assert.ok(allowed, file + ' names ' + address);
    });
  });
});


/* 6. THE SETTINGS FILE AND THE README ===================================== */

test('settings: the full-plan link is an address that works (a page of this site, or https://…)', (t) => {
  const link = RibaSettings.planLink;
  assert.match(link, /^(\/[a-z0-9\-/]*|https:\/\/[^\s]+)$/i, 'planLink: ' + link);
  if (link === '/ask/') {
    t.diagnostic('MAS: planLink in assets/calc/riba-settings.js is still /ask/. Put the full-plan link there.');
  }
});

test('README: it has the test link, in the "#" form, word for word', () => {
  assert.ok(
    read('README.md').includes('https://purevesting.com/result/#' + ASHA_LINK),
    'README.md does not have the test link (https://purevesting.com/result/#' + ASHA_LINK + ')'
  );
});

test('README: it has the Tally link, "#" form and "?" form, with all 57 answer names in the form\'s order', () => {
  const readme = read('README.md');
  const names = ALL_KEYS.map((key) => key + '=').join('&');
  assert.ok(readme.includes('https://purevesting.com/result/#' + names), 'the "#" Tally link is missing or its names differ');
  assert.ok(readme.includes('https://purevesting.com/result/?' + names), 'the "?" Tally link is missing or its names differ');
});

test('README: it explains where the plan link goes, and the one rule about the coupon', () => {
  const readme = read('README.md');
  assert.match(readme, /planLink/);
  assert.match(readme, /RIBA49/);
});
