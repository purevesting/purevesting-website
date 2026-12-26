/* ==========================================================================
   TESTS FOR SAVING AND "MY PUREVESTING" (step 5.1)
   assets/tools/my-store.js and assets/tools/me-page.js
   Run every test with:   node --test tests/

   What is checked:
     1. Save and read: one key, a version number, today's date.
     2. What people saved before is kept, and the old copy goes.
     3. Saving is off: nothing breaks, and the button says so.
     4. Nothing is sent: my-store.js has no line that uses the internet.
     5. The star: on, off, newest first.
     6. Download, clear, bring back: the same things again. A wrong file is
        refused, and odd things in a file are left out.
     7. The days to the zakat date.
     8. What changed since the last visit, and the words for it.
     9. The pages load the files in the right order; sw.js keeps them.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const MyStore = require('../assets/tools/my-store.js');
const MePage = require('../assets/tools/me-page.js');

// A stand-in for the browser's storage. "off" refuses everything, as some
// private windows do.
function useStorage(start = {}, off = false) {
  const kept = new Map(Object.entries(start));
  const refuse = () => { if (off) throw new Error('SecurityError'); };
  global.window = { localStorage: {
    getItem: (name) => { refuse(); return kept.has(name) ? kept.get(name) : null; },
    setItem: (name, text) => { refuse(); kept.set(name, String(text)); },
    removeItem: (name) => { refuse(); kept.delete(name); }
  } };
  return kept;
}

const INFOSYS = { symbol: 'INFY', name: 'Infosys', answer: 'in', asOf: '2026-10-30' };
const ITC = { symbol: 'ITC', name: 'ITC', answer: 'out', asOf: '2026-10-30' };


/* 1. SAVE AND READ ======================================================== */

test('everything is under one key, with a version number', () => {
  const kept = useStorage();
  assert.equal(MyStore.save('interest', { rows: ['1,200'] }), true);
  assert.equal(MyStore.toggleCompany(INFOSYS), true);
  assert.equal(MyStore.save('zakatDate', '2027-02-20'), true);
  assert.deepEqual([...kept.keys()], [MyStore.KEY]);
  assert.equal(JSON.parse(kept.get(MyStore.KEY)).version, 1);
  assert.deepEqual(MyStore.read('interest').rows, ['1,200']);
  assert.equal(MyStore.read('interest').savedOn, MyStore.today());
  assert.equal(MyStore.read('zakatDate'), '2027-02-20');
  assert.equal(MyStore.read('zakat'), null);
});

test('remove takes one part away and leaves the rest', () => {
  useStorage();
  MyStore.save('interest', { rows: ['10'] });
  MyStore.save('debt', { rows: [] });
  MyStore.remove('interest');
  assert.equal(MyStore.read('interest'), null);
  assert.ok(MyStore.read('debt'));
});

test('a broken copy in the storage counts as nothing saved', () => {
  useStorage({ [MyStore.KEY]: '{ half a' });
  assert.equal(MyStore.read('zakat'), null);
  assert.equal(MyStore.hasAnything(), false);
});


/* 2. WHAT PEOPLE SAVED BEFORE ============================================= */

test('the five old keys move into the one key, and nothing is lost', () => {
  const old = {};
  Object.keys(MyStore.OLD_KEYS).forEach((part) => {
    old[MyStore.OLD_KEYS[part]] = JSON.stringify({ version: 1, mark: part });
  });
  const kept = useStorage(old);
  Object.keys(MyStore.OLD_KEYS).forEach((part) => assert.deepEqual(MyStore.read(part), { mark: part }));
  assert.deepEqual([...kept.keys()], [MyStore.KEY]);
});

test('an old copy is deleted only after the new one is really written', () => {
  const oldKey = MyStore.OLD_KEYS.zakat;
  const kept = useStorage({ [oldKey]: JSON.stringify({ version: 1, boxes: { gold: '5' } }) });
  global.window.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.deepEqual(MyStore.read('zakat'), { boxes: { gold: '5' } }, 'still readable');
  assert.ok(kept.has(oldKey), 'still there');
});


/* 3. SAVING IS OFF ======================================================== */

test('saving off: reading gives nothing, saving gives false, nothing throws', () => {
  useStorage({}, true);
  assert.equal(MyStore.isOn(), false);
  assert.equal(MyStore.read('zakat'), null);
  assert.equal(MyStore.save('zakat', {}), false);
  assert.equal(MyStore.toggleCompany(INFOSYS), false);
  assert.deepEqual(MyStore.companies(), []);
  MyStore.clearAll();
  const button = { textContent: 'Save', disabled: false };
  MyStore.checkButton(button);
  assert.deepEqual(button, { textContent: 'Saving is off in this browser', disabled: true });
});

test('saving on: the Save button is left alone', () => {
  useStorage();
  const button = { textContent: 'Save', disabled: false };
  MyStore.checkButton(button);
  assert.deepEqual(button, { textContent: 'Save', disabled: false });
});


/* 4. NOTHING IS SENT ====================================================== */

// The code without its comments.
const codeOf = (file) => read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');

test('my-store.js has no line that uses the internet', () => {
  assert.doesNotMatch(codeOf('assets/tools/my-store.js'), /fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|new Image|import\(|https?:|\.src\b|document\.cookie/);
});

test('me-page.js fetches one thing: the whole list, with nothing added to the address', () => {
  const code = codeOf('assets/tools/me-page.js');
  assert.deepEqual(code.match(/fetch\([^)]*\)/g), ['fetch(LIST_ADDRESS)']);
  assert.match(code, /LIST_ADDRESS = '\/assets\/data\/answers\.json'/);
  assert.doesNotMatch(code, /XMLHttpRequest|sendBeacon|WebSocket|innerHTML|purevestingCount/);
});

test('only my-store.js touches the storage for the saved tools', () => {
  ['zakat', 'debt', 'interest', 'screen', 'my-stocks', 'me'].forEach((tool) => {
    assert.doesNotMatch(codeOf('assets/tools/' + tool + '-page.js'), /localStorage/, tool);
  });
});


/* 5. THE STAR ============================================================= */

test('the star saves a company, newest first, and a second tap takes it off', () => {
  useStorage();
  MyStore.toggleCompany(INFOSYS);
  MyStore.toggleCompany(ITC);
  assert.deepEqual(MyStore.companies().map((one) => one.symbol), ['ITC', 'INFY']);
  assert.equal(MyStore.isSaved('INFY'), true);
  MyStore.toggleCompany(INFOSYS);
  assert.equal(MyStore.isSaved('INFY'), false);
  assert.equal(MyStore.isSaved('ITC'), true);
});


/* 6. DOWNLOAD, CLEAR, BRING BACK ========================================== */

test('download, then clear, then bring back: the same things again', () => {
  const kept = useStorage();
  MyStore.save('zakat', { boxes: { cash: '1,00,000' }, result: { low: 2500, high: 2500 } });
  MyStore.save('debt', { rows: [{ owed: '60,000' }], start: 100000 });
  MyStore.save('zakatDate', '2027-02-20');
  MyStore.toggleCompany(INFOSYS);
  const before = JSON.parse(kept.get(MyStore.KEY));
  const file = MyStore.toFile();
  MyStore.clearAll();
  assert.equal(MyStore.hasAnything(), false);
  assert.equal(kept.size, 0);
  assert.equal(MyStore.bringBack(MyStore.readFile(file)), true);
  assert.deepEqual(JSON.parse(kept.get(MyStore.KEY)), before);
});

test('a file that is not ours is refused', () => {
  ['', 'hello', '[]', '{}', '{"file":"My Purevesting"}', '{"file":"Other","saved":{"version":1}}',
    '{"file":"My Purevesting","saved":{"version":2,"zakat":{}}}', '{"file":"My Purevesting","saved":{"version":1}}']
    .forEach((text) => assert.equal(MyStore.readFile(text), null, text));
});

test('odd things in a file are left out', () => {
  const all = MyStore.readFile(JSON.stringify({ file: 'My Purevesting', saved: {
    version: 1, surprise: 'x', debt: 'not an object', zakatDate: '2027-02-31',
    companies: [INFOSYS, INFOSYS, { symbol: '<b>' }, null, { symbol: 'TCS', name: 'TCS', answer: 'maybe', asOf: 'soon' }]
  } }));
  assert.deepEqual(all, { version: 1, companies: [INFOSYS, { symbol: 'TCS', name: 'TCS', answer: 'unknown', asOf: '' }] });
});


/* 7. THE DAYS TO THE ZAKAT DATE =========================================== */

test('in n days: over a month end, a leap day and a year end', () => {
  assert.equal(MePage.daysBetween('2026-12-25', '2027-02-20'), 57);
  assert.equal(MePage.daysBetween('2028-02-28', '2028-03-01'), 2);
  assert.equal(MePage.daysWords(57), 'in 57 days');
  assert.equal(MePage.daysWords(1), 'in 1 day');
  assert.equal(MePage.daysWords(0), 'today');
  assert.equal(MePage.daysWords(-3), '3 days ago');
});


/* 8. WHAT CHANGED ========================================================= */

const LIST = MePage.prepareList({
  asOf: '2026-11-30',
  companies: [['Infosys', 'INFY', 0], ['ITC', 'ITC', 1], ['Eternal', 'ETERNAL', 1, [['Zomato', '']]], ['TCS', 'TCS', 0]],
  changes: [['INFY', '2026-09', 0], ['INFY', '2026-10', 1], ['INFY', '2026-11', 0], ['ITC', '2026-11', 1], ['GONE', '2026-11', -1]]
});
const TODAY = '2026-12-25';
const check = (company) => MePage.checkCompany(company, LIST, TODAY);

test('left the list: the sentence of the brief, with the latest month', () => {
  const now = check(INFOSYS);
  assert.equal(now.answer, 'out');
  assert.equal(now.asOf, '2026-11-30');
  assert.equal(MePage.newsWords(now), 'Changed: Infosys left NSE’s Shariah list in November 2026.');
});

test('joined the list; left the Nifty 500; came into the Nifty 500', () => {
  assert.equal(MePage.newsWords(check(ITC)), 'Changed: ITC joined NSE’s Shariah list in November 2026.');
  assert.equal(MePage.newsWords(check({ symbol: 'GONE', name: 'Gone', answer: 'in', asOf: '2026-10-30' })),
    'Changed: Gone left the Nifty 500 in November 2026, so it is not screened now.');
  assert.equal(MePage.newsWords(check({ symbol: 'TCS', name: 'TCS', answer: 'unknown', asOf: '2026-10-30' })),
    'Changed: TCS joined the Nifty 500. It is not on NSE’s Shariah list.');
});

test('the news stays for the day it was shown, then goes', () => {
  const now = check(INFOSYS);
  assert.ok(MePage.checkCompany(now, LIST, TODAY).news);
  assert.equal(MePage.checkCompany(now, LIST, '2026-12-26').news, undefined);
});

test('the same answer is no news; a new name and symbol still find the company', () => {
  assert.equal(check({ symbol: 'TCS', name: 'TCS', answer: 'out', asOf: '2026-10-30' }).news, undefined);
  const eternal = check({ symbol: 'ZOMATO', name: 'Zomato', answer: 'in', asOf: '2026-10-30' });
  assert.deepEqual(eternal, { symbol: 'ETERNAL', name: 'Eternal', answer: 'in', asOf: '2026-11-30' });
});

test('an older copy of the list, read offline, changes nothing', () => {
  const newer = { symbol: 'INFY', name: 'Infosys', answer: 'in', asOf: '2026-12-31' };
  assert.equal(check(newer), newer);
});


/* 9. THE PAGES ============================================================ */

test('/me/ loads the sums, the store, then its own code; every tool loads the store first', () => {
  const order = [...read('me/index.html').matchAll(/<script src="\/assets\/(calc|tools)\/([^"]+)"/g)].map((one) => one[2])
    .filter((file) => !/^account/.test(file));      // the login's two files, while it is open (tests/account.test.js)
  assert.deepEqual(order, ['debt.js', 'interest.js', 'my-store.js', 'me-page.js']);
  [['zakat-calculator', 'zakat-page'], ['debt-planner', 'debt-page'], ['interest-to-give-away', 'interest-page'],
    ['check-a-stock', 'screen-page'], ['check-my-stocks', 'my-stocks-page']].forEach(([folder, script]) => {
    const page = read(folder + '/index.html');
    const store = page.indexOf('src="/assets/tools/my-store.js"');
    assert.ok(store > 0 && store < page.indexOf('src="/assets/tools/' + script + '.js"'), folder);
  });
  assert.match(read('screener/index.html'), /\/assets\/tools\/my-store\.js/);
});

test('sw.js keeps /me/ and its files for when there is no internet', () => {
  const kept = read('sw.js').match(/PRECACHE = \[[\s\S]*?\];/)[0];
  ['/assets/tools/my-store.js', '/assets/tools/me-page.js', '/assets/calc/debt.js', '/assets/calc/interest.js', 'ANSWERS_URL']
    .forEach((file) => assert.ok(kept.includes(file), file));
  assert.match(read('sw.js'), /'\/me\/'/);
});
