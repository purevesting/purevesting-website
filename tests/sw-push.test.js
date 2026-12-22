/* ==========================================================================
   TESTS FOR THE NOTIFICATION PART OF sw.js (9 Dec 2026)
   Run every test with:   node --test tests/

   sw.js is the small program a phone wakes up when a notification arrives.
   Here the real file is run on this computer with a pretend phone around it
   (a pretend "self" that remembers what it was asked to do).
   What is checked:
     1. A push shows exactly one notification, with the title and words that
        were sent, and remembers the page to open.
     2. A push that cannot be read STILL shows a plain notification (a push
        that shows nothing gets the site's permission taken away by iPhones
        and Chrome).
     3. Overlong words are cut; a page address from another website,
        "//" or "javascript:" becomes the home page.
     4. Tapping closes the notification, counts one "notify_open" (only the
        page's address, nothing else), and opens the page: in the window
        that is already open if there is one, else in a new one.
     5. If the phone cannot move an open window, a new one is opened.
     6. When the browser changes the phone's address by itself, a new one is
        made with the same key and sent to the helper as "quiet".
     7. The old behaviour is untouched: /api/ and /result/ are never saved.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const ORIGIN = 'https://purevesting.com';

// Runs sw.js around a pretend phone. Gives { handlers, shown, opened, posts, windows }.
function runServiceWorker(windows) {
  const handlers = {};
  const shown = [];
  const opened = [];
  const posts = [];
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (name, handler) => { handlers[name] = handler; },
    skipWaiting: () => Promise.resolve(),
    registration: {
      showNotification: (title, options) => { shown.push({ title, options }); return Promise.resolve(); },
      pushManager: { subscribe: async (options) => ({ toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/new', keys: { p256dh: 'p', auth: 'a' } }), options }) },
    },
    clients: {
      matchAll: async () => windows || [],
      openWindow: async (address) => { opened.push(address); return {}; },
      claim: () => Promise.resolve(),
    },
  };
  const context = vm.createContext({
    self, URL, Promise, setTimeout, console, JSON, Object,
    fetch: async (address, init) => { posts.push({ address, init }); return { ok: true, status: 204 }; },
    caches: { keys: async () => [], open: async () => ({ put: async () => {} }), match: async () => undefined },
    Response: class { static error() { return {}; } },
    Request: class {},
  });
  vm.runInContext(SOURCE, context);
  return { handlers, shown, opened, posts };
}

// An event that remembers what it was told to wait for.
function pushEvent(data) {
  const waiting = [];
  return { data, waiting, waitUntil: (promise) => waiting.push(promise) };
}
const jsonData = (value) => ({ json: () => value });


test('a push shows one notification with the words that were sent, and keeps the page to open', async () => {
  const phone = runServiceWorker();
  const event = pushEvent(jsonData({ title: 'Is EPF halal?', body: 'The short answer.', url: '/instruments/epf/' }));
  phone.handlers.push(event);
  await Promise.all(event.waiting);
  assert.equal(phone.shown.length, 1);
  assert.equal(phone.shown[0].title, 'Is EPF halal?');
  assert.equal(phone.shown[0].options.body, 'The short answer.');
  assert.equal(phone.shown[0].options.data.url, ORIGIN + '/instruments/epf/');
  assert.equal(phone.shown[0].options.icon, '/favicon-192.png');
});

test('a push that cannot be read, or has no data, still shows a plain notification', async () => {
  for (const data of [null, undefined, { json: () => { throw new Error('not json'); } }, jsonData('just text'), jsonData({}), jsonData({ title: 5, body: [] })]) {
    const phone = runServiceWorker();
    const event = pushEvent(data);
    phone.handlers.push(event);
    await Promise.all(event.waiting);
    assert.equal(phone.shown.length, 1, 'a push must always show something');
    assert.equal(phone.shown[0].title, 'Purevesting');
    assert.equal(phone.shown[0].options.data.url, ORIGIN + '/');
  }
});

test('overlong words are cut, and a page address from another website becomes the home page', async () => {
  const phone = runServiceWorker();
  const long = pushEvent(jsonData({ title: 'T'.repeat(200), body: 'B'.repeat(500), url: '/zakat/' }));
  phone.handlers.push(long);
  await Promise.all(long.waiting);
  assert.equal(phone.shown[0].title.length, 80);
  assert.equal(phone.shown[0].options.body.length, 200);

  for (const url of ['https://evil.example/x', '//evil.example/x', 'javascript:alert(1)', 'data:text/html,hi', 'http://purevesting.com.evil.example/']) {
    const other = runServiceWorker();
    const event = pushEvent(jsonData({ title: 't', body: 'b', url }));
    other.handlers.push(event);
    await Promise.all(event.waiting);
    assert.equal(other.shown[0].options.data.url, ORIGIN + '/', url);
  }
  // A page of this site, with a #part and a ?query, is kept whole.
  const part = runServiceWorker();
  const kept = pushEvent(jsonData({ title: 't', body: 'b', url: '/app/#notifications' }));
  part.handlers.push(kept);
  await Promise.all(kept.waiting);
  assert.equal(part.shown[0].options.data.url, ORIGIN + '/app/#notifications');
});

test('a tap closes the note, counts one notify_open with only the page, and opens a new window if none is open', async () => {
  const phone = runServiceWorker([]);
  let closed = false;
  const tap = { notification: { close: () => { closed = true; }, data: { url: ORIGIN + '/zakat/nisab-today/' } }, waiting: [], waitUntil(p) { this.waiting.push(p); } };
  phone.handlers.notificationclick(tap);
  await Promise.all(tap.waiting);
  assert.equal(closed, true);
  assert.deepEqual(phone.opened, [ORIGIN + '/zakat/nisab-today/']);
  assert.equal(phone.posts.length, 1);
  assert.equal(phone.posts[0].address, '/api/count');
  assert.deepEqual(JSON.parse(phone.posts[0].init.body), { name: 'notify_open', page: '/zakat/nisab-today/' });
  assert.equal(phone.posts[0].init.credentials, 'omit');
});

test('a tap uses the window that is already open, bringing it to the front and taking it to the page', async () => {
  const moved = [];
  const open = {
    url: ORIGIN + '/learn/',
    focus: async function () { moved.push('focus'); return this; },
    navigate: async (address) => { moved.push('navigate ' + address); },
  };
  const phone = runServiceWorker([{ url: 'https://other.example/', focus: async () => { throw new Error('not ours'); } }, open]);
  const tap = { notification: { close() {}, data: { url: ORIGIN + '/zakat/' } }, waiting: [], waitUntil(p) { this.waiting.push(p); } };
  phone.handlers.notificationclick(tap);
  await Promise.all(tap.waiting);
  assert.deepEqual(moved, ['focus', 'navigate ' + ORIGIN + '/zakat/']);
  assert.deepEqual(phone.opened, [], 'no second window');
});

test('where a phone cannot move a window, a new one is opened', async () => {
  const phone = runServiceWorker([{ url: ORIGIN + '/learn/', focus: async () => { throw new Error('no'); } }]);
  const tap = { notification: { close() {}, data: { url: ORIGIN + '/zakat/' } }, waiting: [], waitUntil(p) { this.waiting.push(p); } };
  phone.handlers.notificationclick(tap);
  await Promise.all(tap.waiting);
  assert.deepEqual(phone.opened, [ORIGIN + '/zakat/']);
});

test('a note with no page kept opens the home page', async () => {
  const phone = runServiceWorker([]);
  const tap = { notification: { close() {}, data: null }, waiting: [], waitUntil(p) { this.waiting.push(p); } };
  phone.handlers.notificationclick(tap);
  await Promise.all(tap.waiting);
  assert.deepEqual(phone.opened, [ORIGIN + '/']);
});

test('when the browser changes the phone\'s address, a new one is made with the same key and sent as "quiet"', async () => {
  const phone = runServiceWorker();
  const key = new Uint8Array([4, 1, 2, 3]).buffer;
  const event = { oldSubscription: { options: { applicationServerKey: key, userVisibleOnly: true } }, waiting: [], waitUntil(p) { this.waiting.push(p); } };
  phone.handlers.pushsubscriptionchange(event);
  await Promise.all(event.waiting);
  assert.equal(phone.posts.length, 1);
  assert.equal(phone.posts[0].address, '/api/push/subscribe');
  const sent = JSON.parse(phone.posts[0].init.body);
  assert.equal(sent.endpoint, 'https://fcm.googleapis.com/fcm/send/new');
  assert.equal(sent.quiet, true);
  // With no old address to copy the key from, nothing is attempted.
  const nothing = runServiceWorker();
  const none = { oldSubscription: null, waiting: [], waitUntil(p) { this.waiting.push(p); } };
  nothing.handlers.pushsubscriptionchange(none);
  assert.equal(none.waiting.length, 0);
  assert.equal(nothing.posts.length, 0);
});

test('the older rules are untouched: the helper\'s /api/ and the Riba Check /result/ are never saved, and VERSION is v11 (the halal map and its scripts joined the list)', () => {
  assert.match(SOURCE, /if \(url\.pathname\.indexOf\('\/api\/'\) === 0\) return;/);
  assert.match(SOURCE, /url\.pathname === '\/result'/);
  assert.match(SOURCE, /var VERSION = 'v11';/);
});
