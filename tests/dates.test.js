/* ==========================================================================
   THE 30-DAY RULE, in the same run as every other test (step 4.2)
   The tests themselves are in tests/test_dates.py, in Python like the script
   they test (scripts/dates.py). This file only starts them, so that
   "node --test tests/" and the autopilot never forget them.
   Not published (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const PYTHON = process.platform === 'win32' ? 'py' : 'python3';

test('dates: a return ends on the latest month-end that is at least 30 days old', () => {
  const run = spawnSync(PYTHON, ['-B', path.join(__dirname, 'test_dates.py')], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});
