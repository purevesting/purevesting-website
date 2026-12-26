/* ==========================================================================
   PUREVESTING — "MY PUREVESTING": THE SCREEN CODE
   Save at:  /assets/tools/me-page.js
   Shows on: /me/ only.

   Shows what the visitor saved with a Save button or a star: companies,
   zakat, the zakat date, the debt plan and the interest to give away. It
   reads everything through /assets/tools/my-store.js. The sums are the
   tools' own: /assets/calc/debt.js and /assets/calc/interest.js. The page
   loads those three, then this file.

   WHAT TRAVELS: the page fetches the list of companies
   (/assets/data/answers.json) when a company is saved, to see if an answer
   changed. It asks for the whole list, never for one company. Nothing the
   visitor saved is sent, unless they sign in (part 9): then account.js
   sends it to their account. It works without internet once visited (/sw.js).

   THE PARTS, TOP TO BOTTOM
     1. Small sums and words (tests/me.test.js checks each one)
     2. Finding and making things on the page
     3. My companies, and what changed
     4. My zakat, and my zakat date
     5. My debt plan, with its ring
     6. My interest to give away
     7. What else is saved, and what is not yet
     8. Download, bring back, clear
     9. The sign-in card, and the account (only while the login is open)
     10. Start
   The members' part of the page is in members-me.js (step 5.4).
   ========================================================================== */

var MePage = (function () {

  /* 1. SMALL SUMS AND WORDS ============================================== */

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  // "2026-11-30" → "30 November 2026".
  function longDate(day) {
    var parts = String(day).split('-');
    return Number(parts[2]) + ' ' + MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
  }

  // "2026-11-30" → "30 Nov 2026", short enough for one line beside a chip.
  function shortDate(day) {
    var parts = longDate(day).split(' ');
    return parts[0] + ' ' + parts[1].slice(0, 3) + ' ' + parts[2];
  }

  // "2026-11" → "November 2026".
  function monthWords(month) {
    return MONTHS[Number(month.slice(5, 7)) - 1] + ' ' + month.slice(0, 4);
  }

  // Whole days from one day to another: daysBetween('2026-12-25', '2026-12-28') → 3.
  function daysBetween(from, to) {
    return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
  }

  // "in 57 days", "in 1 day", "today", "3 days ago".
  function daysWords(days) {
    if (days === 0) return 'today';
    var count = Math.abs(days) + (Math.abs(days) === 1 ? ' day' : ' days');
    return days > 0 ? 'in ' + count : count + ' ago';
  }

  function onlyLetters(name) {
    return String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  // Makes answers.json ready to look in: by symbol, and by name and old
  // name (NSE sometimes gives a company a new name and a new symbol).
  function prepareList(data) {
    var list = { asOf: data.asOf, bySymbol: {}, byName: {}, changes: data.changes || [] };
    data.companies.forEach(function (entry) {
      var company = { symbol: entry[1], name: entry[0], answer: entry[2] === 1 ? 'in' : 'out' };
      list.bySymbol['$' + company.symbol] = company;
      list.byName['$' + onlyLetters(company.name)] = company;
      (entry[3] || []).forEach(function (old) { list.byName['$' + onlyLetters(old[0])] = company; });
    });
    return list;
  }

  // The month a company's answer became what it is now, like "2026-11", or
  // '' when the history does not say.
  function monthOfChange(list, symbol, answer) {
    var now = answer === 'in' ? 1 : answer === 'out' ? 0 : -1;
    var month = '';
    list.changes.forEach(function (change) {
      if (change[0] === symbol && change[2] === now && change[1] > month) month = change[1];
    });
    return month;
  }

  // Compares one saved company with the newest list. Gives back the company
  // as it is now. When its answer is not the one it had last time, "news"
  // says so, and stays for the rest of that day.
  function checkCompany(saved, list, today) {
    if (saved.asOf && list.asOf < saved.asOf) return saved;       // an old copy of the list, read offline
    var found = list.bySymbol['$' + saved.symbol] || list.byName['$' + onlyLetters(saved.name)];
    var now = {
      symbol: found ? found.symbol : saved.symbol,
      name: found ? found.name : saved.name,
      answer: found ? found.answer : 'unknown',
      asOf: list.asOf
    };
    if (now.answer !== saved.answer) {
      now.news = { from: saved.answer, month: monthOfChange(list, now.symbol, now.answer), shownOn: today };
    } else if (saved.news && saved.news.shownOn === today) {
      now.news = saved.news;
    }
    return now;
  }

  // "Changed: Infosys left NSE's Shariah list in November 2026."
  function newsWords(company) {
    var when = company.news.month ? ' in ' + monthWords(company.news.month) : '';
    var start = 'Changed: ' + company.name;
    if (company.answer === 'in') return start + ' joined NSE\u2019s Shariah list' + when + '.';
    if (company.answer === 'unknown') return start + ' left the Nifty 500' + when + ', so it is not screened now.';
    if (company.news.from === 'unknown') return start + ' joined the Nifty 500' + when + '. It is not on NSE\u2019s Shariah list.';
    return start + ' left NSE\u2019s Shariah list' + when + '.';
  }

  // Everything above, for the tests (Node), which have no page.
  var sums = {
    longDate: longDate, daysBetween: daysBetween, daysWords: daysWords,
    prepareList: prepareList, checkCompany: checkCompany, newsWords: newsWords,
    // Runs after each drawing. The members' part puts its own work here (members-me.js).
    afterDraw: function () {}
  };
  if (typeof document === 'undefined') return sums;


  /* 2. FINDING AND MAKING THINGS ON THE PAGE ============================= */

  // The page maker loads account.js, and puts its card in, only while the
  // login is open (step 5.3).
  var hasLogin = typeof Account !== 'undefined';

  var LIST_ADDRESS = '/assets/data/answers.json';
  var FILE_NAME = 'purevesting-my-data.json';
  var BIGGEST_FILE = 2 * 1024 * 1024;       // 2 MB: a real file is far smaller
  var FIRST_COMPANIES = 5;                  // the rest open with "Show all"

  // The screener's own chips.
  var CHIPS = {
    in: ['chip chip-pass', '\u2713 Halal'],
    out: ['chip chip-not-halal', '\u2717 Not halal'],
    unknown: ['chip chip-unknown', '? Don\u2019t know yet']
  };
  var STAR = 'M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z';

  function byId(id) { return document.getElementById(id); }
  function show(id, yes) { byId(id).hidden = !yes; }
  function setText(id, words) { byId(id).textContent = words; }

  // Makes one element. Words always go in as text, never as HTML, so a file
  // with odd letters in it can do nothing to the page.
  function make(tag, className, words) {
    var made = document.createElement(tag);
    if (className) made.className = className;
    if (words !== undefined) made.textContent = words;
    return made;
  }

  function link(address, words, className) {
    var made = make('a', className, words);
    made.href = address;
    return made;
  }

  function drawing(path) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    line.setAttribute('d', path);
    svg.appendChild(line);
    return svg;
  }

  // "Saved on 25 December 2026", or nothing for numbers saved before the
  // date was kept.
  function savedOn(part, before) {
    return /^\d{4}-\d{2}-\d{2}$/.test(part.savedOn) ? before + ' ' + longDate(part.savedOn) + '.' : '';
  }

  function screenerAddress(company) {
    return '/screener/?q=' + encodeURIComponent(company.symbol);
  }


  /* 3. MY COMPANIES ====================================================== */

  var allShown = false;      // "Show all" was tapped

  function drawCompanies(companies) {
    var holder = byId('me-companies-list');
    // The ones that changed come first.
    var changed = companies.filter(function (company) { return company.news; });
    var sorted = changed.concat(companies.filter(function (company) { return !company.news; }));

    show('me-companies', companies.length > 0);
    holder.textContent = '';
    sorted.forEach(function (company, place) {
      var row = companyRow(company);
      row.hidden = !allShown && place >= FIRST_COMPANIES;
      holder.appendChild(row);
    });
    show('me-show-all', !allShown && sorted.length > FIRST_COMPANIES);
    setText('me-show-all', 'Show all ' + sorted.length);

    show('me-news', changed.length > 0);
    byId('me-news').textContent = '';
    changed.forEach(function (company) {
      var item = make('li');
      item.appendChild(make('p', '', newsWords(company)));
      // After every "no", a way forward: the screener shows it under this answer.
      item.appendChild(link(screenerAddress(company), company.answer === 'out' ? 'What people do instead \u2192' : 'See the answer \u2192'));
      byId('me-news').appendChild(item);
    });
  }

  // One company: its name, the date of its answer, the screener's words
  // (the whole line opens the screener), and the star to take it off.
  function companyRow(company) {
    var item = make('li'), line = link(screenerAddress(company), undefined, 'me-company');
    var name = make('span', 'mine-name', company.name);
    name.appendChild(make('small', '', company.symbol + (company.asOf ? ' \u00b7 ' + shortDate(company.asOf) : '')));
    line.appendChild(name);
    line.appendChild(make('span', CHIPS[company.answer][0], CHIPS[company.answer][1]));

    var star = make('button', 'me-star');
    star.type = 'button';
    star.setAttribute('aria-pressed', 'true');
    star.setAttribute('aria-label', 'Save ' + company.name);
    star.appendChild(drawing(STAR));
    star.addEventListener('click', function () {
      // The line stays until the page is opened again, so a slip of the
      // thumb is put right with a second tap.
      if (!MyStore.toggleCompany(company)) return;
      star.setAttribute('aria-pressed', MyStore.isSaved(company.symbol) ? 'true' : 'false');
    });

    item.appendChild(line);
    item.appendChild(star);
    return item;
  }

  // Fetches the newest list, sees what changed, and draws again. Without
  // internet the saved copy of the list answers; with none, the answers
  // stay as they were saved, with their date.
  function lookForChanges() {
    if (!MyStore.companies().length || !window.fetch) return;
    fetch(LIST_ADDRESS)
      .then(function (response) {
        if (!response.ok) throw new Error('the list: ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var list = prepareList(data);
        MyStore.save('companies', MyStore.companies().map(function (company) {
          return checkCompany(company, list, MyStore.today());
        }));
        drawCompanies(MyStore.companies());
      })
      .catch(function () { /* the saved answers stay on the screen */ });
  }


  /* 4. MY ZAKAT, AND MY ZAKAT DATE ======================================= */

  function drawZakat(zakat, day) {
    show('me-zakat-result', !!zakat);
    if (zakat) {
      var result = zakat.result || {};
      var low = Number(result.low), high = Number(result.high);
      var known = zakat.result && low >= 0 && high >= low && isFinite(high);
      show('me-zakat-amount', !!known);
      if (known) {
        setText('me-zakat-amount', Interest.formatRupees(low) + (high > low ? ' to ' + Interest.formatRupees(high) : ''));
      }
      setText('me-zakat-when', known ? savedOn(zakat, 'Worked out on') : 'Your numbers are saved.');
      setText('me-zakat-link', known ? 'Work it out again \u2192' : 'See my zakat \u2192');
    }
    byId('me-zakat-date').value = day || '';
    drawDaysLeft(day);
  }

  function drawDaysLeft(day) {
    show('me-zakat-days', !!day);
    if (!day) return;
    var days = daysBetween(MyStore.today(), day);
    setText('me-zakat-days', daysWords(days) + (days < 0 ? '. Pick your next date.' : ''));
  }

  // Picking a date saves it. While someone types the year, a date box can
  // say "0002": such a year is not saved.
  byId('me-zakat-date').addEventListener('change', function () {
    var day = this.value;
    if (day && Number(day.slice(0, 4)) < 2000) return;
    var saved = day ? MyStore.save('zakatDate', day) : MyStore.remove('zakatDate');
    if (!saved) { say(MyStore.OFF_WORDS + '.'); return; }
    drawDaysLeft(day);
    drawFrame();
  });


  /* 5. MY DEBT PLAN ====================================================== */

  function drawDebt(debt) {
    show('me-debt', !!debt);
    if (!debt) return;
    var rows = (Array.isArray(debt.rows) ? debt.rows : []).slice(0, 20);
    var loans = Debt.readRows(rows).loans;
    var plan = Debt.plan(loans, Debt.amountIn(debt.extra));
    var owed = Debt.totalOwed(rows);
    var start = Debt.startOwed({ rows: rows, start: debt.start }, rows);
    var percent = Debt.percentPaid(start, owed);

    // The month counts from the day the plan was saved.
    var from = /^\d{4}-\d{2}-\d{2}$/.test(debt.savedOn) ? new Date(debt.savedOn + 'T12:00:00') : new Date();
    var ends = loans.length > 0 && !plan.never;
    show('me-debt-words', ends && owed > 0);
    setText('me-debt-month', owed === 0 ? 'All paid' : ends ? Debt.monthName(from, plan.months).text : 'This does not end');
    setText('me-debt-paid', Debt.formatRupees(start - owed) + ' of ' + Debt.formatRupees(start) + ' paid.');
    setText('me-debt-when', savedOn(debt, 'Saved on'));

    // The ring. Its line is 100 long, so 40 of it is 40%.
    setText('me-ring-percent', percent + '%');
    byId('me-ring-line').setAttribute('stroke-dasharray', percent + ' 100');
    byId('me-ring-line').style.visibility = percent > 0 ? '' : 'hidden';      // a round end would show as a dot at 0%
  }


  /* 6. MY INTEREST TO GIVE AWAY ========================================== */

  function drawInterest(interest) {
    show('me-interest', !!interest);
    if (!interest) return;
    var rows = (Array.isArray(interest.rows) ? interest.rows : []).slice(0, 60);
    var lines = rows.filter(function (row) { return Interest.amountIn(row) > 0; }).length;
    setText('me-interest-total', Interest.formatRupees(Interest.addUp(rows)));
    setText('me-interest-when', 'From ' + lines + (lines === 1 ? ' line' : ' lines') + ' of your statement. ' + savedOn(interest, 'Saved on'));
  }


  /* 7. WHAT ELSE IS SAVED, AND WHAT IS NOT YET =========================== */

  // The two company tools keep a list or some boxes: one line each.
  function drawAlso(stocks, screen) {
    var names = stocks && Array.isArray(stocks.names) ? stocks.names.length : 0;
    show('me-also', !!stocks || !!screen);
    show('me-also-stocks', !!stocks);
    show('me-also-screen', !!screen);
    setText('me-also-count', names + (names === 1 ? ' name' : ' names'));
  }

  // What shows depends on whether anything is saved: the friendly start,
  // the links to what is not saved yet, and the buttons at the bottom.
  function drawFrame() {
    var anything = MyStore.hasAnything();
    var parts = { companies: MyStore.companies().length > 0, zakat: !!MyStore.read('zakat'), debt: !!MyStore.read('debt'), interest: !!MyStore.read('interest') };
    var missing = false;
    Object.keys(parts).forEach(function (part) {
      byId('me-add-' + part).hidden = parts[part];
      if (!parts[part]) missing = true;
      // On the drawn shelf, a thing that is not saved yet is only an outline.
      document.querySelector('[data-shelf="' + part + '"]').classList.toggle('not-counted', !parts[part]);
    });
    show('me-empty', !anything);
    show('me-add', anything && missing);
    show('me-download', anything);
    show('me-clear', anything);
    if (hasLogin && Account.isSignedIn()) show('me-download', true);     // the account holds an email too
    sums.afterDraw();
  }

  function drawEverything() {
    drawFrame();
    drawCompanies(MyStore.companies());
    drawZakat(MyStore.read('zakat'), MyStore.read('zakatDate'));
    drawDebt(MyStore.read('debt'));
    drawInterest(MyStore.read('interest'));
    drawAlso(MyStore.read('stocks'), MyStore.read('screen'));
  }


  /* 8. DOWNLOAD, BRING BACK, CLEAR ======================================= */

  // The line under the buttons: what was done, or what went wrong.
  function say(words) { setText('me-status', words); }

  // Asks once before something is replaced or cleared. "then" runs on yes.
  var onYes = null;
  function ask(question, yes, no, then) {
    onYes = then;
    setText('me-ask-question', question);
    setText('me-ask-yes', yes);
    setText('me-ask-no', no);
    say('');
    show('me-ask', true);
    byId('me-ask-question').focus();
  }

  byId('me-ask-yes').addEventListener('click', function () { show('me-ask', false); onYes(); });
  byId('me-ask-no').addEventListener('click', function () { show('me-ask', false); });

  byId('me-download').addEventListener('click', function () {
    if (!hasLogin || !Account.isSignedIn()) { giveFile(); return; }
    // Signed in: the file also holds what the account keeps.
    ask('Download everything your account keeps?', 'Yes, download it', 'Not now', function () {
      say('Getting it\u2026');
      Account.everything().then(giveFile).catch(loginProblem(say));
    });
  });

  // Makes the file here and hands it to the browser's own "save a file".
  function giveFile(account) {
    var address = URL.createObjectURL(new Blob([MyStore.toFile(account)], { type: 'application/json' }));
    var made = link(address, '');
    made.download = FILE_NAME;
    document.body.appendChild(made);
    made.click();
    made.remove();
    setTimeout(function () { URL.revokeObjectURL(address); }, 10000);
    say('Your file is called ' + FILE_NAME + '.');
  }

  function useFile(all) {
    if (!MyStore.bringBack(all, hasLogin && Account.isSignedIn())) { say(MyStore.OFF_WORDS + '.'); return; }
    drawEverything();
    lookForChanges();
    say('Your data is here.');
  }

  byId('me-file').addEventListener('change', function () {
    var file = this.files[0];
    this.value = '';                         // so the same file can be chosen again
    if (!file) return;
    var wrongFile = 'This is not a My Purevesting file. Choose the one called ' + FILE_NAME + '.';
    if (file.size > BIGGEST_FILE) { say(wrongFile); return; }
    var reader = new FileReader();
    reader.onerror = function () { say('The phone could not open this file. Try again.'); };
    reader.onload = function () {
      var all = MyStore.readFile(reader.result);
      if (!all) say(wrongFile);
      else if (!MyStore.hasAnything()) useFile(all);
      else ask('Put the file in place of what is saved here?', 'Yes, use the file', 'Keep what is here', function () { useFile(all); });
    };
    reader.readAsText(file);
  });

  byId('me-clear').addEventListener('click', function () {
    if (hasLogin && Account.isSignedIn()) { clearEverywhere(); return; }
    ask('Clear everything on this page?', 'Yes, clear it', 'Keep it', function () {
      if (hasLogin) Account.clearHere(); else MyStore.clearAll();
      drawEverything();
      say('Everything is cleared.');
    });
  });

  byId('me-show-all').addEventListener('click', function () {
    allShown = true;
    drawCompanies(MyStore.companies());
    var next = byId('me-companies-list').children[FIRST_COMPANIES];
    if (next) next.querySelector('a').focus({ preventScroll: true });
  });


  /* 9. THE SIGN-IN CARD, AND THE ACCOUNT ================================
     Only while the login is open. The words are in the page
     (partials/login.html); the work is in account.js. The card shows one
     part at a time: drawLogin('form') shows every element whose data-login
     holds the word "form". */

  // What to say when something did not work.
  function loginProblem(where) {
    return function (problem) {
      if (problem.message === 'signed-out') { drawLogin(); where('You are signed out now. Sign in again.'); }
      else if (problem.message === 'too-many') where('An email may already be on its way. Look in your inbox, or try again in a few minutes.');
      else if (problem.message === 'refused') where('That did not work. Try again.');
      else where('No answer. Check your internet and try again.');
    };
  }

  function tell(words) { setText('me-account-status', words); }

  // Shows one part of the card. Without a word, the part that fits now. When
  // the visitor caused it ("tapped"), the reading point moves there too.
  function drawLogin(part, tapped) {
    var now = part || Account.where(), first = null;
    document.querySelectorAll('[data-login]').forEach(function (piece) {
      piece.hidden = piece.getAttribute('data-login').split(' ').indexOf(now) === -1;
      if (!piece.hidden && !first) first = piece;
    });
    document.querySelectorAll('[data-login-email]').forEach(function (spot) {
      spot.textContent = Account.email() || Account.waitingFor();
    });
    byId('me-account').classList.toggle('is-in', now === 'in');
    show('me-account', true);
    show('me-delete', Account.isSignedIn());
    drawFrame();
    tell('');
    if (tapped && first) {
      var start = first.hasAttribute('tabindex') ? first : first.querySelector('[tabindex]') || first.querySelector('button');
      start.focus();
    }
  }

  // Runs one job of account.js from a button: the card can't be tapped twice,
  // and when it is done the part that fits shows.
  function work(words, job) {
    var buttons = byId('me-account').querySelectorAll('button');
    buttons.forEach(function (button) { button.disabled = true; });
    tell(words);
    function free() { buttons.forEach(function (button) { button.disabled = false; }); }
    return job().then(function (result) { free(); drawLogin('', true); return result; }, function (problem) { free(); throw problem; });
  }

  // "Clear everything" while signed in: the account and every phone.
  function clearEverywhere() {
    ask('Clear everything here, in your account and on your other phones?', 'Yes, clear it', 'Keep it', function () {
      Account.clearEverywhere().then(function () {
        drawEverything();
        say('Everything is cleared.');
      }).catch(loginProblem(say));
    });
  }

  function startLogin() {
    // Something came from the account, or was taken off on another phone.
    Account.whenChanged(function (result) {
      drawEverything();
      lookForChanges();
      if (result.older.length) say('Your account had newer copies. The older ones from here are in \u201cDownload my data\u201d.');
    });

    byId('me-sign-in').addEventListener('click', function () { drawLogin('form', true); });
    document.querySelectorAll('[data-login-to]').forEach(function (button) {
      button.addEventListener('click', function () { drawLogin(button.getAttribute('data-login-to'), true); });
    });

    // While the email box is in use, the bottom bar steps aside (site.css). A
    // tap on a button must not bring the bar back under the finger first.
    byId('me-account').addEventListener('mousedown', function (event) {
      if (event.target.closest('button')) event.preventDefault();
    });

    byId('me-email-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var box = byId('me-email');
      if (!box.value.trim() || !box.checkValidity()) { tell('Type your email, like name@example.com.'); box.focus(); return; }
      work('Sending\u2026', function () { return Account.askForLink(box.value); }).catch(loginProblem(tell));
    });
    byId('me-google').addEventListener('click', function () {
      tell('Opening Google\u2026');
      Account.goToGoogle();
    });
    byId('me-again').addEventListener('click', function () { Account.stopWaiting(); drawLogin('form', true); });

    byId('me-use-link').addEventListener('click', function () { work('Signing in\u2026', Account.useLink).catch(linkProblem); });
    byId('me-agree').addEventListener('click', function () { work('Signing in\u2026', Account.agree).catch(loginProblem(tell)); });
    byId('me-mix').addEventListener('click', function () { work('Adding\u2026', Account.getReady).catch(loginProblem(tell)); });

    // Signing out. In the first two cases nothing of the account is here yet.
    document.querySelectorAll('[data-login-leave]').forEach(function (button) {
      button.addEventListener('click', function () { leave(false); });
    });
    byId('me-leave-keep').addEventListener('click', function () { leave(false); });
    byId('me-leave-clear').addEventListener('click', function () { leave(true); });
    function leave(clearHere) {
      work('Signing out\u2026', function () { return Account.signOut(clearHere); }).then(function () {
        drawEverything();
        tell('You are signed out.');
      }).catch(loginProblem(tell));
    }

    byId('me-delete').addEventListener('click', function () {
      ask('Delete your account' + (Account.isMember() ? ', your membership' : '') + ' and everything in it? What is saved here stays until you clear it.', 'Yes, delete it', 'Keep it', function () {
        say('Deleting\u2026');
        Account.deleteAccount().then(function () {
          drawLogin();
          say('Your account is deleted.');
        }).catch(function (problem) {
          if (problem.message === 'refused') say('Your account is not deleted. Try again, or email salam@purevesting.com and I will do it.');
          else loginProblem(say)(problem);
        });
      });
    });

    // Someone may be coming back from the email or from Google. Otherwise:
    // is there something new in the account?
    drawLogin();
    var before = Account.where();
    Account.comeBack().then(function () {
      drawLogin('', Account.where() !== before);
      if (Account.isSignedIn()) return Account.sync();
    }).catch(function (problem) {
      if (problem.message === 'refused' || problem.message === 'google') linkProblem(problem);
      else if (Account.where() !== 'in' || problem.message === 'signed-out') { drawLogin(); loginProblem(tell)(problem); }
    });
  }

  function linkProblem(problem) {
    if (problem.message !== 'refused' && problem.message !== 'google') { drawLogin(); loginProblem(tell)(problem); return; }
    drawLogin('form');
    tell(problem.message === 'google' ? 'Google did not sign you in. Try again, or use your email.' :
      'That link was used already, or is too old. Ask for a new one.');
  }


  /* 10. START ============================================================
     A browser that does not let the site save gets one line that says so. */

  if (!MyStore.isOn()) {
    setText('me-empty-words', MyStore.OFF_WORDS + '. Open Purevesting in a normal window, not a private one.');
    show('me-zakat', false);
    show('me-data', false);
  }
  drawEverything();
  lookForChanges();
  if (hasLogin && MyStore.isOn()) startLogin();

  // Coming back with the Back button: draw again, a tool may have saved.
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { drawEverything(); lookForChanges(); if (hasLogin && MyStore.isOn()) drawLogin(); }
  });

  return sums;

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MePage;
}
