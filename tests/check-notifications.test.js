/* ==========================================================================
   TESTS FOR THE NOTIFICATION RULES IN THE CHECKER — scripts/check_site.py
   (9 Dec 2026)
   Run every test with:   node --test tests/

   The checker reads worker/notifications.txt, the file where MAS writes his
   notifications. Here the real checker is given small made-up files, one
   mistake at a time, and must say what is wrong, as an ERROR (the site must
   not go live) or a WARN (look and decide).
   What is checked:
     1. A good message passes with nothing said.
     2. ERROR: a block not written right, a field missing, a title or text
        too long, a time outside 08:00 to 22:00, Friday between 12:00 and
        14:30, two notes on one day, two at the same time, a page that does
        not exist, a banned name, an advice word, a "not advice" line.
     3. WARN: a % or rupee sign, more than 5 notes in 7 days.
     4. The checker and worker/schedule.js agree: every file the helper
        reads without a problem, the checker reads without an ERROR (apart
        from the extra rules only the checker has), and the limits match.
   Needs python3. Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const SITE = path.join(__dirname, '..');

// Runs the checker's notification check on `text`. Gives its problems as
// [{ level, line, message }].
function checkerSays(text) {
  const program = [
    'import sys, json',
    'sys.path.insert(0, "scripts")',
    'import check_site',
    'check_site.check_notifications(text=sys.stdin.read())',
    'print(json.dumps([{"level": l, "line": n, "message": m} for (l, f, n, m) in check_site.problems]))',
  ].join('\n');
  const answer = spawnSync('python3', ['-c', program], { cwd: SITE, input: text, encoding: 'utf8' });
  assert.equal(answer.status, 0, answer.stderr);
  return JSON.parse(answer.stdout);
}

// A good message (a Saturday evening), with `changes` replacing parts of it.
function message(changes) {
  const fields = Object.assign({
    When: '2026-12-12 21:00', Title: 'Is EPF halal?', Text: 'The short answer, and what you can do about it.', Open: '/instruments/epf/',
  }, changes || {});
  return Object.entries(fields).filter(([, v]) => v !== null).map(([k, v]) => k + ': ' + v).join('\n') + '\n';
}

function only(problems, level, pattern) {
  const found = problems.filter((p) => p.level === level && pattern.test(p.message));
  assert.equal(found.length, 1, 'expected one ' + level + ' like ' + pattern + ', got ' + JSON.stringify(problems));
  return found[0];
}


test('a good message, and a file of only notes, pass with nothing said', () => {
  assert.deepEqual(checkerSays(message()), []);
  assert.deepEqual(checkerSays('# only notes\n\n# more\n'), []);
  assert.deepEqual(checkerSays(''), []);
});

test('a block that is not written right is an ERROR with its line number', () => {
  const file = message() + '\nWhen: 2026-12-13 21:00\nTitle: x\nColour: red\nText: y\n';
  const problems = checkerSays(file);
  assert.equal(only(problems, 'ERROR', /not understood/).line, 6);
  assert.deepEqual(checkerSays(message({ Text: null })).map((p) => p.level), ['ERROR']);
  only(checkerSays(message({ Text: null })), 'ERROR', /No "Text:"/);
  only(checkerSays(message({ Title: null })), 'ERROR', /No "Title:"/);
  only(checkerSays(message({ When: '2026-12-12 9pm' })), 'ERROR', /must look like/);
  only(checkerSays(message({ When: '2026-02-31 21:00' })), 'ERROR', /not a real day/);
  only(checkerSays(message() + 'Title: again\n'), 'ERROR', /Two "Title:"/);
});

test('a title or text that is too long, or an Open: that leaves the site, is an ERROR', () => {
  only(checkerSays(message({ Title: 'a'.repeat(51) })), 'ERROR', /title is 51 letters/);
  only(checkerSays(message({ Text: 'a'.repeat(121) })), 'ERROR', /text is 121 letters/);
  assert.deepEqual(checkerSays(message({ Title: 'a'.repeat(50), Text: 'a'.repeat(120) })), []);
  only(checkerSays(message({ Open: 'https://example.com/' })), 'ERROR', /page of this site/);
  only(checkerSays(message({ Open: '//example.com/' })), 'ERROR', /page of this site/);
});

test('a page that does not exist is an ERROR; a page with a #part, and the home page, are fine', () => {
  only(checkerSays(message({ Open: '/instruments/nothing-here/' })), 'ERROR', /no page at/);
  assert.deepEqual(checkerSays(message({ Open: '/app/#notifications' })), []);
  assert.deepEqual(checkerSays(message({ Open: '/' })), []);
  assert.deepEqual(checkerSays(message({ Open: null })), []);
  // A page kept off the site (.assetsignore) cannot be opened by a visitor.
  only(checkerSays(message({ Open: '/worker/index.js' })), 'ERROR', /no page at/);
});

test('times: 08:00 to 22:00 only, and never Friday 12:00 to 14:30', () => {
  assert.deepEqual(checkerSays(message({ When: '2026-12-12 08:00' })), []);
  assert.deepEqual(checkerSays(message({ When: '2026-12-12 22:00' })), []);
  only(checkerSays(message({ When: '2026-12-12 07:59' })), 'ERROR', /between 08:00 and 22:00/);
  only(checkerSays(message({ When: '2026-12-12 22:01' })), 'ERROR', /between 08:00 and 22:00/);
  only(checkerSays(message({ When: '2026-12-12 03:00' })), 'ERROR', /between 08:00 and 22:00/);
  // 11 December 2026 is a Friday.
  only(checkerSays(message({ When: '2026-12-11 13:00' })), 'ERROR', /Jumu'ah/);
  only(checkerSays(message({ When: '2026-12-11 12:00' })), 'ERROR', /Jumu'ah/);
  only(checkerSays(message({ When: '2026-12-11 14:30' })), 'ERROR', /Jumu'ah/);
  assert.deepEqual(checkerSays(message({ When: '2026-12-11 11:59' })), []);
  assert.deepEqual(checkerSays(message({ When: '2026-12-11 14:31' })), []);
  assert.deepEqual(checkerSays(message({ When: '2026-12-12 13:00' })), [], 'Saturday lunchtime is fine');
});

test('more than one note a day is an ERROR; the same minute twice is an ERROR; 6 in a week is a WARN', () => {
  only(checkerSays(message({ When: '2026-12-12 09:00' }) + '\n' + message({ When: '2026-12-12 21:00' })), 'ERROR', /2 notes on 2026-12-12/);
  const same = checkerSays(message() + '\n' + message());
  only(same, 'ERROR', /Another message already goes out at this time/);
  const days = ['12', '13', '14', '15', '16', '17'];
  const sixInSix = days.map((d) => message({ When: '2026-12-' + d + ' 21:00' })).join('\n');
  only(checkerSays(sixInSix), 'WARN', /6 notes between/);
  const fiveInSix = days.slice(0, 5).map((d) => message({ When: '2026-12-' + d + ' 21:00' })).join('\n');
  assert.deepEqual(checkerSays(fiveInSix), []);
  // 6 notes, but spread over two weeks: fine.
  const spread = ['12', '14', '16', '18', '20', '22'].map((d) => message({ When: '2026-12-' + d + ' 21:00' })).join('\n');
  assert.deepEqual(checkerSays(spread), []);
});

test('house rules in the words: names, advice words and "not advice" lines are ERRORs', () => {
  only(checkerSays(message({ Text: 'What the Hanafi scholars say.' })), 'ERROR', /must not be in any text/);
  only(checkerSays(message({ Title: 'Darul Uloom on PF' })), 'ERROR', /must not be in any text/);
  for (const word of ['Buy', 'sell', 'hold', 'avoid', 'best stocks', 'recommend', 'tip', 'target', 'guaranteed', 'assured']) {
    only(checkerSays(message({ Text: 'Here is the ' + word + ' for you.' })), 'ERROR', /advice word/);
  }
  only(checkerSays(message({ Text: 'This is not investment advice.' })), 'ERROR', /"not advice" line/);
  // Words that only start the same way are caught too; words that merely contain them are not.
  only(checkerSays(message({ Text: 'Three tips on zakat.' })), 'ERROR', /advice word/);
  assert.deepEqual(checkerSays(message({ Text: 'A household budget, step by step.' })), []);
});

test('a % or a rupee sign is a WARN, and bank near cooperative is a WARN', () => {
  only(checkerSays(message({ Text: 'Gold is up 5% this month.' })), 'WARN', /% or a rupee/);
  only(checkerSays(message({ Text: 'The nisab today is ₹93,402.' })), 'WARN', /% or a rupee/);
  only(checkerSays(message({ Text: 'Is a cooperative bank halal?' })), 'WARN', /cooperative/);
});

test('the checker and the helper read the same limits and the same file', async () => {
  const { MAX_TITLE, MAX_TEXT, parseMessages } = await import(pathToFileURL(path.join(SITE, 'worker', 'schedule.js')).href);
  const checker = fs.readFileSync(path.join(SITE, 'scripts', 'check_site.py'), 'utf8');
  assert.match(checker, new RegExp('NOTIFY_TITLE_MAX = ' + MAX_TITLE + '\\b'));
  assert.match(checker, new RegExp('NOTIFY_TEXT_MAX = ' + MAX_TEXT + '\\b'));
  // A file the helper reads cleanly is a file the checker finds no block problem in.
  const file = message() + '\n' + message({ When: '2026-12-14 20:30', Open: '/zakat/nisab-today/' });
  assert.deepEqual(parseMessages(file).problems, []);
  assert.deepEqual(checkerSays(file), []);
  // And the real file.
  const real = fs.readFileSync(path.join(SITE, 'worker', 'notifications.txt'), 'utf8');
  assert.deepEqual(checkerSays(real).filter((p) => p.level === 'ERROR'), []);
});
