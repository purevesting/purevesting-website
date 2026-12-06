/* ==========================================================================
   PUREVESTING — THE ONE BOX
   Save at:  /assets/tools/answer-box.js
   Shows on: the home page (/), /search/. Any page can carry the box: it is
   the <form class="one-box" data-one-box> from the home page.

   What it does. A visitor types a money question ("zomato", "pf", "byaj",
   "home loan", "nisab"). Up to six answers drop down under the box. Each
   shows a sign, the question (or the company's name), the short answer
   and the room it lives in. Arrow keys and Enter work; Escape closes it.
   When nothing is found, the box says "We don't have this yet. Ask me →".

   Where the answers come from: /assets/data/answers.json. The page maker
   (scripts/build_site.py) writes it from each page's own pv-answer block,
   from every company in the newest month of data/shariah-history.csv, and
   from data/stock-names.csv and data/search-words.csv. The file is loaded
   the first time the box is tapped, never before. Nothing a visitor types
   leaves the phone: the words are matched here, on the phone.

   Without JavaScript the box is an ordinary form: it sends the words to
   /search/. (The grey hint then stays on "Is Infosys halal?".)

   THE PARTS, TOP TO BOTTOM
     1. Words: tidying what was typed
     2. Getting the answers file ready to search
     3. Searching: pages, then companies
     4. Wording the answers (and the rooms)
     5. The box on the page: hint, drop-down, keys
     6. The /search/ page: every answer, grouped by room
     7. Start

   The matching (parts 1 to 4) reads nothing from the page, so
   tests/answer-box.test.js can check every function with require().
   ========================================================================== */

var AnswerBox = (function () {


  /* 1. WORDS ============================================================
     What was typed, tidied: small letters, no accents, no punctuation,
     one word at a time. A word ending in "s" loses it ("loans" and "loan"
     are the same word; "stocks" and "stock"), on both sides of every
     match, so the two always agree.

     "Stop words" ("is", "my", "kya", "hai") are left out of what was
     typed. "Soft words" ("halal", "shariah", "stock") are left out when
     nothing else matches, so "is ppf halal or haram" still finds PPF. */

  var STOP_WORDS = ('is are was the a an my me i of to do does can in on for what how which where when ' +
                    'why it this that or and aur ya kya hai hain ka ki ke ko se mein par pe kaise ' +
                    'kitna kitni kitne').split(' ');
  var SOFT_WORDS = ('halal haram shariah sharia compliant share shares stock stocks price ltd limited').split(' ');
  // Words that are no part of a company's name for matching ("Infosys Ltd.").
  var NAME_FILLER = ('ltd limited the and of co company corp corporation').split(' ');

  function plain(text) {
    return String(text === undefined || text === null ? '' : text).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')   // accents gone
      .replace(/&amp;|&/g, ' and ').replace(/['’]/g, '');           // "&" is "and"; "'" is nothing
  }

  // "Loans" → "loan". Short words ("pf", "nps", "gas") are left alone.
  function stem(word) {
    return (word.length > 3 && word.slice(-1) === 's' && word.slice(-2) !== 'ss') ? word.slice(0, -1) : word;
  }

  // The words of a text, each tidied: "Is EPF halal?" → ["is", "epf", "halal"].
  function wordsOf(text) {
    return plain(text).split(/[^a-z0-9]+/).filter(Boolean).map(stem);
  }

  // The same, with the words nobody searches for taken out.
  function meaningfulWordsOf(text) {
    return wordsOf(text).filter(function (w) { return STOP_WORDS.indexOf(w) === -1; });
  }

  // True when the two words differ by one letter: one wrong, one extra,
  // one missing, or two swapped. "infosis" is one off "infosys".
  function withinOneEdit(a, b) {
    if (a === b) return true;
    var lengthGap = a.length - b.length;
    if (lengthGap > 1 || lengthGap < -1) return false;
    var i = 0;
    while (i < a.length && i < b.length && a.charAt(i) === b.charAt(i)) i++;
    if (i === a.length || i === b.length) return true;           // one letter more at the end
    if (a.length === b.length) {
      if (a.slice(i + 1) === b.slice(i + 1)) return true;        // one letter wrong
      return a.charAt(i) === b.charAt(i + 1) && a.charAt(i + 1) === b.charAt(i) &&
             a.slice(i + 2) === b.slice(i + 2);                  // two letters swapped
    }
    var longer = a.length > b.length ? a : b;
    var shorter = a.length > b.length ? b : a;
    return longer.slice(i + 1) === shorter.slice(i);             // one letter extra
  }


  /* 2. GETTING THE ANSWERS READY ========================================
     answers.json holds: "pages" (url, q, a, sign, room, words),
     "companies" ([name, symbol, 1 or 0, old names?]) and "extra" (a search
     word → what it means, from data/search-words.csv). prepare() tidies
     every text once, so a search does no tidying of its own. */

  function prepare(data) {
    var extra = {};
    Object.keys(data.extra || {}).forEach(function (word) {
      extra[stem(plain(word).trim())] = wordsOf(data.extra[word]);
    });

    var pages = (data.pages || []).map(function (page, position) {
      var phrases = {};
      var wordTokens = [];
      (page.words || []).forEach(function (entry) {
        var tokens = wordsOf(entry);
        wordTokens = wordTokens.concat(tokens);
        phrases[tokens.join(' ')] = true;
      });
      return {
        page: page, order: position, words: wordTokens, phrases: phrases,
        q: wordsOf(page.q), qText: wordsOf(page.q).join(' '), a: wordsOf(page.a)
      };
    });

    var companies = (data.companies || []).map(function (row, position) {
      var name = row[0];
      var oldNames = (row[3] || []).map(function (old) {
        return { name: old[0], note: old[1] || '', tokens: nameWords(old[0]) };
      });
      return {
        name: name, symbol: row[1], on: row[2] === 1, order: 1000 + position,
        symbolLower: String(row[1]).toLowerCase().replace(/[^a-z0-9]+/g, ''), tokens: nameWords(name), oldNames: oldNames
      };
    });

    return { pages: pages, companies: companies, extra: extra, asOf: data.asOf || '' };
  }

  function nameWords(name) {
    return wordsOf(name).filter(function (w) { return NAME_FILLER.indexOf(w) === -1; });
  }


  /* 3. SEARCHING ========================================================
     What was typed becomes a list of words. Every word must be found
     (a page's words and question count most, its answer least). A word
     can also be found by what search-words.csv says it means: "byaj"
     finds riba. Exact beats "starts with" beats "one letter off".
     Scores add up; the highest come first; a tie keeps the page order. */

  function readQuery(typed, extra) {
    var shown = meaningfulWordsOf(typed);
    if (!shown.length) return null;
    var core = shown.filter(function (w) { return SOFT_WORDS.indexOf(stem(w)) === -1; });
    return {
      all: shown,
      core: core.length ? core : shown,
      lowerTyped: String(typed).toLowerCase().replace(/[^a-z0-9]+/g, ''),   // "M&M" → "mm", like a symbol
      extra: extra
    };
  }

  // Each typed word, and the words it can also mean.
  function alternativesOf(word, extra) {
    return [word].concat(extra[word] || []);
  }

  // How well one typed word matches the words of one field. 0 = not at all.
  function fieldScore(word, fieldWords, weight) {
    var best = 0;
    for (var i = 0; i < fieldWords.length; i++) {
      var found = fieldWords[i];
      if (found === word) return weight;
      if (word.length >= 2 && found.indexOf(word) === 0) best = Math.max(best, weight * 0.7);
      else if (word.length >= 5 && found.length >= 5 && withinOneEdit(word, found)) best = Math.max(best, weight * 0.4);
    }
    return best;
  }

  function scorePage(entry, words, extra) {
    var total = 0;
    for (var i = 0; i < words.length; i++) {
      var best = 0;
      alternativesOf(words[i], extra).forEach(function (alt) {
        best = Math.max(best, fieldScore(alt, entry.words, 3), fieldScore(alt, entry.q, 2), fieldScore(alt, entry.a, 1));
      });
      if (!best) return 0;
      total += best;
    }
    // The whole phrase, or what it means, is one of the page's own words: "home loan", "zakaat".
    var asTyped = words.join(' ');
    var asMeant = words.map(function (w) { return (extra[w] || [w]).join(' '); }).join(' ');
    if (entry.phrases[asTyped] || entry.phrases[asMeant]) total += 4;
    else if (entry.qText.indexOf(asTyped) !== -1) total += 2;
    return total;
  }

  // How well a company's name (or one old name) matches. 0 = not at all.
  function scoreName(words, nameTokens) {
    var total = 0;
    for (var i = 0; i < words.length; i++) {
      var best = 0;
      for (var j = 0; j < nameTokens.length; j++) {
        if (nameTokens[j] === words[i]) { best = 3; break; }
        if (words[i].length >= 3 && nameTokens[j].indexOf(words[i]) === 0) best = Math.max(best, 2);
        else if (words[i].length >= 5 && nameTokens[j].length >= 5 && withinOneEdit(words[i], nameTokens[j])) best = Math.max(best, 1.2);
      }
      if (!best) return 0;
      total += best;
    }
    if (words.join('') === nameTokens.join('')) total += 4;      // the whole name, to the letter
    return total;
  }

  function scoreCompany(company, query) {
    var words = query.core;
    var result = { score: 0, oldName: null };
    // The NSE symbol, typed whole ("infy", "tcs"), is the surest match.
    if (query.lowerTyped === company.symbolLower) result.score = 8;
    else if (words.length === 1 && query.lowerTyped.length >= 3 && company.symbolLower.indexOf(query.lowerTyped) === 0) result.score = 1.5;
    var byName = scoreName(words, company.tokens);
    if (byName > result.score) result.score = byName;
    // An old name ("Zomato"), when it beats the company's name now.
    company.oldNames.forEach(function (old) {
      var byOld = scoreName(words, old.tokens);
      if (byOld > result.score) { result.score = byOld; result.oldName = old; }
    });
    return result;
  }

  /* search(index, typed, limit): the answers for what was typed, best
     first. Each is { kind: 'page' | 'company', url, title, answer, sign,
     room, score }. Nothing typed (or only stop words) gives []. */
  function search(index, typed, limit) {
    var query = readQuery(typed, index.extra);
    if (!query) return [];
    var found = [];

    // Pages. If no page has every word, try again without the soft words.
    var pageWords = [query.all, query.core];
    for (var round = 0; round < pageWords.length && !found.length; round++) {
      index.pages.forEach(function (entry) {
        var score = scorePage(entry, pageWords[round], index.extra);
        if (score > 0) found.push({ score: score, order: entry.order, result: pageResult(entry.page) });
      });
    }

    // Companies: a short word like "nps" or "sip" is never a company's name.
    index.companies.forEach(function (company) {
      var scored = scoreCompany(company, query);
      if (scored.score > 0) found.push({ score: scored.score, order: company.order, result: companyResult(company, scored.oldName) });
    });

    found.sort(function (x, y) { return y.score - x.score || x.order - y.order; });
    return found.slice(0, limit || 6).map(function (item) {
      item.result.score = item.score;
      return item.result;
    });
  }


  /* 4. WORDING THE ANSWERS ==============================================
     A page's answer is the one it wrote itself. A company's answer uses
     the screener's words: "Halal — on NSE's Shariah list" (a ✓ sign) or
     "Not on NSE's Shariah list" (a ✗ sign), and opens the screener. */

  var ROOM_NAMES = { riba: 'Loans & riba', save: 'Save & bank', invest: 'Invest', zakat: 'Zakat & giving', help: 'Help' };
  var ROOM_ORDER = ['riba', 'save', 'invest', 'zakat', 'help'];
  var ROOM_ADDRESS = { riba: '/riba/', save: '/save/', invest: '/invest/', zakat: '/zakat/' };

  function pageResult(page) {
    return { kind: 'page', url: page.url, title: page.q, answer: page.a, sign: page.sign, room: page.room };
  }

  function companyResult(company, oldName) {
    var title = company.name;
    if (oldName) title = oldName.name + ' is now ' + (oldName.note ? oldName.note + ' ' : '') + company.name;
    return {
      kind: 'company',
      url: '/screener/?q=' + encodeURIComponent(company.symbol),
      title: title,
      symbol: company.symbol,
      answer: company.on ? 'Halal — on NSE\'s Shariah list' : 'Not on NSE\'s Shariah list',
      sign: company.on ? 'yes' : 'no',
      room: 'invest'
    };
  }

  // The "Ask me" address, with the typed words in the question box.
  function askAddress(typed) {
    var words = String(typed || '').replace(/\s+/g, ' ').trim();
    return '/ask/' + (words ? '?q=' + encodeURIComponent(words) : '');
  }

  function roomName(room) { return ROOM_NAMES[room] || ROOM_NAMES.help; }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
                'October', 'November', 'December'];

  // "2026-10-30" → "30 October 2026". Anything else comes back as it was.
  function longDate(iso) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!parts || !MONTHS[Number(parts[2]) - 1]) return String(iso || '');
    return Number(parts[3]) + ' ' + MONTHS[Number(parts[2]) - 1] + ' ' + parts[1];
  }

  // Every figure has a source and an "as of" date (README.md). A company's
  // answer is NSE's list, so when one is shown, the box says which list and
  // when: "Companies: NSE's Nifty500 Shariah index, as of 30 October 2026."
  // Nothing is said when no company is shown.
  function sourceNote(index, results) {
    var hasCompany = results.some(function (r) { return r.kind === 'company'; });
    if (!hasCompany || !index.asOf) return '';
    return 'Companies: NSE\'s Nifty500 Shariah index, as of ' + longDate(index.asOf) + '.';
  }

  // The answers split by room, in the order of the menu, empty rooms left out:
  // [{ room, name, results }].
  function groupByRoom(results) {
    return ROOM_ORDER.map(function (room) {
      return { room: room, name: roomName(room), results: results.filter(function (r) { return r.room === room; }) };
    }).filter(function (group) { return group.results.length; });
  }


  /* 5. THE BOX ON THE PAGE ==============================================
     Everything below touches the page, so it only runs in a browser. */

  var ANSWERS_ADDRESS = '/assets/data/answers.json';
  var HINTS = ['Is Infosys halal?', 'EPF', 'home loan', 'zakat on gold'];   // the grey words, in turn
  var HINT_EVERY = 3000;          // the grey words change every 3 seconds
  var MOST_IN_DROPDOWN = 6;
  var MOST_ON_SEARCH_PAGE = 40;

  var readyIndex = null;          // the prepared answers, once loaded
  var loading = null;             // the answers file being fetched

  // Loads answers.json once, the first time somebody asks for it.
  function loadAnswers() {
    if (!loading) {
      loading = fetch(ANSWERS_ADDRESS)
        .then(function (response) {
          if (!response.ok) throw new Error('answers.json: ' + response.status);
          return response.json();
        })
        .then(function (data) { readyIndex = prepare(data); return readyIndex; })
        .catch(function (problem) { loading = null; throw problem; });   // the next tap tries again
    }
    return loading;
  }

  function element(tag, className, text) {
    var made = document.createElement(tag);
    if (className) made.className = className;
    if (text !== undefined) made.textContent = text;
    return made;
  }

  // One answer as a link: sign · question · short answer · room. In the
  // drop-down it is an "option" of the list; on /search/ it is a plain link.
  function buildRow(result, id, inDropDown) {
    var link = element('a', 'one-box-item');
    link.href = result.url;
    link.id = id;
    if (inDropDown) link.setAttribute('role', 'option');

    var sign = element('span', 'sign sign-' + result.sign);
    sign.setAttribute('aria-hidden', 'true');
    link.appendChild(sign);

    var words = element('span', 'one-box-words');
    var title = element('span', 'one-box-title', result.title);
    if (result.symbol) title.appendChild(element('span', 'one-box-symbol', ' ' + result.symbol));
    words.appendChild(title);
    // The short answer and the room share one line (they wrap if too long).
    var meta = element('span', 'one-box-meta');
    meta.appendChild(element('span', 'one-box-answer', result.answer));
    meta.appendChild(element('span', 'one-box-room', roomName(result.room)));
    words.appendChild(meta);
    link.appendChild(words);
    return link;
  }

  // The last row, when nothing is found.
  function buildAskRow(typed, id) {
    var link = element('a', 'one-box-item one-box-ask');
    link.href = askAddress(typed);
    link.id = id;
    link.setAttribute('role', 'option');
    link.appendChild(element('span', 'one-box-ask-words', 'We don\'t have this yet. Ask me →'));
    return link;
  }

  function startBox(form) {
    var input = form.querySelector('.one-box-input');
    var list = form.querySelector('.one-box-list');
    if (!input || !list) return;

    var rows = [];              // the links now in the drop-down
    var active = -1;            // which row the arrow keys are on (-1 = none)

    // With JavaScript the box is a "combobox" for a screen reader: a box
    // you type in, with a list of answers under it. (Without JavaScript it
    // is a plain search box, so these are added here, not in the page.)
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', list.id);

    // --- The grey hint changes every 3 seconds, until the box is tapped.
    //     Nothing changes at all when the phone asks for less motion. ---
    var hintTimer = null;
    var hintNumber = 0;
    var wantsLessMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function stopHints() { if (hintTimer) { clearInterval(hintTimer); hintTimer = null; } }
    if (!wantsLessMotion && !input.value) {
      hintTimer = setInterval(function () {
        hintNumber = (hintNumber + 1) % HINTS.length;
        input.setAttribute('placeholder', HINTS[hintNumber]);
      }, HINT_EVERY);
    }

    // --- Showing and hiding the drop-down ---
    function close() {
      list.hidden = true;
      list.textContent = '';
      rows = [];
      active = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function highlight(number) {
      if (active >= 0 && rows[active]) rows[active].classList.remove('is-active');
      active = number;
      if (active >= 0 && rows[active]) {
        rows[active].classList.add('is-active');
        input.setAttribute('aria-activedescendant', rows[active].id);
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }

    function show() {
      var typed = input.value.trim();
      if (typed.length < 2 || !readyIndex) { close(); return; }        // one letter is too little to go on
      var results = search(readyIndex, typed, MOST_IN_DROPDOWN);
      if (!results.length && !meaningfulWordsOf(typed).length) { close(); return; }
      list.textContent = '';
      rows = [];
      active = -1;
      if (results.length) {
        results.forEach(function (result, number) { rows.push(buildRow(result, form.id + '-row-' + number, true)); });
      } else {
        rows.push(buildAskRow(typed, form.id + '-row-ask'));
      }
      rows.forEach(function (row) {
        var item = element('li', 'one-box-li');
        item.setAttribute('role', 'presentation');
        item.appendChild(row);
        list.appendChild(item);
      });
      var note = sourceNote(readyIndex, results);
      if (note) {
        var noteItem = element('li', 'one-box-note', note);
        noteItem.setAttribute('role', 'presentation');
        list.appendChild(noteItem);
      }
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      input.removeAttribute('aria-activedescendant');
    }

    // --- Tapping the box: stop the hints, fetch the answers (once) ---
    function woken() {
      stopHints();
      loadAnswers().then(show, function () { /* the form still works: Enter goes to /search/ */ });
    }
    input.addEventListener('focus', woken);
    input.addEventListener('pointerdown', stopHints);

    input.addEventListener('input', function () {
      stopHints();
      if (readyIndex) show();
      else loadAnswers().then(show, function () {});
    });

    // --- Keys: arrows move, Enter opens the one chosen, Escape closes ---
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (!list.hidden) { close(); event.preventDefault(); }
        return;
      }
      if (list.hidden || !rows.length) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        highlight(active + 1 >= rows.length ? 0 : active + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        highlight(active <= 0 ? rows.length - 1 : active - 1);
      } else if (event.key === 'Enter' && active >= 0) {
        event.preventDefault();
        window.location.href = rows[active].href;
      }
    });

    // Leaving the box (and its list) closes it; a tap on a row still counts.
    form.addEventListener('focusout', function () {
      setTimeout(function () { if (!form.contains(document.activeElement)) close(); }, 120);
    });
    document.addEventListener('pointerdown', function (event) {
      if (!form.contains(event.target)) close();
    });
  }


  /* 6. THE /search/ PAGE ================================================
     The words in the address (?q=…) become every answer that fits, grouped
     by room. Without JavaScript the page keeps the four rooms as links
     (they are in the page itself); with it, they stay under the answers. */

  function startSearchPage(holder) {
    var typed = new URLSearchParams(window.location.search).get('q') || '';
    var input = document.querySelector('[data-one-box] .one-box-input');
    if (input && typed) input.value = typed;
    var heading = holder.querySelector('[data-search-heading]');
    var groups = holder.querySelector('[data-search-groups]');
    if (!typed.trim() || !groups) return;

    loadAnswers().then(function (index) {
      var results = search(index, typed, MOST_ON_SEARCH_PAGE);
      groups.textContent = '';
      if (heading) {
        heading.textContent = results.length ? 'Answers for “' + typed.trim() + '”' : 'Nothing found for “' + typed.trim() + '”';
        heading.hidden = false;
      }
      if (!results.length) {
        var none = element('p', 'search-none');
        var ask = element('a', 'search-ask', 'We don\'t have this yet. Ask me →');
        ask.href = askAddress(typed);
        none.appendChild(ask);
        groups.appendChild(none);
        return;
      }
      var number = 0;
      groupByRoom(results).forEach(function (group) {
        var section = element('section', 'search-group');
        section.appendChild(element('h2', 'search-group-title', group.name));
        var list = element('ul', 'search-list');
        group.results.forEach(function (result) {
          var item = element('li', 'one-box-li');
          item.appendChild(buildRow(result, 'search-row-' + (number++), false));
          list.appendChild(item);
        });
        section.appendChild(list);
        groups.appendChild(section);
      });
      var note = sourceNote(index, results);
      if (note) groups.appendChild(element('p', 'search-note meta', note));
    }, function () {
      if (heading) {
        heading.textContent = 'The answers could not load. Pick a room below.';
        heading.hidden = false;
      }
    });
  }


  /* 7. START ============================================================ */

  function start() {
    var forms = document.querySelectorAll('[data-one-box]');
    for (var i = 0; i < forms.length; i++) startBox(forms[i]);
    var searchPage = document.querySelector('[data-search-page]');
    if (searchPage) startSearchPage(searchPage);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }

  return {
    prepare: prepare, search: search, wordsOf: wordsOf, meaningfulWordsOf: meaningfulWordsOf,
    withinOneEdit: withinOneEdit, askAddress: askAddress, roomName: roomName, groupByRoom: groupByRoom,
    longDate: longDate, sourceNote: sourceNote, HINTS: HINTS
  };

})();

if (typeof module !== 'undefined' && module.exports) module.exports = AnswerBox;
