/* ==========================================================================
   PUREVESTING — THE MEMBERS' PART OF "MY PUREVESTING"
   Save at:  /assets/tools/members-me.js
   Shows on: /me/, only while the membership is open (step 5.4). The words and
             the boxes are in partials/members.html.

   WHO SEES WHAT
     Not a member, or not signed in   one tile that goes to /members/
     A member                         the switch for the emails, "What I gave"
                                      and "My Riba Check"
     A membership that ended          the same, to read, print and delete.
                                      Nothing new can be added.

   Everything is saved through my-store.js, so it works without internet, is in
   "Download my data", and account.js brings it to every phone. The sums of the
   year are in assets/calc/giving.js, the Riba Check's in riba-check.js.

   THE PARTS, TOP TO BOTTOM
     1. Finding and making things on the page
     2. Who is it? The first line and the switch
     3. What I gave: the year, the lines, adding, taking off
     4. The sheet to print
     5. My Riba Check
     6. Start
   ========================================================================== */

(function () {

  /* 1. FINDING AND MAKING THINGS ON THE PAGE ============================= */

  function byId(id) { return document.getElementById(id); }
  function show(id, yes) { byId(id).hidden = !yes; }
  function setText(id, words) { byId(id).textContent = words; }

  // Words always go in as text, never as HTML.
  function make(tag, className, words) {
    var made = document.createElement(tag);
    if (className) made.className = className;
    if (words !== undefined) made.textContent = words;
    return made;
  }

  var KIND_WORDS = { zakat: 'Zakat', purification: 'Purification', interest: 'Interest given away' };
  var FIRST_LINES = 5;                       // the rest open with "Show all"

  function rupees(amount) { return Interest.formatRupees(amount); }


  /* 2. WHO IS IT? ======================================================== */

  function drawWho() {
    var until = Account.memberUntil(), member = Account.isMember();
    var kept = MyStore.gifts().length > 0 || !!MyStore.read('ribaCheck');
    show('me-join', !member && !until && !kept);
    show('me-members', member || !!until || kept);
    show('me-member-head', !!until);
    setText('me-member-line', !until ? '' : member ? 'You are a member until ' + MePage.longDate(until) + '.' :
      'Your membership ended on ' + MePage.longDate(until) + '. What you kept is still here.');
    show('me-renew', !!until && !member);
    show('me-news-row', member);
    byId('me-news-switch').checked = Account.wantsNews();
  }

  byId('me-news-switch').addEventListener('change', function () {
    var box = this, wanted = box.checked;
    box.disabled = true;
    Account.setNews(wanted).catch(function () {
      box.checked = !wanted;
      setText('me-member-line', 'That did not work. Check your internet and try again.');
    }).then(function () { box.disabled = false; });
  });


  /* 3. WHAT I GAVE ======================================================= */

  var year = Number(MyStore.today().slice(0, 4));
  var allLines = false;                      // "Show all" was tapped
  var takenOff = null;                       // the last gift taken off, for "Put it back"

  function drawGiving() {
    var gifts = MyStore.gifts(), member = Account.isMember();
    show('me-giving', member || gifts.length > 0);
    show('me-give-form', member);

    // The years to choose from. The one that is open stays open.
    var picker = byId('me-give-year'), years = Giving.years(gifts, MyStore.today());
    if (years.indexOf(year) === -1) year = years[0];
    picker.textContent = '';
    years.forEach(function (one) {
      var option = make('option', '', String(one));
      option.value = String(one);
      picker.appendChild(option);
    });
    picker.value = String(year);

    var found = Giving.yearOf(gifts, year);
    setText('me-give-all', rupees(found.all));
    Giving.KINDS.forEach(function (kind) { setText('me-give-' + kind, rupees(found[kind])); });

    var holder = byId('me-give-lines');
    holder.textContent = '';
    found.gifts.forEach(function (gift, place) {
      var line = giftLine(gift);
      line.hidden = !allLines && place >= FIRST_LINES;
      holder.appendChild(line);
    });
    show('me-give-more', !allLines && found.gifts.length > FIRST_LINES);
    setText('me-give-more', 'Show all ' + found.gifts.length);
    show('me-give-print', found.gifts.length > 0);
    byId('me-give-day').max = MyStore.today();
  }

  // One line of the khata: the day, what it was, the rupees, and a cross.
  function giftLine(gift) {
    var item = make('li'), words = make('span', 'khata-what', KIND_WORDS[gift.what]);
    words.appendChild(make('small', '', MePage.longDate(gift.day)));
    item.appendChild(words);
    item.appendChild(make('b', '', rupees(gift.amount)));
    var cross = make('button', 'khata-cross');
    cross.type = 'button';
    cross.setAttribute('aria-label', 'Take off ' + KIND_WORDS[gift.what] + ', ' + rupees(gift.amount) + ', ' + MePage.longDate(gift.day));
    cross.addEventListener('click', function () {
      if (!MyStore.removeGift(gift.id)) return;
      takenOff = gift;
      drawGiving();
      sayGift('Taken off.', Account.isMember());
      byId('me-give-year').focus({ preventScroll: true });
    });
    item.appendChild(cross);
    return item;
  }

  // The line under the form. "back": also show "Put it back".
  function sayGift(words, back) {
    setText('me-give-status', words);
    show('me-give-undo', !!back);
  }

  byId('me-give-undo').addEventListener('click', function () {
    if (!takenOff || !MyStore.addGift(takenOff)) return;
    takenOff = null;
    drawGiving();
    sayGift('It is back.');
  });

  byId('me-give-year').addEventListener('change', function () {
    year = Number(this.value);
    allLines = false;
    drawGiving();
    sayGift('');
  });

  byId('me-give-more').addEventListener('click', function () {
    allLines = true;
    drawGiving();
  });

  byId('me-give-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var gift = {
      what: document.querySelector('input[name="give-what"]:checked').value,
      amount: Giving.amountIn(byId('me-give-amount').value),
      day: byId('me-give-day').value
    };
    var problem = Giving.problemWith(gift, MyStore.today());
    if (problem) {
      sayGift(problem === 'amount' ? 'Type how much, like 2,500.' : 'Pick the day you gave it. It can be today or earlier.');
      byId(problem === 'amount' ? 'me-give-amount' : 'me-give-day').focus();
      return;
    }
    if (!MyStore.addGift(gift)) { sayGift('It could not be saved. The record holds 500 lines.'); return; }
    byId('me-give-amount').value = '';
    year = Number(gift.day.slice(0, 4));
    drawGiving();
    sayGift(rupees(gift.amount) + ' is written down.');
  });


  /* 4. THE SHEET TO PRINT ================================================
     A plain page, made when the button is tapped: the title, the three
     totals, every line of the year. site.css hides the rest on paper. */

  byId('me-give-print').addEventListener('click', function () {
    var found = Giving.yearOf(MyStore.gifts(), year), sheet = make('section', 'give-sheet');
    sheet.appendChild(make('h1', '', 'What I gave in ' + year));

    var totals = make('dl', 'give-sheet-totals');
    Giving.KINDS.forEach(function (kind) {
      var pair = make('div');
      pair.appendChild(make('dt', '', KIND_WORDS[kind]));
      pair.appendChild(make('dd', '', rupees(found[kind])));
      totals.appendChild(pair);
    });
    sheet.appendChild(totals);

    var table = make('table'), head = make('thead'), body = make('tbody'), foot = make('tfoot');
    table.appendChild(head); table.appendChild(body); table.appendChild(foot);
    function row(holder, tag, cells) {
      var line = make('tr');
      cells.forEach(function (words) { line.appendChild(make(tag, '', words)); });
      holder.appendChild(line);
    }
    row(head, 'th', ['Day', 'What', 'Rupees']);
    // On paper the year reads from January on.
    found.gifts.slice().reverse().forEach(function (gift) { row(body, 'td', [MePage.longDate(gift.day), KIND_WORDS[gift.what], rupees(gift.amount)]); });
    row(foot, 'td', ['All of ' + year, '', rupees(found.all)]);
    sheet.appendChild(table);
    sheet.appendChild(make('p', '', 'My own record, printed on ' + MePage.longDate(MyStore.today()) + ' from purevesting.com'));

    removeSheet();
    document.body.appendChild(sheet);
    document.body.classList.add('prints-giving');
    window.print();
  });

  function removeSheet() {
    document.body.classList.remove('prints-giving');
    var old = document.querySelector('.give-sheet');
    if (old) old.remove();
  }
  window.addEventListener('afterprint', removeSheet);


  /* 5. MY RIBA CHECK =====================================================
     riba-memory.js keeps the answers on the phone they were opened on. "Keep"
     puts a copy in the account, without the person's name. */

  function withoutName(answers) {
    return String(answers || '').split('&').filter(function (part) {
      return part !== '' && !/^(name|code)=/i.test(part);
    }).join('&');
  }

  function drawRiba() {
    var kept = MyStore.read('ribaCheck'), member = Account.isMember();
    var here = withoutName(RibaMemory.load());
    var report = kept ? RibaCheck.readAnswers('#' + kept.answers) : null;
    var isNew = here !== '' && (!kept || here !== withoutName(kept.answers));
    var planIsNew = !!kept && !kept.plan && RibaMemory.hadPlan();

    show('me-riba', member || !!kept);
    show('me-riba-kept', !!kept);
    if (kept) {
      setText('me-riba-total', rupees(RibaCheck.analyse(report, RibaSettings).total));
      setText('me-riba-when', /^\d{4}-\d{2}-\d{2}$/.test(kept.savedOn) ? 'Kept on ' + MePage.longDate(kept.savedOn) + '.' : '');
      byId('me-riba-result').href = '/result/#' + kept.answers;
      // The code opens the plan only for somebody who opened it before.
      byId('me-riba-plan').href = '/plan/#' + kept.answers + (kept.plan ? '&code=' + encodeURIComponent(RibaSettings.planCodes[0]) : '');
      byId('me-riba-plan').textContent = kept.plan ? 'Open my full plan \u2192' : 'I have a plan code \u2192';
    }

    show('me-riba-keep', member && (isNew || planIsNew));
    setText('me-riba-keep', !kept ? 'Keep it in my account' : isNew ? 'Keep the newer one instead' : 'Keep my full plan too');
    setText('me-riba-words', kept ? '' : here ? 'You opened it on this phone. Keep it, and it opens wherever you sign in.' :
      'Open your result link on this phone once. Then you can keep it here.');
    show('me-riba-words', !kept);
    show('me-riba-none', !kept && !here);
    show('me-riba-remove', !!kept);
  }

  byId('me-riba-keep').addEventListener('click', function () {
    var kept = MyStore.read('ribaCheck');
    var saved = MyStore.save('ribaCheck', { answers: withoutName(RibaMemory.load()) || kept.answers, plan: RibaMemory.hadPlan() || !!(kept && kept.plan) });
    drawRiba();
    setText('me-riba-status', saved ? 'Kept.' : MyStore.OFF_WORDS + '.');
  });

  byId('me-riba-remove').addEventListener('click', function () {
    MyStore.remove('ribaCheck');
    drawRiba();
    setText('me-riba-status', 'Taken off your account.');
  });


  /* 6. START ============================================================= */

  function drawAll() {
    drawWho();
    drawGiving();
    drawRiba();
  }

  if (!MyStore.isOn()) return;               // a private window: nothing can be kept
  byId('me-give-day').value = MyStore.today();
  MePage.afterDraw = drawAll;
  drawAll();

})();
