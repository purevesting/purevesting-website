/* ==========================================================================
   PUREVESTING — SAVING AND READING
   Save at:  /assets/tools/my-store.js
   Shows on: nothing by itself. Loaded before the tool's own script on
             /zakat-calculator/, /debt-planner/, /interest-to-give-away/,
             /check-a-stock/, /check-my-stocks/, /screener/ and /me/.

   The one place that saves what a visitor wants to keep. Every Save button
   uses it, and /me/ ("My Purevesting") reads it.

   WHERE IT IS KEPT: in the browser's own storage (localStorage), all under
   one name, KEY below. This file never uses the internet: a test in
   tests/me.test.js checks that.

   WHAT IT LOOKS LIKE:
     {
       "version": 1,
       "zakat":     { boxes, picks… , "result": { "low": 2500, "high": 2500 }, "savedOn": "2026-12-25" },
       "debt":      { "rows": […], "extra": "5,000", "start": 100000, "savedOn": … },
       "interest":  { "rows": […], "savedOn": … },
       "screen":    { "numbers": {…}, "savedOn": … },        Check a company yourself
       "stocks":    { "names": […], "savedOn": … },          Check my stocks
       "companies": [ { "symbol": "INFY", "name": "Infosys", "answer": "in", "asOf": "2026-11-30" } ],
       "zakatDate": "2027-02-20",
       "gifts":     [ { "id": "g1a2b3", "day": "2026-03-12", "what": "zakat", "amount": 2500 } ],
       "ribaCheck": { "answers": "sal=60000&…", "plan": true, "savedOn": … },
       "times":     { "zakat/one": "2026-12-26T09:30:00.000Z", "company/INFY": … }
     }
   "gifts" and "ribaCheck" are the members' (step 5.4; members-me.js).
   A part that was never saved is simply not there. "times" says when each
   thing was saved, to the second (step 5.3). Only the login needs it: of two
   copies, the newer one wins.

   THE LOGIN (step 5.3) is in account.js. This file knows nothing about it:
   account.js asks for everything with things(), puts things here with
   putThings(), and is told about every save through onSave().

   IF SAVING IS OFF (some private windows): reading gives nothing, saving
   gives back false, and the Save button says "Saving is off in this
   browser". Nothing breaks.

   THE PARTS, TOP TO BOTTOM
     1. The names
     2. Reading and writing the browser's storage
     3. Only what we know (a file or an old copy may hold anything)
     4. What people saved before this file existed
     5. Save, read and remove one part
     6. The Save button when saving is off
     7. The saved companies (the star), and what a member gave
     8. Everything at once: download, bring back, clear
     9. For the login: every saved thing, one by one
     10. What other files may use
   ========================================================================== */

var MyStore = (function () {

  /* 1. THE NAMES ========================================================= */

  var KEY = 'purevesting-my-store';       // the one name everything is kept under
  var VERSION = 1;                        // raise it only if the shape above changes
  var FILE_MARK = 'My Purevesting';       // the first line of a downloaded file
  var OFF_WORDS = 'Saving is off in this browser';
  var MOST_COMPANIES = 200;
  var MOST_GIFTS = 500;

  // The parts that are one object each: a tool's own numbers, and a member's
  // Riba Check.
  var TOOLS = ['zakat', 'debt', 'interest', 'screen', 'stocks', 'ribaCheck'];

  // The parts that are lists. In the account each line is a thing of its own:
  // its kind, where the list is, and what tells two lines apart.
  var LISTS = {
    company: { part: 'companies', key: 'symbol' },
    gift: { part: 'gifts', key: 'id' }
  };
  var KINDS_OF_LIST = Object.keys(LISTS);

  // Until 25 Dec 2026 each tool (not the Riba Check) kept its own numbers under its own name.
  var OLD_KEYS = {
    zakat: 'purevesting-zakat-v1',
    debt: 'purevesting-debt-v1',
    interest: 'purevesting-interest-v1',
    screen: 'purevesting-screen-v1',
    stocks: 'purevesting-my-stocks-v1'
  };


  /* 2. READING AND WRITING THE BROWSER'S STORAGE =========================
     Each of these can be refused by the browser, so each one is tried. */

  function readText(name) {
    try { return window.localStorage.getItem(name); } catch (problem) { return null; }
  }

  function writeText(name, text) {
    try { window.localStorage.setItem(name, text); return true; } catch (problem) { return false; }
  }

  function forget(name) {
    try { window.localStorage.removeItem(name); } catch (problem) { /* nothing was kept */ }
  }

  // True when this browser lets the site save.
  function isOn() {
    var works = writeText(KEY + '-test', 'yes') && readText(KEY + '-test') === 'yes';
    forget(KEY + '-test');
    return works;
  }

  // Text to an object, or null when it is not one.
  function parse(text) {
    try {
      var value = JSON.parse(text);
      return isObject(value) ? value : null;
    } catch (problem) {
      return null;
    }
  }

  function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  // Today on this phone, as "2026-12-25".
  function today() {
    var now = new Date();
    return now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  }


  /* 3. ONLY WHAT WE KNOW =================================================
     Keeps the parts listed at the top, in the right shape, and leaves out
     everything else. */

  // A real day, written like "2027-02-20".
  function isDay(text) {
    if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    var day = new Date(text + 'T00:00:00Z');
    return !isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
  }

  function isAnswer(word) {
    return word === 'in' || word === 'out' || word === 'unknown';
  }

  // One saved company: its symbol, its name, the answer last shown and the
  // date of the list it came from. "news" is a change /me/ is showing.
  function tidyCompany(company) {
    if (!isObject(company) || typeof company.symbol !== 'string' || !/^[A-Z0-9&_-]{1,30}$/.test(company.symbol)) return null;
    var tidied = {
      symbol: company.symbol,
      name: String(company.name || company.symbol).slice(0, 120),
      answer: isAnswer(company.answer) ? company.answer : 'unknown',
      asOf: isDay(company.asOf) ? company.asOf : ''
    };
    var news = company.news;
    if (isObject(news) && isAnswer(news.from) && isDay(news.shownOn)) {
      tidied.news = { from: news.from, month: /^\d{4}-\d{2}$/.test(news.month) ? news.month : '', shownOn: news.shownOn };
    }
    return tidied;
  }

  function tidyCompanies(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).map(tidyCompany).filter(function (company) {
      if (!company || seen['$' + company.symbol]) return false;
      seen['$' + company.symbol] = true;
      return true;
    }).slice(0, MOST_COMPANIES);
  }

  // One gift: the day, what it was, and the rupees (assets/calc/giving.js).
  function tidyGift(gift) {
    if (!isObject(gift) || !/^[A-Za-z0-9]{1,30}$/.test(gift.id) || !isDay(gift.day)) return null;
    if (['zakat', 'purification', 'interest'].indexOf(gift.what) === -1) return null;
    if (typeof gift.amount !== 'number' || !(gift.amount > 0) || !isFinite(gift.amount)) return null;
    return { id: gift.id, day: gift.day, what: gift.what, amount: gift.amount };
  }

  function tidyGifts(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).map(tidyGift).filter(function (gift) {
      if (!gift || seen['$' + gift.id]) return false;
      seen['$' + gift.id] = true;
      return true;
    }).slice(0, MOST_GIFTS);
  }

  function tidy(found) {
    var all = { version: VERSION };
    if (!found) return all;
    TOOLS.forEach(function (part) {
      if (isObject(found[part])) all[part] = found[part];
    });
    var companies = tidyCompanies(found.companies);
    if (companies.length) all.companies = companies;
    var gifts = tidyGifts(found.gifts);
    if (gifts.length) all.gifts = gifts;
    if (isDay(found.zakatDate)) all.zakatDate = found.zakatDate;
    var times = tidyTimes(found.times, all);
    if (Object.keys(times).length) all.times = times;
    return all;
  }

  // The name of a thing in "times": its kind and its key, "company/INFY".
  // Only a line of a list has a key of its own; everything else is there once.
  function timeName(kind, key) {
    return kind + '/' + (key || 'one');
  }

  // The names of everything that is saved in "all".
  function namesIn(all) {
    var names = TOOLS.concat('zakatDate').filter(function (part) { return all[part] !== undefined; })
      .map(function (part) { return timeName(part); });
    KINDS_OF_LIST.forEach(function (kind) {
      (all[LISTS[kind].part] || []).forEach(function (line) { names.push(timeName(kind, line[LISTS[kind].key])); });
    });
    return names;
  }

  // Keeps only real times, and only of things that are still saved.
  function tidyTimes(times, all) {
    var kept = {};
    if (!isObject(times)) return kept;
    namesIn(all).forEach(function (name) {
      if (typeof times[name] === 'string' && !isNaN(Date.parse(times[name]))) kept[name] = times[name];
    });
    return kept;
  }

  function stamp(all, name) {
    if (!isObject(all.times)) all.times = {};
    all.times[name] = new Date().toISOString();
  }


  /* 4. WHAT PEOPLE SAVED BEFORE ==========================================
     Moves each tool's old copy in, the first time any page reads. The old
     copy is deleted only after the new one is really written. An old copy
     that is still there was saved last, so it wins. */

  function readAll() {
    var all = tidy(parse(readText(KEY)));
    var moved = [];
    Object.keys(OLD_KEYS).forEach(function (part) {
      var old = parse(readText(OLD_KEYS[part]));
      if (!old || old.version !== 1) return;
      delete old.version;                 // the whole store has one version now
      all[part] = old;
      moved.push(OLD_KEYS[part]);
    });
    if (moved.length && writeAll(all)) moved.forEach(forget);
    return all;
  }

  function writeAll(all) {
    return writeText(KEY, JSON.stringify(all));
  }


  /* 5. SAVE, READ AND REMOVE ONE PART ==================================== */

  // MyStore.read('zakat') → what was saved, or null.
  function read(part) {
    var all = readAll();
    return all[part] === undefined ? null : all[part];
  }

  // MyStore.save('interest', { rows: [...] }) → true when it is saved. A
  // tool's numbers also get today's date.
  function save(part, value) {
    var all = readAll();
    if (TOOLS.indexOf(part) !== -1) value.savedOn = today();
    if (part === 'companies') {
      // Only a new company gets a new time. /me/ saves the whole list again
      // when it has newer answers: that is not the visitor saving something.
      var before = namesIn(all);
      tidyCompanies(value).forEach(function (company) {
        var name = timeName('company', company.symbol);
        if (before.indexOf(name) === -1) stamp(all, name);
      });
    } else {
      stamp(all, timeName(part));
    }
    all[part] = value;
    return tellOthers(writeAll(tidy(all)));
  }

  function remove(part) {
    var all = readAll();
    delete all[part];
    return tellOthers(writeAll(tidy(all)));
  }

  // Runs what onSave() was given, after something was really saved or removed.
  var listeners = [];
  function onSave(listener) { listeners.push(listener); }
  function tellOthers(saved) {
    if (saved) listeners.forEach(function (listener) { listener(); });
    return saved;
  }


  /* 6. THE SAVE BUTTON WHEN SAVING IS OFF ================================ */

  // Call it once for each Save button, when the page opens.
  function checkButton(button) {
    if (!isOn()) turnOff(button);
  }

  function turnOff(button) {
    button.textContent = OFF_WORDS;
    button.disabled = true;
  }


  /* 7. THE SAVED COMPANIES =============================================== */

  function companies() {
    return read('companies') || [];
  }

  function isSaved(symbol) {
    return companies().some(function (company) { return company.symbol === symbol; });
  }

  // The star was tapped: a company that is not saved is saved (newest
  // first), and a saved one is taken off. Gives back false when the browser
  // did not let it.
  function toggleCompany(company) {
    var list = companies();
    var others = list.filter(function (one) { return one.symbol !== company.symbol; });
    return save('companies', others.length < list.length ? others : [company].concat(list));
  }


  // What a member gave. A new gift gets a name of its own, so two phones that
  // both add one never write over each other.
  function gifts() {
    return read('gifts') || [];
  }

  function changeGifts(change) {
    var all = readAll();
    all.gifts = change(all.gifts || [], all);
    return tellOthers(writeAll(tidy(all)));
  }

  // MyStore.addGift({ day: '2026-03-12', what: 'zakat', amount: 2500 }) → true
  // when it is saved. False too when the list is full.
  function addGift(gift) {
    if (gifts().length >= MOST_GIFTS) return false;
    var line = tidyGift({ id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), day: gift.day, what: gift.what, amount: gift.amount });
    if (!line) return false;
    return changeGifts(function (list, all) {
      stamp(all, timeName('gift', line.id));
      return [line].concat(list);
    });
  }

  function removeGift(id) {
    return changeGifts(function (list) { return list.filter(function (gift) { return gift.id !== id; }); });
  }


  /* 8. EVERYTHING AT ONCE ================================================ */

  function hasAnything() {
    return namesIn(readAll()).length > 0;
  }

  // The words inside the file of "Download my data". Someone who is signed in
  // gets what their account holds too ("account").
  function toFile(account) {
    var file = { file: FILE_MARK, madeOn: today(), saved: readAll() };
    if (account) file.account = account;
    return JSON.stringify(file, null, 2);
  }

  // What a chosen file holds, or null when it is not one of ours.
  function readFile(text) {
    var file = parse(text);
    if (!file || file.file !== FILE_MARK || !isObject(file.saved) || file.saved.version !== VERSION) return null;
    var all = tidy(file.saved);
    return namesIn(all).length ? all : null;
  }

  // Puts a file's data here, in place of what was here. True when saved.
  // "asNew" (someone is signed in): everything in the file counts as saved
  // now, so that it wins over the copies in the account.
  function bringBack(all, asNew) {
    var tidied = tidy(all);
    if (asNew) namesIn(tidied).forEach(function (name) { stamp(tidied, name); });
    if (!writeAll(tidied)) return false;
    Object.keys(OLD_KEYS).forEach(function (part) { forget(OLD_KEYS[part]); });
    return tellOthers(true);
  }

  function clearAll() {
    forget(KEY);
    Object.keys(OLD_KEYS).forEach(function (part) { forget(OLD_KEYS[part]); });
  }


  /* 9. FOR THE LOGIN: EVERY SAVED THING, ONE BY ONE ======================
     A thing is { kind, key, data, at }. "at" is when it was saved. For a
     thing from before the times were kept, it is the start of the day it was
     saved, or 1970 when even that is not known: the oldest copy there is. */

  var UNKNOWN_TIME = '1970-01-01T00:00:00.000Z';

  function things() {
    var all = readAll();
    var times = all.times || {};
    var list = TOOLS.concat('zakatDate').filter(function (part) { return all[part] !== undefined; }).map(function (part) {
      var day = isObject(all[part]) && isDay(all[part].savedOn) ? all[part].savedOn + 'T00:00:00.000Z' : UNKNOWN_TIME;
      return { kind: part, key: 'one', data: all[part], at: times[timeName(part)] || day };
    });
    (all.companies || []).forEach(function (company) {
      // "news" is what /me/ on this phone is showing today. It stays here.
      var data = { symbol: company.symbol, name: company.name, answer: company.answer, asOf: company.asOf };
      list.push({ kind: 'company', key: company.symbol, data: data, at: times[timeName('company', company.symbol)] || UNKNOWN_TIME });
    });
    (all.gifts || []).forEach(function (gift) {
      list.push({ kind: 'gift', key: gift.id, data: gift, at: times[timeName('gift', gift.id)] || UNKNOWN_TIME });
    });
    return list;
  }

  // Puts things here that came from the account, with their own times, and
  // takes away the ones that were taken off on another phone. It tells nobody:
  // this is not the visitor saving something. True when it is written.
  function putThings(coming, going) {
    var all = readAll();
    var times = all.times || {};
    function takeOff(thing) {
      var list = LISTS[thing.kind];
      if (!list) { delete all[thing.kind]; return; }
      all[list.part] = (all[list.part] || []).filter(function (line) { return line[list.key] !== thing.key; });
    }

    going.forEach(takeOff);
    coming.forEach(function (thing) {
      takeOff(thing);
      if (LISTS[thing.kind]) all[LISTS[thing.kind].part].push(thing.data);
      else all[thing.kind] = thing.data;
      times[timeName(thing.kind, thing.key)] = thing.at;
    });
    // The newest star first, like on the phone it was tapped on.
    function starred(company) { return Date.parse(times[timeName('company', company.symbol)] || UNKNOWN_TIME); }
    if (coming.some(function (thing) { return thing.kind === 'company'; })) {
      all.companies.sort(function (one, other) { return starred(other) - starred(one); });
    }
    all.times = times;
    return writeAll(tidy(all));
  }

  // False when the browser has thrown everything away by itself, or nothing
  // was ever saved. (Taking off the last company leaves an empty store.)
  function isThere() {
    return parse(readText(KEY)) !== null;
  }


  /* 10. WHAT OTHER FILES MAY USE ========================================= */

  return {
    KEY: KEY,
    OLD_KEYS: OLD_KEYS,
    OFF_WORDS: OFF_WORDS,
    isOn: isOn,
    today: today,
    read: read,
    save: save,
    remove: remove,
    checkButton: checkButton,
    turnOff: turnOff,
    companies: companies,
    isSaved: isSaved,
    toggleCompany: toggleCompany,
    gifts: gifts,
    addGift: addGift,
    removeGift: removeGift,
    hasAnything: hasAnything,
    toFile: toFile,
    readFile: readFile,
    bringBack: bringBack,
    clearAll: clearAll,
    onSave: onSave,
    things: things,
    putThings: putThings,
    isThere: isThere
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MyStore;
}
