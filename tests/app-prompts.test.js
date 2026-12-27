/* ==========================================================================
   TESTS FOR THE INSTALL AND NOTIFICATION CARDS — assets/app-prompts.js
   (9 Dec 2026)
   Run every test with:   node --test tests/

   The cards decide for themselves when to show. That decision is one plain
   function, chooseCard(), which only reads facts about the phone and the
   page, and what the phone remembers. Here it is tried in every situation.
   What is checked:
     1. The install card: never on arrival, never after the first tool result;
        only after the second one (step 6.1). Notifications: after 3 pages.
     2. Android: the Install card, once the browser has offered the install
        (and never without that offer).
     3. iPhone in Safari: the steps card, never the notification card.
     4. The installed app: only the notification card, and only when the
        helper has notifications switched on and this phone has not got them.
     5. A computer or Android browser that cannot install: notifications
        after the install card has had its turn.
     6. Never: inside Instagram and the like, offline, on a form page, a
        second card in the same visit, inside the 3-day gap, after "Never".
     7. Never to someone who already installed, already turned notifications
        on, or whose phone has blocked them.
     8. The pages, the settings and the words: the blocked pages are real
        pages; a closed install card stays away 30 days, every time; the
        notification card 14 days, then 45, then never.
     9. The wiring: site.js catches the install offer early and loads this
        file; the helper knows the six counter names the cards send; the
        /app/ page has the box the script fills in.
    10. The Riba Check popup: on the first visit, never more than twice in
        any 7 days, never to someone who has their result, and never on the
        pages where it does not belong.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const AppPrompts = require('../assets/app-prompts.js');
const SITE = path.join(__dirname, '..');
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);
const DAY = 24 * 60 * 60 * 1000;

// A phone and a page, as readFacts() would describe them. `changes` replaces parts.
function facts(changes) {
  return Object.assign({
    installed: false, ios: false, inApp: false, online: true, blockedPage: false,
    installOffer: false, canPush: true, permission: 'default',
    pushReady: true, subscribed: false, shownThisVisit: false,
    afterToolResult: false,
  }, changes || {});
}

// What the phone remembers. `changes` replaces parts.
function memory(changes) {
  return Object.assign(AppPrompts.newMemory(), { pages: 5 }, changes || {});
}

const choose = (f, m) => AppPrompts.chooseCard(f, m, NOW);

// The same phone, a moment after a tool showed its answer; and a visitor who
// has now seen two answers.
const afterResult = (changes) => facts(Object.assign({ afterToolResult: true }, changes || {}));
const twoResults = (changes) => memory(Object.assign({ results: 2 }, changes || {}));


/* 1. NEVER AT THE START =================================================== */

test('a reader who has opened one page sees no card, on any kind of phone', () => {
  const first = memory({ pages: 1 });
  assert.equal(choose(facts({ installOffer: true }), first), null);
  assert.equal(choose(facts({ ios: true }), first), null);
  assert.equal(choose(facts({ installed: true }), first), null);
  assert.equal(choose(facts({}), first), null);
});

test('the install card comes after the second tool result, never on arrival', () => {
  assert.equal(AppPrompts.SETTINGS.resultsBeforeInstall, 2);
  for (const phone of [{ installOffer: true }, { ios: true, canPush: false }]) {
    const card = phone.ios ? 'install-ios' : 'install-android';
    // Arrival: pages opened, even many of them, are not a reason.
    assert.notEqual(choose(facts(phone), memory({ pages: 50, results: 9 })), card, 'not while only reading');
    assert.equal(choose(afterResult(phone), memory({ results: 1 })), null, 'not after the first result');
    assert.equal(choose(afterResult(phone), memory({ results: 2 })), card, 'after the second');
    assert.equal(choose(afterResult(phone), memory({ results: 7 })), card, 'and after a later one');
  }
});

test('the notification card waits for 3 pages, and never comes straight after a result', () => {
  assert.equal(AppPrompts.SETTINGS.pagesBeforeNotify, 3);
  assert.equal(choose(facts({ installed: true }), memory({ pages: 2 })), null);
  assert.equal(choose(facts({ installed: true }), memory({ pages: 3 })), 'notify');
  assert.equal(choose(afterResult({ installed: true }), twoResults()), null);
});


/* 2. ANDROID ============================================================== */

test('Android: the Install card, but only once the browser has made its install offer', () => {
  assert.equal(choose(afterResult({ installOffer: true }), twoResults()), 'install-android');
  assert.equal(choose(afterResult({ installOffer: false }), twoResults()), null, 'no offer: nothing to install');
});


/* 3. IPHONE =============================================================== */

test('iPhone in Safari: the steps card; notifications are never offered there', () => {
  assert.equal(choose(afterResult({ ios: true, canPush: false }), twoResults()), 'install-ios');
  // Even if the phone claimed it could, Apple allows notifications only from the Home Screen.
  assert.equal(choose(afterResult({ ios: true, canPush: true }), twoResults()), 'install-ios');
  assert.equal(choose(facts({ ios: true, canPush: true }), twoResults()), null);
});

test('iPhone, installed: only the notification card', () => {
  assert.equal(choose(facts({ ios: true, installed: true }), memory()), 'notify');
  assert.equal(choose(facts({ ios: true, installed: true, canPush: false }), memory()), null);
});


/* 4. THE INSTALLED APP ==================================================== */

test('installed app: the notification card needs the helper switched on, and no notifications yet', () => {
  assert.equal(choose(facts({ installed: true }), memory()), 'notify');
  assert.equal(choose(facts({ installed: true, pushReady: false }), memory()), null, 'helper not set up: no card at all');
  assert.equal(choose(facts({ installed: true, subscribed: true }), memory()), null, 'already on');
  assert.equal(choose(facts({ installed: true, canPush: false }), memory()), null, 'this browser cannot');
  assert.equal(choose(afterResult({ installed: true, installOffer: true }), twoResults()), null, 'never an install card inside the app');
});


/* 5. A BROWSER THAT CANNOT INSTALL ======================================== */

test('a browser with no install offer gets the notification card; with the helper off, nothing', () => {
  assert.equal(choose(facts({}), memory()), 'notify');
  assert.equal(choose(facts({ pushReady: false }), memory()), null);
  assert.equal(choose(facts({ canPush: false }), memory()), null);
});


/* 6. NEVER ================================================================ */

test('never inside another app\'s browser, offline, on a form page, or twice in a visit', () => {
  for (const changes of [{ inApp: true }, { online: false }, { blockedPage: true }, { shownThisVisit: true }]) {
    assert.equal(choose(afterResult({ installOffer: true, ...changes }), twoResults()), null, JSON.stringify(changes));
    assert.equal(choose(facts({ installed: true, ...changes }), memory()), null, JSON.stringify(changes));
    assert.equal(choose(afterResult({ ios: true, ...changes }), twoResults()), null, JSON.stringify(changes));
  }
});

test('after any card, none for 3 days', () => {
  assert.equal(AppPrompts.SETTINGS.daysBetweenCards, 3);
  const justShown = twoResults({ anyUntil: NOW + 3 * DAY });
  assert.equal(choose(afterResult({ installOffer: true }), justShown), null);
  assert.equal(AppPrompts.chooseCard(afterResult({ installOffer: true }), justShown, NOW + 3 * DAY), 'install-android');
});


/* 7. NEVER TO SOMEONE WHO ALREADY ANSWERED ================================ */

test('already installed: no install card, ever', () => {
  assert.equal(choose(afterResult({ installOffer: true }), twoResults({ installDone: true })), null);
  assert.equal(choose(afterResult({ ios: true }), twoResults({ installDone: true })), null);
});

test('notifications blocked by the phone: never asked; waiting or "never": not asked', () => {
  assert.equal(choose(facts({ installed: true, permission: 'denied' }), memory()), null);
  assert.equal(choose(facts({ installed: true }), memory({ notifyUntil: NOW + DAY })), null);
  assert.equal(choose(facts({ installed: true }), memory({ notifyUntil: AppPrompts.NEVER })), null);
  assert.equal(choose(facts({ installed: true }), memory({ notifyUntil: NOW - 1 })), 'notify');
});


/* 8. THE PAGES, THE SETTINGS, THE WORDS =================================== */

test('every blocked page is a real page of the site', () => {
  for (const address of AppPrompts.BLOCKED_PAGES) {
    const file = path.join(SITE, address === '/' ? 'index.html' : address.slice(1) + 'index.html');
    assert.ok(fs.existsSync(file), address + ' is not a page');
  }
  // The forms and legal pages are on the list.
  for (const address of ['/ask/', '/join/', '/newsletter/', '/privacy/', '/disclaimer/', '/app/']) {
    assert.ok(AppPrompts.BLOCKED_PAGES.includes(address), address);
  }
});

test('the install card, closed: away for 30 days, however often it is closed', () => {
  assert.equal(AppPrompts.SETTINGS.daysToWaitInstall, 30);
  const closed = twoResults({ installNo: 4, installUntil: NOW + 30 * DAY });
  const offer = afterResult({ installOffer: true });
  assert.equal(AppPrompts.chooseCard(offer, closed, NOW + 30 * DAY - 1), null);
  assert.equal(AppPrompts.chooseCard(offer, closed, NOW + 30 * DAY), 'install-android');
  const source = fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8');
  assert.match(source, /memory\.installUntil = Date\.now\(\) \+ SETTINGS\.daysToWaitInstall \* DAY;/);
});

test('the notification card, closed: 14 days, then 45, then never', () => {
  assert.deepEqual(AppPrompts.SETTINGS.daysToWait, [14, 45]);
  const source = fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8');
  assert.match(source, /SETTINGS\.daysToWait\[memory\.notifyNo - 1\]/);
  assert.match(source, /: NEVER;/);
});

test('the reader must stay a while and scroll before the notification card shows', () => {
  assert.ok(AppPrompts.SETTINGS.secondsOnPage >= 8, 'a few seconds at least');
  assert.ok(AppPrompts.SETTINGS.scrollPart >= 0.5 && AppPrompts.SETTINGS.scrollPart < 1, 'well down the page');
});

test('the notification card promises "one a day at most", and the checker keeps that promise', () => {
  const source = fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8');
  assert.match(source, /One a day at most\./);
  const checker = fs.readFileSync(path.join(SITE, 'scripts', 'check_site.py'), 'utf8');
  assert.match(checker, /NOTIFY_PER_DAY_MAX = 1\b/);
});

test('the cards use no advice words and name no board, school or mufti', () => {
  const source = fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8');
  const words = source.slice(source.indexOf('var CARDS = {'), source.indexOf('// The card now on the screen'));
  for (const bad of ['buy', 'sell', 'recommend', 'guarantee', 'Hanafi', 'Deoband', 'mufti']) {
    assert.ok(!new RegExp('\\b' + bad, 'i').test(words), bad);
  }
});


/* 9. THE WIRING =========================================================== */

test('site.js catches the install offer early, loads the cards, and shares its counter', () => {
  const site = fs.readFileSync(path.join(SITE, 'assets', 'site.js'), 'utf8');
  assert.match(site, /addEventListener\('beforeinstallprompt'/);
  assert.match(site, /window\.installOffer = event/);
  assert.match(site, /script\.src = '\/assets\/app-prompts\.js'/);
  assert.match(site, /window\.pvCount = count/);
  // The tools tell the install card that a result is on the screen (step 6.1).
  assert.match(site, /new CustomEvent\('tool-result'\)|new Event\('tool-result'\)/);
  assert.match(fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8'), /addEventListener\('tool-result'/);
});

test('every counter name the cards and sw.js send is one the helper accepts', () => {
  const helper = fs.readFileSync(path.join(SITE, 'worker', 'index.js'), 'utf8');
  const allowed = helper.slice(helper.indexOf('const COUNT_NAMES = ['), helper.indexOf('];', helper.indexOf('const COUNT_NAMES = [')));
  const sent = new Set();
  const cards = fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8');
  const worker = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8');
  for (const source of [cards, worker]) {
    for (const found of source.matchAll(/count\('([a-z_]+)'\)|name: '([a-z_]+)'/g)) sent.add(found[1] || found[2]);
    for (const found of source.matchAll(/'(install_shown|notify_shown|rck_pop)'/g)) sent.add(found[1]);
  }
  assert.ok(sent.size >= 5, 'found ' + [...sent].join(', '));
  for (const name of sent) assert.ok(allowed.includes('"' + name + '"'), name + ' is not in COUNT_NAMES');
});

test('/app/ has the box the script fills in: a status line, a button, hidden until it knows', () => {
  const page = fs.readFileSync(path.join(SITE, 'app', 'index.html'), 'utf8');
  assert.match(page, /<section[^>]*id="notifications"[^>]*data-notify-box[^>]*hidden/);
  assert.match(page, /data-notify-status/);
  assert.match(page, /data-notify-button/);
  assert.ok(!/It asks for nothing/.test(page), 'the old claim of no notification permission is gone');
});

test('sw.js shows a notification for every push, even one it cannot read', () => {
  const worker = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8');
  assert.match(worker, /addEventListener\('push'/);
  assert.match(worker, /addEventListener\('notificationclick'/);
  assert.match(worker, /addEventListener\('pushsubscriptionchange'/);
  // The plain note comes first and is replaced only by what could be read.
  assert.match(worker, /var note = \{ title: 'Purevesting'/);
  assert.match(worker, /event\.waitUntil\(self\.registration\.showNotification/);
  // A tapped notification can only open a page of this site.
  assert.match(worker, /full\.origin === self\.location\.origin/);
});


/* 10. THE RIBA CHECK POPUP ================================================ */

const popupFacts = (changes) => Object.assign({ blockedPage: false, hasResult: false, shownThisVisit: false, online: true }, changes || {});

test('the Riba Check popup: yes on the first visit; then it waits for its date', () => {
  assert.equal(AppPrompts.ribaPopupDue(popupFacts(), 0, NOW), true);
  assert.equal(AppPrompts.ribaPopupDue(popupFacts(), NOW + 1, NOW), false);
  assert.equal(AppPrompts.ribaPopupDue(popupFacts(), NOW, NOW), true);
});

test('the Riba Check popup: never offline, twice in a visit, on a blocked page, or to someone with a result', () => {
  for (const changes of [{ blockedPage: true }, { hasResult: true }, { shownThisVisit: true }, { online: false }]) {
    assert.equal(AppPrompts.ribaPopupDue(popupFacts(changes), 0, NOW), false, JSON.stringify(changes));
  }
});

test('someone who opens the site every hour sees the popup at most twice in any 7 days', () => {
  const HOUR = DAY / 24;
  const wait = AppPrompts.SETTINGS.ribaDaysBetween * DAY;
  const shown = [];
  let until = 0;
  for (let now = NOW; now < NOW + 60 * DAY; now += HOUR) {
    if (AppPrompts.ribaPopupDue(popupFacts(), until, now)) { shown.push(now); until = now + wait; }
  }
  assert.ok(shown.length >= 8, 'it does come back');
  for (const start of shown) {
    assert.ok(shown.filter((t) => t >= start && t < start + 7 * DAY).length <= 2);
  }
  assert.ok(AppPrompts.SETTINGS.ribaDaysAfterClose >= 7, 'closed: once a week at most');
});

test('the Riba Check popup stays off forms, legal pages, its own pages, the map and /stop-the-genocide/', () => {
  for (const address of ['/ask/', '/join/', '/privacy/', '/riba-check/', '/result/', '/plan/', '/map/', '/map/kerala/kochi/', '/stop-the-genocide/']) {
    assert.equal(AppPrompts.isRibaBlocked(address), true, address);
  }
  for (const address of ['/', '/start/', '/loan-calculator/', '/instruments/epf/']) {
    assert.equal(AppPrompts.isRibaBlocked(address), false, address);
  }
  for (const address of AppPrompts.RIBA_BLOCKED_PAGES) {
    assert.ok(fs.existsSync(path.join(SITE, address.slice(1), 'index.html')), address + ' is not a page');
  }
});

test('the popup looks for the same note that the result page keeps, and leads to /riba-check/', () => {
  const source = fs.readFileSync(path.join(SITE, 'assets', 'app-prompts.js'), 'utf8');
  const RibaMemory = require('../assets/tools/riba-memory.js');
  assert.ok(source.includes("getItem('" + RibaMemory.KEY + "')"));
  assert.ok(source.includes('href="/riba-check/?from=popup"'));
});
