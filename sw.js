/* ==========================================================================
   PUREVESTING — SERVICE WORKER
   Save at:  /sw.js   (it must sit at the top of the site, not in /assets/,
   because a service worker can only look after pages at or below its own
   folder)

   WHAT THIS IS
   A small script the browser keeps running in the background once someone
   has visited the site. It is what lets the site install like an app
   (/app/), and it keeps a copy of pages a reader has opened so they still
   open without internet.

   HOW IT DECIDES WHAT TO SHOW
   - Pages: always fetched fresh from the internet first, so readers never
     see an old figure while they are online. The saved copy is used only
     when there is no internet, or when the internet takes more than 4
     seconds to answer. A page that was never saved shows /offline/.
   - The stylesheet and scripts: fresh first too, saved copy when offline,
     so they always match the page.
   - The gold and silver rates (/assets/data/prices.json, since step 1.1):
     always fetched fresh while the phone is online, never from the
     browser's own quick store, so the nisab is never worked out from an
     old rate. The last saved copy is used only when there is no internet.
   - The zakat calculator (since step 1.2): the page, its two scripts and
     the rates are saved the first time anyone visits the site, so the
     calculator works in flight mode after one visit.
   - Interest to give away (since step 1.3): the page and its two scripts
     are saved the same way, so it works in flight mode too.
   - Nisab today (since step 1.5): the page is saved the same way, with
     the two small fonts for the ₹ sign, so it works in flight mode too.
   - The four room pages (since step 2.2: /riba/, /save/, /invest/ and
     /zakat/): saved the same way, so the way into every tool opens in
     flight mode too.
   - The one box (since step 2.3): its answers, /assets/data/answers.json,
     are fetched fresh while the phone is online, the same way as the
     rates, and the last saved copy is used only offline. The Search page
     (/search/), the start page (/start/) and the box's script are saved
     the first time anyone visits, so the box answers in flight mode too.
   - The debt planner (since step 2.5): the page and its two scripts are
     saved the same way, so it works in flight mode too. Its numbers never
     leave the phone, so there is nothing else to fetch.
   - The company check (since step 4.3: /check-a-stock/): the page and its
     two scripts are saved the same way, so it works in flight mode too.
   - Check my stocks (since step 4.4: /check-my-stocks/): the page and its
     two scripts are saved the same way. Its list is the one box's answers.
   - My Purevesting (since step 5.1: /me/): the page, its script and
     my-store.js (which every Save button uses) are saved the same way. What
     a visitor saves is not in here: it is in the browser's own storage.
   - The last four tools (since step 6.1): the loan calculator, the SIP
     calculator, the purification calculator and the stock screener (with
     its list of the other companies on NSE), and /tools/ itself. So EVERY
     tool works in flight mode after one visit. A new tool? Add its page and
     its scripts to PRECACHE, its page to PRECACHE_PAGES, and a line to the
     list on /offline/ (tests/offline.test.js checks all three).
   - The Riba Check result page (/result/, since the Riba Check): never
     saved and never touched. Its link carries the visitor's own answers, and
     a saved copy would keep them on the phone. The full plan (/plan/) is
     left alone in the same way.
   - Fonts and images: the saved copy at once (they almost never change),
     and a fresh copy is fetched quietly in the background for next time.
   - Anything on another website (YouTube thumbnails, Beehiiv, the form
     service, Cloudflare's visitor counting) is left completely alone.
   - The site's helper (since step 2.7): every address that starts with
     /api/ is left completely alone. The export address carries a secret
     key and shows people's questions, so it must never be saved on a
     phone. (The helper's other addresses are posts, which are never
     saved anyway.)

   - NOTIFICATIONS (since 9 Dec 2026, section 5 below): when a reader has
     turned notifications on, this file is what the phone wakes up to
     receive each one, shows it, and opens the right page when it is
     tapped. It uses no saved copies and changes nothing above: pages,
     scripts, fonts and rates are saved exactly as before, so VERSION did
     not need to go up.

   WHEN TO EDIT THIS FILE
   Almost never: new pages are saved automatically as people open them.
   Only if you change the PRECACHE list below, raise VERSION by one (v1 to
   v2), so phones that already have the app replace their saved copies.
   ========================================================================== */

var VERSION = 'v16';  // v16: every tool offline, and the light stylesheet (step 6.1, 27 Dec 2026)
var STATIC = 'pv-static-' + VERSION;   // the stylesheet, scripts, fonts, images
var PAGES  = 'pv-pages-' + VERSION;    // pages, saved as people open them
var OFFLINE_URL = '/offline/';
var RATES_URL = '/assets/data/prices.json';   // the gold and silver rates (step 1.1)
var ZAKAT_URL = '/zakat-calculator/';         // the zakat calculator (step 1.2)
var INTEREST_URL = '/interest-to-give-away/';  // interest to give away (step 1.3)
var NISAB_URL = '/zakat/nisab-today/';         // Nisab today (step 1.5)
var DEBT_URL = '/debt-planner/';               // the debt planner (step 2.5)
var CHECK_URL = '/check-a-stock/';             // check a company yourself (step 4.3)
var MINE_URL = '/check-my-stocks/';            // check my stocks (step 4.4)
var ME_URL = '/me/';                           // My Purevesting (step 5.1)
var LOAN_URL = '/loan-calculator/';            // the loan calculator (saved since step 6.1)
var SIP_URL = '/sip-calculator/';              // the SIP calculator (saved since step 6.1)
var PURIFY_URL = '/purification-calculator/';  // the purification calculator (saved since step 6.1)
var SCREENER_URL = '/screener/';               // the stock screener (saved since step 6.1)
var TOOLS_URL = '/tools/';                     // the list of every tool (saved since step 6.1)
var MAP_URL = '/map/';                         // the halal map (steps 3.1 and 3.6)
var ANSWERS_URL = '/assets/data/answers.json';  // what the one search box looks in (step 2.3)
var SEARCH_URL = '/search/';                   // the Search page (step 2.3)
var START_URL = '/start/';                     // the page for the Instagram bio (step 2.3)

// Saved the moment the app is installed (or the site is first visited), so
// the home page, the "you're offline" page, the four room pages, the zakat
// calculator (with its scripts and the rates), every other tool (with its
// scripts), My Purevesting, and (since step 2.3) the Search page and the
// start page, with the one box's script and answers, open even with no
// internet.
var PRECACHE = [
  '/',
  OFFLINE_URL,
  '/riba/',
  '/save/',
  '/invest/',
  '/zakat/',
  ZAKAT_URL,
  INTEREST_URL,
  NISAB_URL,
  DEBT_URL,
  CHECK_URL,
  MINE_URL,
  ME_URL,
  LOAN_URL,
  SIP_URL,
  PURIFY_URL,
  SCREENER_URL,
  TOOLS_URL,
  MAP_URL,
  SEARCH_URL,
  START_URL,
  '/assets/site.min.css',
  '/assets/site.js',
  '/assets/share-card.js',
  '/assets/calc/nisab.js',
  '/assets/calc/zakat.js',
  '/assets/tools/my-store.js',
  '/assets/tools/me-page.js',
  '/assets/tools/zakat-page.js',
  '/assets/calc/interest.js',
  '/assets/tools/interest-page.js',
  '/assets/calc/debt.js',
  '/assets/tools/debt-page.js',
  '/assets/calc/screen.js',
  '/assets/tools/screen-page.js',
  '/assets/calc/loan.js',
  '/screener/outside-nifty500.js',
  '/assets/calc/match.js',
  '/assets/tools/my-stocks-page.js',
  '/assets/calc/map.js',
  '/assets/tools/map-page.js',
  '/assets/tools/answer-box.js',
  RATES_URL,
  ANSWERS_URL,
  '/assets/fonts/bricolage-grotesque-latin-wght.woff2',
  '/assets/fonts/plus-jakarta-sans-latin-wght.woff2',
  '/assets/fonts/bricolage-grotesque-rupee-wght.woff2',
  '/assets/fonts/plus-jakarta-sans-rupee-wght.woff2',
  '/assets/img/logo.svg',
  '/assets/img/byline-96.webp',
  '/assets/img/rooftops.svg'
];

// The pages in that list; they go in the pages store.
var PRECACHE_PAGES = ['/', OFFLINE_URL, '/riba/', '/save/', '/invest/', '/zakat/', ZAKAT_URL, INTEREST_URL, NISAB_URL,
                      DEBT_URL, CHECK_URL, MINE_URL, ME_URL, LOAN_URL, SIP_URL, PURIFY_URL, SCREENER_URL, TOOLS_URL, MAP_URL, SEARCH_URL, START_URL];


/* 1. INSTALL — save the list above ======================================= */

self.addEventListener('install', function (event) {
  event.waitUntil(
    // The pages go in the pages store, everything else in static.
    Promise.all(PRECACHE.map(function (url) {
      var store = PRECACHE_PAGES.indexOf(url) >= 0 ? PAGES : STATIC;
      return fetch(url, { cache: 'no-cache' }).then(function (response) {
        return save(store, url, response);
      });
    })).then(function () {
      return self.skipWaiting();   // start working straight away
    })
  );
});


/* 2. ACTIVATE — throw away copies saved by an older version ============== */

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        var ours = name.indexOf('pv-') === 0;
        if (ours && name !== STATIC && name !== PAGES) return caches.delete(name);
      }));
    }).then(function () {
      return self.clients.claim();  // look after pages that are already open
    })
  );
});


/* 3. FETCH — every request the site makes passes through here ============ */

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;                 // forms: leave alone

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;      // other websites
  // Cloudflare's own addresses are left alone, except its small scripts
  // (such as the one that shows email addresses), so they work offline.
  if (url.pathname.indexOf('/cdn-cgi/') === 0 && request.destination !== 'script') return;
  if (url.pathname === '/sw.js') return;
  // The helper (step 2.7): never saved, never answered from a saved copy.
  if (url.pathname.indexOf('/api/') === 0) return;
  // The Riba Check result page: its link holds the visitor's own answers, so
  // this file never saves it and never answers for it. The browser goes to
  // the internet as usual. (/result/ is not in the saved list above.)
  if (url.pathname === '/result' || url.pathname.indexOf('/result/') === 0) return;
  // The full plan (/plan/) is the same: its link holds the answers and the
  // plan code, so it is never saved either.
  if (url.pathname === '/plan' || url.pathname.indexOf('/plan/') === 0) return;

  if (request.mode === 'navigate') {
    event.respondWith(page(event));
    return;
  }

  // The gold and silver rates: fresh from the internet, the saved copy
  // only offline. "no-cache" makes the browser ask the site every time,
  // even if it kept a copy of its own.
  if (url.pathname === RATES_URL) {
    event.respondWith(freshFirst(new Request(request, { cache: 'no-cache' })));
    return;
  }

  // The one box's answers (step 2.3): the same way as the rates. The page
  // asks for them with fetch(), so they have no "kind" of their own below.
  if (url.pathname === ANSWERS_URL) {
    event.respondWith(freshFirst(new Request(request, { cache: 'no-cache' })));
    return;
  }

  var kind = request.destination;
  if (kind === 'style' || kind === 'script') {
    event.respondWith(freshFirst(request));
  } else if (kind === 'font' || kind === 'image') {
    event.respondWith(savedFirst(event));
  }
  // Anything else (the sitemap, the manifest…) goes to the internet as
  // normal, untouched.
});


/* 4. THE THREE WAYS OF ANSWERING ========================================= */

// Only clean, complete answers from this site are worth saving. A redirect
// (for example /about to /about/) is passed on but never saved.
function isSaveable(response) {
  return response && response.ok && response.type === 'basic' && !response.redirected;
}

function save(store, request, response) {
  if (!isSaveable(response)) return Promise.resolve();
  var copy = response.clone();
  return caches.open(store).then(function (cache) { return cache.put(request, copy); });
}

// Pages: the internet first. If it fails, or is slower than 4 seconds and a
// saved copy exists, the saved copy; if there is no saved copy, /offline/.
function page(event) {
  var request = event.request;
  var fromNetwork = fetch(request).then(function (response) {
    event.waitUntil(save(PAGES, request, response));
    return response;
  });
  var saved = caches.match(request, { ignoreSearch: true, ignoreVary: true });

  var tooSlow = new Promise(function (resolve) {
    setTimeout(function () {
      saved.then(function (copy) { if (copy) resolve(copy); });
    }, 4000);
  });

  event.waitUntil(fromNetwork.catch(function () {}));   // let it finish saving

  return Promise.race([fromNetwork, tooSlow]).catch(function () {
    return saved.then(function (copy) {
      return copy || caches.match(OFFLINE_URL);
    });
  });
}

// The stylesheet and scripts: the internet first, the saved copy offline.
function freshFirst(request) {
  return fetch(request).then(function (response) {
    save(STATIC, request, response);
    return response;
  }).catch(function () {
    return caches.match(request, { ignoreVary: true }).then(function (copy) {
      return copy || Response.error();
    });
  });
}

// Fonts and images: the saved copy at once, refreshed in the background.
function savedFirst(event) {
  var request = event.request;
  var fromNetwork = fetch(request).then(function (response) {
    event.waitUntil(save(STATIC, request, response));
    return response;
  });
  event.waitUntil(fromNetwork.catch(function () {}));
  return caches.match(request, { ignoreVary: true }).then(function (copy) {
    return copy || fromNetwork;
  });
}


/* 5. NOTIFICATIONS ======================================================== */

// A notification arrives (the phone wakes this file for it, even when the
// site is closed). The message is the small JSON the helper sent:
//   { title, body, url }
// Every push MUST show a notification: iPhones and Chrome take the
// permission away from a site whose push shows nothing. So a message that
// cannot be read still shows a plain one, instead of nothing.
self.addEventListener('push', function (event) {
  var note = { title: 'Purevesting', body: 'There is something new to read.', url: '/' };
  try {
    var sent = event.data ? event.data.json() : null;
    if (sent && typeof sent.title === 'string') note.title = sent.title.slice(0, 80);
    if (sent && typeof sent.body === 'string') note.body = sent.body.slice(0, 200);
    if (sent && typeof sent.url === 'string') note.url = sent.url;
  } catch (problem) {
    // Keep the plain note above.
  }
  event.waitUntil(self.registration.showNotification(note.title, {
    body: note.body,
    icon: '/favicon-192.png',
    lang: 'en-IN',
    data: { url: ownAddress(note.url) }     // kept for the tap, below
  }));
});

// A page of this site, as a full address. Anything that is not a page of
// this site (another website, "//", "javascript:") becomes the home page.
function ownAddress(url) {
  try {
    var full = new URL(url, self.location.origin);
    if (full.origin === self.location.origin) return full.href;
  } catch (problem) { /* fall through */ }
  return self.location.origin + '/';
}

// The reader taps the notification: open the page. If the app or the site
// is already open, use that window instead of opening another.
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || self.location.origin + '/';

  // One plain count (a name from a fixed list and a page address, nothing
  // else: worker/index.js, Part 2), so you can see which notes get opened.
  var page = new URL(target).pathname;
  var counted = fetch('/api/count', {
    method: 'POST',
    body: JSON.stringify({ name: 'notify_open', page: page }),
    keepalive: true,
    credentials: 'omit'
  }).catch(function () {});

  var opened = self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (windows) {
    for (var i = 0; i < windows.length; i++) {
      if (windows[i].url.indexOf(self.location.origin) === 0 && 'focus' in windows[i]) {
        // Bring it to the front, then take it to the page. Where a phone
        // cannot move a window, open a new one.
        return windows[i].focus().then(function (focused) {
          return focused && 'navigate' in focused ? focused.navigate(target) : self.clients.openWindow(target);
        }).catch(function () { return self.clients.openWindow(target); });
      }
    }
    return self.clients.openWindow(target);
  });

  event.waitUntil(Promise.all([counted, opened]));
});

// The browser sometimes changes a phone's notification address by itself
// (Chrome and Firefox do; Safari does not). Make a new one and give it to
// the helper, so the reader keeps getting notes without doing anything.
self.addEventListener('pushsubscriptionchange', function (event) {
  var options = (event.oldSubscription && event.oldSubscription.options) || null;
  if (!options) return;                       // no way to know our key: the reader turns it on again
  event.waitUntil(
    self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: options.applicationServerKey
    }).then(function (subscription) {
      return fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // "quiet": the helper keeps the new address but sends no second
        // welcome note: this is the same reader, not a new one.
        body: JSON.stringify(Object.assign(subscription.toJSON(), { quiet: true })),
        credentials: 'omit'
      });
    }).catch(function () {})
  );
});
