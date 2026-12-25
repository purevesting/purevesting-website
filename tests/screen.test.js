/* ==========================================================================
   PUREVESTING — TESTS FOR THE COMPANY CHECK
   Save at:  /tests/screen.test.js
   Run with: node --test tests/

   Checks assets/calc/screen.js with MAS's own examples (step 4.3), and
   that the limits are the same in all the places they are written: the
   table on /methodology/, screen.js, /check-a-stock/ and the share
   picture. If a limit changes in only one of them, a test fails.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Screen = require('../assets/calc/screen.js');
const ShareCard = require('../assets/share-card.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const methodPage = read('methodology/index.html');
const checkPage = read('check-a-stock/index.html');
const screenCode = read('assets/tools/screen-page.js');

// The words of a piece of HTML, without its tags and comments.
const wordsOf = (html) => html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// MAS's company, in ₹ crore. Each example changes a few numbers.
const BASE = {
  marketValue: 12000, assets: 8000, debt: 1200, receivables: 1600, cash: 800,
  deposits: 500, income: 6000, interest: 60, notAllowed: 0
};

// The six answers as short words: { 'nse-debt': '15.00% within', … }.
function answers(changes) {
  const results = Screen.checkCompany({ ...BASE, ...changes });
  const all = {};
  results.forEach((r) => {
    all[r.id] = Screen.percentText(r.percent, r.check, 2) + (r.within === null ? '' : r.within ? ' within' : ' OVER');
  });
  return { all, line: Screen.headline(results), results };
}


/* 1. MAS'S FOUR EXAMPLES ================================================= */

test('A: the base company is within all six', () => {
  const { all, line } = answers({});
  assert.deepEqual(all, {
    'nse-debt': '15.00% within', 'nse-income': '1.00% within', 'nse-cash': '30.00% within',
    'intl-debt': '10.00% within', 'intl-deposits': '4.17% within', 'intl-income': '1.00% within'
  });
  assert.equal(line, 'Within all six limits');
});

test('B: market value 10,000 and debt 2,200: over NSE\'s debt limit only', () => {
  const { all, line } = answers({ marketValue: 10000, debt: 2200 });
  assert.deepEqual(all, {
    'nse-debt': '27.50% OVER', 'nse-income': '1.00% within', 'nse-cash': '30.00% within',
    'intl-debt': '22.00% within', 'intl-deposits': '5.00% within', 'intl-income': '1.00% within'
  });
  assert.equal(line, 'Within the international standard\'s limits, over NSE\'s');
});

test('C: deposits 3,900, interest 210, not allowed 120: over three', () => {
  const { all, line } = answers({ deposits: 3900, interest: 210, notAllowed: 120 });
  assert.deepEqual(all, {
    'nse-debt': '15.00% within', 'nse-income': '3.50% OVER', 'nse-cash': '30.00% within',
    'intl-debt': '10.00% within', 'intl-deposits': '32.50% OVER', 'intl-income': '5.50% OVER'
  });
  assert.equal(line, 'Over 3 of 6 limits');
});

test('D: exactly on a limit: "up to 25%" is within, "under 5%" is over', () => {
  const { all, line } = answers({ debt: 2000, interest: 300 });
  assert.deepEqual(all, {
    'nse-debt': '25.00% within', 'nse-income': '5.00% OVER', 'nse-cash': '30.00% within',
    'intl-debt': '16.67% within', 'intl-deposits': '4.17% within', 'intl-income': '5.00% OVER'
  });
  assert.equal(line, 'Over 2 of 6 limits');
});

test('over only the international standard\'s: the line says it the other way round', () => {
  assert.equal(answers({ deposits: 3900 }).line, 'Within NSE\'s limits, over the international standard\'s');
});


/* 2. NOTHING TO WORK OUT ================================================= */

test('a zero or an empty box gives a dash: never an error, never "within"', () => {
  const cases = [
    [{ assets: 0 }, ['nse-debt', 'nse-cash']],
    [{ income: 0 }, ['nse-income', 'intl-income']],
    [{ marketValue: null }, ['intl-debt', 'intl-deposits']],
    [{ marketValue: 0 }, ['intl-debt', 'intl-deposits']],
    [{ notAllowed: null }, ['intl-income']]
  ];
  cases.forEach(([changes, dashes]) => {
    const { all, line, results } = answers(changes);
    results.forEach((r) => {
      const dashed = dashes.includes(r.id);
      assert.equal(all[r.id] === '—', dashed, `${JSON.stringify(changes)} ${r.id}`);
      if (dashed) {
        assert.equal(r.within, null);
        assert.ok(r.empty.length > 0 || r.zeroWhole, 'the page can say what is needed');
      }
    });
    assert.equal(line, `${6 - dashes.length} of 6 worked out`);
  });
  const nothing = Screen.checkCompany({});
  assert.ok(nothing.every((r) => r.percent === null && r.within === null));
  assert.equal(Screen.headline(nothing), '0 of 6 worked out');
});

test('reading a box: commas, spaces and ₹ are fine; empty, minus and words are not numbers', () => {
  assert.equal(Screen.amountIn('8,000'), 8000);
  assert.equal(Screen.amountIn(' ₹ 1,20,000.50 '), 120000.5);
  assert.equal(Screen.amountIn('0'), 0);
  assert.equal(Screen.amountIn('.5'), 0.5);
  ['', '  ', '-5', 'abc', '1.2.3', '.', '1e5', null, undefined].forEach((bad) => {
    assert.equal(Screen.amountIn(bad), null, String(bad));
  });
});

test('a figure just past a limit never looks as if it sits on it', () => {
  const debt = Screen.findCheck('nse-debt');
  const income = Screen.findCheck('intl-income');
  assert.equal(Screen.percentText(25.004, debt, 2), '25.004%');
  assert.equal(Screen.percentText(4.999, income, 2), '4.999%');
  assert.equal(Screen.percentText(25, debt, 2), '25.00%');
  // A sum that computers get slightly wrong still counts as on the limit.
  assert.ok(Screen.isWithin(Screen.percentOf(0.1 + 0.2, 1), Screen.findCheck('intl-debt')));
});

test('a bar stops at the end of its track', () => {
  const debt = Screen.findCheck('nse-debt');
  assert.equal(Screen.barLength(27.5, debt), 55);
  assert.equal(Screen.barLength(400, debt), 100);
  assert.equal(Screen.barLength(null, debt), 0);
});


/* 3. THE SAME LIMITS EVERYWHERE =========================================== */

// "Up to 25% of total assets", "Under 5% of total income"…
const limitWords = (check) => new RegExp(
  `${check.rule === 'under' ? 'under' : 'up to'} ${String(check.limit).replace('.', '\\.')}% of ` +
  { assets: 'total assets', income: 'total income', marketValue: 'the market value of the company\'s shares' }[check.whole], 'i');

test('the six limits are the ones in the table on /methodology/', () => {
  const table = methodPage.match(/<caption[^>]*>Shariah screening limits[\s\S]*?<\/table>/)[0];
  const rows = [...table.matchAll(/<tr>\s*<td>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
  assert.equal(rows.length, 4);
  const cell = (row, name) => wordsOf(rows[row].match(new RegExp(`data-label="${name}">([\\s\\S]*?)</td>`))[1]);
  const places = {
    'nse-debt': cell(0, 'NSE'), 'nse-income': cell(2, 'NSE'), 'nse-cash': cell(3, 'NSE'),
    'intl-debt': cell(0, 'International standard'), 'intl-deposits': cell(1, 'International standard'),
    'intl-income': cell(2, 'International standard')
  };
  Screen.CHECKS.forEach((check) => assert.match(places[check.id], limitWords(check), check.id));
  assert.equal((table.match(/class="num"/g) || []).length, 6, 'the table has six limits, no more');
});

test('/check-a-stock/ writes the same six limits, and draws each line in its place', () => {
  Screen.CHECKS.forEach((check) => {
    const row = checkPage.split(`data-check="${check.id}"`)[1].split('class="limit-row"')[0];
    assert.match(wordsOf('<i>' + row.slice(1)), limitWords(check), check.id);
    assert.equal(Number(row.match(/--at: ([\d.]+)/)[1]), Screen.limitPlace(check), check.id);
  });
});

test('the example written in the HTML is example B, worked out by the same sum', () => {
  answers({ marketValue: 10000, debt: 2200 }).results.forEach((r) => {
    const row = checkPage.split(`data-check="${r.id}"`)[1].split('class="limit-row"')[0];
    assert.ok(row.includes(`>${Screen.percentText(r.percent, r.check, 2)}</span>`), r.id);
    assert.ok(row.includes(r.within ? 'chip-pass' : 'chip-fail'), r.id);
    assert.equal(Number(row.match(/--to: ([\d.]+)/)[1]), Screen.barLength(r.percent, r.check), r.id);
  });
  assert.ok(checkPage.includes('aria-atomic="true">Within the international standard\'s limits, over NSE\'s</p>'));
});

test('the share picture has the same limits, and no place for a company name', () => {
  const words = ShareCard.screenWords();
  const bars = words.cards.flatMap((card) => card.bars);
  assert.deepEqual(bars.map((bar) => bar.id), Screen.CHECKS.map((check) => check.id));
  bars.forEach((bar, i) => {
    const check = Screen.CHECKS[i];
    assert.equal(bar.limit, `${check.rule === 'under' ? 'under' : 'up to'} ${check.limit}%`);
  });
  assert.equal(ShareCard.screenWords.length, 0, 'it takes nothing in');
  assert.equal(words.address, 'purevesting.com/check-a-stock');
});


/* 4. THE METHOD PAGE'S SMALL TOOL ========================================= */

test('the method page still shows 22.0% and 27.5% for its own example, from screen.js', () => {
  const value = (id) => Number(methodPage.match(new RegExp(`id="${id}"[^>]*value="(\\d+)"`))[1]);
  const intl = Screen.findCheck('intl-debt'), nse = Screen.findCheck('nse-debt');
  const intlPercent = Screen.percentOf(value('in-debt'), value('in-mcap'));
  const nsePercent = Screen.percentOf(value('in-debt'), value('in-assets'));
  assert.equal(Screen.percentText(intlPercent, intl, 1), '22.0%');
  assert.equal(Screen.percentText(nsePercent, nse, 1), '27.5%');
  assert.ok(Screen.isWithin(intlPercent, intl));
  assert.ok(!Screen.isWithin(nsePercent, nse));
  assert.equal(Screen.barLength(intlPercent, intl), 44);
  assert.equal(Screen.barLength(nsePercent, nse), 55);
  assert.match(methodPage, /id="r-intl"[^>]*>22\.0%</);
  assert.match(methodPage, /id="r-nse"[^>]*>27\.5%</);
  assert.ok(methodPage.indexOf('src="/assets/calc/screen.js"') < methodPage.indexOf("getElementById('in-mcap')"));
  assert.match(methodPage, /href="\/check-a-stock\/">Check all six limits/);
});


/* 5. THE PAGE ============================================================= */

test('the business comes first, with the method page\'s own list', () => {
  const list = (page) => wordsOf(page.match(/<ul class="out-list">[\s\S]*?<\/ul>/)[0]);
  assert.equal(list(checkPage), list(methodPage));
  assert.ok(checkPage.indexOf('id="business"') < checkPage.indexOf('id="check-form"'));
});

test('nine boxes, each with its own "Where do I find this?"', () => {
  const names = [...checkPage.matchAll(/data-number="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual([...names].sort(), Object.keys(BASE).sort());
  names.forEach((name) => {
    assert.ok(checkPage.includes(`for="in-${name}"`) && checkPage.includes(`id="in-${name}"`), name);
    assert.ok(checkPage.includes(`aria-controls="find-${name}"`) && checkPage.includes(`id="find-${name}"`), name);
  });
});

test('the page and its script never call a company halal or haram', () => {
  const main = wordsOf(checkPage.match(/<main>[\s\S]*<\/main>/)[0]);
  // The one "halal" is the name of a kind of business in the method page's list.
  assert.equal(main.replace('Non-halal hotels and restaurants', '').match(/\b(halal|haram)\b/i), null);
  const code = screenCode + read('assets/calc/screen.js') + JSON.stringify(ShareCard.screenWords());
  assert.equal(code.match(/\b(halal|haram)\b/i), null);
});

test('the page loads share-card.js, then the maths, then its screen code', () => {
  const at = (file) => checkPage.indexOf(`src="${file}"`);
  assert.ok(at('/assets/share-card.js') > 0);
  assert.ok(at('/assets/calc/screen.js') > at('/assets/share-card.js'));
  assert.ok(at('/assets/tools/screen-page.js') > at('/assets/calc/screen.js'));
});

test('the page and its two scripts are saved for no internet', () => {
  const worker = read('sw.js');
  const precache = worker.match(/var PRECACHE = \[[\s\S]*?\];/)[0];
  assert.match(worker, /var CHECK_URL = '\/check-a-stock\/';/);
  ['CHECK_URL', '/assets/calc/screen.js', '/assets/tools/screen-page.js'].forEach((name) => assert.ok(precache.includes(name), name));
  assert.match(worker.match(/var PRECACHE_PAGES = \[[\s\S]*?\];/)[0], /CHECK_URL/);
});
