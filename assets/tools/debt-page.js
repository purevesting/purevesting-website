/* ==========================================================================
   PUREVESTING — THE DEBT PLANNER'S SCREEN CODE
   Save at:  /assets/tools/debt-page.js
   Shows on: /debt-planner/ only.

   It reads the rows and the extra box, hands them to the maths in
   /assets/calc/debt.js, and shows the answer: the month of being
   debt-free, the interest saved, the order to close the loans in, a row
   of squares, and the lines under each row. It works nothing out
   itself. The page loads debt.js, then my-store.js, then this file.

   It uses the shared tool blocks (site.css, section 34): the step
   fields, "Add another loan", the answer card, and Save · Share · What
   next, always in that order. Section 38 adds what the planner needs.

   Nothing typed leaves the phone. "Save" keeps the rows with
   /assets/tools/my-store.js, and /me/ shows the debt-free month and how
   much is paid; "Clear my numbers" deletes them. The share picture has no amount in it, ever. The page works
   without internet once visited (see /sw.js).

   THE PARTS, TOP TO BOTTOM
     1. Finding things on the page
     2. The rows: reading them, adding one
     3. The line under each row
     4. The answer: date, interest saved, order, squares
     5. Save, Clear, Share, What next
     6. Print my plan
     7. Start: saved rows, then the first answer
   ========================================================================== */

(function () {

  var Debt = window.Debt;
  var form = document.getElementById('debt-form');
  var list = document.getElementById('debt-rows');
  if (!Debt || !form || !list) return;


  /* 1. FINDING THINGS ON THE PAGE ======================================== */

  var PAGE_ADDRESS = 'https://purevesting.com/debt-planner/';
  var SHARE_WORDS = 'I made my plan to be debt-free.';
  var MOST_ROWS = 20;                                // loans and cards on one page
  var NOTE_TIME = 3000;                              // "Saved on this phone", 3 seconds
  var PRINT_MOST_MONTHS = 360;                       // 30 years of tick boxes, then "and so on"

  function byId(id) {
    return document.getElementById(id);
  }

  function show(id, yes) {
    var element = byId(id);
    if (element) element.hidden = !yes;
  }

  function setText(id, words) {
    byId(id).textContent = words;
  }

  // Fills an element with words and red amounts, such as
  // ['Interest still to pay: ', { red: '₹55,857' }, '.']. Red is only for
  // what interest costs (site.css, section 45).
  function setParts(id, parts) {
    var element = byId(id);
    element.textContent = '';
    parts.forEach(function (part) {
      if (typeof part === 'string') {
        element.appendChild(document.createTextNode(part));
      } else {
        var amount = document.createElement('span');
        amount.className = 'debt-red';
        amount.textContent = part.red;
        element.appendChild(amount);
      }
    });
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

  // "1 month", "15 months".
  function monthsWords(count) {
    return count + (count === 1 ? ' month' : ' months');
  }


  /* 2. THE ROWS ==========================================================
     One row per loan or card. "Add another loan" copies the first row,
     empties it and numbers it (Loan 2, Loan 3…). */

  function rows() {
    return Array.prototype.slice.call(list.querySelectorAll('[data-row="debt"]'));
  }

  function box(row, name) {
    return row.querySelector('[data-field="' + name + '"]');
  }

  // What is typed now, one object per row, for Debt.readRows().
  function typedRows() {
    return rows().map(function (row) {
      return {
        kind: box(row, 'kind').value,
        owed: box(row, 'owed').value,
        rate: box(row, 'rate').value,
        pay: box(row, 'pay').value
      };
    });
  }

  // Gives a row its number: its label ("Loan 2") and the id of each box,
  // so every label points at its own box.
  function numberRow(row, number) {
    row.querySelector('.loan-name').textContent = 'Loan ' + number;
    ['kind', 'owed', 'rate', 'pay'].forEach(function (name) {
      var field = box(row, name);
      field.id = 'debt-' + number + '-' + name;
      var label = row.querySelector('label[for$="-' + name + '"]');
      if (label) label.setAttribute('for', field.id);
    });
  }

  function emptyRow(row) {
    box(row, 'kind').selectedIndex = 0;
    ['owed', 'rate', 'pay'].forEach(function (name) { box(row, name).value = ''; });
    var hint = row.querySelector('[data-hint]');
    hint.textContent = '';
    hint.classList.remove('is-never');
  }

  function addRow(focus) {
    var all = rows();
    if (all.length >= MOST_ROWS) return null;
    var row = all[0].cloneNode(true);
    emptyRow(row);
    numberRow(row, all.length + 1);
    list.appendChild(row);
    if (focus) box(row, 'owed').focus();
    return row;
  }


  /* 3. THE LINE UNDER EACH ROW ===========================================
     A row with something typed but not all three boxes says what to type
     next, in grey. A loan whose own payment never closes it says so, in
     red. */

  var MISSING_WORDS = {
    owed: 'Type what is still owed.',
    rate: 'Type the yearly rate, like 18.',
    pay: 'Type what you pay each month.'
  };

  // A loan is paid when its "still owed" box says 0.
  function isPaid(row) {
    return /^\s*₹?\s*0+(\.0*)?\s*$/.test(box(row, 'owed').value);
  }

  function drawRowHints(read) {
    var notes = {};
    read.unfinished.forEach(function (item) {
      notes[item.index] = { words: MISSING_WORDS[item.missing], never: false };
    });
    read.loans.forEach(function (loan) {
      if (Debt.neverEndsAlone(loan)) {
        var interest = Debt.formatRupees(Debt.monthlyInterest(loan.owed, loan.rate));
        notes[loan.index] = {
          words: 'At this payment this loan never ends. The interest alone is ' + interest + ' a month.',
          never: true
        };
      }
    });
    rows().forEach(function (row, index) {
      var hint = row.querySelector('[data-hint]');
      var item = notes[index];
      hint.textContent = isPaid(row) ? 'Paid.' : item ? item.words : '';
      hint.classList.toggle('is-never', !!(item && item.never));
    });
  }


  /* 4. THE ANSWER ========================================================= */

  var latest = null;     // the last plan drawn, kept for the printed page

  function drawAnswer(loans, plan, today) {
    var any = loans.length > 0;
    // Every loan now says 0, after a saved plan: nothing left to work out,
    // but it can be saved, so /me/ can show it.
    var allPaid = !any && !!MyStore.read('debt') && rows().every(function (row) {
      return isPaid(row) || box(row, 'owed').value.trim() === '';
    }) && rows().some(isPaid);
    show('debt-paid', allPaid);
    show('debt-empty', !any && !allPaid);
    show('debt-result', any);
    show('debt-actions', any || allPaid);
    show('print-line', any);
    show('debt-label', true);
    if (!any) {
      latest = null;
      return;
    }
    latest = { plan: plan, today: today };

    var ends = !plan.never;
    var bigWords = byId('debt-headline-big');
    show('debt-label', !ends);               // "Your plan": only before a date, or when there is none
    show('debt-headline-words', ends);
    bigWords.textContent = ends ? Debt.monthName(today, plan.months).text : 'This does not end';
    bigWords.classList.toggle('is-never', !ends);

    drawComparison(plan);
    drawOrder(plan, today);
    drawSquares(plan, today);
  }

  // The "less interest" figure, the line under the date, and the line with
  // the two interest totals at the foot of the answer.
  function drawComparison(plan) {
    var saved = !plan.never && !plan.rescued && plan.interestSaved !== null && Math.round(plan.interestSaved) >= 1;
    show('debt-saved', saved);
    if (saved) setText('debt-saved-amount', Debt.formatRupees(plan.interestSaved));
    show('debt-warning', plan.never);
    show('debt-instead', plan.never);
    show('debt-interest-line', !plan.never);

    if (plan.never) {
      setParts('debt-compare', []);
      setText('debt-warning', 'At these payments, money is still owed after 50 years.');
      // The loan to name: the one with the highest rate that cannot end alone.
      var stuck = plan.order.filter(function (loan) { return loan.neverEndsAlone; })[0] || plan.order[0];
      setParts('debt-instead', [
        'Do this instead: pay more than the interest on your ' + stuck.kind + ', which is ',
        { red: Debt.formatRupees(stuck.firstInterest) },
        ' a month. The extra box can do it.'
      ]);
      return;
    }

    // The line under the date.
    if (plan.rescued) {
      setText('debt-compare', 'Paying only each loan\'s own payment, this does not end. This plan ends it by moving money between the loans.');
    } else if (plan.monthsSooner > 0) {
      setText('debt-compare', monthsWords(plan.monthsSooner) + ' sooner than paying only each loan\'s own payment.');
    } else {
      setText('debt-compare', 'The same month as paying only each loan\'s own payment.');
    }

    // The two interest totals, in red, at the foot of the answer.
    var stillToPay = { red: Debt.formatRupees(plan.interestTotal) };
    if (plan.ownOnly.never) {
      setParts('debt-interest-line', ['Interest still to pay: ', stillToPay, '. With own payments only, this does not end.']);
    } else {
      setParts('debt-interest-line', [
        'Interest still to pay: ', stillToPay,
        '. With own payments only: ', { red: Debt.formatRupees(plan.ownOnly.interestTotal) }, '.'
      ]);
    }
  }

  // "Close them in this order": one numbered card per loan, highest rate
  // first, with the month it closes and its interest this month.
  function drawOrder(plan, today) {
    var orderList = byId('debt-order');
    orderList.textContent = '';
    plan.order.forEach(function (loan) {
      var item = document.createElement('li');
      item.className = 'debt-step';

      var number = document.createElement('span');
      number.className = 'debt-step-number';
      number.textContent = loan.position;

      var body = document.createElement('div');
      var name = document.createElement('p');
      name.className = 'debt-step-name';
      name.appendChild(document.createTextNode(loan.kind + ' '));
      var rate = document.createElement('span');
      rate.className = 'debt-step-rate';
      rate.textContent = '· ' + Debt.formatRate(loan.rate) + ' a year';
      name.appendChild(rate);

      var closes = document.createElement('p');
      closes.className = 'debt-step-line';
      if (loan.closesIn === null) {
        closes.textContent = 'Does not close at these payments.';
      } else {
        var when = document.createElement('strong');
        when.textContent = Debt.monthName(today, loan.closesIn).text;
        closes.appendChild(document.createTextNode('Closes in '));
        closes.appendChild(when);
        closes.appendChild(document.createTextNode(' (month\u00a0' + loan.closesIn + ')'));   // a non-breaking space keeps "month 9" together
      }

      var interest = document.createElement('p');
      interest.className = 'debt-step-line';
      var cost = document.createElement('span');
      cost.className = 'debt-red';
      cost.textContent = Debt.formatRupees(loan.firstInterest);
      interest.appendChild(document.createTextNode('Interest this month: '));
      interest.appendChild(cost);

      body.appendChild(name);
      body.appendChild(closes);
      body.appendChild(interest);
      item.appendChild(number);
      item.appendChild(body);
      orderList.appendChild(item);
    });
  }

  // The row of squares: one per month (or per year, past 10 years). A
  // square where a loan closes carries its number; the ones after the
  // first closing are tinted. Squares already on the page are changed in
  // place and only new ones pop in, so typing never replays the movement.
  function drawSquares(plan, today) {
    var row = byId('debt-squares');
    var squares = Debt.monthSquares(plan);
    var made = row.children;
    var byMonth = squares.unit === 'month';

    while (made.length > squares.squares.length) row.removeChild(row.lastChild);
    while (made.length < squares.squares.length) {
      var fresh = document.createElement('i');
      fresh.className = 'is-new';
      fresh.style.setProperty('--d', Math.min(made.length, 40) * 18 + 'ms');
      row.appendChild(fresh);
    }

    squares.squares.forEach(function (square, index) {
      var element = made[index];
      var closing = square.closes.length > 0;
      element.classList.toggle('is-closing', closing);
      element.classList.toggle('is-after', !closing && square.closedBefore > 0);
      var label = '';
      if (closing && byMonth) label = String(square.closes[0]) + (square.closes.length > 1 ? '+' : '');
      element.textContent = label;
    });

    if (plan.never) {
      row.setAttribute('aria-label', '');
      setText('debt-squares-note', '');
      return;
    }
    var closingMonths = plan.order.map(function (loan) { return loan.closesIn; });
    row.setAttribute('aria-label',
      squares.squares.length + ' squares, one for each ' + squares.unit + '. ' +
      (byMonth ? 'Loans close in months ' + closingMonths.join(', ') + '.' : 'Loans close in the darker squares.'));
    setText('debt-squares-note',
      'One square for each ' + squares.unit + ', from ' + Debt.monthName(today, 1).text + '. ' +
      (byMonth ? 'The numbers are the loans, in the order above, in the month each one closes.'
               : 'The darker squares are the years a loan closes in.'));
  }

  // Indian commas when a money box loses focus (60000 → 60,000).
  function tidy(input) {
    var amount = Debt.amountIn(input.value);
    if (amount <= 0) return;
    var whole = Math.floor(amount);
    var paise = input.value.replace(/[^0-9.]/g, '').split('.')[1];
    input.value = Debt.withIndianCommas(whole) + (paise ? '.' + paise.slice(0, 2) : '');
  }

  function draw() {
    var read = Debt.readRows(typedRows());
    var extra = Debt.amountIn(byId('debt-extra').value);
    var plan = Debt.plan(read.loans, extra);
    drawRowHints(read);
    drawAnswer(read.loans, plan, new Date());
  }

  form.addEventListener('input', draw);
  form.addEventListener('change', draw);
  form.addEventListener('focusout', function (event) {
    if (event.target.matches('input[data-money]')) tidy(event.target);
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  byId('add-debt').addEventListener('click', function () { addRow(true); });


  /* 5. SAVE, CLEAR, SHARE, WHAT NEXT ===================================== */

  function save() {
    var rowsNow = typedRows();
    var state = {
      rows: rowsNow,
      extra: byId('debt-extra').value,
      start: Debt.startOwed(MyStore.read('debt'), rowsNow)      // what the ring on /me/ measures from
    };
    if (!MyStore.save('debt', state)) {
      MyStore.turnOff(byId('save-button'));
      return;
    }
    showNote('Saved on this phone', NOTE_TIME);
    show('clear-line', true);
  }

  // Puts saved rows back. Gives back true if there were any.
  function restore() {
    var state = MyStore.read('debt');
    if (!state || !Array.isArray(state.rows) || state.rows.length === 0) return false;
    var saved = state.rows.slice(0, MOST_ROWS);
    while (rows().length < saved.length) addRow(false);
    rows().forEach(function (row, index) {
      var values = saved[index] || {};
      ['owed', 'rate', 'pay'].forEach(function (name) {
        box(row, name).value = String(values[name] || '').slice(0, 20);
      });
      // Only a name on the list can be picked again.
      var kind = box(row, 'kind');
      kind.value = String(values.kind || '');
      if (kind.value !== String(values.kind || '')) kind.selectedIndex = 0;
    });
    byId('debt-extra').value = String(state.extra || '').slice(0, 20);
    show('clear-line', true);
    return true;
  }

  // Deletes the saved rows, and goes back to one empty row.
  function clearNumbers() {
    MyStore.remove('debt');
    rows().slice(1).forEach(function (row) { row.remove(); });
    form.reset();
    show('clear-line', false);
    showNote('Your numbers are cleared from this phone.', NOTE_TIME);
    draw();
  }

  // THE SHARE PICTURE. Share opens the panel: the picture's preview, its
  // three sizes and the Share button. assets/share-card.js draws it. The
  // picture never has an amount. Without it (an old browser), Share sends
  // the link and one line.
  var sharer = window.PurevestingShare;
  var sharePanel = byId('share-panel');

  function shareSize() {
    var picked = document.querySelector('input[name="share-size"]:checked');
    return picked ? picked.value : 'wide';
  }

  function drawPreview() {
    if (!sharer || !sharePanel || sharePanel.hidden) return;
    var picture = sharer.drawDebtPicture(shareSize());
    var preview = byId('share-preview');
    preview.width = picture.width;
    preview.height = picture.height;
    preview.src = picture.toDataURL('image/png');
  }

  // The link and one line, never an amount: the phone's share sheet, or,
  // on a computer with no share sheet, copied instead.
  function shareLink() {
    var words = SHARE_WORDS + ' ' + PAGE_ADDRESS;
    if (navigator.share) {
      navigator.share({ title: 'Debt planner', text: SHARE_WORDS, url: PAGE_ADDRESS })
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

  function toggleSharePanel() {
    if (!sharer) {
      shareLink();
      return;
    }
    var button = byId('share-button');
    var open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    show('share-panel', open);
    if (open) sharer.whenReady(drawPreview);
  }

  function sharePicture() {
    sharer.shareDebtPicture(shareSize());
  }

  if (sharer) {
    byId('share-picture').textContent = sharer.canShareFiles ? 'Share the picture' : 'Download the picture';
  }

  function toggleWhatNext() {
    var button = byId('next-button');
    var open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    show('what-next', open);
  }

  byId('save-button').addEventListener('click', save);
  byId('share-button').addEventListener('click', toggleSharePanel);
  byId('share-picture').addEventListener('click', sharePicture);
  byId('share-link').addEventListener('click', shareLink);
  document.querySelectorAll('input[name="share-size"]').forEach(function (input) {
    input.addEventListener('change', drawPreview);
  });
  byId('next-button').addEventListener('click', toggleWhatNext);
  byId('clear-button').addEventListener('click', clearNumbers);


  /* 6. PRINT MY PLAN =====================================================
     One clean page: the date, the order (the cards above), the squares,
     and a tick box for every month, with the loans that close in it. It
     is filled in just before printing; on screen it stays hidden. */

  function buildPrintedPlan() {
    var today = latest ? latest.today : new Date();
    // "6 December 2026"
    setText('printed-date', today.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }));

    var ticks = byId('debt-ticks');
    ticks.textContent = '';
    if (!latest || latest.plan.never) return;

    var plan = latest.plan;
    var shown = Math.min(plan.months, PRINT_MOST_MONTHS);
    for (var month = 1; month <= shown; month++) {
      var item = document.createElement('li');
      var tick = document.createElement('span');
      tick.className = 'debt-tick-box';
      var words = document.createElement('span');
      var text = 'Month ' + month + ' · ' + Debt.monthName(today, month).short;
      var closing = plan.order.filter(function (loan) { return loan.closesIn === month; });
      if (closing.length) {
        text += ' · ' + closing.map(function (loan) { return loan.kind + ' closes'; }).join(', ');
      }
      words.textContent = text;
      item.appendChild(tick);
      item.appendChild(words);
      ticks.appendChild(item);
    }
    if (plan.months > shown) {
      var more = document.createElement('li');
      more.className = 'debt-tick-more';
      more.textContent = '…and so on, month by month, until ' + Debt.monthName(today, plan.months).text + '.';
      ticks.appendChild(more);
    }
  }

  byId('print-button').addEventListener('click', function () {
    buildPrintedPlan();
    window.print();
  });
  window.addEventListener('beforeprint', buildPrintedPlan);


  /* 7. START ============================================================= */

  MyStore.checkButton(byId('save-button'));
  restore();
  draw();

})();
