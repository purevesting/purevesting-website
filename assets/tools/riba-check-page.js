/* ==========================================================================
   PUREVESTING — THE RIBA CHECK RESULT PAGE (what happens on screen)
   Save at:  /assets/tools/riba-check-page.js
   Shows on: /result/ — the page people reach after they pay ₹49 and fill in
   the Riba Check form.

   WHAT IT DOES, IN ORDER
     1. Looks for the visitor's answers at the end of the page's address
        (first after the #, then after the ?).
     2. No answers: shows the friendly "we could not find your answers"
        message and stops.
     3. Answers: works the numbers out (riba-check.js), turns them into
        words (riba-words.js), puts the words into the page, shows the
        "analysing" screen for about 7 seconds, then the result. A phone
        that asks for less motion gets the result at once.
     4. Draws the PDF when the visitor taps "Download my report"
        (riba-check-pdf.js).

   PRIVACY (README.md, "How the Riba Check result page works"): the answers
   are read, used and forgotten. This file never sends anything, never
   writes to the phone's storage or cookies, and puts every word into the
   page as plain text (never as HTML), so a name like <b>x</b> shows as
   typed and does nothing.

   5. "Copy my result link" (so the visitor can come back after paying), and
      the plan code box: the right code opens the full plan at /plan/.

   Needs, before it, in this order: riba-settings.js, riba-check.js,
   riba-plan.js, riba-words.js and riba-check-pdf.js (the page loads them so).
   ========================================================================== */

(function () {

  var lessMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var analysingScreen = document.getElementById('rc-analysing');
  var resultScreen = document.getElementById('rc-result');
  var emptyScreen = document.getElementById('rc-empty');


  /* 1. FINDING THE ANSWERS ================================================= */

  // The answers come after the # (the form's link is best made that way:
  // the part after # is never sent to any server) or after the ?. Gives
  // back the answers, or null when the link has none.
  function findAnswers() {
    var fromHash = RibaCheck.readAnswers(window.location.hash);
    if (fromHash.found) return fromHash;
    var fromSearch = RibaCheck.readAnswers(window.location.search);
    return fromSearch.found ? fromSearch : null;
  }


  /* 2. SHOWING ONE OF THE THREE STATES ===================================== */

  // Shows 'analysing', 'result' or 'empty', and hides the other two.
  function show(which) {
    analysingScreen.hidden = which !== 'analysing';
    resultScreen.hidden = which !== 'result';
    emptyScreen.hidden = which !== 'empty';
  }


  /* 3. PUTTING THE WORDS INTO THE PAGE ===================================== */

  // A small helper: makes <tag class="…">text</tag>. The text goes in as
  // plain text, never as HTML.
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // "pay.amount" → view.pay.amount
  function valueAt(view, path) {
    var value = view;
    path.split('.').forEach(function (key) {
      value = value === undefined || value === null ? undefined : value[key];
    });
    return value;
  }

  // Empties a list and fills it with one <li> per piece of text.
  function fillList(id, texts) {
    var list = document.getElementById(id);
    list.textContent = '';
    texts.forEach(function (text) { list.appendChild(make('li', '', text)); });
    return list;
  }

  // Every place marked data-text="some.path" gets that text. A place whose
  // text is empty is hidden, so an empty line leaves no gap.
  function fillMarkedPlaces(view) {
    var places = document.querySelectorAll('[data-text]');
    for (var i = 0; i < places.length; i++) {
      var text = valueAt(view, places[i].getAttribute('data-text'));
      text = text === undefined || text === null ? '' : String(text);
      places[i].textContent = text;
      places[i].hidden = text === '';
    }
  }

  // The five areas: each has a coloured pill and a line.
  function fillAreas(view) {
    view.areas.rows.forEach(function (row) {
      var item = document.querySelector('[data-area="' + row.id + '"]');
      if (!item) return;
      item.querySelector('[data-area-text="name"]').textContent = row.name;
      item.querySelector('[data-area-text="word"]').textContent = row.word;
      item.querySelector('[data-area-text="line"]').textContent = row.line;
      item.querySelector('.rc-pill').setAttribute('data-light', row.light);
    });
    var sub = document.getElementById('rc-areas-sub');
    sub.textContent = view.areas.sub;
    sub.hidden = view.areas.sub === '';
  }

  function fillTotal(view) {
    var block = document.getElementById('rc-split-block');
    block.hidden = !view.total.hasBar;
    document.getElementById('rc-split-pay').style.width = view.total.payPercent + '%';
    document.getElementById('rc-split-get').style.width = view.total.getPercent + '%';
    // Each part's share, beside its amount (only when there is a bar).
    document.getElementById('rc-split-pay-text').textContent = view.total.hasBar ? view.total.payPercent + '%' : '';
    document.getElementById('rc-split-get-text').textContent = view.total.hasBar ? view.total.getPercent + '%' : '';
  }

  // EMI pressure: the pill, the coloured bar and where the marker goes.
  // The marker is moved into place by showResult(), after the result shows.
  function fillPressure(view) {
    var pressure = view.pressure;
    var pill = document.getElementById('rc-pressure-pill');
    pill.setAttribute('data-light', pressure.light || '');
    pill.hidden = !pressure.light;
    // The man with the sack: small, medium or big, like the light. No EMIs:
    // no sack, so no drawing.
    document.getElementById('rc-load').setAttribute('data-light', pressure.percent === '0%' ? '' : pressure.light || '');

    var meterBlock = document.getElementById('rc-meter-block');
    meterBlock.hidden = !pressure.meter;
    if (pressure.meter) {
      document.getElementById('rc-meter-green').style.flexBasis = pressure.meter.greenPercent + '%';
      document.getElementById('rc-meter-amber').style.flexBasis = pressure.meter.amberPercent + '%';
      fillList('rc-scale', pressure.scale);
    }
  }

  function fillNotes(view) {
    var list = fillList('rc-notes', view.notes);
    list.hidden = view.notes.length === 0;
  }

  // "Where scholars differ": hidden when none of its items is in the answers.
  function fillDiffer(view) {
    var box = document.getElementById('rc-differ');
    box.hidden = view.differ === null;
    if (view.differ === null) return;
    var list = document.getElementById('rc-differ-list');
    list.textContent = '';
    view.differ.items.forEach(function (item) {
      var row = make('li');
      row.appendChild(make('strong', '', item.name));
      row.appendChild(make('span', '', item.text));
      list.appendChild(row);
    });
  }

  // The big number: green when it is a saving, gold when it is interest to
  // give away, plain when there is nothing to show.
  function fillSave(view) {
    document.getElementById('rc-save').setAttribute('data-state', view.save.state);
    // A saving folds its explanation. Without one, the words are the answer:
    // they stay open.
    document.getElementById('rc-save-more').open = view.save.state !== 'saving';
    var link = document.getElementById('rc-save-link');
    link.hidden = !view.save.link;
    if (view.save.link) {
      link.setAttribute('href', view.save.link.href);
      link.textContent = view.save.link.text;
    }
  }

  // One numbered line per step, each with its own link if it has one.
  function fillSteps(view) {
    var list = document.getElementById('rc-steps');
    list.textContent = '';
    view.steps.items.forEach(function (step) {
      var card = make('li', 'rc-step');
      var body = make('div');
      body.appendChild(make('h3', '', step.title));
      body.appendChild(make('p', '', step.text));
      if (step.href) {
        var link = make('a', '', step.linkText);
        link.setAttribute('href', step.href);
        body.appendChild(link);
      }
      card.appendChild(body);
      list.appendChild(card);
    });
  }

  // The full plan: the list of what is inside (each line with a small
  // lock), the blurred peek, and the links of the buttons.
  function fillPitch(view) {
    var pitch = view.pitch;

    var list = document.getElementById('rc-plan-items');
    list.textContent = '';
    pitch.items.forEach(function (text) {
      var row = make('li');
      var svgNamespace = 'http://www.w3.org/2000/svg';
      var lock = document.createElementNS(svgNamespace, 'svg');
      lock.setAttribute('class', 'rc-lock-small');
      lock.setAttribute('viewBox', '0 0 24 24');
      lock.setAttribute('aria-hidden', 'true');
      var use = document.createElementNS(svgNamespace, 'use');
      use.setAttribute('href', '#rc-lock');
      use.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#rc-lock');
      lock.appendChild(use);
      row.appendChild(lock);
      row.appendChild(make('span', '', text));
      list.appendChild(row);
    });

    var peek = document.getElementById('rc-peek-rows');
    peek.textContent = '';
    pitch.peek.rows.forEach(function (item) {
      var row = make('li');
      row.appendChild(make('span', '', item.label));
      row.appendChild(make('span', 'rc-peek-value', item.value));
      peek.appendChild(row);
    });

    document.getElementById('rc-cta').setAttribute('href', pitch.plan.href);
    document.getElementById('rc-cta-call').setAttribute('href', pitch.call.href);
    document.getElementById('rc-bar-link').setAttribute('href', pitch.plan.href);

    // The "Plan + Call" box shows only when the settings file says so. With
    // one box, it sits alone in the middle.
    document.getElementById('rc-call-offer').hidden = !pitch.call.show;
    document.getElementById('rc-offers').classList.toggle('rc-offers-one', !pitch.call.show);
  }

  // The closed Sources part at the bottom.
  function fillSources(view) {
    document.getElementById('rc-asof-time').setAttribute('datetime', view.sources.asOfIso);
    fillList('rc-source-rates', view.sources.rates);
    fillList('rc-source-yours', view.sources.yourLoans.concat(view.sources.yourSavings));
    fillList('rc-source-method', view.sources.method);
  }

  function fillPage(view) {
    fillMarkedPlaces(view);
    fillAreas(view);
    fillTotal(view);
    fillPressure(view);
    fillNotes(view);
    fillDiffer(view);
    fillSave(view);
    fillSteps(view);
    fillPitch(view);
    fillSources(view);
  }


  /* 4. THE ANALYSING SCREEN ================================================ */

  // Ticks the five steps one after another over `seconds` seconds, fills
  // the bar, then calls `whenDone`.
  function runAnalysing(seconds, whenDone) {
    var steps = document.querySelectorAll('#rc-checks li');
    var bar = document.getElementById('rc-progress-bar');
    var perStep = seconds * 1000 / steps.length;

    bar.style.transitionDuration = seconds + 's';
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { bar.style.width = '100%'; });
    });

    function tick(index) {
      if (index > 0) {
        steps[index - 1].classList.remove('is-active');
        steps[index - 1].classList.add('is-done');
      }
      if (index === steps.length) {
        window.setTimeout(whenDone, 450);   // a short pause on the full bar
        return;
      }
      steps[index].classList.add('is-active');
      window.setTimeout(function () { tick(index + 1); }, perStep);
    }
    tick(0);
  }


  /* 5. SHOWING THE RESULT ================================================== */

  // Shows the result, puts the reader at the top with the heading in
  // focus (so a screen reader starts there), and slides the EMI-pressure
  // marker into place.
  function showResult(view) {
    show('result');
    window.scrollTo(0, 0);
    document.getElementById('rc-heading').focus({ preventScroll: true });
    if (view.pressure.meter) {
      var marker = document.getElementById('rc-meter-marker');
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          marker.style.left = view.pressure.meter.markerPercent + '%';
        });
      });
    }
  }


  /* 5b. THE TEASER LINK ==================================================== */

  // "See what is inside" scrolls to the plan section. It must NOT change the
  // address: the visitor's answers are in the part after # , and a link to
  // #rc-plan would replace them, so a reload would show "We could not find
  // your answers". So the click is stopped, and the page is scrolled by hand.
  function setUpTeaserLink() {
    var link = document.querySelector('.rc-teaser-link');
    var plan = document.getElementById('rc-plan');
    if (!link || !plan) return;
    link.addEventListener('click', function (event) {
      event.preventDefault();
      plan.scrollIntoView({ behavior: lessMotion ? 'auto' : 'smooth', block: 'start' });
      var heading = plan.querySelector('h2');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    });
  }


  /* 6. THE PHONE BAR ====================================================== */

  // The small "Get my full plan" bar on a phone. It shows once the visitor
  // has scrolled past the top of the result (the two riba cards are above
  // the screen), and it hides again while the plan section is near the screen,
  // because the plan's own buttons are right there. Without
  // IntersectionObserver (a very old phone) the bar simply never shows.
  function setUpPhoneBar() {
    var bar = document.getElementById('rc-bar');
    var topCards = document.querySelector('.rc-money');
    var plan = document.getElementById('rc-plan');
    if (!('IntersectionObserver' in window) || !bar || !topCards || !plan) return;

    var pastTop = false;
    var nearPlan = false;

    function update() {
      var visible = pastTop && !nearPlan;
      bar.hidden = !visible;
      document.body.classList.toggle('rc-has-bar', visible);
    }

    // The two riba cards have left the top of the screen.
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        pastTop = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
        update();
      });
    }).observe(topCards);

    // The plan section is on the screen, or a little below it.
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        nearPlan = entry.isIntersecting;
        update();
      });
    }, { rootMargin: '0px 0px 80px 0px' }).observe(plan);
  }


  /* 6b. KEEP YOUR LINK, AND THE PLAN CODE ================================= */

  // The visitor's answers as one piece of text, without the # or ? in front
  // (the same text the form put in the link).
  function answersText() {
    var hash = window.location.hash.replace(/^#/, '');
    if (RibaCheck.readAnswers(window.location.hash).found) return hash;
    return window.location.search.replace(/^\?/, '');
  }

  // This person's own result page, with the answers after the # (the part
  // after # is never sent to any server). Used by "Copy my result link" and
  // by the PDF's "Open my result again".
  function resultAddress() {
    return 'https://purevesting.com/result/#' + answersText();
  }

  // "Copy my result link": the phone's share sheet when it has one (on most
  // phones: WhatsApp, notes…), otherwise copy to the clipboard.
  function setUpKeepButton(view) {
    var button = document.getElementById('rc-keep-button');
    var status = document.getElementById('rc-keep-status');
    var words = view.pitch.keep;

    function copied() { status.textContent = words.copied; }
    function failed() { status.textContent = words.failed; }

    function copy() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(resultAddress()).then(copied, failed);
      } else {
        failed();
      }
    }

    button.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: 'My Riba Check result', url: resultAddress() }).then(copied, function (error) {
          // The visitor closed the share sheet: nothing to say. Anything
          // else: try the clipboard.
          if (error && error.name === 'AbortError') return;
          copy();
        });
      } else {
        copy();
      }
    });
  }

  // The plan code box. A right code opens /plan/ with the same answers and
  // the code after the # (so a reload of the plan still works). A wrong one
  // says so, kindly, and the visitor can try again.
  function setUpCodeBox(view) {
    var form = document.getElementById('rc-code-form');
    var input = document.getElementById('rc-code-input');
    var status = document.getElementById('rc-code-status');
    var words = view.pitch.code;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var code = RibaPlan.normaliseCode(input.value);
      if (code === '') {
        status.textContent = words.empty;
        input.focus();
        return;
      }
      if (!RibaPlan.codeIsRight(code, RibaSettings)) {
        status.textContent = words.wrong;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      status.textContent = '';
      window.location.href = '/plan/#' + answersText() + '&code=' + encodeURIComponent(code);
    });
  }


  /* 7. THE PDF BUTTON ====================================================== */

  function setUpPdfButton(view) {
    var button = document.getElementById('rc-pdf-button');
    var status = document.getElementById('rc-pdf-status');

    button.addEventListener('click', function () {
      if (typeof RibaPdf === 'undefined') {
        status.textContent = 'The PDF could not be made on this phone. Do this instead: take a screenshot of this page.';
        return;
      }
      button.disabled = true;
      status.textContent = 'Making your PDF…';
      RibaPdf.download(view).then(function (made) {
        status.textContent = 'Done. Your report is in your downloads. ';
        // Some phones (the browser inside another app) do not save a file by
        // themselves. This link opens the same PDF, so it can be saved from there.
        var open = document.createElement('a');
        open.className = 'rc-pdf-open';
        open.href = made.url;
        open.target = '_blank';
        open.rel = 'noopener';
        open.textContent = 'Not there? Open it here';
        status.appendChild(open);
      }, function () {
        status.textContent = 'The PDF could not be made on this phone. Do this instead: take a screenshot of this page.';
      }).then(function () {
        button.disabled = false;
      });
    });
  }


  /* 8. START =============================================================== */

  var answers = findAnswers();

  if (answers === null) {
    show('empty');
  } else {
    var report = RibaCheck.analyse(answers, RibaSettings, new Date());
    var view = RibaWords.build(report, RibaSettings, new Date());
    view.resultLink = resultAddress();   // the PDF's "Open my result again"
    // Keep the answers on this phone, so the full plan (/plan/) can open
    // from Topmate with only the plan code (riba-memory.js). Never sent.
    RibaMemory.save(answersText());
    fillPage(view);
    setUpPdfButton(view);
    setUpKeepButton(view);
    setUpCodeBox(view);
    setUpPhoneBar();
    setUpTeaserLink();

    if (lessMotion) {
      showResult(view);
    } else {
      show('analysing');
      runAnalysing(RibaSettings.analysingSeconds, function () { showResult(view); });
    }
  }

})();
