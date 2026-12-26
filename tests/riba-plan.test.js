/* ==========================================================================
   TESTS FOR THE FULL PLAN ("Loan & Riba Free Plan", /plan/)
   Files looked at: assets/calc/riba-plan.js, assets/tools/riba-plan-words.js,
   plan/index.html, assets/tools/riba-plan-page.js, assets/tools/riba-plan-pdf.js,
   assets/riba-plan.css, sw.js, scripts/build_site.py, sitemap.xml and
   assets/calc/riba-settings.js.
   Run every test with:   node --test tests/

   What is checked:
     1. The plan code: small letters and spaces do not matter; a wrong code
        never opens the plan.
     2. The figures for four people (Asha, heavy loans, savings only, no
        money left) are exactly the ones a separate Python calculation
        gave, and the plan always agrees with the result page.
     3. Zakat: the estimate, the nisab of the day, and no rates.
     4. The 3 steps: dated, in date order.
     5. The words: no "loan-free" line for someone with no loans, and the
        house rules over every sentence.
     6. The page: not for Google, not in the sitemap, never saved by sw.js,
        no colour codes, and the only thing fetched is the site's own
        prices.json.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RibaCheck = require('../assets/calc/riba-check.js');
const RibaSettings = require('../assets/calc/riba-settings.js');
const RibaPlan = require('../assets/calc/riba-plan.js');
const RibaPlanWords = require('../assets/tools/riba-plan-words.js');
const { ASHA_LINK, HEAVY_LINK, SAVINGS_LINK, TIGHT_LINK, TEST_DAY } = require('./riba-test-link.js');

const SITE = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');

// The gold and silver rates of 8 December 2026 (assets/data/prices.json on
// that day), so the zakat figures never move.
const RATES = { asOf: '2026-12-08', gold24k: 12896.6, silver: 157.25 };

const PEOPLE = { asha: ASHA_LINK, heavy: HEAVY_LINK, savings: SAVINGS_LINK, tight: TIGHT_LINK };

function reportFor(link) {
  return RibaCheck.analyse(RibaCheck.readAnswers(link), RibaSettings, TEST_DAY);
}

function planFor(link, rates) {
  const answers = RibaCheck.readAnswers(link);
  return RibaPlan.build(answers, reportFor(link), RibaSettings, TEST_DAY, rates === undefined ? RATES : rates);
}

function viewFor(link, rates) {
  return RibaPlanWords.build(planFor(link, rates), RibaSettings);
}

// Every piece of text inside a view.
function allStrings(value, list) {
  list = list || [];
  if (typeof value === 'string') list.push(value);
  else if (Array.isArray(value)) value.forEach((item) => allStrings(item, list));
  else if (value && typeof value === 'object') Object.keys(value).forEach((key) => allStrings(value[key], list));
  return list;
}


/* 1. THE PLAN CODE ======================================================== */

test('code: small letters and extra spaces do not matter', () => {
  const settings = Object.assign({}, RibaSettings, { planCodes: ['NOOR1211'] });
  ['NOOR1211', 'noor1211', '  noor 1211 ', 'Noor\t1211', 'n o o r 1 2 1 1'].forEach((typed) => {
    assert.equal(RibaPlan.codeIsRight(typed, settings), true, JSON.stringify(typed));
  });
  ['', '   ', 'NOOR121', 'NOOR12111', 'RIBA49', null, undefined].forEach((typed) => {
    assert.equal(RibaPlan.codeIsRight(typed, settings), false, JSON.stringify(typed));
  });
});

test('code: older codes in the list still work (newest first)', () => {
  const settings = Object.assign({}, RibaSettings, { planCodes: ['NEW2026', 'old1111'] });
  assert.equal(RibaPlan.codeIsRight('new2026', settings), true);
  assert.equal(RibaPlan.codeIsRight('OLD1111', settings), true);
  assert.equal(RibaPlan.codeIsRight('anything', Object.assign({}, RibaSettings, { planCodes: [] })), false);
});

test('code: read from the link, after # or ?', () => {
  assert.equal(RibaPlan.codeInAddress('#name=Asha&sal=1&code=NOOR1211'), 'NOOR1211');
  assert.equal(RibaPlan.codeInAddress('?code=noor%201211&name=Asha'), 'noor 1211');
  assert.equal(RibaPlan.codeInAddress('#name=Asha&sal=1'), '');
  assert.equal(RibaPlan.codeInAddress('#name=Asha&postcode=12'), '');
});

test('code: the settings file holds at least one code, and the price sum is 149 − 49 = 100', () => {
  assert.ok(Array.isArray(RibaSettings.planCodes) && RibaSettings.planCodes.length > 0);
  RibaSettings.planCodes.forEach((code) => assert.match(code, /^[A-Za-z0-9]+$/));
  assert.equal(RibaSettings.planPrice, 149);
  assert.equal(RibaSettings.paidRupees, 49);
  assert.equal(typeof RibaSettings.showCallOption, 'boolean');
});

test('code: the answers in the link are still read when a code is added', () => {
  const plain = RibaCheck.readAnswers('#' + ASHA_LINK);
  const withCode = RibaCheck.readAnswers('#' + ASHA_LINK + '&code=NOOR1211');
  assert.deepEqual(withCode, plain);
});


/* 2. THE FIGURES FOR THE FOUR PEOPLE ======================================
   Every number below was worked out a second time by a separate Python
   calculation (not this code), and they match. */

test('Asha: loan-free by June 2032, ₹10,20,425 of interest saved, in this order', () => {
  const plan = planFor(ASHA_LINK);
  assert.equal(plan.kind, 'loanFree');
  assert.equal(plan.loans.planDate.text, 'June 2032');
  assert.equal(plan.loans.planMonths, 66);
  assert.equal(plan.loans.ownDate, null);              // card and gold never close on EMIs only
  assert.deepEqual(plan.loans.ownNever.sort(), ['card', 'gold']);
  assert.equal(Math.round(plan.loans.interestSaved), 1020425);
  assert.equal(plan.loans.horizon, 174);
  assert.equal(plan.loans.extra, 7750);
  assert.deepEqual(plan.loans.order.map((loan) => loan.id + ' ' + loan.planDate.text), [
    'card May 2027', 'gold March 2028', 'personal July 2028', 'payLater May 2027', 'home June 2032'
  ]);
  const home = plan.loans.order.find((loan) => loan.id === 'home');
  assert.equal(home.ownDate.text, 'June 2041');
  assert.equal(plan.purification.total, 26645);
});

test('heavy loans: loan-free by October 2032, ₹22,09,775 saved, ₹1,250 extra a month', () => {
  const plan = planFor(HEAVY_LINK);
  assert.equal(plan.kind, 'loanFree');
  assert.equal(plan.loans.planDate.text, 'October 2032');
  assert.equal(Math.round(plan.loans.interestSaved), 2209775);
  assert.equal(plan.loans.horizon, 186);
  assert.equal(plan.loans.extra, 1250);
  assert.equal(plan.purification.total, 1100);
  assert.equal(plan.zakat.status, 'belowNisab');
});

test('savings only: no loans, ₹18,125 to purify and ₹10,250 of zakat', () => {
  const plan = planFor(SAVINGS_LINK);
  assert.equal(plan.kind, 'clean');
  assert.equal(plan.loans, null);
  assert.equal(plan.purification.total, 18125);
  assert.equal(plan.zakat.status, 'due');
  assert.equal(plan.zakat.counted, 410000);
  assert.equal(plan.zakat.zakat, 10250);
});

test('no money left: still a path (EMIs moved on), and what ₹1,000 more would do', () => {
  const plan = planFor(TIGHT_LINK);
  assert.equal(plan.kind, 'tight');
  assert.equal(plan.reason, 'noFreeMoney');
  assert.equal(plan.money.freeMoney, -200);
  assert.equal(plan.loans.extra, 0);
  assert.equal(plan.loans.planDate.text, 'July 2029');
  assert.equal(Math.round(plan.loans.interestSaved), 21657);
  assert.equal(plan.boost.amount, RibaSettings.planBoost);
  assert.equal(plan.boost.planDate.text, 'March 2029');
  assert.equal(Math.round(plan.boost.interestSaved), 24191);
});

test('the plan always agrees with the result page (same saving, same loan-free month)', () => {
  Object.keys(PEOPLE).forEach((name) => {
    const report = reportFor(PEOPLE[name]);
    const plan = planFor(PEOPLE[name]);
    if (!plan.loans || plan.kind === 'tight') return;
    assert.equal(Math.round(plan.loans.interestSaved), Math.round(report.save.interestSaved), name);
    assert.deepEqual(plan.loans.planDate, RibaPlan.monthAfter(TEST_DAY, report.save.planEndsIn), name);
  });
});

test('the timeline starts at what is owed today and ends at zero on the loan-free month', () => {
  const plan = planFor(ASHA_LINK);
  const points = plan.loans.timeline;
  assert.equal(points[0].label, 'Now');
  assert.equal(points[0].plan, points[0].own);
  assert.ok(Math.abs(points[0].plan - plan.loans.owedNow) < 1);
  points.forEach((point, i) => {
    if (i > 0) assert.ok(point.plan <= points[i - 1].plan + 0.01, 'the plan line never goes up');
    if (point.month >= plan.loans.planMonths) assert.ok(point.plan < 1, 'zero after the loan-free month');
  });
});


/* 3. ZAKAT ================================================================ */

test('zakat: Asha owes about ₹6,719 (2.5% of ₹2,68,777, over the ₹96,294 nisab)', () => {
  const z = planFor(ASHA_LINK).zakat;
  assert.equal(z.status, 'due');
  assert.equal(z.counted, 550000);
  assert.equal(Math.round(z.takenOff), 281223);
  assert.equal(z.nisab, 96294);
  assert.equal(z.zakat, 6719);
  assert.equal(z.asOf, '2026-12-08');
});

test('zakat: without today\'s rates, the plan still opens and says the nisab was not checked', () => {
  const view = viewFor(ASHA_LINK, null);
  const plan = planFor(ASHA_LINK, null);
  assert.equal(plan.zakat.status, 'noRates');
  assert.match(view.zakat.text, /could not be loaded/);
});

test('zakat: called an estimate once, in its title, with what it leaves out', () => {
  Object.keys(PEOPLE).forEach((name) => {
    const view = viewFor(PEOPLE[name]);
    assert.match(view.zakat.title, /estimate/, name);
    assert.match(view.zakat.notes[0], /^Gold and silver jewellery/, name);
    assert.match(view.zakat.notes[1], /EPF is left out/, name);
  });
});


/* 4. THE 3 STEPS ========================================================== */

test('steps: three, each with a date, in date order, none in the past', () => {
  Object.keys(PEOPLE).forEach((name) => {
    const steps = planFor(PEOPLE[name]).steps;
    assert.equal(steps.length, 3, name);
    for (let i = 0; i < steps.length; i++) {
      const day = new Date(steps[i].date.date);
      assert.ok(!isNaN(day), name);
      assert.ok(day >= TEST_DAY, name + ' step ' + (i + 1) + ' is in the past');
      if (i > 0) assert.ok(day >= new Date(steps[i - 1].date.date), name + ' steps are out of order');
    }
    viewFor(PEOPLE[name]).steps.items.forEach((item) => assert.match(item.date, /^\d{1,2} [A-Z][a-z]+ 20\d\d$/, name));
  });
});

test('steps: someone with no money left starts by finding a little room', () => {
  const titles = viewFor(TIGHT_LINK).steps.items.map((item) => item.title).join(' | ');
  assert.match(titles, /Find ₹1,000 a month/);
});


/* 5. THE WORDS ============================================================ */

test('words: the title has the first name, and the file name is safe', () => {
  const view = viewFor(ASHA_LINK);
  assert.equal(view.hero.title, 'Asha, here is your Loan & Riba Free Plan');
  assert.match(view.fileName, /^loan-and-riba-free-plan(-[a-z0-9]+)*\.pdf$/);
  const odd = RibaPlanWords.build(planFor('name=%3Cb%3E..%2F..%2Fx&sal=50000&fd=100000'), RibaSettings);
  assert.match(odd.fileName, /^loan-and-riba-free-plan(-[a-z0-9]+)*\.pdf$/);
});

test('words: someone with no loans never sees a loan-free line', () => {
  const view = viewFor(SAVINGS_LINK);
  assert.equal(view.order, null);
  assert.equal(view.timeline, null);
  assert.equal(view.saved, null);
  assert.equal(/loan-free|close your loans/i.test(allStrings(view).join(' ')), false);
});

test('words: no money left is said kindly, with a "Do this instead"', () => {
  const view = viewFor(TIGHT_LINK);
  assert.match(view.hero.lead, /still there is a path/);
  assert.match(view.money.line, /Do this instead/);
});

const ADVICE_WORDS = /\b(buy(s|ing)?|sell(s|ing)?|hold(s|ing)?|avoid(s|ed|ing)?|recommend(s|ed|ation|ations)?|tips?|targets?|guaranteed?|assured|insured|promise[sd]?)\b|best stocks|fixed profit/i;
const BANNED_NAMES = /deoband|darul|nadwa|barelvi|jamiat|ahle hadith|aaoifi|hanafi|shafi|maliki|hanbali|\bmuftis?\b|madras(a|ah)|\bcouncil\b|shari'?ah board|sharia board/i;
const NOT_ADVICE = /not (investment |financial )?advice|education(al)? (content |purposes )?only|for education|disclaimer/i;

test('rules: every sentence of every plan: no advice words, no names, no "not advice", no emoji, no tags', () => {
  const links = Object.assign({}, PEOPLE, {
    noSalary: 'name=Ali%20Khan&home_emi=10000&home_yrs=8&fd=50000',
    nothing: 'name=Zaid&sal=30000&exp=10000',
    halfFilled: 'name=Huda&sal=40000&exp=15000&home_emi=9000&car_yrs=2'
  });
  Object.keys(links).forEach((name) => {
    [RATES, null].forEach((rates) => {
      allStrings(viewFor(links[name], rates)).forEach((text) => {
        assert.equal(ADVICE_WORDS.test(text), false, name + ': ' + text.slice(0, 100));
        assert.equal(BANNED_NAMES.test(text), false, name + ': ' + text.slice(0, 100));
        assert.equal(NOT_ADVICE.test(text), false, name + ': ' + text.slice(0, 100));
        assert.equal(/\p{Extended_Pictographic}/u.test(text), false, name + ': ' + text.slice(0, 100));
        assert.equal(/[<>]|undefined|NaN|null/.test(text), false, name + ': ' + text.slice(0, 100));
      });
    });
  });
});


/* 6. THE PAGE ============================================================= */

const PLAN_HTML = read('plan/index.html');

test('page: not for Google, only the site name as referrer, its own address', () => {
  assert.match(PLAN_HTML, /<meta name="robots" content="noindex">/);
  assert.match(PLAN_HTML, /<meta name="referrer" content="strict-origin">/);
  assert.match(PLAN_HTML, /<link rel="canonical" href="https:\/\/purevesting\.com\/plan\/">/);
  assert.equal(read('sitemap.xml').includes('/plan/'), false);
});

test('page: the scripts load in this order, and every file is there', () => {
  const scripts = [...PLAN_HTML.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(scripts, [
    '/assets/site.js',
    '/assets/calc/riba-settings.js',
    '/assets/calc/riba-check.js',
    '/assets/calc/nisab.js',
    '/assets/calc/zakat.js',
    '/assets/calc/riba-plan.js',
    '/assets/tools/riba-words.js',
    '/assets/tools/riba-plan-words.js',
    '/assets/tools/riba-check-pdf.js',
    '/assets/tools/riba-plan-pdf.js',
    '/assets/tools/riba-memory.js',
    '/assets/tools/riba-plan-page.js'
  ]);
  scripts.forEach((src) => assert.ok(fs.existsSync(path.join(SITE, src)), src));
});

test('page: every place the script fills exists in the page', () => {
  const script = read('assets/tools/riba-plan-page.js');
  const ids = [...script.matchAll(/byId\('([a-z0-9-]+)'\)/g)].map((match) => match[1]);
  const listed = [...script.matchAll(/'(rp-[a-z0-9-]+)'/g)].map((match) => match[1]).filter((id) => !/^rp-(part|pair|tone|dot|key|tile|loan|place|rate|owed|dates?|small|row|step|link|clean|pdf-open|chart-svg|grid|axis|tick|area|line|end)/.test(id) || ids.includes(id));
  new Set(ids.concat(listed)).forEach((id) => {
    if (id.indexOf('rp-') !== 0) return;
    assert.ok(PLAN_HTML.includes('id="' + id + '"'), id + ' is missing from plan/index.html');
  });
});

test('page: the only boxes are the plan code and the pasted result link, and nothing is sent', () => {
  const main = PLAN_HTML.match(/<main[\s\S]*?<\/main>/)[0];
  const boxes = [...main.matchAll(/<(input|textarea|select)\b[^>]*>/gi)].map((match) => match[0]);
  assert.equal(boxes.length, 2);
  assert.match(boxes[0], /id="rp-paste-input"|id="rp-code-input"/);
  assert.ok(boxes.some((box) => /id="rp-paste-input"/.test(box)) && boxes.some((box) => /id="rp-code-input"/.test(box)));
  assert.equal(/<form\b[^>]*\b(action|method)=/i.test(main), false);
  // The "no answers" screen gives the email to write to.
  assert.match(main.match(/id="rp-empty"[\s\S]*?<\/section>/)[0], /salam@purevesting\.com/);
});

test('memory: the answers are kept only on the phone, never the code, never sent', () => {
  const code = codeOf('assets/tools/riba-memory.js');
  assert.equal(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|sessionStorage|indexedDB/.test(code), false);
  const uses = [...code.matchAll(/localStorage\.(\w+)\(/g)].map((match) => match[1]).sort();
  // Twice: the answers, and (step 5.4) that the full plan was opened here.
  assert.deepEqual(uses, ['getItem', 'getItem', 'removeItem', 'setItem', 'setItem']);
  assert.match(code, /indexOf\('code='\) !== 0/);
  // The pages only reach storage through riba-memory.js.
  ['assets/tools/riba-check-page.js', 'assets/tools/riba-plan-page.js'].forEach((file) => {
    assert.equal(/localStorage/.test(codeOf(file)), false, file);
    assert.match(codeOf(file), /RibaMemory\.save\(/, file);
  });
});

test('memory: save, load and forget work, and a code is never kept', () => {
  const store = {};
  global.window = { localStorage: {
    setItem: (k, v) => { store[k] = String(v); }, getItem: (k) => (k in store ? store[k] : null), removeItem: (k) => { delete store[k]; }
  } };
  delete require.cache[require.resolve('../assets/tools/riba-memory.js')];
  const RibaMemory = require('../assets/tools/riba-memory.js');
  RibaMemory.save(ASHA_LINK + '&code=NOOR1211');
  assert.equal(RibaMemory.load(), ASHA_LINK);
  RibaMemory.forget();
  assert.equal(RibaMemory.load(), '');
  // A browser that refuses storage: nothing breaks.
  global.window = { get localStorage() { throw new Error('blocked'); } };
  assert.doesNotThrow(() => RibaMemory.save('name=A'));
  assert.equal(RibaMemory.load(), '');
  delete global.window;
});

test('privacy: sw.js never saves /plan/, and the page maker needs no answer block for it', () => {
  assert.match(read('sw.js'), /if \(url\.pathname === '\/plan' \|\| url\.pathname\.indexOf\('\/plan\/'\) === 0\) return;/);
  assert.match(read('scripts/build_site.py'), /"plan\/index\.html"/);
});

function codeOf(file) {
  return read(file).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
}

test('privacy: the plan scripts fetch only prices.json, and use no storage, cookies or markup', () => {
  const files = [
    'assets/calc/riba-plan.js',
    'assets/tools/riba-plan-words.js',
    'assets/tools/riba-plan-page.js',
    'assets/tools/riba-plan-pdf.js'
  ];
  const forbidden = [
    /XMLHttpRequest/, /sendBeacon/, /\bWebSocket\b/, /localStorage/, /sessionStorage/, /indexedDB/,
    /document\.cookie/, /\bcaches\b/, /serviceWorker/, /new Image\s*\(/, /innerHTML/, /insertAdjacentHTML/,
    /document\.write/, /window\.open\s*\(/, /history\.(push|replace)State/
  ];
  files.forEach((file) => {
    const code = codeOf(file);
    forbidden.forEach((rule) => assert.equal(rule.test(code), false, file + ' uses ' + rule));
    const fetches = [...code.matchAll(/\bfetch\s*\(([^)]*)\)/g)].map((match) => match[1].trim());
    if (file.endsWith('riba-plan-page.js')) {
      assert.deepEqual(fetches, ["'/assets/data/prices.json'"]);
    } else {
      assert.deepEqual(fetches, [], file);
    }
    // The page never moves to another address; only the part after # changes.
    assert.equal(/\blocation\.(?!hash\b|search\b)\w+\s*(=|\()/.test(code), false, file);
  });
});

test('style: no colour codes in the plan\'s stylesheet, only the names from site.css', () => {
  const css = read('assets/riba-plan.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(css), false);
  const tokens = [...css.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((match) => match[1]);
  const siteCss = read('assets/site.css');
  new Set(tokens).forEach((name) => assert.ok(siteCss.includes('--' + name + ':'), '--' + name + ' is not in site.css'));
});
