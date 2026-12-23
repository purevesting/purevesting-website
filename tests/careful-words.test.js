/* ==========================================================================
   TESTS FOR THE "BARE MINIMUM CAUTION" RULE — scripts/check_site.py
   (step 2.9, 23 Dec 2026; CLAUDE.md, "Never" rule 10)
   Run every test with:   node --test tests/

   What is checked:
     1. The checker finds a careful line: across a line break, with a curly
        apostrophe or none, and inside comment marks (a part switched off).
     2. It finds a tick that must be ticked before a form sends, and lets
        every other tick through.
     3. It lets the words that must stay through: the one line under the Ask
        form, "Not a bank…", and the views of scholars.
     4. The Ask form has no tick that a person can see.
   Needs python3. Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');

// What the checker finds in `text`: [[line, words, is it a tick?], …].
function found(text) {
  const program = 'import sys, json; sys.path.insert(0, "scripts"); import check_site; '
    + 'print(json.dumps(check_site.careful_places(sys.stdin.read())))';
  const answer = spawnSync('python3', ['-B', '-c', program], { cwd: SITE, input: text, encoding: 'utf8' });
  assert.equal(answer.status, 0, answer.stderr);
  return JSON.parse(answer.stdout);
}

test('a careful line is found, also over a line break and inside comment marks', () => {
  assert.deepEqual(found('<p>Hello</p>\n<p>Ask a scholar\n   you trust.</p>').map((one) => one[0]), [2, 2]);
  assert.equal(found('<!-- <p>Your numbers stay on this phone.</p> -->').length, 1);
  assert.equal(found("text: 'Your address is never sold.'").length, 1);
  assert.equal(found('Listed · not checked yet').length, 1);
});

test('a tick that must be ticked is found; other ticks are fine', () => {
  assert.deepEqual(found('<input type="checkbox" name="agree" required>').map((one) => one[2]), [true]);
  assert.deepEqual(found('<input required\n type="checkbox">').map((one) => one[2]), [true]);
  assert.deepEqual(found('<input type="checkbox" id="runs-business"><input type="email" required>'), []);
});

test('the words that stay are let through', () => {
  assert.deepEqual(found('I may answer it on the site, without your name.'), []);
  assert.deepEqual(found('Not a bank. Savings here are not insured.'), []);
  assert.deepEqual(found('Most scholars say zakat is due. Some scholars say it is not.'), []);
});

test('the Ask form shows no tick, and one small line under the button', () => {
  const page = fs.readFileSync(path.join(SITE, 'ask', 'index.html'), 'utf8');
  const ticks = page.match(/<input type="checkbox"[^>]*>/g) || [];
  assert.ok(ticks.every((tick) => tick.includes('name="botcheck"') && tick.includes('display: none')), 'only the hidden trap for robots');
  assert.equal(page.split('I may answer it on the site, without your name.').length, 2, 'said once');
});
