/* ==========================================================================
   PUREVESTING — THE COMPANY CHECK'S SCREEN CODE
   Save at:  /assets/tools/screen-page.js
   Shows on: /check-a-stock/ only.

   It reads the nine boxes, hands them to the maths in
   /assets/calc/screen.js, and shows the answer: one line above two cards,
   and in the cards six bars, each with its limit as a dark line and a chip
   that says Within or Over. It works nothing out itself. The page loads
   screen.js, then this file.

   Before anything is typed, the page shows a made-up company, written in
   the HTML. The first number typed takes it away; clearing brings it back.

   Nothing typed leaves the phone. "Save" keeps the boxes in the phone's own
   storage (localStorage); "Clear my numbers" deletes them. The share
   picture has the six bars and no company name: the page never asks for
   one. The page works without internet once visited (see /sw.js).

   THE PARTS, TOP TO BOTTOM
     1. Finding things on the page
     2. The nine boxes
     3. The answer: the bars, and the line above them
     4. Where do I find this?
     5. Save, Clear, Share, What next
     6. Start: saved numbers, then the first answer
   ========================================================================== */

(function () {

  var StockScreen = window.StockScreen;
  var form = document.getElementById('check-form');
  if (!StockScreen || !form) return;


  /* 1. FINDING THINGS ON THE PAGE ======================================== */

  var SAVE_KEY = 'purevesting-screen-v1';            // where Save keeps the boxes
  var PAGE_ADDRESS = 'https://purevesting.com/check-a-stock/';
  var SHARE_WORDS = 'I checked a company against six Shariah limits.';
  var NOTE_TIME = 3000;                              // "Saved on this phone", 3 seconds

  function byId(id) {
    return document.getElementById(id);
  }

  function show(id, yes) {
    byId(id).hidden = !yes;
  }

  // Changes words only when they are different, so a screen reader doesn't
  // repeat them on every keystroke.
  function setWords(element, words) {
    if (element.textContent !== words) element.textContent = words;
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


  /* 2. THE NINE BOXES ===================================================== */

  var boxes = Array.prototype.slice.call(form.querySelectorAll('[data-number]'));

  // What each box is called in the short hint under a bar.
  var NAMES = {
    assets: 'total assets',
    debt: 'debt',
    receivables: 'receivables',
    cash: 'cash and bank balances',
    deposits: 'deposits and investments',
    income: 'total income',
    interest: 'interest income',
    notAllowed: 'income that is not allowed (0 if none)',
    marketValue: 'market value'
  };

  // The boxes as numbers, for StockScreen.checkCompany(). An empty box, or
  // one that is not a number, is null.
  function numbers() {
    var all = {};
    boxes.forEach(function (box) {
      all[box.getAttribute('data-number')] = StockScreen.amountIn(box.value);
    });
    return all;
  }

  function anythingTyped() {
    return boxes.some(function (box) { return box.value.trim() !== ''; });
  }

  // Something typed that is not a number (a minus, a word) says so under
  // its own box.
  function drawBoxHints() {
    boxes.forEach(function (box) {
      var wrong = box.value.trim() !== '' && StockScreen.amountIn(box.value) === null;
      setWords(byId('hint-' + box.getAttribute('data-number')), wrong ? 'Type a number, 0 or more.' : '');
    });
  }

  // Indian commas when a box loses focus (120000 → 1,20,000).
  function tidy(box) {
    var amount = StockScreen.amountIn(box.value);
    if (amount !== null) box.value = amount.toLocaleString('en-IN', { maximumFractionDigits: 10 });
  }


  /* 3. THE ANSWER ========================================================= */

  var rows = {};         // the six bars, by the id of their check
  var examples = {};     // what each one shows for the made-up company
  document.querySelectorAll('[data-check]').forEach(function (row) {
    var id = row.getAttribute('data-check');
    rows[id] = {
      chip: row.querySelector('[data-part="chip"]'),
      bar: row.querySelector('[data-part="bar"]'),
      value: row.querySelector('[data-part="value"]'),
      hint: row.querySelector('[data-part="hint"]')
    };
    examples[id] = {
      within: rows[id].chip.classList.contains('chip-pass'),
      value: rows[id].value.textContent,
      length: rows[id].bar.style.getPropertyValue('--to')
    };
  });
  var exampleHeadline = byId('check-headline').textContent;

  // Draws one bar. within: true, false, or null for "no figure".
  function drawRow(id, within, value, length, hint) {
    var row = rows[id];
    row.chip.className = within === null ? '' : (within ? 'chip chip-pass' : 'chip chip-fail');
    setWords(row.chip, within === null ? '' : (within ? '✓ Within' : '✗ Over'));
    setWords(row.value, value);
    row.bar.style.setProperty('--to', length);
    setWords(row.hint, hint);
  }

  // What to type for a bar that shows "—".
  function hintFor(result) {
    if (result.percent !== null) return '';
    if (result.empty.length) {
      return 'Needs: ' + result.empty.map(function (name) { return NAMES[name]; }).join(', ') + '.';
    }
    return 'Needs ' + NAMES[result.zeroWhole] + ' above 0.';
  }

  function drawExample() {
    Object.keys(rows).forEach(function (id) {
      drawRow(id, examples[id].within, examples[id].value, examples[id].length, '');
    });
    byId('check-headline').hidden = false;
    setWords(byId('check-headline'), exampleHeadline);
  }

  var latest = [];       // the last results drawn, for the share picture

  function draw() {
    var typed = anythingTyped();
    show('check-example', !typed);
    show('check-actions', typed);
    show('clear-line', typed);
    drawBoxHints();
    if (!typed) {
      latest = [];
      closePanels();
      drawExample();
      return;
    }

    latest = StockScreen.checkCompany(numbers());
    latest.forEach(function (result) {
      drawRow(result.id, result.within, StockScreen.percentText(result.percent, result.check, 2),
        StockScreen.barLength(result.percent, result.check), hintFor(result));
    });
    var any = latest.some(function (result) { return result.percent !== null; });
    var headline = byId('check-headline');
    headline.hidden = !any;
    setWords(headline, any ? StockScreen.headline(latest) : '');
    drawPreview();
  }

  form.addEventListener('input', draw);
  form.addEventListener('focusout', function (event) {
    if (event.target.matches('[data-number]')) tidy(event.target);
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); });


  /* 4. WHERE DO I FIND THIS? ==============================================
     Opens and closes the drawing under a box. One is open at a time. */

  var findButtons = Array.prototype.slice.call(form.querySelectorAll('.find-button'));

  function openDrawing(button, open) {
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    byId(button.getAttribute('aria-controls')).hidden = !open;
  }

  findButtons.forEach(function (button) {
    openDrawing(button, false);
    button.addEventListener('click', function () {
      var open = button.getAttribute('aria-expanded') !== 'true';
      var place = button.getBoundingClientRect().top;
      findButtons.forEach(function (other) { openDrawing(other, other === button && open); });
      // Closing a drawing higher up moves the page; this keeps the tapped
      // button where the finger is.
      window.scrollBy({ top: button.getBoundingClientRect().top - place, behavior: 'instant' });
    });
  });


  /* 5. SAVE, CLEAR, SHARE, WHAT NEXT ===================================== */

  function save() {
    var state = { version: 1, numbers: {} };
    boxes.forEach(function (box) { state.numbers[box.getAttribute('data-number')] = box.value; });
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (problem) {
      showNote('This phone did not let the page save. Your numbers are still on the screen.', 0);
      return;
    }
    showNote('Saved on this phone', NOTE_TIME);
  }

  // Puts saved numbers back.
  function restore() {
    var state = null;
    try {
      state = JSON.parse(window.localStorage.getItem(SAVE_KEY) || 'null');
    } catch (problem) {
      return;
    }
    if (!state || state.version !== 1 || !state.numbers) return;
    boxes.forEach(function (box) {
      box.value = String(state.numbers[box.getAttribute('data-number')] || '').slice(0, 20);
    });
  }

  function clearNumbers() {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch (problem) { /* nothing was saved */ }
    form.reset();
    draw();
    showNote('Your numbers are cleared.', NOTE_TIME);
    boxes[0].focus();
  }

  // THE SHARE PICTURE. Share opens the panel: the picture's preview, its
  // three sizes and the Share button. assets/share-card.js draws it.
  // Without it (an old browser), Share sends the link and one line.
  var sharer = window.PurevestingShare;

  function shareSize() {
    return document.querySelector('input[name="share-size"]:checked').value;
  }

  // What the picture needs for each bar. No company name, and no amount.
  function pictureBars() {
    return latest.map(function (result) {
      return {
        id: result.id,
        value: StockScreen.percentText(result.percent, result.check, 2),
        within: result.within,
        length: StockScreen.barLength(result.percent, result.check),
        limitAt: StockScreen.limitPlace(result.check)
      };
    });
  }

  function drawPreview() {
    if (!sharer || byId('share-panel').hidden) return;
    var picture = sharer.drawScreenPicture(shareSize(), StockScreen.headline(latest), pictureBars());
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
      navigator.share({ title: 'Check a company yourself', text: SHARE_WORDS, url: PAGE_ADDRESS })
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
    sharer.shareScreenPicture(shareSize(), StockScreen.headline(latest), pictureBars());
  });
  byId('share-link').addEventListener('click', shareLink);
  document.querySelectorAll('input[name="share-size"]').forEach(function (input) {
    input.addEventListener('change', drawPreview);
  });
  byId('next-button').addEventListener('click', function () {
    setPanel('next-button', 'what-next', !isOpen('next-button'));
  });
  byId('clear-button').addEventListener('click', clearNumbers);
  if (sharer) {
    byId('share-picture').textContent = sharer.canShareFiles ? 'Share the picture' : 'Download the picture';
  }


  /* 6. START ============================================================= */

  restore();
  draw();

})();
