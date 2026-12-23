/* ==========================================================================
   PUREVESTING — THE INTEREST TOOL'S SCREEN CODE
   Save at:  /assets/tools/interest-page.js
   Shows on: /interest-to-give-away/ only.

   It reads the rows, hands them to the maths in /assets/calc/interest.js,
   and shows the total. It works nothing out itself. The page loads
   interest.js, then this file.

   It uses the shared tool blocks of step 1.2 (site.css, section 34): the
   step fields, "Add another line", the answer card, and Save · Share ·
   What next, always in that order.

   Nothing typed leaves the phone. "Save" keeps the rows in the phone's
   own storage (localStorage), nowhere else; "Clear my numbers" deletes
   them. The page works without internet once visited (see /sw.js).

   THE PARTS, TOP TO BOTTOM
     1. Finding things on the page
     2. The rows: reading them, adding one
     3. Showing the total
     4. Save, Clear, Share, What next
     5. Start: saved rows, then the first total
   ========================================================================== */

(function () {

  var Interest = window.Interest;
  var form = document.getElementById('interest-form');
  var list = document.getElementById('interest-rows');
  if (!Interest || !form || !list) return;


  /* 1. FINDING THINGS ON THE PAGE ======================================== */

  var SAVE_KEY = 'purevesting-interest-v1';          // where Save keeps the rows
  var PAGE_ADDRESS = 'https://purevesting.com/interest-to-give-away/';
  var SHARE_WORDS = 'How much bank interest should you give away? Add it up here.';
  var MOST_ROWS = 60;                                // a year of monthly lines, and then some
  var NOTE_TIME = 3000;                              // "Saved on this phone", 3 seconds

  function byId(id) {
    return document.getElementById(id);
  }

  function show(id, yes) {
    var element = byId(id);
    if (element) element.hidden = !yes;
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


  /* 2. THE ROWS ==========================================================
     One row per "interest credited" line. "Add another line" copies the
     last row, empties it and numbers it (Line 4, Line 5…). */

  function rows() {
    return Array.prototype.slice.call(list.querySelectorAll('[data-row="interest"]'));
  }

  function inputs() {
    return rows().map(function (row) { return row.querySelector('input'); });
  }

  function addRow(focus) {
    var all = rows();
    if (all.length >= MOST_ROWS) return null;
    var number = all.length + 1;
    var row = all[all.length - 1].cloneNode(true);
    var label = row.querySelector('label');
    var input = row.querySelector('input');
    input.id = 'interest-' + number;
    input.value = '';
    label.setAttribute('for', input.id);
    label.textContent = 'Line ' + number;
    list.appendChild(row);
    if (focus) input.focus();
    return input;
  }


  /* 3. SHOWING THE TOTAL ================================================= */

  function draw() {
    var typed = inputs().map(function (input) { return input.value; });
    var total = Interest.addUp(typed);
    var counted = typed.filter(function (value) { return Interest.amountIn(value) > 0; }).length;
    // Before anything is typed, the card shows "All of it" and a drawing.
    byId('answer').classList.toggle('is-empty', counted === 0);
    byId('interest-total').textContent = Interest.formatRupees(total);
    byId('interest-count').textContent = counted === 0
      ? 'Type the amounts above.'
      : 'From ' + counted + (counted === 1 ? ' line' : ' lines') + ' of your statement.';
  }

  // Indian commas when a box loses focus (1234.5 → 1,234.5).
  function tidy(input) {
    var amount = Interest.amountIn(input.value);
    if (amount <= 0) return;
    var whole = Math.floor(amount);
    var paise = input.value.replace(/[^0-9.]/g, '').split('.')[1];
    input.value = Interest.withIndianCommas(whole) + (paise ? '.' + paise.slice(0, 2) : '');
  }

  form.addEventListener('input', draw);
  form.addEventListener('focusout', function (event) {
    if (event.target.matches('input')) tidy(event.target);
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  byId('add-line').addEventListener('click', function () { addRow(true); });


  /* 4. SAVE, CLEAR, SHARE, WHAT NEXT ===================================== */

  function save() {
    var values = inputs().map(function (input) { return input.value; });
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, rows: values }));
    } catch (problem) {
      showNote('This phone did not let the page save. Your numbers are still on the screen.', 0);
      return;
    }
    showNote('Saved on this phone', NOTE_TIME);
    show('clear-line', true);
  }

  // Puts saved rows back. Gives back true if there were any.
  function restore() {
    var state = null;
    try {
      state = JSON.parse(window.localStorage.getItem(SAVE_KEY) || 'null');
    } catch (problem) {
      return false;
    }
    if (!state || state.version !== 1 || !Array.isArray(state.rows)) return false;
    var saved = state.rows.slice(0, MOST_ROWS);
    while (rows().length < saved.length) addRow(false);
    inputs().forEach(function (input, index) {
      input.value = String(saved[index] || '').slice(0, 20);
    });
    show('clear-line', true);
    return true;
  }

  // Deletes the saved rows, and goes back to three empty rows.
  function clearNumbers() {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch (problem) { /* nothing was saved */ }
    rows().slice(3).forEach(function (row) { row.remove(); });
    form.reset();
    show('clear-line', false);
    showNote('Your numbers are cleared from this phone.', NOTE_TIME);
    draw();
  }

  // The phone's share sheet, with the link and one line, never the
  // amount. A computer with no share sheet copies them instead.
  function share() {
    var words = SHARE_WORDS + ' ' + PAGE_ADDRESS;
    if (navigator.share) {
      navigator.share({ title: 'Interest to give away', text: SHARE_WORDS, url: PAGE_ADDRESS })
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

  function toggleWhatNext() {
    var button = byId('next-button');
    var open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    show('what-next', open);
  }

  byId('save-button').addEventListener('click', save);
  byId('share-button').addEventListener('click', share);
  byId('next-button').addEventListener('click', toggleWhatNext);
  byId('clear-button').addEventListener('click', clearNumbers);


  /* 5. START ============================================================= */

  restore();
  draw();

})();
