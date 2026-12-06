/* ==========================================================================
   TESTS FOR THE ONE BOX — assets/tools/answer-box.js (step 2.3)
   Run all the tests with:  node --test tests/

   Two kinds of test:
   1. Small ones with a made-up answers file, so each rule is checked on
      its own: how words are tidied, one letter off, the room names, the
      date and the source line.
   2. The real one: they load assets/data/answers.json (the file the page
      maker writes) and type the words MAS said must work: zomato,
      infosys, pf, byaj, zakaat, home loan and nisab, and a word nobody
      has an answer for.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const AnswerBox = require('../assets/tools/answer-box.js');


/* 1. A SMALL MADE-UP ANSWERS FILE ======================================= */

const small = AnswerBox.prepare({
  asOf: '2026-10-30',
  pages: [
    { url: '/instruments/epf/', q: 'Is EPF halal?', a: 'Scholars differ', sign: 'differ', room: 'save', words: ['pf', 'provident fund', 'epf'] },
    { url: '/loan-calculator/', q: 'What does a loan really cost?', a: 'Your real loan cost', sign: 'none', room: 'riba', words: ['loan', 'loans', 'home loan', 'emi'] },
    { url: '/riba/', q: 'What is riba?', a: 'Riba is interest', sign: 'none', room: 'riba', words: ['riba', 'byaj', 'sood'] }
  ],
  companies: [
    ['Eternal', 'ETERNAL', 1, [['Zomato', '']]],
    ['Reliance Industries', 'RELIANCE', 0],
    ['Mahindra & Mahindra', 'M&M', 0]
  ],
  extra: { byaj: 'riba', pf: 'EPF', karz: 'loans' }
});

test('wordsOf: small letters, no punctuation, a plural loses its s', () => {
  assert.deepEqual(AnswerBox.wordsOf('Is EPF halal?'), ['is', 'epf', 'halal']);
  assert.deepEqual(AnswerBox.wordsOf('Loans & RIBA'), ['loan', 'and', 'riba']);
  assert.deepEqual(AnswerBox.wordsOf('  '), []);
});

test('meaningfulWordsOf: leaves out "is", "my", "kya", "hai"', () => {
  assert.deepEqual(AnswerBox.meaningfulWordsOf('is my EPF halal'), ['epf', 'halal']);
  assert.deepEqual(AnswerBox.meaningfulWordsOf('kya pf halal hai'), ['pf', 'halal']);
  assert.deepEqual(AnswerBox.meaningfulWordsOf('is the'), []);
});

test('withinOneEdit: one letter wrong, extra, missing or swapped', () => {
  assert.equal(AnswerBox.withinOneEdit('infosis', 'infosys'), true);   // one wrong
  assert.equal(AnswerBox.withinOneEdit('zakat', 'zakaat'), true);       // one extra
  assert.equal(AnswerBox.withinOneEdit('nisab', 'nisb'), true);         // one missing
  assert.equal(AnswerBox.withinOneEdit('zomato', 'zoamto'), true);      // two swapped
  assert.equal(AnswerBox.withinOneEdit('zakat', 'sadaqa'), false);
  assert.equal(AnswerBox.withinOneEdit('abc', 'abcde'), false);
});

test('a page is found by a word it lists, and shows its own answer', () => {
  const found = AnswerBox.search(small, 'provident fund', 6);
  assert.equal(found[0].url, '/instruments/epf/');
  assert.equal(found[0].title, 'Is EPF halal?');
  assert.equal(found[0].answer, 'Scholars differ');
  assert.equal(found[0].sign, 'differ');
  assert.equal(found[0].room, 'save');
});

test('an extra search word finds what it means: byaj finds riba, pf finds EPF', () => {
  assert.equal(AnswerBox.search(small, 'byaj', 6)[0].url, '/riba/');
  assert.equal(AnswerBox.search(small, 'pf', 6)[0].url, '/instruments/epf/');
});

test('every typed word must be found: "home loan" finds the loan page only', () => {
  const found = AnswerBox.search(small, 'home loan', 6);
  assert.equal(found.length, 1);
  assert.equal(found[0].url, '/loan-calculator/');
});

test('a company on the list: the screener\'s words, a yes sign, the screener address', () => {
  const found = AnswerBox.search(small, 'eternal', 6)[0];
  assert.equal(found.kind, 'company');
  assert.equal(found.answer, 'Halal — on NSE\'s Shariah list');
  assert.equal(found.sign, 'yes');
  assert.equal(found.url, '/screener/?q=ETERNAL');
  assert.equal(found.title, 'Eternal');
});

test('a company that is not on the list says so, with a no sign', () => {
  const found = AnswerBox.search(small, 'is reliance halal', 6)[0];
  assert.equal(found.title, 'Reliance Industries');
  assert.equal(found.answer, 'Not on NSE\'s Shariah list');
  assert.equal(found.sign, 'no');
});

test('an old name finds the company, and the title says so', () => {
  const found = AnswerBox.search(small, 'zomato', 6)[0];
  assert.equal(found.title, 'Zomato is now Eternal');
  assert.equal(found.url, '/screener/?q=ETERNAL');
});

test('a symbol with an "&" works: m&m', () => {
  assert.equal(AnswerBox.search(small, 'm&m', 6)[0].title, 'Mahindra & Mahindra');
});

test('a word one letter off still finds the company', () => {
  assert.equal(AnswerBox.search(small, 'relience', 6)[0].title, 'Reliance Industries');
});

test('no words, only "is the", or something unknown: nothing found', () => {
  assert.deepEqual(AnswerBox.search(small, '', 6), []);
  assert.deepEqual(AnswerBox.search(small, 'is the', 6), []);
  assert.deepEqual(AnswerBox.search(small, 'xyzzyq', 6), []);
});

test('askAddress: the typed words go to /ask/ in the address', () => {
  assert.equal(AnswerBox.askAddress('xyzzyq plan'), '/ask/?q=xyzzyq%20plan');
  assert.equal(AnswerBox.askAddress('  '), '/ask/');
});

test('roomName and groupByRoom: in the order of the menu, empty rooms left out', () => {
  assert.equal(AnswerBox.roomName('riba'), 'Loans & riba');
  assert.equal(AnswerBox.roomName('zakat'), 'Zakat & giving');
  assert.equal(AnswerBox.roomName('nonsense'), 'Help');
  const groups = AnswerBox.groupByRoom([{ room: 'zakat' }, { room: 'riba' }, { room: 'zakat' }]);
  assert.deepEqual(groups.map(g => g.room), ['riba', 'zakat']);
  assert.equal(groups[1].results.length, 2);
});

test('longDate and sourceNote: the source line names the list and its date', () => {
  assert.equal(AnswerBox.longDate('2026-10-30'), '30 October 2026');
  assert.equal(AnswerBox.longDate('soon'), 'soon');
  const withCompany = AnswerBox.search(small, 'eternal', 6);
  assert.equal(AnswerBox.sourceNote(small, withCompany), 'Companies: NSE\'s Nifty500 Shariah index, as of 30 October 2026.');
  const pagesOnly = AnswerBox.search(small, 'provident fund', 6);
  assert.equal(AnswerBox.sourceNote(small, pagesOnly), '');
});

test('the hint words are the four MAS chose, in his order', () => {
  assert.deepEqual(AnswerBox.HINTS, ['Is Infosys halal?', 'EPF', 'home loan', 'zakat on gold']);
});


/* 2. THE REAL ANSWERS FILE ============================================== */

const realFile = path.join(__dirname, '..', 'assets', 'data', 'answers.json');
const real = AnswerBox.prepare(JSON.parse(fs.readFileSync(realFile, 'utf8')));

test('real file: zomato → Eternal, on the list', () => {
  const found = AnswerBox.search(real, 'zomato', 6)[0];
  assert.equal(found.url, '/screener/?q=ETERNAL');
  assert.equal(found.sign, 'yes');
  assert.equal(found.answer, 'Halal — on NSE\'s Shariah list');
});

test('real file: infosys → Infosys, on the list', () => {
  const found = AnswerBox.search(real, 'infosys', 6)[0];
  assert.equal(found.url, '/screener/?q=INFY');
  assert.equal(found.sign, 'yes');
});

test('real file: pf → the EPF page, and the zakat on PF page', () => {
  const urls = AnswerBox.search(real, 'pf', 6).map(r => r.url);
  assert.ok(urls.slice(0, 2).includes('/instruments/epf/'), urls.join(' '));
  assert.ok(urls.slice(0, 2).includes('/zakat/pf-ppf-nps/'), urls.join(' '));
  assert.equal(AnswerBox.search(real, 'pf', 6).find(r => r.url === '/instruments/epf/').answer, 'Scholars differ');
});

test('real file: byaj → riba pages', () => {
  const urls = AnswerBox.search(real, 'byaj', 6).map(r => r.url);
  assert.ok(urls.slice(0, 2).includes('/riba/'), urls.join(' '));
  assert.ok(urls.slice(0, 2).includes('/interest-to-give-away/'), urls.join(' '));
});

test('real file: zakaat → the zakat calculator first', () => {
  assert.equal(AnswerBox.search(real, 'zakaat', 6)[0].url, '/zakat-calculator/');
});

test('real file: home loan → the loan calculator', () => {
  assert.equal(AnswerBox.search(real, 'home loan', 6)[0].url, '/loan-calculator/');
});

test('real file: nisab → nisab today', () => {
  const found = AnswerBox.search(real, 'nisab', 6)[0];
  assert.equal(found.url, '/zakat/nisab-today/');
  assert.equal(found.answer, '612.36 g of silver');
});

// The check-up is a paid page. It must be found by its own words, and must
// never beat a free answer for a plain word (step 2.6). A tie between two
// pages goes to the one whose address comes first, which is /check-up/, so
// its extra search words are kept few. README, "The one box".
test('real file: check-up, checkup and book a call find the check-up first', () => {
  ['check-up', 'check up', 'checkup', 'book a call', 'consultation'].forEach((typed) => {
    assert.equal(AnswerBox.search(real, typed, 6)[0].url, '/check-up/', typed);
  });
});

test('real file: "check" and "how to check" show the stock-check answer before the check-up', () => {
  ['check', 'how to check'].forEach((typed) => {
    const urls = AnswerBox.search(real, typed, 6).map((found) => found.url);
    assert.equal(urls[0], '/methodology/', typed);
    assert.ok(urls.indexOf('/check-up/') > 0, typed);
  });
});

test('real file: plain words do not find the check-up (money, loan, riba, one, with)', () => {
  ['money', 'loan', 'riba', 'map', 'one', 'with'].forEach((typed) => {
    const urls = AnswerBox.search(real, typed, 6).map((found) => found.url);
    assert.ok(urls.indexOf('/check-up/') === -1, typed);
  });
});

test('real file: a word with no answer finds nothing, so the box offers "Ask me"', () => {
  assert.deepEqual(AnswerBox.search(real, 'bima', 6), []);
  assert.deepEqual(AnswerBox.search(real, 'xyzzyq', 6), []);
});

test('real file: never more than 6 answers in the drop-down', () => {
  assert.ok(AnswerBox.search(real, 'zakat', 6).length <= 6);
  assert.ok(AnswerBox.search(real, 'tata', 6).length <= 6);
});

test('real file: every page answer has a sign, a room and 2 to 5 words', () => {
  const data = JSON.parse(fs.readFileSync(realFile, 'utf8'));
  const signs = ['yes', 'no', 'differ', 'open', 'note', 'none'];
  const rooms = ['riba', 'save', 'invest', 'zakat', 'help'];
  data.pages.forEach((page) => {
    assert.ok(signs.includes(page.sign), page.url);
    assert.ok(rooms.includes(page.room), page.url);
    const count = page.a.split(/\s+/).length;
    assert.ok(count >= 2 && count <= 5, page.url + ': "' + page.a + '"');
  });
  assert.equal(data.companies.length, 501);
});
