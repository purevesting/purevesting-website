/* ==========================================================================
   PUREVESTING — THE INSTALL AND NOTIFICATION CARDS
   Save at:  /assets/app-prompts.js   (assets/site.js, part 11, loads it on
   every page; nothing else needs to)

   The site works completely without it. This file only adds two small
   cards that slide up at the bottom of the screen, the Riba Check popup,
   and the "Notifications" box on /app/. Eight parts:

     1. The settings — every number you may want to change.
     2. What the phone remembers — in the phone's own storage, never sent.
     3. Where we are — installed? an iPhone? inside Instagram?
     4. Which card, if any — the one decision, as a plain function the tests
        check (tests/app-prompts.test.js).
     5. Notifications — turning them on and off, in the phone.
     6. The cards — how each one looks and what its buttons do.
     7. The Riba Check popup — a few seconds after a visit begins.
     8. The good moment, the "Notifications" box on /app/, and the start.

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

   THE RIBA CHECK POPUP (MAS, 25 Dec 2026) follows its own times: part 7.
   In one visit people see one thing: the popup or a card, never both.

   WHEN THE INSTALL CARD SHOWS (MAS, step 6.1, 27 Dec 2026)
     Never when a page opens. Only after the visitor's SECOND tool result
     (a zakat, a loan, a company checked…), counted over all visits, a
     moment after they stop typing. Closed: not again for 30 days.
   WHEN THE NOTIFICATION CARD SHOWS ("a good moment", MAS, 9 Dec 2026)
     Only when the reader has been on the page for a few seconds AND has
     scrolled well down it. "Not now" or the cross means: wait 14 days; the
     second time, 45 days; the third time, never.
   BOTH: never on /ask/, /join/ and the other pages in BLOCKED_PAGES. Never
     while typing. Never two in one visit. Never within 3 days of the last.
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
    resultsBeforeInstall: 2,    // the install card comes after this many tool results (over all visits)
    secondsAfterResult: 2,      // ... and this long after the result, so it is seen first
    daysToWaitInstall: 30,      // the install card was closed: not again for this long

    pagesBeforeNotify: 3,       // the reader has opened this many different pages before the notification card
    secondsOnPage: 12,          // they have stayed on the page this long ...
    scrollPart: 0.6,            // ... and scrolled down past this part of it (0.6 = 60%)
    daysBetweenCards: 3,        // after any card, no other card for this long
    daysToWait: [14, 45],       // the notification card: after the 1st "Not now" wait 14 days; the 2nd: 45; the 3rd: never
    memoryName: 'pv-app-prompts',

    // The Riba Check popup (part 7).
    ribaSeconds: 8,             // it comes this many seconds after a page opens
    ribaDaysBetween: 4,         // after it was shown: again after 4 days, so never more than twice in a week
    ribaDaysAfterClose: 7,      // after the cross or "Not now", or a look at /riba-check/: again after 7 days
    ribaMemoryName: 'pv-riba-popup'
  };

  // Pages where a card never shows: forms (a card gets in the way of
  // typing), the legal pages, the page that explains the app itself (it has
  // its own buttons), the Riba Check result page, and the offline page.
  var BLOCKED_PAGES = ['/ask/', '/join/', '/newsletter/', '/privacy/', '/disclaimer/', '/app/', '/offline/', '/result/', '/start/'];

  // Pages where the Riba Check popup never shows: forms, the legal pages, the
  // Riba Check's own pages, the halal map (people looking for help with
  // money) and /stop-the-genocide/. Everything under an address counts too.
  var RIBA_BLOCKED_PAGES = ['/ask/', '/join/', '/newsletter/', '/privacy/', '/disclaimer/', '/corrections/', '/app/', '/offline/',
                            '/riba-check/', '/result/', '/plan/', '/map/', '/stop-the-genocide/'];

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
      results: 0,          // tool results seen, over all visits (once per page visit)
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

  // ONE THING A VISIT. A note that lasts only until the tab is closed: "a card
  // or the popup was already shown in this visit".
  function shownThisVisit() {
    try { return !!sessionStorage.getItem('pv-card-shown'); } catch (problem) { return false; }
  }
  function markShownThisVisit() {
    try { sessionStorage.setItem('pv-card-shown', 'yes'); } catch (problem) { /* no storage */ }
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
      afterToolResult: false, // filled in later: are we asking because a tool just showed a result?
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
      shownThisVisit: shownThisVisit()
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

    var installOk = facts.afterToolResult && memory.results >= SETTINGS.resultsBeforeInstall &&
                    !memory.installDone && now >= memory.installUntil;
    var notifyOk = !facts.afterToolResult && facts.canPush && facts.pushReady && facts.permission !== 'denied' && !facts.subscribed &&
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

  // Two small line drawings (README.md, "Icons": 24 pixels, 2px lines).
  var ICONS = {
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    bell: '<path d="M6 16.5h12l-1.4-1.6V11a4.6 4.6 0 0 0-9.2 0v3.9z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>'
  };

  function drawing(name, extraClass) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (extraClass ? ' class="' + extraClass + '"' : '') + '>' + ICONS[name] + '</svg>';
  }

  // The iPhone's three steps as drawings: the same phone as on /app/, with
  // what to tap in yellow.
  function stepDrawing(shapes) {
    return '<svg class="art phone-step" viewBox="0 0 120 96" aria-hidden="true">' +
      '<rect class="fill-sky-soft" width="120" height="96" rx="8"/>' +
      '<path class="fill-ink" d="M22 96V20a10 10 0 0 1 10-10h56a10 10 0 0 1 10 10v76z"/>' +
      '<path class="fill-white" d="M28 96V20a4 4 0 0 1 4-4h56a4 4 0 0 1 4 4v76z"/>' + shapes + '</svg>';
  }
  var STEP_DRAWINGS = {
    share: stepDrawing('<path class="line-bill" d="M36 46h40M36 56h48"/><path class="fill-sky-soft" d="M28 68h64v28H28z"/>' +
      '<circle class="fill-sun" cx="60" cy="81" r="13"/><path class="line-tag" d="M55 79h-2v10h14V79h-2M60 83V72M56 76l4-4 4 4"/>'),
    add: stepDrawing('<path class="fill-steel-light" d="M28 38a6 6 0 0 1 6-6h52a6 6 0 0 1 6 6v58H28z"/><path class="line-bill" d="M36 46h34"/>' +
      '<rect class="fill-sun" x="28" y="58" width="64" height="22"/><path class="line-tag" d="M36 69h30M82 65v8M78 69h8"/>'),
    done: stepDrawing('<path class="fill-sky" d="M28 16h64v80H28z"/><circle class="fill-sky-field" cx="60" cy="56" r="26"/>' +
      '<rect class="fill-white" x="42" y="38" width="36" height="36" rx="9"/><image href="/assets/img/logo.svg" x="46" y="42" width="28" height="28"/>')
  };

  // What each card says. Plain words, short sentences (README.md, "Writing rules").
  // The cards promise "no more than one a day": the checker keeps that true
  // for worker/notifications.txt.
  var CARDS = {
    'install-android': {
      icon: 'phone',
      title: 'Keep Purevesting on your home screen',
      titleComputer: 'Keep Purevesting on your computer',
      text: 'No app store. Free.',
      yes: 'Install',
      no: 'Not now'
    },
    'install-ios': {
      title: 'Keep Purevesting on your home screen',
      steps: '<ol class="phone-steps app-card-steps">' +
               '<li>' + STEP_DRAWINGS.share + '<span>Tap <strong>Share</strong></span></li>' +
               '<li>' + STEP_DRAWINGS.add + '<span>Tap <strong>Add to Home Screen</strong></span></li>' +
               '<li>' + STEP_DRAWINGS.done + '<span>Tap <strong>Add</strong></span></li>' +
             '</ol>' +
             '<p class="app-card-hint">No Share button? Tap <strong>···</strong> first.</p>',
      more: '<a href="/app/#iphone">More help</a>',
      no: 'Got it'
    },
    'notify': {
      icon: 'bell',
      title: 'Short notes. Only when it matters.',
      text: 'One a day at most.',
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

  // "Not now" or the cross. The install card stays away for 30 days, each
  // time. The notification card waits longer the second time, and after the
  // third it never comes back.
  function snooze(memory, kind) {
    if (kind === 'notify') {
      memory.notifyNo += 1;
      var days = SETTINGS.daysToWait[memory.notifyNo - 1];
      memory.notifyUntil = days ? Date.now() + days * DAY : NEVER;
    } else {
      memory.installNo += 1;
      memory.installUntil = Date.now() + SETTINGS.daysToWaitInstall * DAY;
    }
    saveMemory(memory);
  }

  // Puts a card on the screen. `kind` is one of the three above.
  function showCard(kind, memory) {
    var words = CARDS[kind];
    var onPhone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || kind === 'install-ios';
    var title = !onPhone && words.titleComputer ? words.titleComputer : words.title;
    var element = document.createElement('aside');
    element.className = 'app-card' + (words.steps ? ' app-card-drawn' : '');
    // The notification card takes the keyboard's focus. The install card does
    // not: it comes while someone is using a tool, so their place stays.
    element.setAttribute('role', kind === 'notify' ? 'dialog' : 'region');
    element.setAttribute('aria-labelledby', 'app-card-title');
    element.tabIndex = -1;

    // The card is static words from this file, never anything a visitor
    // typed, so it is safe to build as one piece of HTML.
    element.innerHTML =
      '<button type="button" class="app-card-close" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>' +
      '</button>' +
      (words.icon ? '<span class="icon" aria-hidden="true">' + drawing(words.icon) + '</span>' : '') +
      '<div class="app-card-body">' +
        '<h2 id="app-card-title">' + title + '</h2>' +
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
    if (kind === 'notify') {
      try { element.focus({ preventScroll: true }); } catch (problem) { /* older browsers */ }
    }

    // Remember that a card was shown: nothing else for a few days.
    memory.anyUntil = Date.now() + SETTINGS.daysBetweenCards * DAY;
    saveMemory(memory);
    markShownThisVisit();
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
            finish('Done. A first note is on its way.', 'OK');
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


  /* 7. THE RIBA CHECK POPUP ================================================
     A small gold card for the ₹49 Riba Check (MAS, 25 Dec 2026). It slides
     up at the bottom of the screen, a few seconds after a page opens. The
     page behind it can still be read and scrolled.
       - First visit: yes. Then again after 4 days, so never more than twice
         in a week. Closed, or /riba-check/ opened: again after 7 days.
       - Never to someone whose result is on this phone: they have paid.
       - Never on RIBA_BLOCKED_PAGES, while typing, or while a gold Riba
         Check block is already on the screen.
     The phone remembers one date ("pv-riba-popup"). Without storage it
     never shows. To change the times: part 1. To switch it off: delete the
     line "startRibaPopup();" near the end of this file.
     Shows on: every page except RIBA_BLOCKED_PAGES. */

  // The one decision, as a plain function the tests check. `until` is the
  // date the phone remembers (0 = never shown before).
  function ribaPopupDue(facts, until, now) {
    if (facts.blockedPage || facts.hasResult || facts.shownThisVisit || !facts.online) return false;
    return now >= until;
  }

  function isRibaBlocked(path) {
    return RIBA_BLOCKED_PAGES.some(function (address) { return path.indexOf(address) === 0; });
  }

  // The remembered date, or NEVER when this browser keeps nothing.
  function ribaWaitsUntil() {
    try { return Number(localStorage.getItem(SETTINGS.ribaMemoryName)) || 0; } catch (problem) { return NEVER; }
  }

  // "No popup for this many days." Gives false when nothing can be kept.
  function ribaWait(days) {
    try {
      localStorage.setItem(SETTINGS.ribaMemoryName, String(Date.now() + days * DAY));
      return true;
    } catch (problem) { return false; }
  }

  // The family from the top of /riba-check/, leaning on the white part.
  var RIBA_FAMILY =
    '<svg class="art rck-pop-family" viewBox="0 0 360 124" aria-hidden="true">' +
    '<path class="fill-green" d="M58 124V102q0-28 30-30h40q30 2 30 30v22z"/>' +
    '<path class="fill-white" d="M78 50q0-34 30-34t30 34q0 20 12 48-18 14-42 12T66 98q12-24 12-48z"/>' +
    '<path class="fill-skin-2" d="M92 50q0-20 17-20t17 20-17 23-17-23z"/>' +
    '<path class="fill-sky-deep" d="M194 124V98q0-28 30-30h36q30 2 30 30v26z"/>' +
    '<path class="fill-skin" d="M231 56h22v16q-11 8-22 0z"/>' +
    '<circle class="fill-skin" cx="242" cy="40" r="24"/>' +
    '<path class="fill-hair" d="M218 40q-3-30 24-30t25 30q-6-13-17-15-14 6-32 15z"/>' +
    '<path class="fill-hair" d="M219 43q4 6 6 8 17 8 34 0 3-3 7-9 2 25-24 26-24-2-23-25z"/>' +
    '<circle class="fill-skin" cx="324" cy="103" r="19"/>' +
    '<path class="fill-hair" d="M305 105q-5-25 19-25t20 23q-11 0-23-6-4 7-16 8z"/>' +
    '<path class="line-arm-green" d="M74 108L98 128"/>' +
    '<path class="line-arm-green" d="M146 106L160 134"/>' +
    '<circle class="fill-skin-2" cx="102" cy="129" r="8"/>' +
    '<path class="fill-skin-2" d="M154 130l12-3 6 13q3 13-3 14t-6-10l-7-7z"/>' +
    '<path class="line-arm-sky" d="M206 106L222 127M280 106L268 127"/>' +
    '<circle class="fill-skin" cx="225" cy="128" r="8"/>' +
    '<circle class="fill-skin" cx="265" cy="128" r="8"/>' +
    '<circle class="fill-skin" cx="307" cy="125" r="6"/>' +
    '<circle class="fill-skin" cx="341" cy="125" r="6"/>' +
    '</svg>';

  function showRibaPopup() {
    if (!ribaWait(SETTINGS.ribaDaysBetween)) return;
    markShownThisVisit();

    var popup = document.createElement('aside');
    popup.className = 'rck-pop';
    popup.setAttribute('aria-label', 'Riba Check');
    popup.innerHTML =
      '<button type="button" class="app-card-close" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>' +
      '</button>' +
      RIBA_FAMILY +
      '<div class="rck-pop-words">' +
        '<h2>How much riba is in your money?</h2>' +
        '<p>The interest you pay and receive in a year.</p>' +
        '<div class="rck-pop-actions">' +
          '<a class="button" href="/riba-check/?from=popup">See what you get, ₹49</a>' +
          '<button type="button" class="rck-pop-no">Not now</button>' +
        '</div>' +
      '</div>';

    function close() {
      document.removeEventListener('keydown', onKey);
      popup.remove();
      ribaWait(SETTINGS.ribaDaysAfterClose);
    }
    function onKey(event) { if (event.key === 'Escape') close(); }

    popup.querySelector('.app-card-close').addEventListener('click', close);
    popup.querySelector('.rck-pop-no').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(popup);
    if (typeof window.pvCount === 'function') window.pvCount('rck_pop', '/from/popup');
  }

  function startRibaPopup() {
    var path = location.pathname.replace(/index\.html$/, '');
    if (path === '/riba-check/') { ribaWait(SETTINGS.ribaDaysAfterClose); return; }

    function due() {
      var result = '';
      try { result = localStorage.getItem('purevesting-riba-answers') || ''; } catch (problem) { /* no storage */ }
      return ribaPopupDue({
        blockedPage: isRibaBlocked(path),
        hasResult: result !== '',            // kept by assets/tools/riba-memory.js
        shownThisVisit: shownThisVisit(),
        online: navigator.onLine !== false
      }, ribaWaitsUntil(), Date.now());
    }

    // Is a gold Riba Check block already on the screen?
    function goldOnScreen() {
      return Array.prototype.some.call(document.querySelectorAll('.rck-card, .rck-box'), function (block) {
        var place = block.getBoundingClientRect();
        return place.top < window.innerHeight && place.bottom > 0;
      });
    }

    function tryNow() {
      if (!due()) return;
      if (document.hidden || typingNow() || openCard || goldOnScreen()) { setTimeout(tryNow, 2000); return; }
      showRibaPopup();
    }

    if (due()) setTimeout(tryNow, SETTINGS.ribaSeconds * 1000);
  }


  /* 8. THE GOOD MOMENT, THE BOX ON /app/, AND THE START ====================*/

  // Is the visitor in a box, typing?
  function typingNow() {
    var active = document.activeElement;
    return !!(active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
  }

  // Calls `then` once, when the reader has been on the page a while and has
  // scrolled well down it, and is not typing.
  function waitForAGoodMoment(then) {
    var timePassed = false;
    var scrolledFar = false;
    var finished = false;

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

  // Decides, and shows the card. `afterToolResult` is true when a tool has
  // just shown a result: only then can it be the install card.
  function decide(memory, afterToolResult) {
    var facts = readFacts();
    facts.afterToolResult = afterToolResult === true;
    // The helper is asked about notifications only when that card could
    // actually be chosen, so most visits make no extra request.
    var couldNotify = !facts.afterToolResult && facts.canPush && facts.permission !== 'denied' &&
                      Date.now() >= memory.notifyUntil && memory.pages >= SETTINGS.pagesBeforeNotify;
    var gathered = couldNotify
      ? Promise.all([getPushKey(), isOn()]).then(function (answers) {
          facts.pushReady = !!answers[0];
          facts.subscribed = answers[1];
        })
      : Promise.resolve();

    gathered.then(function () {
      var kind = chooseCard(facts, memory, Date.now());
      // Never in the same visit as the Riba Check popup (part 7), even if it
      // opened while we were asking the helper.
      if (kind && !openCard && !shownThisVisit()) showCard(kind, memory);
    });
  }

  // THE INSTALL CARD'S MOMENT (step 6.1). A tool showed a result: count it on
  // this phone. From the second one on, wait until the visitor has seen it and
  // is not typing, then decide.
  function countResults() {
    function gotResult() {
      var memory = loadMemory();
      memory.results += 1;
      saveMemory(memory);
      if (memory.results < SETTINGS.resultsBeforeInstall) return;
      setTimeout(function tryNow() {
        if (document.hidden || typingNow()) { setTimeout(tryNow, 1000); return; }
        decide(loadMemory(), true);
      }, SETTINGS.secondsAfterResult * 1000);
    }
    // site.js part 10 says so once per page visit; perhaps before this file arrived.
    if (window.toolResultShown) gotResult();
    else document.addEventListener('tool-result', gotResult, { once: true });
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
      say('On iPhone, notifications work only from the Home Screen app. Install it (steps above), open it, then come back here.');
      return;
    }
    if (!facts.canPush || facts.inApp) return;                 // this browser cannot: show nothing

    function refresh() {
      getPushKey().then(function (key) {
        if (!key) return;                                      // not switched on yet: show nothing
        if (Notification.permission === 'denied') {
          say('Blocked. Allow notifications for Purevesting in your phone’s settings.');
          return;
        }
        isOn().then(function (on) {
          if (on) say('On.', 'Turn off notifications');
          else say('Off.', 'Turn on notifications');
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
          say('That did not work. Try again in a bit.', turningOn ? 'Turn on notifications' : 'Turn off notifications');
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
    startRibaPopup();
    countResults();
    if (readFacts().blockedPage) return;
    waitForAGoodMoment(function () { decide(loadMemory()); });
  }

  if (typeof window !== 'undefined' && window.document && typeof module === 'undefined') {
    start();
  }

  return {
    SETTINGS: SETTINGS,
    BLOCKED_PAGES: BLOCKED_PAGES,
    RIBA_BLOCKED_PAGES: RIBA_BLOCKED_PAGES,
    ribaPopupDue: ribaPopupDue,
    isRibaBlocked: isRibaBlocked,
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
