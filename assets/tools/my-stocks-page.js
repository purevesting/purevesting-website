/* ==========================================================================
   PUREVESTING — "CHECK MY STOCKS": THE SCREEN CODE
   Save at:  /assets/tools/my-stocks-page.js
   Shows on: /check-my-stocks/ only.

   It takes the names in the box, or from a holdings file, hands them to
   /assets/calc/match.js, and shows the answer: one line, one square per
   company, then the list. It finds nothing itself. The page loads
   match.js, then this file.

   WHAT TRAVELS: when the page opens, it fetches the list of companies
   (/assets/data/answers.json) once. After that, checking names and choosing
   a file send no request at all. The file is read by the browser, only its
   column of names is kept, and "Save" keeps those names in the phone's own
   storage. The page works without internet once visited (see /sw.js).

   THE PARTS, TOP TO BOTTOM
     1. Finding things on the page
     2. The list of companies (change it here when our own screener is ready)
     3. The names: the box and the check
     4. The answer: the line, the squares, the list
     5. The holdings file
     6. Save, Clear, Share, What next
     7. Start
   ========================================================================== */

(function () {

  var StockMatch = window.StockMatch;
  var form = document.getElementById('stocks-form');
  if (!StockMatch || !form) return;


  /* 1. FINDING THINGS ON THE PAGE ======================================== */

  var SAVE_KEY = 'purevesting-my-stocks-v1';         // where Save keeps the names
  var PAGE_ADDRESS = 'https://purevesting.com/check-my-stocks/';
  var SHARE_WORDS = 'See how many of your companies are on NSE\'s Shariah list.';
  var NOTE_TIME = 3000;                              // "Saved on this phone", 3 seconds
  var MOST_NAMES = 500;                              // more than this is not one person's list
  var MANY = 40;                                     // from here on, smaller squares
  var BIGGEST_FILE = 3 * 1024 * 1024;                // 3 MB: a holdings file is far smaller

  // The three signs, drawn: a tick, a cross, a question mark.
  var SIGNS = { on: 'M5 13l5 5L20 7', off: 'M6 6l12 12M18 6L6 18', unknown: 'M8.5 8.5q.5-4 4-4t3.5 3.5-3.5 4.5v2M12.5 19.5h.01' };
  var ARROW = 'M9 6l6 6-6 6';
  // The screener's own chips.
  var CHIPS = { on: 'chip chip-pass', off: 'chip chip-not-halal', unknown: 'chip chip-unknown' };
  var CHIP_SIGNS = { on: '\u2713 ', off: '\u2717 ', unknown: '? ' };

  function byId(id) {
    return document.getElementById(id);
  }

  function show(id, yes) {
    byId(id).hidden = !yes;
  }

  // Makes one element. Words always go in as text, never as HTML, so a
  // file with odd letters in it can do nothing to the page.
  function make(tag, className, words) {
    var made = document.createElement(tag);
    if (className) made.className = className;
    if (words !== undefined) made.textContent = words;
    return made;
  }

  function drawing(path, className) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    if (className) svg.setAttribute('class', className);
    line.setAttribute('d', path);
    svg.appendChild(line);
    return svg;
  }

  var note = byId('tool-note');
  var noteTimer = null;

  // A short line under the buttons ("Saved on this phone"). With a time,
  // it goes away by itself.
  function showNote(words, time) {
    note.textContent = words;
    clearTimeout(noteTimer);
    if (time) noteTimer = setTimeout(function () { note.textContent = ''; }, time);
  }

  // The line under the box: what was read from a file, or what went wrong.
  function say(words) {
    byId('stocks-status').textContent = words;
  }


  /* 2. THE LIST OF COMPANIES ==============================================
     The only place that knows where the answers come from. When our own
     screener is ready: change LIST_ADDRESS, and write its own function
     beside nseList() in match.js. */

  var LIST_ADDRESS = '/assets/data/answers.json';
  var makeList = StockMatch.nseList;

  var ready = null;          // the list, tidied for searching
  var loading = null;

  // Fetches the list once, when the page opens. If that fails, the next tap
  // on Check tries again.
  function loadList() {
    if (!loading) {
      loading = fetch(LIST_ADDRESS)
        .then(function (response) {
          if (!response.ok) throw new Error('the list: ' + response.status);
          return response.json();
        })
        .then(function (data) { ready = StockMatch.prepare(makeList(data)); })
        .catch(function (problem) { loading = null; throw problem; });
    }
    return loading;
  }

  // Runs "then" with the list ready, or says that it could not load.
  function withList(then) {
    if (ready) { then(); return; }
    loadList().then(then, function () { say('The list did not load. Check your internet, then try again.'); });
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // "2026-11-30" → "30 November 2026".
  function longDate(iso) {
    var parts = iso.split('-');
    return Number(parts[2]) + ' ' + MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
  }


  /* 3. THE NAMES =========================================================== */

  var box = byId('stocks-box');
  var names = [];            // the names last checked
  var latest = null;         // their answer, from StockMatch.checkAll()

  function setNames(newNames) {
    names = newNames.slice(0, MOST_NAMES);
    box.value = names.join('\n');
  }

  // Checks what is in the box. moveThere: go to the answer afterwards.
  function check(moveThere) {
    names = StockMatch.splitTyped(box.value).slice(0, MOST_NAMES);
    latest = names.length ? StockMatch.checkAll(ready, names) : null;
    show('stocks-answer', !!latest);
    closePanels();
    if (!latest) return;
    drawAnswer();
    if (moveThere) {
      byId('stocks-headline').focus({ preventScroll: true });      // a screen reader reads the line out
      byId('stocks-headline').parentNode.scrollIntoView({ block: 'start' });
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    show('column-panel', false);
    if (!StockMatch.splitTyped(box.value).length) {
      say('Type at least one company.');
      box.focus();
      return;
    }
    say('');
    withList(function () { check(true); });
  });


  /* 4. THE ANSWER ========================================================== */

  function drawAnswer() {
    var list = ready.list, counts = latest.counts;
    byId('stocks-headline').textContent = StockMatch.headline(list, counts, 'your');
    byId('stocks-source').textContent = list.source;
    byId('stocks-date').textContent = longDate(list.asOf);
    byId('stocks-date').setAttribute('datetime', list.asOf);
    drawSquares();
    drawLegend(counts);
    var holder = byId('stocks-list');
    holder.textContent = '';
    latest.rows.forEach(function (row) { holder.appendChild(row.company ? knownRow(row) : unknownRow(row)); });
    show('do-instead', counts.off > 0);
  }

  function drawSquares() {
    var holder = byId('stocks-squares');
    holder.textContent = '';
    holder.classList.toggle('is-many', latest.rows.length >= MANY);
    latest.rows.forEach(function (row, i) {
      var square = make('i', 'mine-square is-' + row.answer);
      square.style.setProperty('--d', Math.min(i * 30, 600) + 'ms');
      square.appendChild(drawing(SIGNS[row.answer]));
      holder.appendChild(square);
    });
  }

  // "3 on the list · 2 not on it · 1 don't know yet"; a zero is left out.
  function drawLegend(counts) {
    var holder = byId('stocks-legend');
    holder.textContent = '';
    [['on', ' on the list'], ['off', ' not on it'], ['unknown', ' don\'t know yet']].forEach(function (part) {
      if (!counts[part[0]]) return;
      var item = make('li');
      item.appendChild(make('span', 'swatch is-' + part[0]));
      item.appendChild(document.createTextNode(counts[part[0]] + part[1]));
      holder.appendChild(item);
    });
  }

  function chip(answer) {
    return make('span', CHIPS[answer], CHIP_SIGNS[answer] + ready.list.words[answer]);
  }

  // "Eternal", then a small line: "ETERNAL · Zomato is now Eternal".
  function nameWithSmall(name, small) {
    var words = make('span', 'mine-name', name);
    if (small) words.appendChild(make('small', '', small));
    return words;
  }

  // A company the list knows: the whole line opens its answer.
  function knownRow(row) {
    var small = row.company.symbol;
    if (row.old) small += ' \u00b7 ' + row.old.name + ' ' + (row.old.note || 'is now') + ' ' + row.company.name;
    else if (row.cutShort) small += ' \u00b7 for \u201c' + row.typed + '\u201d';
    var item = make('li'), link = make('a', 'mine-row');
    link.href = row.company.address;
    link.appendChild(nameWithSmall(row.company.name, small));
    link.appendChild(chip(row.answer));
    link.appendChild(drawing(ARROW, 'do-card-arrow'));
    item.appendChild(link);
    return item;
  }

  // A name the list doesn't know: names close to it as buttons, if there
  // are any, then "Ask me to look at this company".
  function unknownRow(row) {
    var item = make('li'), line = make('div', 'mine-row'), more = make('div', 'mine-more');
    line.appendChild(nameWithSmall(row.typed));
    line.appendChild(chip('unknown'));
    item.appendChild(line);

    var close = StockMatch.suggest(ready, row.typed);
    if (close.length) {
      more.appendChild(make('p', '', 'Is it one of these?'));
      var picks = make('ul', 'pick-list');
      close.forEach(function (company) {
        var button = make('button', '', company.name), holder = make('li');
        button.type = 'button';
        button.addEventListener('click', function () { useInstead(row.typed, company); });
        holder.appendChild(button);
        picks.appendChild(holder);
      });
      more.appendChild(picks);
    }
    var ask = make('a', 'mine-ask', 'Ask me to look at this company \u2192');
    ask.href = '/ask/?q=' + encodeURIComponent('Please look at this company: ' + row.typed);
    more.appendChild(ask);
    item.appendChild(more);
    return item;
  }

  // "Is it one of these?" was tapped: that company takes the name's place.
  function useInstead(typed, company) {
    setNames(names.map(function (name) { return name === typed ? company.name : name; }));
    check(false);
    byId('stocks-headline').focus({ preventScroll: true });
  }


  /* 5. THE HOLDINGS FILE ==================================================
     The browser reads the file here, on the phone. match.js gives back the
     names only; the rest of the file is let go at the end of readFile(). */

  // The file's letters, whichever of the two usual ways it was saved.
  function decode(buffer) {
    var bytes = new Uint8Array(buffer);
    var kind = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
    return new TextDecoder(kind).decode(buffer);
  }

  // Excel files and PDFs are not text: they are full of empty letters, or
  // start with one of these marks.
  function isNotText(text) {
    return /^(PK\u0003|%PDF)/.test(text) || text.slice(0, 2000).indexOf('\u0000') !== -1;
  }

  function useNames(found, heading) {
    show('column-panel', false);
    setNames(found);
    check(true);
    say(names.length + (names.length === 1 ? ' name' : ' names') + ' read from the column \u201c' + heading + '\u201d.');
  }

  // Not sure which column: one button each, with its first name under it.
  function askForColumn(columns) {
    var holder = byId('column-list');
    holder.textContent = '';
    columns.forEach(function (column) {
      var item = make('li'), button = make('button', '', column.heading);
      button.type = 'button';
      button.appendChild(make('small', '', 'like ' + column.names[0]));
      button.addEventListener('click', function () { useNames(column.names, column.heading); });
      item.appendChild(button);
      holder.appendChild(item);
    });
    show('stocks-answer', false);
    show('column-panel', true);
    say('');
    holder.querySelector('button').focus();
  }

  function readFile(file) {
    show('column-panel', false);
    if (file.size > BIGGEST_FILE) { say('This file is too big to be a list of holdings.'); return; }
    var reader = new FileReader();
    reader.onerror = function () { say('The phone could not open this file. Try again, or type the names in the box.'); };
    reader.onload = function () {
      var text = decode(reader.result);
      if (isNotText(text)) {
        say('This is not a CSV file. If it opens in Excel or Google Sheets, save it there as CSV. Or paste the names in the box.');
        return;
      }
      var found = StockMatch.readHoldings(ready, text);
      if (found.columns) askForColumn(found.columns);
      else if (found.names.length) useNames(found.names, found.heading);
      else say('No company names in this file. Type them in the box.');
    };
    reader.readAsArrayBuffer(file);
  }

  byId('stocks-file').addEventListener('change', function () {
    var file = this.files[0];
    if (!file) return;
    withList(function () {
      readFile(file);
      byId('stocks-file').value = '';          // so the same file can be chosen again
    });
  });


  /* 6. SAVE, CLEAR, SHARE, WHAT NEXT ===================================== */

  // Only the names: there is nothing else to keep.
  function save() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, names: names }));
    } catch (problem) {
      showNote('This phone did not let the page save. Your list is still on the screen.', 0);
      return;
    }
    showNote('Saved on this phone', NOTE_TIME);
  }

  // The saved names, or an empty list.
  function savedNames() {
    try {
      var state = JSON.parse(window.localStorage.getItem(SAVE_KEY) || 'null');
      if (state && state.version === 1 && Array.isArray(state.names)) return state.names.map(StockMatch.cleanLine).filter(Boolean);
    } catch (problem) { /* nothing saved, or it can't be read */ }
    return [];
  }

  function clearList() {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch (problem) { /* nothing was saved */ }
    setNames([]);
    check(false);
    say('Your list is cleared.');
    box.focus();
  }

  // THE SHARE PICTURE. Share opens the panel: the picture's preview, its
  // three sizes and the Share button. assets/share-card.js draws it from
  // the three counts. Without it (an old browser), Share sends the link.
  var sharer = window.PurevestingShare;

  function shareSize() {
    return document.querySelector('input[name="share-size"]:checked').value;
  }

  // The counts and two lines of words. No name of a company is in here.
  function forPicture() {
    return {
      line: StockMatch.headline(ready.list, latest.counts, 'my'),
      source: ready.list.source + ', ' + longDate(ready.list.asOf),
      on: latest.counts.on, off: latest.counts.off, unknown: latest.counts.unknown
    };
  }

  function drawPreview() {
    if (!sharer || byId('share-panel').hidden) return;
    var picture = sharer.drawStocksPicture(shareSize(), forPicture());
    var preview = byId('share-preview');
    preview.width = picture.width;
    preview.height = picture.height;
    preview.src = picture.toDataURL('image/png');
  }

  // The link and one line: the phone's share sheet, or, on a computer with
  // no share sheet, copied instead.
  function shareLink() {
    var words = SHARE_WORDS + ' ' + PAGE_ADDRESS;
    if (navigator.share) {
      navigator.share({ title: 'Check my stocks', text: SHARE_WORDS, url: PAGE_ADDRESS })
        .catch(function () { /* closing the share sheet is fine */ });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(words).then(
        function () { showNote('Link copied. Paste it in a message.', NOTE_TIME); },
        function () { showNote(words, 0); });
      return;
    }
    showNote(words, 0);
  }

  // Opens or closes the part under a button (Share, What next).
  function setPanel(buttonId, panelId, open) {
    byId(buttonId).setAttribute('aria-expanded', open ? 'true' : 'false');
    show(panelId, open);
  }

  function isOpen(buttonId) {
    return byId(buttonId).getAttribute('aria-expanded') === 'true';
  }

  function closePanels() {
    setPanel('share-button', 'share-panel', false);
    setPanel('next-button', 'what-next', false);
  }

  byId('save-button').addEventListener('click', save);
  byId('share-button').addEventListener('click', function () {
    if (!sharer) {
      shareLink();
      return;
    }
    setPanel('share-button', 'share-panel', !isOpen('share-button'));
    sharer.whenReady(drawPreview);
  });
  byId('share-picture').addEventListener('click', function () {
    sharer.shareStocksPicture(shareSize(), forPicture());
  });
  byId('share-link').addEventListener('click', shareLink);
  document.querySelectorAll('input[name="share-size"]').forEach(function (input) {
    input.addEventListener('change', drawPreview);
  });
  byId('next-button').addEventListener('click', function () {
    setPanel('next-button', 'what-next', !isOpen('next-button'));
  });
  byId('clear-button').addEventListener('click', clearList);
  if (sharer) {
    byId('share-picture').textContent = sharer.canShareFiles ? 'Share the picture' : 'Download the picture';
  }


  /* 7. START =============================================================
     Fetches the list. With names saved on this phone, their answer shows. */

  var saved = savedNames();
  if (saved.length && !box.value) setNames(saved);
  loadList().then(function () { if (saved.length) check(false); }, function () { /* the next tap tries again */ });

})();
