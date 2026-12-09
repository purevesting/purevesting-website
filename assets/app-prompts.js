/* ==========================================================================
   PUREVESTING — THE INSTALL AND NOTIFICATION CARDS
   Save at:  /assets/app-prompts.js   (assets/site.js, part 11, loads it on
   every page; nothing else needs to)

   The site works completely without it. This file only adds two small
   cards that slide up at the bottom of the screen, and the "Notifications"
   box on /app/. Seven parts:

     1. The settings — every number you may want to change.
     2. What the phone remembers — in the phone's own storage, never sent.
     3. Where we are — installed? an iPhone? inside Instagram?
     4. Which card, if any — the one decision, as a plain function the tests
        check (tests/app-prompts.test.js).
     5. Notifications — turning them on and off, in the phone.
     6. The cards — how each one looks and what its buttons do.
     7. The good moment, the "Notifications" box on /app/, and the start.

   THE THREE CARDS
     "install-android"  Android (and computers): a real Install button. It
                        uses the browser's own install offer, which
                        site.js caught early and kept as window.installOffer.
     "install-ios"      iPhone and iPad: Safari has no install button, so
                        the card shows the three taps (Share, Add to Home
                        Screen, Add).
     "notify"           Offers short notifications. A first, friendly card of
                        our own comes before the phone's own permission box,
                        because if someone says "Block" to the phone's box,
                        we can never ask again. If they say "Not now" to our
                        card, we only wait a while.

   WHEN A CARD SHOWS ("a good moment", MAS, 9 Dec 2026)
     Never when the page opens. Only when the reader has been on the page
     for a few seconds AND has scrolled well down it: they are reading, and
     we have already given them something. Never on /ask/, /join/ and the
     other pages in BLOCKED_PAGES. Never while typing. Never two in one
     visit. Never within 3 days of the last one. "Not now" or the cross
     means: wait 14 days; the second time, 45 days; the third time, never.
   The notification card shows only in the installed app, or (when the
   browser cannot install) in the browser. On an iPhone it can show only in
   the installed app, because Apple allows notifications nowhere else.

   NOTHING PERSONAL LEAVES THE PHONE. The memory below holds counts and
   dates. The only messages sent are: the plain counter (/api/count, the
   same as site.js part 10, a name from a fixed list and the page address),
   and, only when someone taps "Turn on", their phone's push address to
   /api/push/subscribe (README.md, "Install popup and notifications").
   ========================================================================== */

var AppPrompts = (function () {

  /* 1. THE SETTINGS ========================================================
     Change a number here, and only here. */

  var SETTINGS = {
    pagesBeforeInstall: 2,      // the reader has opened this many different pages (over time) before the install card
    pagesBeforeNotify: 3,       // ... and this many before the notification card
    secondsOnPage: 12,          // they have stayed on the page this long ...
    scrollPart: 0.6,            // ... and scrolled down past this part of it (0.6 = 60%)
    daysBetweenCards: 3,        // after any card, no other card for this long
    daysToWait: [14, 45],       // after the 1st "Not now": wait 14 days; after the 2nd: 45; after the 3rd: never
    memoryName: 'pv-app-prompts'
  };

  // Pages where a card never shows: forms (a card gets in the way of
  // typing), the legal pages, the page that explains the app itself (it has
  // its own buttons), the Riba Check result page, and the offline page.
  var BLOCKED_PAGES = ['/ask/', '/join/', '/newsletter/', '/privacy/', '/disclaimer/', '/app/', '/offline/', '/result/', '/start/'];

  var NEVER = 8640000000000000;   // the furthest date a browser can count to: "never"
  var DAY = 24 * 60 * 60 * 1000;


  /* 2. WHAT THE PHONE REMEMBERS ============================================
     One small note in the phone's own storage (localStorage): how many pages
     were opened, and when each card was last closed. It never leaves the
     phone. If storage is switched off (private browsing), nothing is
     remembered, and the cards then show less, not more. */

  function newMemory() {
    return {
      pages: 0,            // different pages opened, over all visits
      installNo: 0,        // times "Not now" was chosen on an install card
      installUntil: 0,     // no install card before this moment
      installDone: false,  // installed: never ask again
      notifyNo: 0,         // times "Not now" was chosen on the notification card
      notifyUntil: 0,      // no notification card before this moment
      anyUntil: 0          // no card of any kind before this moment
    };
  }

  function loadMemory() {
    var memory = newMemory();
    try {
      var saved = JSON.parse(localStorage.getItem(SETTINGS.memoryName) || '{}');
      Object.keys(memory).forEach(function (name) {
        if (typeof saved[name] === typeof memory[name]) memory[name] = saved[name];
      });
    } catch (problem) { /* no storage: start fresh each time */ }
    return memory;
  }

  function saveMemory(memory) {
    try { localStorage.setItem(SETTINGS.memoryName, JSON.stringify(memory)); } catch (problem) { /* no storage */ }
  }


  /* 3. WHERE WE ARE ========================================================
     The facts about this phone and this page. Plain true/false answers. */

  function readFacts() {
    var ua = navigator.userAgent || '';
    var path = location.pathname.replace(/index\.html$/, '');
    return {
      installed: (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                 window.navigator.standalone === true,
      ios: /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
      // Instagram, Facebook, YouTube and the like open links in a small
      // browser of their own, which can neither install nor show notifications.
      inApp: /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Snapchat|Line\/|; wv\)/i.test(ua),
      online: navigator.onLine !== false,
      blockedPage: BLOCKED_PAGES.indexOf(path) >= 0 || path.indexOf('/result/') === 0,
      installOffer: !!window.installOffer,
      canPush: ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window),
      permission: ('Notification' in window) ? Notification.permission : 'denied',
      pushReady: false,       // filled in later: does our helper have notifications switched on?
      subscribed: false,      // filled in later: has this phone already turned them on?
      shownThisVisit: false
    };
  }


  /* 4. WHICH CARD, IF ANY ==================================================
     The one decision. Gives 'install-android', 'install-ios', 'notify' or
     null. It changes nothing and touches no page: it only reads `facts`
     (part 3), `memory` (part 2) and `now`. That is why the tests can try
     every case. */

  function chooseCard(facts, memory, now) {
    if (facts.shownThisVisit || facts.blockedPage || facts.inApp || !facts.online) return null;
    if (now < memory.anyUntil) return null;

    var installOk = !memory.installDone && now >= memory.installUntil &&
                    memory.pages >= SETTINGS.pagesBeforeInstall;
    var notifyOk = facts.canPush && facts.pushReady && facts.permission !== 'denied' && !facts.subscribed &&
                   now >= memory.notifyUntil && memory.pages >= SETTINGS.pagesBeforeNotify;

    // The installed app: only notifications are left to offer.
    if (facts.installed) return notifyOk ? 'notify' : null;

    // An iPhone in Safari: install steps; notifications cannot work here.
    if (facts.ios) return installOk ? 'install-ios' : null;

    // Android and computers: install first, when the browser offers it.
    if (facts.installOffer && installOk) return 'install-android';

    // Notifications in the browser itself, but only once the install card
    // has had its turn (or the browser cannot install at all).
    if (notifyOk && (memory.installNo > 0 || memory.installDone || !facts.installOffer)) return 'notify';
    return null;
  }


  /* 5. NOTIFICATIONS =======================================================
     Turning them on and off, in the phone. "Push" is the name of the
     browser's feature. The steps for turning on:
       1. The phone's own permission box ("Allow notifications?").
       2. The browser makes an address for this phone (a "subscription").
       3. We send that address to /api/push/subscribe, which keeps it and
          sends a welcome note at once.
     If any step fails, nothing is left half done. */

  var pushKeyAsked = null;

  // Asks our helper for the public key. Gives the key, or null when
  // notifications are not switched on yet (the cards then never show).
  function getPushKey() {
    if (!pushKeyAsked) {
      pushKeyAsked = fetch('/api/push/key', { credentials: 'omit', cache: 'no-store' })
        .then(function (answer) { return answer.ok ? answer.json() : null; })
        .then(function (data) { return data && data.ok && typeof data.key === 'string' ? data.key : null; })
        .catch(function () { return null; });
    }
    return pushKeyAsked;
  }

  // The key's letters as the bytes the browser wants.
  function keyToBytes(key) {
    var padded = key.replace(/-/g, '+').replace(/_/g, '/') + '===='.slice(key.length % 4 || 4);
    var raw = atob(padded);
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  function sameBytes(a, b) {
    if (!a || a.byteLength !== b.length) return false;
    var x = new Uint8Array(a);
    for (var i = 0; i < b.length; i++) if (x[i] !== b[i]) return false;
    return true;
  }

  // The page's helper program (the service worker), or null if it is not
  // ready within 5 seconds. (sw.js receives the notifications.)
  function getWorker() {
    return Promise.race([
      navigator.serviceWorker.ready,
      new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 5000); })
    ]);
  }

  // Sends one small JSON message to our helper. Gives true if it said ok.
  function tellHelper(address, data) {
    return fetch(address, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    }).then(function (answer) { return answer.ok ? answer.json() : null; })
      .then(function (data) { return !!(data && data.ok); });
  }

  // Does this phone already have notifications on? Gives true or false.
  function isOn() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.resolve(false);
    return getWorker().then(function (worker) {
      return worker ? worker.pushManager.getSubscription() : null;
    }).then(function (subscription) { return !!subscription; }).catch(function () { return false; });
  }

  // TURN ON. Must be started by a tap (a phone only shows its permission
  // box then). Gives one word: 'on', 'denied' (the phone said no),
  // 'later' (the box was closed without an answer), 'unavailable' (our helper
  // is not set up) or 'error'.
  function turnOn() {
    // The phone's box is asked FIRST, before anything slow: Safari on an
    // iPhone only allows it straight after the tap.
    var asked = Notification.permission === 'default'
      ? new Promise(function (resolve) {
          var maybe = Notification.requestPermission(resolve);   // older browsers call back,
          if (maybe && maybe.then) maybe.then(resolve);          // newer ones give a promise
        })
      : Promise.resolve(Notification.permission);

    return asked.then(function (permission) {
      if (permission === 'denied') return 'denied';
      if (permission !== 'granted') return 'later';
      return getPushKey().then(function (key) {
        if (!key) return 'unavailable';
        var keyBytes = keyToBytes(key);
        return getWorker().then(function (worker) {
          if (!worker) return 'error';
          // Reuse this phone's address if it is made for our key; if it is
          // an old one (our key changed), drop it and make a new one.
          return worker.pushManager.getSubscription().then(function (existing) {
            if (existing && sameBytes(existing.options && existing.options.applicationServerKey, keyBytes)) return existing;
            return (existing ? existing.unsubscribe() : Promise.resolve()).then(function () {
              return worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes });
            });
          }).then(function (subscription) {
            return tellHelper('/api/push/subscribe', subscription.toJSON()).then(function (kept) {
              if (kept) return 'on';
              // Our helper did not keep it: do not leave the phone half signed up.
              return subscription.unsubscribe().then(function () { return 'error'; }, function () { return 'error'; });
            });
          });
        });
      });
    }).catch(function () { return 'error'; });
  }

  // TURN OFF. Gives 'off' or 'error'.
  function turnOff() {
    return getWorker().then(function (worker) {
      return worker ? worker.pushManager.getSubscription() : null;
    }).then(function (subscription) {
      if (!subscription) return 'off';
      var endpoint = subscription.endpoint;
      return subscription.unsubscribe().then(function () {
        // Tell our helper to forget the address. If this fails, nothing is
        // lost: the phone has already stopped listening, and the helper
        // forgets the address by itself the next time it tries it.
        return tellHelper('/api/push/unsubscribe', { endpoint: endpoint }).catch(function () {});
      }).then(function () { return 'off'; });
    }).catch(function () { return 'error'; });
  }


  /* 6. THE CARDS ===========================================================
     How a card is built, and what its buttons do. */

  // The one counter of site.js part 10 (window.pvCount). If it is missing,
  // nothing is counted.
  function count(name) {
    if (typeof window.pvCount === 'function') window.pvCount(name);
  }

  // Three small line drawings (README.md, "Icons": 24 pixels, 2px lines).
  var ICONS = {
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    bell: '<path d="M6 16.5h12l-1.4-1.6V11a4.6 4.6 0 0 0-9.2 0v3.9z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',
    share: '<path d="M12 15V4.5M8.5 8 12 4.5 15.5 8"/><path d="M7 11H6.5A1.5 1.5 0 0 0 5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 17.5 11H17"/>'
  };

  function drawing(name, extraClass) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (extraClass ? ' class="' + extraClass + '"' : '') + '>' + ICONS[name] + '</svg>';
  }

  // What each card says. Plain words, short sentences (README.md, "Writing rules").
  // The cards promise "no more than one a day": the checker keeps that true
  // for worker/notifications.txt.
  var CARDS = {
    'install-android': {
      icon: 'phone',
      title: 'Install the Purevesting app',
      text: 'It opens like an app, with no app store. Free.',
      yes: 'Install',
      no: 'Not now'
    },
    'install-ios': {
      icon: 'phone',
      title: 'Add Purevesting to your Home Screen',
      steps: '<ol class="app-card-steps">' +
               '<li>Tap <strong>Share</strong> ' + drawing('share', 'app-card-share') + ', the square with an arrow. In newer Safari it is inside the <strong>···</strong> menu.</li>' +
               '<li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>' +
               '<li>Tap <strong>Add</strong>.</li>' +
             '</ol>',
      more: '<a href="/app/#iphone">More help</a>',
      no: 'Got it'
    },
    'notify': {
      icon: 'bell',
      title: 'Get a short note when there’s something to read',
      text: 'No more than one a day. Turn it off any time.',
      yes: 'Turn on',
      no: 'Not now'
    }
  };

  // The card now on the screen (only one at a time).
  var openCard = null;

  function closeCard() {
    if (!openCard) return;
    document.removeEventListener('keydown', openCard.onKey);
    openCard.element.remove();
    openCard = null;
  }

  // "Not now": wait a while (2nd time longer; the third time, never).
  function snooze(memory, kind) {
    var name = kind === 'notify' ? 'notify' : 'install';
    memory[name + 'No'] += 1;
    var days = SETTINGS.daysToWait[memory[name + 'No'] - 1];
    memory[name + 'Until'] = days ? Date.now() + days * DAY : NEVER;
    saveMemory(memory);
  }

  // Puts a card on the screen. `kind` is one of the three above.
  function showCard(kind, memory) {
    var words = CARDS[kind];
    var element = document.createElement('aside');
    element.className = 'app-card';
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-labelledby', 'app-card-title');
    element.tabIndex = -1;

    // The card is static words from this file, never anything a visitor
    // typed, so it is safe to build as one piece of HTML.
    element.innerHTML =
      '<button type="button" class="app-card-close" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>' +
      '</button>' +
      '<span class="icon" aria-hidden="true">' + drawing(words.icon) + '</span>' +
      '<div class="app-card-body">' +
        '<h2 id="app-card-title">' + words.title + '</h2>' +
        (words.text ? '<p class="app-card-text" aria-live="polite">' + words.text + '</p>' : '') +
        (words.steps || '') +
        '<div class="app-card-actions">' +
          (words.yes ? '<button type="button" class="button app-card-yes">' + words.yes + '</button>' : '') +
          '<button type="button" class="button button-quiet app-card-no">' + words.no + '</button>' +
          (words.more ? '<span class="app-card-more">' + words.more + '</span>' : '') +
        '</div>' +
      '</div>';

    var card = { element: element, kind: kind, onKey: null };
    card.onKey = function (event) { if (event.key === 'Escape') notNow(); };
    document.addEventListener('keydown', card.onKey);
    openCard = card;
    document.body.appendChild(element);
    try { element.focus({ preventScroll: true }); } catch (problem) { /* older browsers */ }

    // Remember that a card was shown: nothing else for a few days.
    memory.anyUntil = Date.now() + SETTINGS.daysBetweenCards * DAY;
    saveMemory(memory);
    count(kind === 'notify' ? 'notify_shown' : 'install_shown');

    var yes = element.querySelector('.app-card-yes');
    var no = element.querySelector('.app-card-no');
    var text = element.querySelector('.app-card-text');

    function notNow() {
      snooze(memory, kind);
      closeCard();
    }
    element.querySelector('.app-card-close').addEventListener('click', notNow);
    no.addEventListener('click', function () {
      // After a finished answer ("Done"), the button just closes.
      if (element.getAttribute('data-finished')) closeCard(); else notNow();
    });

    // The card has said its last word: change its text, keep only a Close button.
    function finish(message, closeWords) {
      element.setAttribute('data-finished', 'yes');
      if (text) text.textContent = message;
      if (yes) yes.remove();
      no.textContent = closeWords || 'Close';
      no.disabled = false;
    }

    if (kind === 'install-android' && yes) {
      yes.addEventListener('click', function () {
        var offer = window.installOffer;
        if (!offer) { closeCard(); return; }
        window.installOffer = null;                 // an offer can only be used once
        yes.disabled = true;
        offer.prompt();
        offer.userChoice.then(function (choice) {
          if (choice.outcome === 'accepted') {
            memory.installDone = true;
            saveMemory(memory);
            count('install_yes');
            closeCard();
          } else {
            notNow();
          }
        });
      });
    }

    if (kind === 'notify' && yes) {
      yes.addEventListener('click', function () {
        yes.disabled = true;
        no.disabled = true;
        yes.textContent = 'Turning on…';
        // turnOn() asks the phone's permission box before anything else.
        turnOn().then(function (answer) {
          if (answer === 'on') {
            count('notify_on');
            finish('Done. A first note is on its way. To turn notifications off, open Install the app, then Notifications.', 'OK');
          } else if (answer === 'denied') {
            memory.notifyNo = 3; memory.notifyUntil = NEVER; saveMemory(memory);
            finish('Your phone says notifications are blocked for Purevesting. To change that, open your phone’s settings and allow notifications for Purevesting.');
          } else if (answer === 'later') {
            notNow();
          } else {
            finish('Notifications could not be turned on just now. Try again later from the Install the app page.');
          }
        });
      });
    }
  }

  // The phone installed the app (by our card or by its own menu): never ask
  // again, and take the install card away if it is still showing.
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('appinstalled', function () {
      var memory = loadMemory();
      memory.installDone = true;
      saveMemory(memory);
      if (openCard && openCard.kind.indexOf('install') === 0) closeCard();
    });
  }


  /* 7. THE GOOD MOMENT, THE BOX ON /app/, AND THE START ====================*/

  // Calls `then` once, when the reader has been on the page a while and has
  // scrolled well down it, and is not typing.
  function waitForAGoodMoment(then) {
    var timePassed = false;
    var scrolledFar = false;
    var finished = false;

    function typingNow() {
      var active = document.activeElement;
      return !!(active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
    }

    function tryNow() {
      if (finished || !timePassed || !scrolledFar) return;
      if (document.hidden || typingNow()) { setTimeout(tryNow, 3000); return; }
      finished = true;
      window.removeEventListener('scroll', onScroll);
      then();
    }

    // How far down is the reader? A short page that fits the screen counts
    // as "far enough" at once.
    function onScroll() {
      if (scrolledFar) return;
      var seen = window.scrollY + window.innerHeight;
      if (seen >= document.documentElement.scrollHeight * SETTINGS.scrollPart) {
        scrolledFar = true;
        tryNow();
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    setTimeout(function () { timePassed = true; onScroll(); tryNow(); }, SETTINGS.secondsOnPage * 1000);
  }

  // Counts this page once per visit, so a reload does not count again.
  function countThisPage(memory) {
    var key = '|' + location.pathname + '|';
    try {
      var seen = sessionStorage.getItem('pv-app-seen') || '';
      if (seen.indexOf(key) >= 0) return;
      sessionStorage.setItem('pv-app-seen', seen + key);
    } catch (problem) { /* no storage: count it every time */ }
    memory.pages += 1;
    saveMemory(memory);
  }

  // Decides, and shows the card.
  function decide(memory) {
    var facts = readFacts();
    // The helper is asked about notifications only when that card could
    // actually be chosen, so most visits make no extra request.
    var couldNotify = facts.canPush && facts.permission !== 'denied' &&
                      Date.now() >= memory.notifyUntil && memory.pages >= SETTINGS.pagesBeforeNotify;
    var gathered = couldNotify
      ? Promise.all([getPushKey(), isOn()]).then(function (answers) {
          facts.pushReady = !!answers[0];
          facts.subscribed = answers[1];
        })
      : Promise.resolve();

    gathered.then(function () {
      var kind = chooseCard(facts, memory, Date.now());
      if (kind && !openCard) showCard(kind, memory);
    });
  }

  // THE "NOTIFICATIONS" BOX ON /app/. The page holds the words and an empty
  // box; this fills it in and switches the button. It shows one of five things.
  function startNotifyBox() {
    var box = document.querySelector('[data-notify-box]');
    if (!box) return;
    var line = box.querySelector('[data-notify-status]');
    var button = box.querySelector('[data-notify-button]');
    var facts = readFacts();

    function say(text, buttonWords) {
      line.textContent = text;
      button.hidden = !buttonWords;
      button.disabled = false;
      if (buttonWords) button.textContent = buttonWords;
      box.hidden = false;
    }

    // 1. iPhone, but not from the Home Screen: Apple allows notifications only there.
    if (facts.ios && !facts.installed) {
      say('On iPhone and iPad, notifications work only from the app on your Home Screen. Install the app first (steps above), open it from your Home Screen, then come back to this page.');
      return;
    }
    if (!facts.canPush || facts.inApp) return;                 // this browser cannot: show nothing

    function refresh() {
      getPushKey().then(function (key) {
        if (!key) return;                                      // not switched on yet: show nothing
        if (Notification.permission === 'denied') {
          say('Notifications are blocked for Purevesting. To allow them, open your phone’s or browser’s settings, find Purevesting, and switch notifications on.');
          return;
        }
        isOn().then(function (on) {
          if (on) say('On. You get a short note when there is something worth reading, no more than one a day.', 'Turn off notifications');
          else say('Off. Turn them on to get a short note when there is something worth reading, no more than one a day.', 'Turn on notifications');
          button.setAttribute('data-state', on ? 'on' : 'off');
        });
      });
    }

    button.addEventListener('click', function () {
      var turningOn = button.getAttribute('data-state') !== 'on';
      button.disabled = true;
      var work = turningOn ? turnOn() : turnOff();
      work.then(function (answer) {
        var memory = loadMemory();
        if (answer === 'on') { count('notify_on'); }
        if (answer === 'off') {
          count('notify_off');
          memory.notifyNo = 3; memory.notifyUntil = NEVER;     // they chose off: never offer it again by itself
          saveMemory(memory);
        }
        if (answer === 'error' || answer === 'unavailable') {
          say('That did not work just now. Please try again in a little while.', turningOn ? 'Turn on notifications' : 'Turn off notifications');
          return;
        }
        refresh();
      });
    });

    refresh();
  }

  function start() {
    var memory = loadMemory();
    countThisPage(memory);
    startNotifyBox();
    if (readFacts().blockedPage) return;
    waitForAGoodMoment(function () { decide(loadMemory()); });
  }

  if (typeof window !== 'undefined' && window.document && typeof module === 'undefined') {
    start();
  }

  return {
    SETTINGS: SETTINGS,
    BLOCKED_PAGES: BLOCKED_PAGES,
    NEVER: NEVER,
    newMemory: newMemory,
    chooseCard: chooseCard
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AppPrompts;
}
