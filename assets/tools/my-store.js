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
       "zakatDate": "2027-02-20"
     }
   A part that was never saved is simply not there.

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
     7. The saved companies (the star)
     8. Everything at once: download, bring back, clear
     9. What other files may use
   ========================================================================== */

var MyStore = (function () {

  /* 1. THE NAMES ========================================================= */

  var KEY = 'purevesting-my-store';       // the one name everything is kept under
  var VERSION = 1;                        // raise it only if the shape above changes
  var FILE_MARK = 'My Purevesting';       // the first line of a downloaded file
  var OFF_WORDS = 'Saving is off in this browser';
  var MOST_COMPANIES = 200;

  // The parts that are one object each: a tool's own numbers.
  var TOOLS = ['zakat', 'debt', 'interest', 'screen', 'stocks'];

  // Until 25 Dec 2026 each tool kept its own numbers under its own name.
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

  function tidy(found) {
    var all = { version: VERSION };
    if (!found) return all;
    TOOLS.forEach(function (part) {
      if (isObject(found[part])) all[part] = found[part];
    });
    var companies = tidyCompanies(found.companies);
    if (companies.length) all.companies = companies;
    if (isDay(found.zakatDate)) all.zakatDate = found.zakatDate;
    return all;
  }


  /* 4. WHAT PEOPLE SAVED BEFORE ==========================================
     Moves each tool's old copy in, the first time any page reads. The old
     copy is deleted only after the new one is really written. An old copy
     that is still there was saved last, so it wins. */

  function readAll() {
    var all = tidy(parse(readText(KEY)));
    var moved = [];
    TOOLS.forEach(function (part) {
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
    all[part] = value;
    return writeAll(tidy(all));
  }

  function remove(part) {
    var all = readAll();
    delete all[part];
    return writeAll(all);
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


  /* 8. EVERYTHING AT ONCE ================================================ */

  function hasAnything() {
    return Object.keys(readAll()).length > 1;         // more than its version number
  }

  // The words inside the file of "Download my data".
  function toFile() {
    var all = readAll();
    return JSON.stringify({ file: FILE_MARK, madeOn: today(), saved: all }, null, 2);
  }

  // What a chosen file holds, or null when it is not one of ours.
  function readFile(text) {
    var file = parse(text);
    if (!file || file.file !== FILE_MARK || !isObject(file.saved) || file.saved.version !== VERSION) return null;
    var all = tidy(file.saved);
    return Object.keys(all).length > 1 ? all : null;
  }

  // Puts a file's data here, in place of what was here. True when saved.
  function bringBack(all) {
    if (!writeAll(tidy(all))) return false;
    TOOLS.forEach(function (part) { forget(OLD_KEYS[part]); });
    return true;
  }

  function clearAll() {
    forget(KEY);
    TOOLS.forEach(function (part) { forget(OLD_KEYS[part]); });
  }


  /* 9. WHAT OTHER FILES MAY USE ========================================== */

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
    hasAnything: hasAnything,
    toFile: toFile,
    readFile: readFile,
    bringBack: bringBack,
    clearAll: clearAll
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MyStore;
}
