/* ==========================================================================
   TESTS FOR THE AUTOPILOT — scripts/autopilot/ (step 1.6)
   Run every test with:   node --test tests/

   No website is opened and nothing is saved: the jobs get pretend pages.
   What is checked:
     1. The list of jobs: each has its timer, and each timer its job.
     2. The safety net: what goes live, what is held back, what MAS reads.
     3. The gold rate: a jump waits for a second closing rate.
     4. New videos: the right room, and a title that breaks a rule waits.
     5. The watch on facts: a changed rate tells MAS and changes no page.
     6. The next notifications: enough planned = nothing to do.
     7. The SIP calculator's written-out answer comes out the same again, and
        the fund returns, their date, the factsheets and one bad fund.
     8. The watchman only counts runs that really worked.
     9. The words around each number the jobs change are still on the pages.
   Not published (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const SITE = path.join(__dirname, '..');
const JOBS_FOLDER = path.join(SITE, 'scripts', 'autopilot');
const SCRIPTS_FOLDER = path.join(SITE, 'scripts');
const PYTHON = process.platform === 'win32' ? 'py' : 'python3';

// Runs a few lines of Python that can use the autopilot's files, and gives
// back what they print, read as JSON.
function python(lines, extra, words) {
  const code = 'import sys, json\nsys.path[:0] = [' + JSON.stringify(JOBS_FOLDER) + ', ' + JSON.stringify(SCRIPTS_FOLDER) + ']\n' + lines;
  const out = execFileSync(PYTHON, ['-B', '-c', code, ...(words || [])], { cwd: SITE, encoding: 'utf8', env: { ...process.env, ...extra } });
  return JSON.parse(out.trim().split('\n').pop());
}

// ---------- 1. The list of jobs ----------

test('autopilot: every job has its timer, and every timer is on the list', () => {
  const jobs = python('from jobs import JOBS\nprint(json.dumps(JOBS))');
  const timers = fs.readdirSync(path.join(SITE, '.github', 'workflows')).filter((name) => name.endsWith('.yml'))
    .filter((name) => /\n {2}schedule:/.test(fs.readFileSync(path.join(SITE, '.github', 'workflows', name), 'utf8'))).sort();
  assert.deepEqual(Object.values(jobs).map((job) => job.workflow).sort(), timers);
  for (const [name, job] of Object.entries(jobs)) {
    const timer = fs.readFileSync(path.join(SITE, '.github', 'workflows', job.workflow), 'utf8');
    assert.match(timer, /\n {4}- cron: "[1-9]\d? /, job.workflow + ' has a time, and not on the full hour');
    if (job.command) assert.match(timer, new RegExp('\\n {10}job: ' + name + '\\n'), job.workflow + ' runs the job ' + name);
    // In the timer's own file: GitHub does not list the steps of a shared action.
    assert.match(timer, /\n {6}- name: It worked\n/, job.workflow + ' says when it worked');
    if (job.command) assert.ok(fs.existsSync(path.join(SITE, job.command[1])), job.command[1]);
  }
});

test("autopilot: TODO.md's table has its two marks, and CLAUDE.md the rule", () => {
  const todo = fs.readFileSync(path.join(SITE, 'TODO.md'), 'utf8');
  assert.match(todo, /<!-- AUTOPILOT TABLE START -->\n\| Job \|[\s\S]*<!-- AUTOPILOT TABLE END -->/);
  assert.match(fs.readFileSync(path.join(SITE, 'CLAUDE.md'), 'utf8'), /MAS does no repeating work/);
});

// ---------- 2. The safety net (run.py), in a pretend copy of the site ----------

// A tiny repo with run.py, one job, a pretend checker and a pretend GitHub.
function pretendSite(jobLines, checkerCode) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'autopilot-'));
  const online = path.join(folder, 'online.git');
  const site = path.join(folder, 'site');
  const git = (...words) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...words], { cwd: site, stdio: 'pipe', encoding: 'utf8' });
  fs.mkdirSync(path.join(site, 'scripts', 'autopilot'), { recursive: true });
  fs.mkdirSync(path.join(site, 'tests'));
  for (const name of ['common.py', 'run.py']) fs.copyFileSync(path.join(JOBS_FOLDER, name), path.join(site, 'scripts', 'autopilot', name));
  fs.writeFileSync(path.join(site, 'scripts', 'autopilot', 'jobs.py'),
    'JOBS = {"test": {"name": "The test job", "command": ["python3", "job.py"], "saves": ["number.txt"], "message": "a new number",\n' +
    ' "shows": "The page keeps the old number.", "problem": "The test job did not update", "days": 7}}\n');
  fs.writeFileSync(path.join(site, 'scripts', 'check_site.py'), 'import sys\nprint("ERROR a bad word")\nsys.exit(' + checkerCode + ')\n');
  fs.writeFileSync(path.join(site, 'tests', 'a.test.js'), "require('node:test')('fine', () => {});\n");
  fs.writeFileSync(path.join(site, 'tests', 'index.js'), "require('./a.test.js');\n");
  fs.writeFileSync(path.join(site, 'job.py'), 'import sys\nsys.path.insert(0, "scripts/autopilot")\nfrom common import *\ndef main():\n    ' + jobLines + '\nrun(main)\n');
  fs.writeFileSync(path.join(site, 'number.txt'), 'old\n');
  fs.writeFileSync(path.join(site, '.gitignore'), '__pycache__/\n');
  // Instead of GitHub: write each message into a file.
  fs.appendFileSync(path.join(site, 'scripts', 'autopilot', 'common.py'),
    '\n\ndef open_issue(title, words):\n    open(os.environ["MESSAGES"], "a").write("OPEN " + title + "\\n" + words)\n' +
    '\n\ndef close_issue(title, words, starts_with=False):\n    open(os.environ["MESSAGES"], "a").write("CLOSE " + title + "\\n")\n');
  execFileSync('git', ['init', '--quiet', '--bare', '-b', 'main', online]);
  execFileSync('git', ['init', '--quiet', '-b', 'main', site]);
  git('add', '-A'); git('commit', '-qm', 'start'); git('remote', 'add', 'origin', online); git('push', '-qu', 'origin', 'main');

  const env = { ...process.env, MESSAGES: path.join(folder, 'messages.txt'), GITHUB_OUTPUT: path.join(folder, 'output.txt'), GITHUB_REPOSITORY: 'a/b', GITHUB_RUN_ID: '7', GITHUB_REF_NAME: 'main' };
  delete env.NODE_TEST_CONTEXT;
  const run = spawnSync(PYTHON, ['-B', 'scripts/autopilot/run.py', 'test'], { cwd: site, encoding: 'utf8', env });
  const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
  const result = {
    code: run.status, log: run.stdout + run.stderr, worked: read(env.GITHUB_OUTPUT), messages: read(env.MESSAGES),
    here: read(path.join(site, 'number.txt')),
    online: execFileSync('git', ['--git-dir', online, 'show', 'main:number.txt'], { encoding: 'utf8' }),
  };
  fs.rmSync(folder, { recursive: true, force: true });
  return result;
}

test('safety net: a good new number is saved, and the old message closes', () => {
  const run = pretendSite('write("number.txt", "new\\n")', 0);
  assert.equal(run.online, 'new\n', run.log);
  assert.equal(run.worked, 'worked=true\n');
  assert.equal(run.messages, 'CLOSE The test job did not update\nCLOSE The autopilot broke while running a job: test\n');
});

test('safety net: a strange number keeps the old one, and MAS gets a message with a prompt', () => {
  const run = pretendSite('write("number.txt", "strange\\n")\n    raise LooksWrong("The rate jumped from 100 to 900.")', 0);
  assert.equal(run.online, 'old\n');
  assert.equal(run.here, 'old\n');
  assert.equal(run.worked, 'worked=false\n');
  assert.match(run.messages, /^OPEN The test job did not update\n/);
  assert.match(run.messages, /The rate jumped from 100 to 900\./);
  assert.match(run.messages, /The page keeps the old number\. Nothing wrong went live\./);
  assert.match(run.messages, /```text\n[\s\S]*wait for my "go live"/);
});

test('safety net: a website that is down changes nothing and sends no message', () => {
  const run = pretendSite('write("number.txt", "half\\n")\n    raise NotToday("The page did not open.")', 0);
  assert.equal(run.online, 'old\n');
  assert.equal(run.here, 'old\n');
  assert.equal(run.worked, 'worked=false\n');
  assert.equal(run.messages, '');
});

test('safety net: an ERROR from the checker, or a file the job may not change, stops the save', () => {
  const checker = pretendSite('write("number.txt", "new\\n")', 1);
  assert.equal(checker.online, 'old\n');
  assert.match(checker.messages, /The checker found a mistake in the new pages: ERROR a bad word/);
  const stray = pretendSite('write("number.txt", "new\\n")\n    write("other.txt", "x")', 0);
  assert.equal(stray.online, 'old\n');
  assert.match(stray.messages, /files it may not change: other\.txt/);
});

// ---------- 3. The gold rate ----------

test('gold rate: 15% is the limit, and a bigger jump needs two closing rates in a row', () => {
  const answers = python(`
sys.path.insert(0, "scripts")
from decimal import Decimal as D
import update_prices as u
def ask(new, last, before):
    try: u.check_normal(D(new), D(last), before and D(before), "Gold"); return "live"
    except SystemExit: return "held back"
print(json.dumps([ask("12500", "12400", None), ask("14200", "12400", "12300"), ask("15000", "12400", "12300"),
                  ask("15000", "12400", "14900"), ask("1240", "12400", "12400")]))`);
  assert.deepEqual(answers, ['live', 'live', 'held back', 'live', 'held back']);
});

// ---------- 4. New videos ----------

test("new videos: read from the channel's page, only those above the newest one we have", () => {
  const long = (id, title, ago) => ({ lockupViewModel: { contentId: id, contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', metadata: { lockupMetadataViewModel: { title: { content: title }, rows: [{ content: '99 views' }, { content: ago }] } } } });
  const short = (id, title) => ({ shortsLockupViewModel: { entityId: 'shorts-shelf-item-' + id, overlayMetadata: { primaryText: { content: title } } } });
  const page = (cards) => '<script>var ytInitialData = ' + JSON.stringify({ a: [{ b: cards }] }) + ';</script>';
  const got = python(`
import videos as v
long, short = json.loads(sys.argv[1])
found = v.read_channel_page(long)
v.download = lambda link, tries: '"publishDate":{"simpleText":"27 Nov 2026"}'
other = v.posted_on("ccccccccccc", "").isoformat()
v.download = lambda link, tries: '"publishDate":{"simpleText":"Nov 27, 2026"}'
try: v.newer_than_ours(found, {"zzzzzzzzzzz"}); lost = "no"
except v.LooksWrong: lost = "stopped"
print(json.dumps({"new": v.newer_than_ours(found, {"bbbbbbbbbbb"}), "shorts": v.read_channel_page(short), "lost": lost,
                  "days": [v.posted_on("a", "4d ago").isoformat(), v.posted_on("ccccccccccc", "").isoformat(), other]}))`,
  { AUTOPILOT_TODAY: '2026-12-24' }, [JSON.stringify([page([long('aaaaaaaaaaa', 'New one', '4d ago'), long('bbbbbbbbbbb', 'Old one', '3w ago')]), page([short('ccccccccccc', 'A Short')])])]);
  assert.deepEqual(got.new, [['aaaaaaaaaaa', 'New one', '4d ago']]);
  assert.deepEqual(got.shorts, [['ccccccccccc', 'A Short', '']]);
  assert.equal(got.lost, 'stopped');
  assert.deepEqual(got.days, ['2026-12-20', '2026-11-27', '2026-11-27']);
});

test('new videos: the right room, and a title that breaks a rule is held back', () => {
  const got = python(`
import videos as v
print(json.dumps({"rooms": [v.room_of(t) for t in ["Loan se kaise niklein", "Zakat kaise nikale", "SIP halal hai?"]],
                  "id": v.video_id("https://www.youtube.com/shorts/CtHuvaZdYRs"),
                  "bad": bool(v.words_not_ours("5 best stocks to buy")), "good": bool(v.words_not_ours("Is EPF halal?"))}))`);
  assert.deepEqual(got.rooms, ['riba', 'zakat', 'invest']);
  assert.equal(got.id, 'CtHuvaZdYRs');
  assert.deepEqual([got.bad, got.good], [true, false]);
});

// ---------- 5. The watch on facts ----------

test('facts: a new PPF rate tells MAS once, with old and new, and changes no page', () => {
  const got = python(`
import watch_facts as w
told, wrote = [], []
w.tell = lambda title, what, prompt: told.append([title, what, prompt])
w.write = lambda page, text: wrote.append(page)
ours = w.site_rates()
same = {"ppf": ours["ppf"], "sukanya": ours["sukanya"], "nsc": ours["nsc"], "recurring_deposit": ours["recurring_deposit"]}
state = {}
w.compare_savings(same, state)
quiet, wrote[:] = len(told), []
new = {**same, "ppf": 6.4}
w.compare_savings(new, state)
w.compare_savings(new, state)
print(json.dumps({"quiet": quiet, "told": told, "wrote": wrote, "old": ours["ppf"]}))`);
  assert.equal(got.quiet, 0);
  assert.equal(got.told.length, 1);
  assert.match(got.told[0][1], new RegExp('PPF: 6\\.4% now, /instruments/ppf/ says ' + String(got.old).replace('.', '\\.') + '%'));
  assert.match(got.told[0][2], /wait for my "go live"/);
  assert.deepEqual(got.wrote, []);
});

test("facts: a list that has a takaful company, a new RBI rule and a changed rule book each tell MAS; the first look doesn't", () => {
  const got = python(`
import watch_facts as w
told = []
w.tell = lambda title, what, prompt: told.append(title)
w.write = lambda page, text: None
w.compare_products({"takaful": []}, p := {})
w.compare_rbi({"https://rbi.example/1": "Recovery agents, old"}, r := {})
w.compare_rule_book({"limits": ["25"], "fingerprint": "a"}, b := {})
first = len(told)
w.compare_products({"takaful": ["Example Takaful Ltd"]}, p)
w.compare_rbi({"https://rbi.example/2": "Recovery of loans by banks"}, r)
w.compare_rule_book({"limits": ["33"], "fingerprint": "b"}, b)
print(json.dumps({"first": first, "told": told, "names": w.halal_names("1 Axis Bank 2 Example Islamic Bank 3 Yes Bank")}))`);
  assert.equal(got.first, 0);
  assert.equal(got.told.length, 3);
  assert.match(got.told[0], /^Does this exist now\?/);
  assert.match(got.told[1], /^RBI published something/);
  assert.match(got.told[2], /^NSE changed its Shariah rules/);
  assert.equal(got.names.length, 1);
});

test('facts: on 1 January 2027 MAS gets the prompt for /your-rights/, once', () => {
  const lines = `
import watch_facts as w
told = []
w.tell = lambda title, what, prompt: told.append(title)
state = {}
w.tell_dates(state); w.tell_dates(state)
print(json.dumps(told))`;
  assert.deepEqual(python(lines, { AUTOPILOT_TODAY: '2026-12-31' }), []);
  assert.deepEqual(python(lines, { AUTOPILOT_TODAY: '2027-01-01' }), ["Today RBI's new loan recovery rules start"]);
});

// ---------- 6. The next notifications ----------

test('notifications: only planned when fewer than ten days are left; every waiting message fits the rules', () => {
  const got = python(`
import re, next_notifications as n
wrote = []
n.write = lambda page, text: wrote.append(text)
n.main()
print(json.dumps(wrote))`, { AUTOPILOT_TODAY: '2030-01-01' });
  assert.equal(got.length, 1);
  const added = got[0].match(/When:\s+2030-01-\d\d 21:30/g);
  assert.equal(added.length, 12);
  assert.equal(new Set(added).size, 12);
});

// ---------- 7. The SIP calculator's written-out answer ----------

test('funds: the SIP page is rewritten by the same maths it shows today', () => {
  const got = python(`
import re, datetime, update_funds as f
from common import read
page = read(f.SIP)
rates = [float(re.search(r'data-rate="([\\d.]+)"[^>]*><span class="num">[\\d.]+%</span> ' + name, page).group(1)) for name in ("Nifty500 Shariah", "Nifty 500<")]
as_of = re.search(r'<li id="src-sip-rates">.*?as of <time datetime="([\\d-]+)">', page, re.S).group(1)
end = datetime.date.fromisoformat(as_of)
facts = {**f.index_facts(end), "shariah": {"five_years": rates[0]}, "n500": {"five_years": rates[1]}}
print(json.dumps(f.sip_page(page, facts, end) == page))`);
  assert.equal(got, true);
});

// ---------- The fund numbers (scripts/update_funds.py, fund_factsheets.py) ----------

test('funds: the growth a year is the one the fund houses print', () => {
  const got = python(`
import datetime, update_funds as f
day = datetime.date
print(json.dumps([f.yearly_growth(day(2025, 10, 31), "9.98", day(2026, 10, 30), "9.0819"),
                  f.yearly_growth(day(2025, 10, 31), "10.02", day(2026, 10, 30), "9.63"),
                  f.yearly_growth(day(2021, 10, 31), "100", day(2026, 10, 30), "161.051"),
                  f.fund_returns("New fund", {day(2026, 2, 26): "10", day(2026, 10, 30): "11"}, day(2026, 10, 31))[0]]))`);
  assert.equal(got[0], -9.02);                            // The Wealth Company's factsheet, 31 October 2026
  assert.equal(got[1], -3.9);                             // Quantum's factsheet, 30 October 2026
  assert.equal(got[2], 10);                               // 10% a year for five years
  assert.deepEqual(got[3], { 1: null, 3: null, 5: null }); // younger than one year: "—"
});

test('funds: a jump is held back, and the sentence about the index follows the numbers', () => {
  const got = python(`
import update_funds as f
from common import LooksWrong
def held(now, was):
    try: f.check_against_last({"A": {1: now}}, {"A": {"1": was}})
    except LooksWrong: return True
    return False
print(json.dumps([held(5.0, -4.0), held(40.0, 2.0), held(None, 2.0), held(3.0, None),
                  f.index_sentence((2.0, 1.0), (9.0, 6.0)), f.index_sentence((-6.83, -6.37), (8.81, 6.11))]))`);
  assert.deepEqual(got.slice(0, 4), [false, true, true, false]);
  assert.match(got[4], /both 1 year and 5 years[\s\S]*behind/);
  assert.match(got[5], /Over 1 year,[\s\S]*ahead[\s\S]*Over 5 years, it is [\s\S]*behind/);
});

test('funds: every card on the page has the same end date, and no return is green or red', () => {
  const page = fs.readFileSync(path.join(SITE, 'compare', 'shariah-mutual-funds', 'index.html'), 'utf8');
  const cards = page.split('<!-- FUND CARDS START -->')[1].split('<!-- FUND CARDS END -->')[0];
  assert.equal(cards.match(/<li class="fund-line/g).length, 6);
  // Halal first, then Not halal, each fund that is not halal with its reason (MAS, 25 Dec 2026).
  const [halal, not] = cards.split('fund-group-not');
  assert.equal(halal.match(/chip-pass">&#10003; Halal</g).length, 4);
  assert.doesNotMatch(halal, /chip-not-halal/);
  assert.equal(not.match(/chip-not-halal">&#10007; Not halal</g).length, 2);
  assert.equal(not.match(/class="fund-why"/g).length, 2);
  assert.equal(page.match(/Returns to [\w ]+;/g).length, 1);
  assert.doesNotMatch(cards, /class="bar[^"]*(green|red|pass|fail)/);
  const end = JSON.parse(fs.readFileSync(path.join(SITE, 'data', 'autopilot', 'funds.json'), 'utf8')).returns_to;
  const day = page.match(/<li id="src-returns">[\s\S]*?datetime="([\d-]+)"/)[1];
  assert.equal(day, end);
  assert.ok((Date.now() - Date.parse(end)) / 864e5 >= 30, 'the returns are at least 30 days old');
});

test('factsheets: size, date and fee are read; a picture gives nothing; one bad fund never stops the others', () => {
  const got = python(`
import datetime, fund_factsheets as s
paper = "\\fTata Ethical Fund\\n AUM as on November 30, 2026   \u20b9 3,917.07 Cr\\n Regular plan : BER 1.61%\\n Direct plan : BER  0.60%\\n"
tata = s.HOUSES["Tata Ethical Fund"]
size, day, fee = s.read_paper(paper, tata)
told, wrote = [], []
s.add_news = lambda title, words: told.append(title)
s.write = lambda path, text: wrote.append(text)
s.update_funds.main = lambda: None
def new_numbers(row, paper):
    if "Quantum" in row["name"]: raise s.LooksWrong("its page is a picture")
    if "Nippon" in row["name"]: raise s.NotToday("closed")
    return {**row, "size_crore": "999.00", "size_date": "2027-02-28"}
s.new_numbers = new_numbers
s.main()
lines = wrote[0].splitlines()
print(json.dumps([size, day.isoformat(), fee, s.read_paper("a picture", tata), str(s.day_from("30th Nov\u201826")), told, len(lines),
                  sum("999.00" in line for line in lines)]))`, { AUTOPILOT_TODAY: '2027-03-20' });
  assert.deepEqual(got.slice(0, 5), [3917.07, '2026-11-30', 0.6, null, '2026-11-30']);
  assert.deepEqual(got[5], ['The size and fee of Quantum Ethical Fund could not be read']);
  assert.deepEqual(got.slice(6), [7, 4]);
});

test('factsheets: every fund in data/funds.csv has its factsheet on the list', () => {
  const got = python(`
import fund_factsheets as s, update_funds as f
print(json.dumps([sorted(row["name"] for row in f.read_sheet()), sorted(s.HOUSES)]))`);
  assert.deepEqual(got[0], got[1]);
});

// ---------- 8. The watchman ----------

test('watchman: a run that did not really work does not count, and a quiet job is told', () => {
  const got = python(`
import watchman as w
runs = [{"id": 3, "run_started_at": "2027-02-20T10:00:00Z"}, {"id": 2, "run_started_at": "2027-02-19T10:00:00Z"}, {"id": 1, "run_started_at": "2027-02-10T20:00:00Z"}]
steps = {3: [{"name": "Run the job", "conclusion": "success"}], 2: [{"name": "It worked", "conclusion": "skipped"}], 1: [{"name": "It worked", "conclusion": "success"}]}
def github(method, address, data=None):
    if address.endswith("/jobs"): return {"jobs": [{"steps": steps[int(address.split("/")[-2])]}]}
    if "/runs?" in address: return {"workflow_runs": runs}
    return {"state": state, "created_at": "2026-12-24T00:00:00Z", "html_url": "https://github.example/timer"}
told = []
w.github, w.open_issue = github, lambda title, words: told.append([title, words])
state = "active"
day = w.look_at("videos").isoformat()
quiet = len(told)
state = "disabled_inactivity"
w.look_at("videos")
print(json.dumps([day, quiet, told]))`, { AUTOPILOT_TODAY: '2027-02-20' });
  assert.equal(got[0], '2027-02-11');                    // 20:00 UTC is already the next day in India
  assert.equal(got[1], 1);
  assert.match(got[2][0][1], /has not worked for 9 days: New YouTube videos\. The last time was 11 February 2027/);
  assert.match(got[2][1][1], /switched off the timer[\s\S]*Enable workflow/);
});

// ---------- 9. The landmarks on the pages ----------
// The monthly and quarterly jobs find each number by the words around it.
// Change those words and the job would stop, weeks later. This test says so
// the same minute: the pretend numbers must fit into today's pages.

test('landmarks: the monthly and quarterly jobs still find every number on the pages', () => {
  const got = python(`
import datetime
import update_funds as f, nse_month as n
from common import read

month = {"day": datetime.date(2031, 5, 30), "count": 199, "companies": 502, "by_count": "39.6", "by_value": "28.8", "infy_all": "1.11",
         "infy_shariah": "3.33", "fin_all": "31.11", "fin_shariah": "0.22", "power": "0.33", "squares": 145,
         "bars": [("Sector " + letter, share) for letter, share in zip("ABCDEFGH", (20, 15, 12, 9, 8, 32, 0.22, 0.33))],
         "total": "99.99", "it_names": ["Infosys", "TCS", "Wipro"], "it_share": "14.44"}
pages = {page: change(read(page), month) for page, change in n.PAGES.items()}

end = datetime.date(2031, 3, 31)
sheet = f.read_sheet()
returns = {row["name"]: {1: -4.44, 3: 5.55, 5: None} for row in sheet}
navs = {row["name"]: [(end, "12.3400"), (end, "11.0000")] for row in sheet}
facts = {"as_of": "2031-03-31", "n500": {"one_year": 3.0, "five_years": 9.0, "financial_services": "31.40"},
         "shariah": {"one_year": 1.0, "five_years": 7.0, "financial_services": "0.20"}}
compare = f.compare_page(read(f.COMPARE), sheet, returns, navs, end, facts, facts)
sip = f.sip_page(read(f.SIP), facts, end)
print(json.dumps([all("2031" in pages[page] for page in ("halal-stocks/index.html", "methodology/index.html", "index.html")),
                  "12.34 (31-03-2031) | 11 (31-03-2031)" in compare, compare.count("31 March 2031") >= 6 and "2026</time>. Each" not in compare, 'data-rate="7.00"' in sip]))`);
  assert.deepEqual(got, [true, true, true, true]);
});
