/* ==========================================================================
   TESTS FOR THE PLACES CHECKER (scripts/check_places.py, step 3.1).
   Run all tests:  node --test tests/

   Nothing here goes on the internet: each test gives the script a made-up
   official list and looks at the badge it decides. Not published on the site.
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');

// Runs a few lines of Python with check_places loaded as "c", and gives back what they put in "out".
function python(lines) {
  const code = 'import sys, json\nsys.dont_write_bytecode = True\n'
    + 'sys.path.insert(0, ' + JSON.stringify(path.join(SITE, 'scripts')) + ')\n'
    + 'import check_places as c\n' + lines + '\nprint(json.dumps(out))';
  const result = spawnSync('python3', ['-c', code], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout.trim().split('\n').pop());
}

// A place, a made-up list, and the answer of check_one_place.
const PLACE = {
  name: 'Noor Society', official_name: 'Noor Co-operative Credit Society Ltd.', type: 'cooperative', state: 'Telangana',
  city: 'Hyderabad', registration_number: 'TS/HYD/12-A', badge: 'Listed', checked_on: '', checked_how: '', slug: 'noor-society', hidden: '',
};
const RECORD = { name: 'NOOR COOPERATIVE CREDIT SOCIETY LIMITED', number: 'TS HYD 12 A', status: 'Active', address: 'Malakpet, Hyderabad' };

function check(place, records) {
  const list = records === 'shut'
    ? 'the_list = c.ShutList("the test list", "no answer")'
    : 'class L:\n  title = "the test list"\n  def find(self, place): return json.loads(' + JSON.stringify(JSON.stringify(records)) + ')\nthe_list = L()';
  return python(list + '\nout = c.check_one_place(json.loads(' + JSON.stringify(JSON.stringify({ ...PLACE, ...place }))
    + '), [the_list], "2026-12-22")');
}

test('the same name and number, written a little differently: Registered, with the day and the list', () => {
  assert.deepEqual(check({}, [RECORD]), {
    badge: 'Registered · checked online', checked_on: '2026-12-22', checked_how: 'Its name and registration match the test list.',
  });
});

test('nothing found, another number, another name or a closed society: Listed', () => {
  const cases = [[], [{ ...RECORD, number: 'TS/HYD/99' }], [{ ...RECORD, name: 'NOOR SOCIETY OF PUNE' }], [{ ...RECORD, status: 'Strike Off' }]];
  cases.forEach((records) => assert.equal(check({}, records).badge, 'Listed'));
});

test('no number in the sheet: the city must match too', () => {
  assert.equal(check({ registration_number: '' }, [RECORD]).badge, 'Registered · checked online');
  assert.equal(check({ registration_number: '' }, [{ ...RECORD, address: 'Pune' }]).badge, 'Listed');
});

test('"Visited by Moin" is never touched, whatever the list says', () => {
  assert.equal(check({ badge: 'Visited by Moin' }, [RECORD]), null);
  assert.equal(check({ badge: 'Visited by Moin' }, []), null);
});

test('a government office, and a badge that came with the research, are not looked up here', () => {
  const lists = (change) => python('out = len(c.lists_for(json.loads(' + JSON.stringify(JSON.stringify({ ...PLACE, ...change })) + '), 1, 2))');
  assert.equal(lists({}), 1);
  assert.equal(lists({ type: 'government' }), 0);
  assert.equal(lists({ checked_how: 'Its name and number match an official record.' }), 0);
  assert.equal(python('out = c.check_one_place(json.loads(' + JSON.stringify(JSON.stringify(PLACE)) + '), [], "2026-12-22")'), null);
});

test('a list that does not open: a badge already there stays; a listed place says so', () => {
  assert.equal(check({ badge: 'Registered · checked online' }, 'shut'), null);
  assert.match(check({}, 'shut').checked_how, /did not open/);
});

test('a list that opens but no longer shows the place takes the badge back', () => {
  assert.equal(check({ badge: 'Registered · checked online' }, []).badge, 'Listed');
});

test('the company register: read from an answer like data.gov.in gives; an odd answer counts as shut', () => {
  const out = python(`
answer = {"records": [{"CompanyName": "NOOR FOUNDATION", "CIN": "U1", "CompanyStatus": "Active", "Registered_Office_Address": "Hyderabad"}]}
asked = []
def fake(address):
    asked.append(address)
    return json.dumps(answer)
c.open_page = fake
found = c.CompanyRegister().find({"name": "Noor Foundation", "official_name": ""})
answer = {"records": []}
def shut(work):
    try: work(); return False
    except c.ListDidNotOpen: return True
empty = shut(c.CompanyRegister().open)
c.open_page = lambda address: "<html>type the letters</html>"
out = {"found": found, "asked": asked[0], "empty": empty, "page": shut(c.CompanyRegister().open)}`);
  assert.equal(out.found[0].number, 'U1');
  assert.match(out.asked, /filters%5BCompanyName%5D=NOOR\+FOUNDATION/);
  assert.ok(out.empty, 'a register that does not show a well-known company is not working');
  assert.ok(out.page, 'a page that asks for letters is not a list');
});

test('the cooperative database (made-up page): name and number must be on the same row', () => {
  const out = python(`
c.SECONDS_BETWEEN_PAGES = 0
page = "<table><tr><th>Name</th></tr><tr><td>1</td><td>Noor Co-operative Credit Society Ltd</td><td>TS/HYD/12-A</td></tr><tr><td>2</td><td>Other Society</td><td>TS/HYD/7</td></tr></table>"
c.open_page = lambda address: page if address.endswith("page=1") else "<p>no more</p>"
place = ${JSON.stringify(PLACE)}
def badge(number):
    return c.check_one_place(dict(place, registration_number=number), [c.CooperativeDatabase()], "2026-12-22")["badge"]
out = [badge("TS/HYD/12-A"), badge("TS/HYD/7")]`);
  assert.deepEqual(out, ['Registered · checked online', 'Listed']);
});

test('the sheet is written back with every column, comma and quote kept', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'places-')), 'places.csv');
  fs.copyFileSync(path.join(SITE, 'data', 'places.csv'), file);
  python(`from pathlib import Path
file = Path(${JSON.stringify(file)})
c.write_sheet(file, *c.read_sheet(file))
out = 1`);
  assert.equal(fs.readFileSync(file, 'utf8'), fs.readFileSync(path.join(SITE, 'data', 'places.csv'), 'utf8'));
});


/* --------------------------------------------------------------------------
   THE 3-MONTH RE-CHECK (step 3.2)
   -------------------------------------------------------------------------- */

test('re-check: a list that did not open changes nothing, for a listed place too', () => {
  const out = python('row = ' + JSON.stringify(PLACE) + `
out = c.check_one_place(row, [c.ShutList("the test list", "no answer")], "2027-01-05", keep_if_shut=True)`);
  assert.equal(out, null);
});

test('re-check: a place that left the list is hidden, once; a new badge is news; no change is no news', () => {
  const out = python('place = ' + JSON.stringify(PLACE) + `
def run(before, after, hidden=""):
    row = dict(place, badge=before, hidden=hidden)
    change = c.put_result_in(row, {"badge": after, "checked_on": "2027-01-05", "checked_how": "x"}, "2027-01-05")
    return [change and change["what"], row["hidden"]]
out = [run(c.REGISTERED, c.LISTED), run(c.LISTED, c.REGISTERED), run(c.LISTED, c.LISTED), run(c.LISTED, c.REGISTERED, "by hand")]`);
  assert.deepEqual(out, [
    ['hidden', '2027-01-05: the official list no longer shows it'], ['badge', ''], [null, ''], ['badge', 'by hand'],
  ]);
});

test('re-check: the note to MAS names the places, and there is no note when nothing changed', () => {
  const out = python(`out = [c.make_report([{"place": "noor-society", "what": "hidden", "detail": "d"}], ["amal-trust"], "2027-01-05"), c.make_report([], [], "2027-01-05"),
      c.make_report([], ["amal-trust"], "2027-01-05", False)]`);
  assert.equal(out[2].title, '', 'a list that did not open is only told on the last of the five days');
  assert.match(out[0].title, /1 hidden, 0 changed badge, 1 not looked up/);
  assert.match(out[0].words, /- noor-society[\s\S]*did not open[\s\S]*- amal-trust/);
  assert.equal(out[1].title, '');
});
