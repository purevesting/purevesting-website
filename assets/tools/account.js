/* ==========================================================================
   PUREVESTING — THE LOGIN: SIGN IN, SIGN OUT, THE SAME THINGS EVERYWHERE
   Save at:  /assets/tools/account.js
   Shows on: nothing by itself. While the login is open, the page maker loads
             it on every page with a Save button and on /me/. While it is
             closed (account-settings.js), no page loads it.
             The cards a visitor sees are in me-page.js.

   IT TALKS TO SUPABASE with plain requests: no code from another website.
     /auth/v1/…  the sign-in (Supabase calls this part "Auth")
     /rest/v1/…  the two tables, "profiles" and "saved" (supabase/schema.sql)
   and to our own helper, for one thing: /api/account/delete.

   WHAT IT SENDS: the email someone signs in with, and what they saved
   (MyStore.things()). Nothing that was only typed.

   MEMBERS (step 5.4): what they gave and their Riba Check travel only while
   the membership lasts (part 3); the database refuses them otherwise. A
   member's days are counted on the phone's own calendar here, and on India's
   in the database.

   WHAT IT KEEPS IN THE BROWSER, next to my-store.js's own:
     purevesting-account      the sign-in: two passes from Supabase, the
                              person's number and email, and until when they
                              are a member
     purevesting-signing-in   while someone is signing in: what they asked for
     purevesting-synced       whose account this browser last matched, and the
                              time of each thing at that moment
     purevesting-older-copies what a newer copy took the place of at the first
                              sign-in (it goes into "Download my data")

   HOW TWO PHONES STAY THE SAME (planSync, part 2)
     - Of two copies of one thing, the newer wins.
     - A thing that is only here is sent. A thing that is only in the account
       is fetched.
     - Unless both had it last time, and it is gone from one side since: then
       it was taken off there, and it goes from the other side too.
     - At the first sign-in there is no "last time", so nothing is ever taken
       off a phone then.

   THE PARTS, TOP TO BOTTOM
     1. The names
     2. Who wins: planSync (tests/account.test.js)
     3. What may be sent
     4. The browser's storage
     5. Talking to Supabase
     6. Asking to sign in: the email link, Google
     7. Coming back signed in, and agreeing
     8. The sync
     9. Sign out, clear, download, a member's emails, delete
     10. Start, and what other files may use
   ========================================================================== */

var Account = (function () {

  /* 1. THE NAMES ========================================================= */

  var SESSION = 'purevesting-account';
  var ASKED = 'purevesting-signing-in';
  var SYNCED = 'purevesting-synced';
  var OLDER = 'purevesting-older-copies';
  var LINK_WORKS_FOR = 60 * 60 * 1000;      // an email link works for one hour


  /* 2. WHO WINS ==========================================================
     here:   what this phone holds    [{ kind, key, data, at }]
     there:  what the account holds   the same
     synced: the times at the last sync { 'company/INFY': '2026-…' }, or {}
     Gives back five lists. It changes nothing itself. */

  function nameOf(thing) { return thing.kind + '/' + thing.key; }
  function timeOf(text) { return Date.parse(text); }

  function planSync(here, there, synced) {
    var plan = { send: [], fetch: [], takeOffHere: [], takeOffThere: [], older: [] };
    var mine = {}, theirs = {}, names = [];
    here.forEach(function (thing) { mine[nameOf(thing)] = thing; names.push(nameOf(thing)); });
    there.forEach(function (thing) {
      theirs[nameOf(thing)] = thing;
      if (!mine[nameOf(thing)]) names.push(nameOf(thing));
    });

    names.forEach(function (name) {
      var local = mine[name], remote = theirs[name];
      var last = Object.prototype.hasOwnProperty.call(synced, name) ? timeOf(synced[name]) : null;

      if (local && remote) {
        if (timeOf(local.at) > timeOf(remote.at)) plan.send.push(local);
        if (timeOf(remote.at) > timeOf(local.at)) {
          plan.fetch.push(remote);
          // They never met before, and they differ: keep the older one too.
          if (last === null && local.kind !== 'company' && !sameData(local.data, remote.data)) plan.older.push(local);
        }
      } else if (local) {
        if (last !== null && timeOf(local.at) <= last) plan.takeOffHere.push(local);
        else plan.send.push(local);
      } else {
        if (last !== null && timeOf(remote.at) <= last) plan.takeOffThere.push(remote);
        else plan.fetch.push(remote);
      }
    });
    return plan;
  }

  // The same words and numbers, whatever order they are written in.
  function sameData(one, other) { return inOrder(one) === inOrder(other); }
  function inOrder(value) {
    if (Array.isArray(value)) return '[' + value.map(inOrder).join() + ']';
    if (!value || typeof value !== 'object') return JSON.stringify(value);
    return '{' + Object.keys(value).sort().map(function (name) { return JSON.stringify(name) + ':' + inOrder(value[name]); }).join() + '}';
  }


  /* 3. WHAT MAY BE SENT ==================================================
     Never a PAN, an Aadhaar, an account or a card number. The only box that
     takes free text is the list of names in "Check my stocks", and somebody
     may paste a whole statement into it: such a line is left out. */

  var LOOKS_LIKE_PAN = /\b[a-z]{5}[0-9]{4}[a-z]\b/i;
  var LONG_NUMBER = /[0-9]([ -]?[0-9]){8,}/;
  var BIGGEST = 60000;                      // letters; the database refuses more

  // The thing as it may be sent, or null when it must stay here.
  function readyToSend(thing) {
    var data = thing.data;
    if (thing.kind === 'stocks') {
      data = { names: (Array.isArray(data.names) ? data.names : []).filter(function (name) {
        return !LOOKS_LIKE_PAN.test(name) && !LONG_NUMBER.test(name);
      }), savedOn: data.savedOn };
    }
    var words = JSON.stringify(data);
    if (LOOKS_LIKE_PAN.test(words) || words.length > BIGGEST) return null;
    return { kind: thing.kind, key: thing.key, data: data, updated_at: thing.at };
  }

  // A member's own things stay on the phone when nobody is a member (any more).
  var FOR_MEMBERS = ['gift', 'ribaCheck'];
  function mayTravel(thing, isMember) {
    return isMember || FOR_MEMBERS.indexOf(thing.kind) === -1;
  }

  // Everything above, for the tests (Node), which have no page.
  if (typeof document === 'undefined') return { planSync: planSync, readyToSend: readyToSend, mayTravel: mayTravel };


  /* 4. THE BROWSER'S STORAGE ============================================= */

  function read(name) {
    try { return JSON.parse(window.localStorage.getItem(name)); } catch (problem) { return null; }
  }
  function write(name, value) {
    try { window.localStorage.setItem(name, JSON.stringify(value)); } catch (problem) { /* saving is off */ }
  }
  function forget(name) {
    try { window.localStorage.removeItem(name); } catch (problem) { /* nothing was kept */ }
  }

  // Signed in, agreed, and ready to sync.
  function isSignedIn() {
    var session = read(SESSION);
    return !!session && session.ready === true;
  }
  function email() {
    var session = read(SESSION);
    return session ? session.email : '';
  }

  // The last day of this person's membership, like '2027-12-26', or ''.
  function memberUntil() {
    var session = read(SESSION);
    return session && session.ready && session.memberUntil || '';
  }
  function isMember() { return memberUntil() >= MyStore.today(); }
  // Does this member want the emails about their companies?
  function wantsNews() {
    var session = read(SESSION);
    return !!session && session.newsEmails !== false;
  }


  /* 5. TALKING TO SUPABASE ===============================================
     Every promise below ends well, or with an Error whose message is one of
       'no-reach'    no internet, or Supabase does not answer
       'signed-out'  the sign-in is no longer good
       'refused'     Supabase said no
       'too-many'    asked too often */

  function ask(path, method, body, headers) {
    var all = { apikey: AccountSettings.publicKey };
    Object.keys(headers || {}).forEach(function (name) { all[name] = headers[name]; });
    if (body !== undefined) all['Content-Type'] = 'application/json';
    return fetch(AccountSettings.projectUrl + path, {
      method: method,
      headers: all,
      body: body === undefined ? undefined : JSON.stringify(body)
    }).catch(function () { throw new Error('no-reach'); }).then(function (answer) {
      if (answer.ok) return answer.text().then(function (text) { return text ? JSON.parse(text) : null; });
      var problem = new Error(answer.status === 429 ? 'too-many' : answer.status >= 500 ? 'no-reach' : 'refused');
      problem.status = answer.status;
      throw problem;
    });
  }

  // The same, as the person who is signed in. A pass works for an hour; a new
  // one is fetched a minute before it ends, or when Supabase refuses the old.
  function askSignedIn(path, method, body, headers) {
    function go(pass) {
      var all = { Authorization: 'Bearer ' + pass };
      Object.keys(headers || {}).forEach(function (name) { all[name] = headers[name]; });
      return ask(path, method, body, all);
    }
    return goodPass(false).then(go).catch(function (problem) {
      if (problem.status !== 401) throw problem;
      return goodPass(true).then(go);
    });
  }

  function goodPass(getNew) {
    var session = read(SESSION);
    if (!session) return Promise.reject(new Error('signed-out'));
    if (!getNew && session.until - 60000 > Date.now()) return Promise.resolve(session.pass);
    return ask('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: session.renew }).then(function (fresh) {
      var now = read(SESSION) || session;
      now.pass = fresh.access_token;
      now.renew = fresh.refresh_token;
      now.until = Date.now() + fresh.expires_in * 1000;
      write(SESSION, now);
      return now.pass;
    }, function (problem) {
      if (problem.message !== 'refused') throw problem;
      forgetSignIn();                       // the account was deleted, or signed out
      throw new Error('signed-out');
    });
  }

  // Forgets the sign-in, and what was the same last time. Remembers whose
  // things these are, so they never slip into another person's account.
  function forgetSignIn() {
    var synced = read(SYNCED);
    forget(SESSION);
    if (synced) write(SYNCED, { owner: synced.owner, times: {} });
  }

  // One job at a time, also when the site is open in two tabs.
  function oneAtATime(job) {
    if (navigator.locks && navigator.locks.request) return navigator.locks.request('purevesting-account', job);
    return job();
  }


  /* 6. ASKING TO SIGN IN =================================================
     Both buttons say "Agree and …": the tap is the consent. ASKED remembers
     it until the person comes back. */

  function askForLink(address) {
    address = address.trim().toLowerCase();
    return ask('/auth/v1/otp', 'POST', { email: address, create_user: true }).then(function () {
      write(ASKED, { email: address, at: Date.now() });
    });
  }

  // Goes to Google, and comes back to /me/?code=… . The "verifier" is a secret
  // word only this browser knows: a stolen code is no use without it.
  function goToGoogle() {
    var verifier = letters(window.crypto.getRandomValues(new Uint8Array(32)));
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (sum) {
      write(ASKED, { google: verifier, at: Date.now() });
      window.location.assign(AccountSettings.projectUrl + '/auth/v1/authorize?provider=google' +
        '&redirect_to=' + encodeURIComponent(window.location.origin + '/me/') +
        '&code_challenge=' + letters(new Uint8Array(sum)) + '&code_challenge_method=s256');
    });
  }

  // Bytes as letters that are safe in an address (called "base64url").
  function letters(bytes) {
    return btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function waitingFor() {
    var asked = read(ASKED);
    return asked && asked.email && Date.now() - asked.at < LINK_WORKS_FOR ? asked.email : '';
  }
  function stopWaiting() { forget(ASKED); }


  /* 7. COMING BACK SIGNED IN, AND AGREEING ===============================
     where() says what /me/ should show:
       'out'      the sign-in card
       'waiting'  "Open the link we sent"
       'link'     a link was opened in a browser that did not ask for it: a
                  tap is needed. (Some mail programs open every link to look
                  for viruses. They never tap.)
       'agree'    signed in, but this person has not agreed yet
       'mix'      what is saved here belongs to someone else, or this browser
                  did not ask for the link: may it go into this account?
       'in'       signed in */

  var link = '';                            // the code of an email link, until it is used

  function where() {
    var session = read(SESSION);
    if (link) return 'link';
    if (session) return session.ready ? 'in' : session.step;
    return waitingFor() ? 'waiting' : 'out';
  }

  // Reads the address of /me/, and takes the codes out of it at once.
  // Gives back a promise; the Error says 'refused' for an old or used link,
  // and 'google' when Google did not sign the person in.
  function comeBack() {
    var hash = new URLSearchParams(window.location.hash.slice(1));
    var query = new URLSearchParams(window.location.search);
    var asked = read(ASKED) || {};
    var code = query.get('code');
    var failed = query.get('error') || hash.get('error');
    link = hash.get('token_hash') || '';
    if (link || code || failed) window.history.replaceState(null, '', window.location.pathname);

    if (failed) { stopWaiting(); return Promise.reject(new Error(asked.google ? 'google' : 'refused')); }
    if (code && asked.google) {
      return ask('/auth/v1/token?grant_type=pkce', 'POST', { auth_code: code, code_verifier: asked.google }).then(function (answer) {
        return begin(answer, true);
      });
    }
    if (link && waitingFor()) return useLink();
    var session = read(SESSION);
    if (session && !session.ready) return goOn();
    return Promise.resolve();
  }

  function useLink() {
    var code = link, asked = waitingFor();
    link = '';
    return ask('/auth/v1/verify', 'POST', { type: 'email', token_hash: code }).then(function (answer) {
      return begin(answer, answer.user.email.toLowerCase() === asked);
    }, function (problem) {
      if (problem.message === 'refused') stopWaiting();     // an old or used link: ask again
      else link = code;                                     // no internet: the same link may still work
      throw problem;
    });
  }

  // Supabase says who it is. "askedHere": this browser asked for it, so the
  // person has seen what we keep, and has tapped "Agree".
  function begin(answer, askedHere) {
    stopWaiting();
    link = '';
    write(SESSION, {
      pass: answer.access_token, renew: answer.refresh_token, until: Date.now() + answer.expires_in * 1000,
      id: answer.user.id, email: answer.user.email, ready: false, step: 'agree', askedHere: askedHere
    });
    return goOn();
  }

  // Writes something down beside the sign-in.
  function change(changes) {
    var session = read(SESSION);
    if (!session) return;
    Object.keys(changes).forEach(function (name) { session[name] = changes[name]; });
    write(SESSION, session);
  }

  // The next step towards 'in'.
  function goOn() {
    return askSignedIn('/rest/v1/profiles?select=consent_at', 'GET').then(function (profiles) {
      var session = read(SESSION);
      if (!profiles.length) { forgetSignIn(); throw new Error('signed-out'); }
      if (!profiles[0].consent_at) {
        if (!session.askedHere) { change({ step: 'agree' }); return; }
        return askSignedIn('/rest/v1/rpc/agree', 'POST', {}).then(lookAtWhatIsHere);
      }
      return lookAtWhatIsHere();
    });
  }

  function lookAtWhatIsHere() {
    var session = read(SESSION), synced = read(SYNCED);
    var someoneElses = !!synced && synced.owner !== session.id;
    if (MyStore.hasAnything() && (someoneElses || !session.askedHere)) { change({ step: 'mix' }); return; }
    return getReady();
  }

  // "Agree and continue", on the card that shows the email.
  function agree() {
    change({ askedHere: true });
    return goOn();
  }

  // "Yes", on the card of 'mix'.
  function getReady() {
    var synced = read(SYNCED), session = read(SESSION);
    if (!synced || synced.owner !== session.id) write(SYNCED, { owner: session.id, times: {} });
    change({ ready: true });
    return sync();
  }


  /* 8. THE SYNC ==========================================================
     Gives back { changed: true } when something here is different now, and
     { older: [...] } with what a newer copy took the place of. */

  var onChange = function () {};

  function sync() {
    return oneAtATime(function () {
      if (!isSignedIn() || !MyStore.isOn()) return Promise.resolve({ changed: false, older: [] });
      // The profile and its saved things, in one question. No profile: the
      // account was deleted on another phone. That is not the same as an empty
      // account, so nothing here may be taken off.
      return askSignedIn('/rest/v1/profiles?select=id,member_until,news_emails,saved(kind,key,data,updated_at)', 'GET').then(function (profiles) {
        if (!profiles.length) { forgetSignIn(); throw new Error('signed-out'); }
        var before = memberUntil() + wantsNews();
        change({ memberUntil: profiles[0].member_until || '', newsEmails: profiles[0].news_emails });
        var membershipChanged = memberUntil() + wantsNews() !== before;
        var there = profiles[0].saved.map(function (row) { return { kind: row.kind, key: row.key, data: row.data, at: row.updated_at }; });
        // The browser threw everything away by itself? Then nothing was
        // "taken off" here: fetch it all again.
        var times = MyStore.isThere() ? (read(SYNCED) || {}).times || {} : {};
        var plan = planSync(MyStore.things(), there, times);
        var somethingCame = plan.fetch.length + plan.takeOffHere.length > 0;
        var result = { changed: somethingCame || membershipChanged, older: plan.older };

        if (plan.older.length) write(OLDER, (read(OLDER) || []).concat(plan.older));
        if (somethingCame && !MyStore.putThings(plan.fetch, plan.takeOffHere)) throw new Error('no-reach');
        remember(there, plan.takeOffThere);

        return send(plan.send).then(function (sent) {
          remember(there.concat(sent), plan.takeOffThere);
          return takeOffThere(plan.takeOffThere);
        }).then(function () {
          var gone = plan.takeOffThere.map(nameOf);
          var synced = read(SYNCED);
          if (synced) { gone.forEach(function (name) { delete synced.times[name]; }); write(SYNCED, synced); }
          return result;
        });
      });
    }).then(function (result) {
      if (result.changed) onChange(result);
      return result;
    });
  }

  // Writes down what is the same on both sides now, for next time. A thing
  // that must still be deleted in the account stays on the list until it is.
  function remember(there, stillToGo) {
    var synced = read(SYNCED);
    if (!synced) return;
    var here = {}, times = {};
    MyStore.things().forEach(function (thing) { here[nameOf(thing)] = true; });
    there.concat(stillToGo).forEach(function (thing) {
      if (here[nameOf(thing)] || stillToGo.indexOf(thing) !== -1) times[nameOf(thing)] = thing.at;
    });
    write(SYNCED, { owner: synced.owner, times: times });
  }

  function send(things) {
    var member = isMember();
    var rows = things.filter(function (thing) { return mayTravel(thing, member); }).map(readyToSend).filter(Boolean);
    if (!rows.length) return Promise.resolve([]);
    return askSignedIn('/rest/v1/saved?on_conflict=user_id,kind,key&select=kind,key,updated_at', 'POST', rows,
      { Prefer: 'resolution=merge-duplicates,return=representation' }).then(function (answers) {
      var sent = answers.map(function (row) { return { kind: row.kind, key: row.key, at: row.updated_at }; });
      // This phone's clock runs ahead: the database wrote its own time.
      // Use that one here too, unless the thing was saved again meanwhile.
      var before = {}, now = {};
      things.forEach(function (thing) { before[nameOf(thing)] = thing.at; });
      MyStore.things().forEach(function (thing) { now[nameOf(thing)] = thing; });
      var corrected = sent.filter(function (thing) {
        var mine = now[nameOf(thing)];
        return mine && mine.at === before[nameOf(thing)] && timeOf(mine.at) !== timeOf(thing.at);
      }).map(function (thing) {
        return { kind: thing.kind, key: thing.key, data: now[nameOf(thing)].data, at: thing.at };
      });
      if (corrected.length) MyStore.putThings(corrected, []);
      return sent;
    });
  }

  // Only the copy we saw is deleted. A newer one, saved a moment ago on
  // another phone, stays.
  function takeOffThere(things) {
    return things.reduce(function (before, thing) {
      return before.then(function () {
        return askSignedIn('/rest/v1/saved?kind=eq.' + encodeURIComponent(thing.kind) + '&key=eq.' + encodeURIComponent(thing.key) +
          '&updated_at=lte.' + encodeURIComponent(thing.at), 'DELETE');
      });
    }, Promise.resolve());
  }


  /* 9. SIGN OUT, CLEAR, DOWNLOAD, A MEMBER'S EMAILS, DELETE ============== */

  // Everything saved is sent first. "clearHere": also empty this browser, but
  // only when the account really has it all.
  function signOut(clearHere) {
    var first = isSignedIn() ? sync() : Promise.resolve();
    if (!clearHere) first = first.catch(function () { /* sign out anyway */ });
    return first.then(function () {
      return askSignedIn('/auth/v1/logout?scope=local', 'POST').catch(function () { /* the pass ends by itself */ });
    }).then(function () {
      forgetSignIn();
      if (clearHere) clearThisBrowser();
    });
  }

  function clearThisBrowser() {
    MyStore.clearAll();
    forget(SYNCED);
    forget(OLDER);
  }

  // "Clear everything" while signed in: the account first, then this browser.
  function clearEverywhere() {
    return oneAtATime(function () {
      var session = read(SESSION);
      if (!session) return Promise.reject(new Error('signed-out'));
      return askSignedIn('/rest/v1/saved?user_id=eq.' + session.id, 'DELETE').then(function () {
        clearThisBrowser();
        write(SYNCED, { owner: session.id, times: {} });
      });
    });
  }

  // For "Download my data": the profile, and every line of the account.
  function everything() {
    return Promise.all([
      askSignedIn('/rest/v1/profiles?select=email,created_at,consent_at,member_until,news_emails', 'GET'),
      askSignedIn('/rest/v1/saved?select=kind,key,data,updated_at&order=kind,key&limit=1000', 'GET')
    ]).then(function (answers) {
      return { profile: answers[0][0], saved: answers[1], olderCopies: read(OLDER) || [] };
    });
  }

  // The switch "Email me when a saved company changes".
  function setNews(wanted) {
    return askSignedIn('/rest/v1/rpc/set_news_emails', 'POST', { wanted: wanted }).then(function (now) {
      change({ newsEmails: now });
    });
  }

  // The helper deletes the sign-in, and the database everything with it. What
  // is saved in this browser is left alone.
  function deleteAccount() {
    return oneAtATime(function () {
      return goodPass(false).then(function (pass) {
        return fetch('/api/account/delete', { method: 'POST', headers: { Authorization: 'Bearer ' + pass } });
      }).then(function (answer) {
        if (!answer.ok) throw new Error('refused');
        forgetSignIn();
        forget(SYNCED);
      });
    });
  }


  /* 10. START ============================================================
     On every page with a Save button: match with the account when the page
     opens, and a moment after each save. No internet? The next page tries. */

  var soon = null;
  function syncSoon() {
    window.clearTimeout(soon);
    soon = window.setTimeout(syncQuietly, 50);
  }
  function syncQuietly() {
    if (isSignedIn()) sync().catch(function () { /* the next page tries again */ });
  }

  MyStore.onSave(syncSoon);
  // /me/ starts by itself (me-page.js): it may have a sign-in to finish first.
  if (!document.getElementById('me-account')) syncQuietly();

  return {
    planSync: planSync,
    readyToSend: readyToSend,
    mayTravel: mayTravel,
    memberUntil: memberUntil,
    isMember: isMember,
    wantsNews: wantsNews,
    setNews: setNews,
    where: where,
    email: email,
    waitingFor: waitingFor,
    stopWaiting: stopWaiting,
    isSignedIn: isSignedIn,
    askForLink: askForLink,
    goToGoogle: goToGoogle,
    comeBack: comeBack,
    useLink: useLink,
    agree: agree,
    getReady: getReady,
    sync: sync,
    signOut: signOut,
    clearHere: clearThisBrowser,
    clearEverywhere: clearEverywhere,
    everything: everything,
    deleteAccount: deleteAccount,
    whenChanged: function (listener) { onChange = listener; }
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Account;
}
