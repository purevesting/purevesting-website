/* ==========================================================================
   PUREVESTING — THE TESTS FOR "CHECK MY STOCKS"
   Save at: /tests/match.test.js
   Shows on: nothing. Run it with:  node --test tests/match.test.js

   It checks assets/calc/match.js (the matching), the words on the share
   picture, and that /check-my-stocks/ keeps its promises: it loads its
   scripts in order, works offline, and sends nothing when names are checked.

   The answers in part 1 come from a small made-up list, so they stay right
   when NSE changes its real list. Part 2 uses the real list.
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const StockMatch = require('../assets/calc/match.js');
const ShareCardWords = require('../assets/share-card.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

// The same shape as assets/data/answers.json: name, symbol, 1 = on the list,
// then old names.
const SMALL = StockMatch.prepare(StockMatch.nseList({
  asOf: '2026-01-31',
  companies: [
    ['Infosys', 'INFY', 1],
    ['Eternal', 'ETERNAL', 1, [['Zomato', 'is now']]],
    ['Tata Consultancy Services', 'TCS', 1],
    ['Asian Paints', 'ASIANPAINT', 1],
    ['Tata Steel', 'TATASTEEL', 1],
    ['HDFC Bank', 'HDFCBANK', 0],
    ['HDFC Life Insurance Company', 'HDFCLIFE', 0],
    ['ITC', 'ITC', 0],
    ['State Bank of India', 'SBIN', 0],
    ['Mahindra & Mahindra', 'M&M', 0],
    ['Bajaj Auto', 'BAJAJ-AUTO', 1],
    ['PTC Industries', 'PTCIL', 1],
    ['Premier Energies', 'PREMIERENE', 1]
  ]
}));

// The symbol a name was matched to, or null.
function symbolOf(typed, ready = SMALL) {
  const found = StockMatch.findCompany(ready, typed);
  return found ? found.company.symbol : null;
}
const answersFor = (names) => StockMatch.checkAll(SMALL, names).rows.map((row) => row.answer);


/* 1. ONE NAME AT A TIME =================================================== */

test('a symbol, however a broker writes it', () => {
  ['INFY', 'infy', ' INFY ', 'NSE:INFY', 'INFY-EQ', 'INFY.NS'].forEach((typed) => assert.equal(symbolOf(typed), 'INFY', typed));
  assert.equal(symbolOf('M&M'), 'M&M');
  assert.equal(symbolOf('BAJAJ-AUTO'), 'BAJAJ-AUTO');
});

test('a full name, in any letters', () => {
  ['Infosys', 'INFOSYS', 'infosys'].forEach((typed) => assert.equal(symbolOf(typed), 'INFY', typed));
  assert.equal(symbolOf('Mahindra and Mahindra'), 'M&M');
});

test('an old name finds the company it is now, and says so', () => {
  const found = StockMatch.findCompany(SMALL, 'Zomato');
  assert.equal(found.company.name, 'Eternal');
  assert.equal(found.old.name, 'Zomato');
  assert.equal(symbolOf('Zomato Limited'), 'ETERNAL');
});

test('a name with "Ltd" is the same name', () => {
  ['Infosys Ltd', 'Infosys Ltd.', 'INFOSYS LIMITED'].forEach((typed) => assert.equal(symbolOf(typed), 'INFY', typed));
  assert.equal(symbolOf('HDFC Life Insurance Company Ltd'), 'HDFCLIFE');
});

test('an unknown name is unknown, never a guess', () => {
  ['Dreamfolks', 'Some New Company Ltd', 'constructor', '__proto__'].forEach((typed) => assert.equal(symbolOf(typed), null, typed));
  assert.deepEqual(answersFor(['Dreamfolks']), ['unknown']);
});

test('a name cut short counts only when it has two words and fits one company', () => {
  const found = StockMatch.findCompany(SMALL, 'TATA CONSULTANCY SERV LT');
  assert.equal(found.company.symbol, 'TCS');
  assert.equal(found.cutShort, true);
  // One word is not enough: these are names of other companies too.
  ['Tata', 'HDFC', 'PTC', 'Premier', 'Premier Limited'].forEach((typed) => assert.equal(symbolOf(typed), null, typed));
});

test('"Is it one of these?" offers names, and picks none', () => {
  const offered = (typed) => StockMatch.suggest(SMALL, typed).map((company) => company.symbol);
  assert.deepEqual(offered('SBI'), ['SBIN']);
  assert.deepEqual(offered('HDFC'), ['HDFCBANK', 'HDFCLIFE']);
  assert.deepEqual(offered('Infosis'), ['INFY']);
  assert.deepEqual(offered('Dreamfolks'), []);
});


/* 2. THE REAL LIST ======================================================== */

const answers = JSON.parse(read('assets/data/answers.json'));
const REAL = StockMatch.prepare(StockMatch.nseList(answers));

test('every company in answers.json is found, with its own answer', () => {
  answers.companies.forEach(([name, symbol, onList]) => {
    [symbol, name, name + ' Ltd', name.toUpperCase(), symbol + '-EQ'].forEach((typed) => {
      const found = StockMatch.findCompany(REAL, typed);
      assert.ok(found, typed + ' was not found');
      assert.equal(found.company.symbol, symbol, typed);
      assert.equal(found.company.answer, onList === 1 ? 'on' : 'off', typed);
    });
  });
});

test('the words are the screener\'s own, and each company opens its answer', () => {
  const screener = read('screener/index.html').replaceAll('\\\'', '\'');
  Object.values(REAL.list.words).forEach((words) => assert.ok(screener.includes(words), words));
  assert.equal(StockMatch.findCompany(SMALL, 'M&M').company.address, '/screener/?q=M%26M');
});


/* 3. A WHOLE LIST ========================================================= */

test('a pasted list: lines, commas, bullets and numbers', () => {
  assert.deepEqual(StockMatch.splitTyped('Infosys, TCS\n1. Zomato\r\n- ITC\n\n  \n'), ['Infosys', 'TCS', 'Zomato', 'ITC']);
});

test('quantities and prices are dropped, digits inside a name stay', () => {
  assert.equal(StockMatch.cleanLine('Infosys - 25 shares'), 'Infosys');
  assert.equal(StockMatch.cleanLine('TCS 10 @ 3,450.50'), 'TCS');
  assert.equal(StockMatch.cleanLine('ITC x 100'), 'ITC');
  assert.equal(StockMatch.cleanLine('3M India'), '3M India');
  assert.equal(StockMatch.cleanLine('1,25,000.00'), '');
  assert.equal(StockMatch.cleanLine('Grand Total 45,000'), '');
});

test('counts add up, and a company given twice counts once', () => {
  const result = StockMatch.checkAll(SMALL, ['ITC', 'Infosys', 'INFY', 'Dreamfolks', 'Infosys Ltd', 'TCS']);
  assert.deepEqual(result.counts, { on: 2, off: 1, unknown: 1, all: 4 });
  assert.deepEqual(result.rows.map((row) => row.answer), ['on', 'on', 'off', 'unknown']);
});

test('the big line', () => {
  const line = (on, off, unknown, whose = 'your') =>
    StockMatch.headline(SMALL.list, { on, off, unknown, all: on + off + unknown }, whose);
  assert.equal(line(4, 4, 2), '4 of your 10 companies are on NSE\'s Shariah list');
  assert.equal(line(4, 4, 2, 'my'), '4 of my 10 companies are on NSE\'s Shariah list');
  assert.equal(line(1, 2, 0), '1 of your 3 companies is on NSE\'s Shariah list');
  assert.equal(line(0, 1, 0), 'Your company is not on NSE\'s Shariah list');
  assert.equal(line(0, 0, 1), 'We don\'t know this company yet');
});


/* 4. A HOLDINGS FILE ====================================================== */

const holdings = (text) => StockMatch.readHoldings(SMALL, text);

test('a file with "Instrument": only the names come out', () => {
  const found = holdings('"Instrument","Qty.","Avg. cost","LTP","Cur. val"\n"INFY",10,1400.5,1500,15000\n"ITC",20,410,400,8000\n"Total",,,,23000\n');
  assert.deepEqual(found, { names: ['INFY', 'ITC'], heading: 'Instrument' });
});

test('lines above the table are left alone, also when they say "Name"', () => {
  const found = holdings('Name,A Person\nClient ID,AB1234\nPAN,ABCDE1234F\n\nStock Name,ISIN,Quantity,Value\nInfosys Ltd,INE009A01021,10,15000\nZomato Ltd,INE758T01015,5,1000\n');
  assert.deepEqual(found, { names: ['Infosys Ltd', 'Zomato Ltd'], heading: 'Stock Name' });
  assert.doesNotMatch(JSON.stringify(found), /ABCDE1234F|AB1234|A Person|INE009A01021|15000/);
});

test('a broker with codes of its own: the column with real names wins', () => {
  const found = holdings('Stock Symbol,Company Name,Qty\nINFTEC,Infosys Ltd,10\nSTABAN,State Bank of India,3\n');
  assert.deepEqual(found.names, ['Infosys Ltd', 'State Bank of India']);
});

test('semicolons, a BOM, and commas inside quotes', () => {
  assert.deepEqual(holdings('\ufeffScrip Name;Quantity\r\nInfosys Ltd;1.200,50\r\nITC Ltd;4\r\n').names, ['Infosys Ltd', 'ITC Ltd']);
  assert.deepEqual(StockMatch.readRows('"Infosys, Ltd","1,200"\n'), [['Infosys, Ltd', '1,200']]);
  assert.deepEqual(StockMatch.readRows('"a ""b"" c",2'), [['a "b" c', '2']]);
});

test('a heading we never saw: the names in the column give it away', () => {
  assert.deepEqual(holdings('Paper,Pieces\nInfosys,10\nITC,4\n'), { names: ['Infosys', 'ITC'], heading: 'Paper' });
});

test('a file with no headings loses no company', () => {
  assert.deepEqual(holdings('Infosys,10\nITC,4\n').names, ['Infosys', 'ITC']);
});

test('not sure: the visitor picks the column', () => {
  const found = holdings('Alpha,Beta,Pieces\nfoo one,bar one,3\nfoo two,bar two,4\n');
  assert.deepEqual(found.columns, [
    { heading: 'Alpha', names: ['foo one', 'foo two'] },
    { heading: 'Beta', names: ['bar one', 'bar two'] }
  ]);
});

test('an empty file, or one with numbers only, has no names', () => {
  assert.deepEqual(holdings(''), { names: [] });
  assert.deepEqual(holdings('1,2,3\n4,5,6\n'), { names: [] });
});


/* 5. THE PAGE ============================================================= */

const page = read('check-my-stocks/index.html');
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
const screenCode = read('assets/tools/my-stocks-page.js');

test('the page loads the matching before the screen code', () => {
  const at = ['/assets/share-card.js', '/assets/calc/match.js', '/assets/tools/my-stocks-page.js'].map((file) => page.indexOf('src="' + file));
  assert.ok(at.every((place) => place > 0), 'a script is missing');
  assert.deepEqual(at, at.slice().sort((a, b) => a - b));
});

test('the words the brief keeps out are nowhere on the page or in its code', () => {
  const banned = /\b(review|advice|advis\w*|rebalanc\w*|buy\w*|sell\w*)\b/i;
  const head = page.slice(0, page.indexOf('</head>'));
  [['head', head], ['main', main], ['match.js', read('assets/calc/match.js')], ['my-stocks-page.js', screenCode]].forEach(([name, text]) => {
    const found = text.match(banned);
    assert.equal(found, null, name + ' says "' + (found && found[0]) + '"');
  });
});

test('checking names or choosing a file sends nothing', () => {
  // The list is the only thing the screen code ever fetches.
  assert.equal(screenCode.match(/\bfetch\(/g).length, 1);
  assert.match(screenCode, /fetch\(LIST_ADDRESS\)/);
  assert.doesNotMatch(screenCode, /sendBeacon|XMLHttpRequest|WebSocket|new Image/);
  // site.js counts "a tool showed a result" for some pages. Not this one.
  const site = read('assets/site.js');
  const places = site.slice(site.indexOf('RESULT_PLACES'), site.indexOf(';', site.indexOf('RESULT_PLACES')));
  assert.ok(places.length > 20);
  assert.doesNotMatch(places, /stocks/);
});

test('Save keeps the names and nothing else', () => {
  // Everything is saved through assets/tools/my-store.js (step 5.1).
  assert.doesNotMatch(screenCode, /localStorage|setItem\(/);
  assert.equal(screenCode.match(/MyStore\.save\(/g).length, 1);
  assert.match(screenCode, /MyStore\.save\('stocks', \{ names: names \}\)/);
});

test('the share picture is given counts, never a company\'s name', () => {
  const words = ShareCardWords.stocksWords({ on: 4, off: 4, unknown: 0 });
  assert.deepEqual(words.key.map((part) => part.count + ' ' + part.words), ['4 on the list', '4 not on it']);
  assert.match(words.shareText, /https:\/\/purevesting\.com\/check-my-stocks$/);
  const given = screenCode.slice(screenCode.indexOf('function forPicture'), screenCode.indexOf('function drawPreview'));
  assert.doesNotMatch(given, /names|rows|company/);
});

test('the page works offline: the service worker saves all it needs', () => {
  const worker = read('sw.js');
  ['/check-my-stocks/', '/assets/calc/match.js', '/assets/tools/my-stocks-page.js', '/assets/share-card.js', '/assets/data/answers.json']
    .forEach((file) => assert.ok(worker.includes('\'' + file), file + ' is not in sw.js'));
});

test('the monthly robot keeps the date on the page current', () => {
  assert.match(read('scripts/update_screener.py'), /DATE_PAGES[\s\S]{0,200}check-my-stocks/);
  const date = answers.asOf;
  const shown = [...main.matchAll(/<time datetime="([^"]+)"[^>]*data-screener-date/g)].map((one) => one[1]);
  assert.equal(shown.length, 2);
  shown.forEach((one) => assert.equal(one, date));
});
