/* ==========================================================================
   PUREVESTING — THE FULL PLAN PAGE (what happens on screen)
   Save at:  /assets/tools/riba-plan-page.js
   Shows on: /plan/ — the "Loan & Riba Free Plan", opened with the plan code
   people get on Topmate after paying.

   WHAT IT DOES, IN ORDER
     1. Looks for the visitor's answers at the end of the page's address
        (first after the #, then after the ?), and for the plan code
        ("&code=…").
     2. No answers: shows "We could not find your answers" and stops.
     3. No code, or a code that is not in riba-settings.js (planCodes):
        shows the code box. A right code opens the plan on the same page.
     4. Fetches this site's own gold and silver rates (prices.json) for the
        zakat nisab. If that fails (no internet), the plan still opens and
        says the nisab could not be checked.
     5. Works the plan out (riba-plan.js), turns it into words
        (riba-plan-words.js), puts the words into the page, and draws the
        timeline chart.
     6. Draws the PDF when the visitor taps "Download my plan"
        (riba-plan-pdf.js).

   PRIVACY (README.md, "How the full plan works"): the answers come from
   the link, or from the copy the result page kept on this same phone
   (riba-memory.js), or from a result link the visitor pastes. The only thing fetched is /assets/data/prices.json
   from this same site, and nothing is sent with it. Nothing is written to
   the phone's storage or cookies. Every word goes into the page as plain
   text, never as HTML.

   Needs, before it: riba-settings.js, riba-check.js, nisab.js, zakat.js,
   riba-plan.js, riba-words.js, riba-plan-words.js, riba-check-pdf.js and
   riba-plan-pdf.js (the page loads them so).
   ========================================================================== */

(function () {

  var gateScreen = document.getElementById('rp-gate');
  var planScreen = document.getElementById('rp-plan');
  var emptyScreen = document.getElementById('rp-empty');
  var SVG = 'http://www.w3.org/2000/svg';


  /* 1. FINDING THE ANSWERS AND THE CODE ==================================== */

  // Where the answers came from, as the answers text (what the result
  // link holds after the #, without the code). Set at the start: from the
  // link, else from this phone's memory (riba-memory.js), else from a
  // pasted result link.
  var answersSource = '';

  // The answers text in a piece of text (a page address or a pasted link),
  // without the code, or '' when it has no answers.
  function answersIn(text) {
    text = String(text || '').trim();
    var parts = [];
    var hashAt = text.indexOf('#');
    if (hashAt !== -1) parts.push(text.slice(hashAt + 1));
    var askAt = text.indexOf('?');
    if (askAt !== -1) parts.push(text.slice(askAt + 1, hashAt > askAt ? hashAt : undefined));
    if (hashAt === -1 && askAt === -1) parts.push(text);
    for (var i = 0; i < parts.length; i++) {
      var clean = parts[i].split('&').filter(function (part) {
        return part !== '' && part.indexOf('code=') !== 0;
      }).join('&');
      if (clean && RibaCheck.readAnswers('#' + clean).found) return clean;
    }
    return '';
  }

  // The answers: from the link first, then from this phone's memory.
  // Gives back the answers, or null.
  function findAnswers() {
    answersSource = answersIn(window.location.hash) || answersIn(window.location.search);
    if (answersSource) {
      RibaMemory.save(answersSource);
    } else {
      answersSource = answersIn(RibaMemory.load());
    }
    return answersSource ? RibaCheck.readAnswers('#' + answersSource) : null;
  }

  function answersText() {
    return answersSource;
  }

  // "write to salam@purevesting.com or WhatsApp 9440013753" (settings).
  function helpWords() {
    return 'write to ' + RibaSettings.helpEmail + ' or WhatsApp ' + RibaSettings.helpWhatsApp;
  }

  function codeInLink() {
    return RibaPlan.codeInAddress(window.location.hash) || RibaPlan.codeInAddress(window.location.search);
  }


  /* 2. SHOWING ONE OF THE THREE STATES ===================================== */

  function show(which) {
    gateScreen.hidden = which !== 'gate';
    planScreen.hidden = which !== 'plan';
    emptyScreen.hidden = which !== 'empty';
  }


  /* 3. SMALL HELPERS ======================================================= */

  // <tag class="…">text</tag>, the text as plain text.
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // An SVG part: svgPart('line', { x1: 0, … }).
  function svgPart(tag, attributes) {
    var node = document.createElementNS(SVG, tag);
    Object.keys(attributes || {}).forEach(function (name) { node.setAttribute(name, attributes[name]); });
    return node;
  }

  function byId(id) { return document.getElementById(id); }

  // "hero.title" → view.hero.title
  function valueAt(view, path) {
    var value = view;
    path.split('.').forEach(function (key) {
      value = value === undefined || value === null ? undefined : value[key];
    });
    return value;
  }

  // Every place marked data-text="some.path" gets that text; an empty one
  // is hidden, so it leaves no gap.
  function fillMarkedPlaces(view) {
    var places = document.querySelectorAll('#rp-plan [data-text]');
    for (var i = 0; i < places.length; i++) {
      var text = valueAt(view, places[i].getAttribute('data-text'));
      text = text === undefined || text === null ? '' : String(text);
      places[i].textContent = text;
      places[i].hidden = text === '';
    }
  }

  // A link with its words, or hidden when there is none.
  function fillLink(id, link) {
    var node = byId(id);
    node.hidden = !link;
    if (!link) return;
    node.setAttribute('href', link.href);
    node.textContent = link.text + ' →';
  }

  // The chart's scale helpers, shared with the PDF (riba-plan-words.js).
  var shortRupees = RibaPlanWords.shortRupees;
  var niceStep = RibaPlanWords.niceStep;
  var pickTicks = RibaPlanWords.pickTicks;


  /* 4. THE PARTS OF THE PLAN =============================================== */

  // The top: up to four figures. The loan-free month gets its own class: it
  // is drawn as a page of a wall calendar. The others are short lines.
  function fillTiles(view) {
    var list = byId('rp-tiles');
    list.textContent = '';
    var hasDate = false;
    view.hero.tiles.forEach(function (tile) {
      var isDate = tile.label === 'Loan-free by';
      hasDate = hasDate || isDate;
      var item = make('li', 'rp-tile rp-tone-' + tile.tone + (isDate ? ' rp-tile-date' : ''));
      item.appendChild(make('span', 'rp-tile-label', tile.label));
      item.appendChild(make('span', 'rp-tile-value', tile.value));
      list.appendChild(item);
    });
    byId('rp-hero-grid').classList.toggle('has-date', hasDate);
    // The drawing: the sack is put down only when the plan closes the loans
    // ("free"); it is still carried when it does not yet ("load"); and there
    // is no sack at all for someone with no loans ("clear").
    var scene = view.kind === 'loanFree' ? 'free' : (view.kind === 'tight' || view.kind === 'noEnd' ? 'load' : 'clear');
    byId('rp-scene').setAttribute('data-scene', scene);
  }

  // Your money each month: one bar in parts, and a legend under it.
  function fillMoney(view) {
    var section = byId('rp-money-section');
    var money = view.money;
    section.hidden = !money;
    if (!money) return;
    var bar = byId('rp-split');
    var legend = byId('rp-legend');
    bar.textContent = '';
    legend.textContent = '';
    var parts = money.parts || [];
    bar.hidden = parts.length === 0;
    legend.hidden = parts.length === 0;
    parts.forEach(function (part) {
      if (part.amount <= 0) return;
      var piece = make('span', 'rp-part-' + part.id);
      piece.style.width = Math.max(part.percent, 1) + '%';
      bar.appendChild(piece);
      var item = make('li');
      item.appendChild(make('span', 'rp-dot rp-part-' + part.id));
      item.appendChild(make('span', '', part.label));
      item.appendChild(make('strong', '', RibaCheck.formatRupees(part.amount)));
      legend.appendChild(item);
    });
    // With no extra for the loans, the sentence is the answer: keep it open.
    var isAnswer = !parts.some(function (part) { return part.id === 'extra'; });
    byId('rp-money-more').open = isAnswer;
    byId('rp-money-more').classList.toggle('rp-row-open', isAnswer);
  }

  // The order to close the loans: one line per loan, costliest first: its
  // place, its name and rate, and the month it closes. A tap opens the rest.
  function fillOrder(view) {
    var section = byId('rp-order-section');
    var order = view.order;
    section.hidden = !order;
    if (!order) return;
    byId('rp-order-sub').hidden = order.rows.length === 0;
    byId('rp-order-more').hidden = order.rows.length === 0;
    var list = byId('rp-order');
    list.textContent = '';
    order.rows.forEach(function (row) {
      var fold = make('details', 'source fold rp-loan');

      var line = make('summary');
      line.appendChild(make('span', 'rp-place', String(row.place)));
      var words = make('span', 'fold-words');
      var top = make('span', 'rp-loan-top');
      top.appendChild(make('span', 'fold-question', row.name));
      top.appendChild(make('span', 'rp-rate', row.rate));
      words.appendChild(top);
      var date = make('span', 'fold-answer', order.planHeading + ': ');
      date.appendChild(make('strong', 'rp-date-plan', row.plan));
      words.appendChild(date);
      line.appendChild(words);
      fold.appendChild(line);

      var body = make('div', 'source-body');
      body.appendChild(make('p', 'rp-owed', row.owed));
      var own = make('p', 'rp-date-own', order.ownHeading + ': ');
      own.appendChild(make('strong', '', row.own));
      body.appendChild(own);
      if (row.ownNote) body.appendChild(make('p', 'rp-small', row.ownNote.charAt(0).toUpperCase() + row.ownNote.slice(1) + '.'));
      fold.appendChild(body);

      var item = make('li');
      item.appendChild(fold);
      list.appendChild(item);
    });
  }

  // The timeline chart: what is still owed, month by month. Green: the
  // plan (with a light green area under it). Grey dashes: paying only EMIs.
  // A gold dot where the plan reaches zero.
  function drawChart(view) {
    var holder = byId('rp-chart');
    holder.textContent = '';
    var timeline = view.timeline;
    if (!timeline || timeline.points.length < 2) return;

    // One unit of the drawing is one pixel on the screen, so the words
    // stay readable on a small phone. (The chart is drawn after the plan
    // shows, so the box has its real width; and again when it changes.)
    var W = Math.max(260, Math.round(holder.clientWidth || 640));
    var H = Math.round(Math.min(320, Math.max(200, W * 0.6)));
    var left = 48, right = 12, top = 22, bottom = 30;
    var innerW = W - left - right;
    var innerH = H - top - bottom;
    var points = timeline.points;
    var lastMonth = points[points.length - 1].month || 1;

    // A round top for the side: 4 steps of a "nice" size.
    var step = niceStep(timeline.max / 4);
    var topValue = step * 4;

    function x(month) { return left + innerW * month / lastMonth; }
    function y(value) { return top + innerH * (1 - value / topValue); }

    var svg = svgPart('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-labelledby': 'rp-chart-caption', class: 'rp-chart-svg' });

    // The level lines and their rupee labels.
    for (var i = 0; i <= 4; i++) {
      var value = step * i;
      svg.appendChild(svgPart('line', { x1: left, x2: W - right, y1: y(value), y2: y(value), class: i === 0 ? 'rp-axis' : 'rp-grid' }));
      var label = svgPart('text', { x: left - 8, y: y(value) + 4, class: 'rp-tick', 'text-anchor': 'end' });
      label.textContent = shortRupees(value);
      svg.appendChild(label);
    }

    // At most 5 dates along the bottom: the first, the last, and evenly
    // in between.
    var picks = pickTicks(points.length, W < 480 ? 4 : 6);
    // A date too close to the last one is left out, so two never overlap.
    var lastX = x(points[picks[picks.length - 1]].month);
    picks = picks.filter(function (index, n) {
      return n === 0 || n === picks.length - 1 || lastX - x(points[index].month) > 90;
    });
    picks.forEach(function (index, n) {
      var point = points[index];
      var anchor = n === 0 ? 'start' : (n === picks.length - 1 ? 'end' : 'middle');
      var text = svgPart('text', { x: x(point.month), y: H - 8, class: 'rp-tick', 'text-anchor': anchor });
      text.textContent = point.label;
      svg.appendChild(text);
    });

    function linePath(key) {
      return points.map(function (point, index) {
        return (index === 0 ? 'M' : 'L') + x(point.month).toFixed(1) + ' ' + y(point[key]).toFixed(1);
      }).join(' ');
    }

    var planLine = linePath('plan');
    svg.appendChild(svgPart('path', {
      d: planLine + ' L' + x(lastMonth).toFixed(1) + ' ' + y(0).toFixed(1) + ' L' + x(0).toFixed(1) + ' ' + y(0).toFixed(1) + ' Z',
      class: 'rp-area'
    }));
    svg.appendChild(svgPart('path', { d: linePath('own'), class: 'rp-line-own' }));
    svg.appendChild(svgPart('path', { d: planLine, class: 'rp-line-plan' }));

    // The loan-free month, when there is one.
    var months = timeline.endMonth;
    if (months && months <= lastMonth) {
      svg.appendChild(svgPart('circle', { cx: x(months), cy: y(0), r: 6, class: 'rp-end-dot' }));
      var near = x(months) > W - 130;
      var flag = svgPart('text', {
        x: x(months) + (near ? -10 : 10), y: y(0) - 10, class: 'rp-end-label', 'text-anchor': near ? 'end' : 'start'
      });
      flag.textContent = timeline.endLabel;
      svg.appendChild(flag);
    }

    holder.appendChild(svg);
    byId('rp-chart-caption').textContent = timeline.intro;
  }

  // Draws the chart again when the screen width changes (a phone turned
  // sideways), a moment after the change stops.
  function redrawOnResize(view) {
    var lastWidth = window.innerWidth;
    var timer = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { drawChart(view); }, 200);
    });
  }

  function fillTimeline(view) {
    var section = byId('rp-timeline-section');
    section.hidden = !view.timeline;
    if (!view.timeline) return;
    var body = byId('rp-year-rows');
    body.textContent = '';
    view.timeline.rows.forEach(function (row) {
      var tr = make('tr');
      tr.appendChild(make('th', '', row.label)).setAttribute('scope', 'row');
      tr.appendChild(make('td', '', row.plan));
      tr.appendChild(make('td', '', row.own));
      body.appendChild(tr);
    });
    byId('rp-saved').hidden = !view.saved;
    byId('rp-boost').hidden = !view.boost;
    // With one of the two cards, it takes the whole row.
    byId('rp-saved').parentNode.classList.toggle('rp-pair-one', !view.saved || !view.boost);
  }

  // Rows of "name … amount".
  function fillRows(id, rows, nameKey, detailKey) {
    var list = byId(id);
    list.textContent = '';
    rows.forEach(function (row) {
      var item = make('li');
      var words = make('span', 'rp-row-name', row[nameKey]);
      if (detailKey && row[detailKey]) words.appendChild(make('small', '', row[detailKey]));
      item.appendChild(words);
      item.appendChild(make('strong', '', row.amount));
      list.appendChild(item);
    });
    list.hidden = rows.length === 0;
  }

  function fillGiving(view, plan) {
    fillRows('rp-purify-rows', view.purification.rows, 'name', 'detail');
    fillLink('rp-purify-link', view.purification.link);
    fillRows('rp-zakat-rows', view.zakat.rows, 'label');
    var notes = byId('rp-zakat-notes');
    notes.textContent = '';
    view.zakat.notes.forEach(function (note) { notes.appendChild(make('li', '', note)); });
    fillLink('rp-zakat-link', view.zakat.link);
    // The words stay folded when there is an amount to give. When there is
    // none, or the nisab could not be checked, the words are the answer:
    // they are open.
    byId('rp-purify-more').open = plan.purification.total === 0;
    byId('rp-zakat-more').open = plan.zakat.status !== 'due';
  }

  function fillClean(view) {
    var section = byId('rp-clean-section');
    var clean = view.clean;
    section.hidden = !clean || clean.rows.length === 0;
    if (section.hidden) return;
    var list = byId('rp-clean');
    list.textContent = '';
    clean.rows.forEach(function (row) {
      var item = make('li', 'rp-clean-row');
      item.appendChild(make('h3', '', row.name));
      item.appendChild(make('p', '', row.text));
      if (row.href) {
        var link = make('a', 'rp-link', row.linkText + ' →');
        link.setAttribute('href', row.href);
        item.appendChild(link);
      }
      list.appendChild(item);
    });
  }

  // The 3 steps: a number, the date and the step. A tap shows how.
  function fillSteps(view) {
    var list = byId('rp-steps');
    list.textContent = '';
    view.steps.items.forEach(function (step, index) {
      var fold = make('details', 'source fold rp-step');
      var line = make('summary');
      line.appendChild(make('span', 'rp-step-number', String(index + 1)));
      var words = make('span', 'fold-words');
      words.appendChild(make('span', 'rp-step-date', step.date));
      words.appendChild(make('span', 'fold-question', step.title));
      line.appendChild(words);
      fold.appendChild(line);

      var body = make('div', 'source-body');
      body.appendChild(make('p', '', step.text));
      if (step.href) {
        var link = make('a', 'rp-link', step.linkText + ' →');
        link.setAttribute('href', step.href);
        body.appendChild(link);
      }
      fold.appendChild(body);

      var item = make('li');
      item.appendChild(fold);
      list.appendChild(item);
    });
  }

  function fillSources(view) {
    var list = byId('rp-source-method');
    list.textContent = '';
    view.sources.method.forEach(function (line) { list.appendChild(make('li', '', line)); });
  }

  // "Back to my result": the person's own result page, same answers.
  function fillBackLinks() {
    var address = '/result/#' + answersText();
    ['rp-back-top', 'rp-back-bottom', 'rp-gate-result'].forEach(function (id) {
      byId(id).setAttribute('href', address);
    });
  }

  function fillPage(view, plan) {
    fillMarkedPlaces(view);
    fillTiles(view);
    fillMoney(view);
    fillOrder(view);
    fillTimeline(view);
    fillGiving(view, plan);
    fillClean(view);
    fillSteps(view);
    fillSources(view);
    fillBackLinks();
  }


  /* 5. THE PDF BUTTONS ===================================================== */

  function setUpPdfButtons(view) {
    [['rp-pdf-top', 'rp-pdf-status-top'], ['rp-pdf-bottom', 'rp-pdf-status-bottom']].forEach(function (pair) {
      var button = byId(pair[0]);
      var status = byId(pair[1]);
      var sorry = 'The PDF could not be made on this phone. Do this instead: take screenshots of this page.';
      button.addEventListener('click', function () {
        if (typeof RibaPlanPdf === 'undefined') { status.textContent = sorry; return; }
        button.disabled = true;
        status.textContent = 'Making your PDF…';
        RibaPlanPdf.download(view).then(function (made) {
          status.textContent = 'Done. Your plan is in your downloads. ';
          // Some phones (the browser inside another app) do not save a file
          // by themselves. This link opens the same PDF to save from there.
          var open = make('a', 'rp-pdf-open', 'Not there? Open it here');
          open.href = made.url;
          open.target = '_blank';
          open.rel = 'noopener';
          status.appendChild(open);
        }, function () {
          status.textContent = sorry;
        }).then(function () { button.disabled = false; });
      });
    });
  }


  /* 6. TODAY'S GOLD AND SILVER RATES (for the nisab) ======================= */

  // This site's own prices.json (IBJA's rates, updated on working days).
  // Gives back { asOf, gold24k, silver } or null if anything looks wrong,
  // the internet is off, or it takes more than 6 seconds.
  function loadRates() {
    if (!window.fetch) return Promise.resolve(null);
    var request = window.fetch('/assets/data/prices.json').then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (prices) {
      if (!prices) return null;
      var rates = {
        asOf: String(prices.as_of || ''),
        gold24k: Number(prices.gold_24k_per_gram),
        silver: Number(prices.silver_999_per_gram)
      };
      return rates.gold24k > 0 && rates.silver > 0 && /^\d{4}-\d{2}-\d{2}$/.test(rates.asOf) ? rates : null;
    }).catch(function () { return null; });
    var waitTooLong = new Promise(function (resolve) { window.setTimeout(function () { resolve(null); }, 6000); });
    return Promise.race([request, waitTooLong]);
  }


  /* 7. OPENING THE PLAN ==================================================== */

  var opened = false;

  function openPlan(answers) {
    if (opened) return;
    opened = true;
    // Only while the membership is open (the page maker loads its settings
    // here then): /me/ can keep this plan for a member.
    if (typeof MembersSettings !== 'undefined') RibaMemory.rememberPlan();
    loadRates().then(function (rates) {
      var today = new Date();
      var report = RibaCheck.analyse(answers, RibaSettings, today);
      var plan = RibaPlan.build(answers, report, RibaSettings, today, rates);
      var view = RibaPlanWords.build(plan, RibaSettings);
      view.resultLink = 'https://purevesting.com/result/#' + answersText();
      fillPage(view, plan);
      setUpPdfButtons(view);
      show('plan');
      drawChart(view);
      redrawOnResize(view);
      window.scrollTo(0, 0);
      byId('rp-heading').focus({ preventScroll: true });
    });
  }

  // The code box: a right code puts it into the address (after the #, so a
  // reload keeps the plan open) and opens the plan.
  function setUpGate(answers) {
    var form = byId('rp-gate-form');
    var input = byId('rp-code-input');
    var status = byId('rp-gate-status');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var code = RibaPlan.normaliseCode(input.value);
      if (code === '') {
        status.textContent = 'Please type your plan code first.';
        input.focus();
        return;
      }
      if (!RibaPlan.codeIsRight(code, RibaSettings)) {
        status.textContent = 'That code does not match. Check it on your Topmate page, or ' + helpWords() + '.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      status.textContent = '';
      window.location.hash = answersText() + '&code=' + encodeURIComponent(code);
      openPlan(answers);
    });
  }


  /* 8. START =============================================================== */

  // With the answers: the plan (right code) or the code box.
  function start(answers) {
    fillBackLinks();
    setUpGate(answers);
    if (RibaPlan.codeIsRight(codeInLink(), RibaSettings)) {
      openPlan(answers);
    } else {
      show('gate');
      if (codeInLink() !== '') byId('rp-gate-status').textContent = 'That code does not match. Check it on your Topmate page, or ' + helpWords() + '.';
    }
  }

  // No answers on this phone: a box to paste the result link. A link with
  // answers is remembered on this phone and the code box opens. Nothing is
  // sent anywhere: the pasted text is only read here.
  function setUpPasteBox() {
    var form = byId('rp-paste-form');
    var input = byId('rp-paste-input');
    var status = byId('rp-paste-status');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var found = answersIn(input.value);
      if (!found) {
        status.textContent = input.value.trim() === ''
          ? 'Please paste your result link first.'
          : 'That link has no Riba Check answers in it. Paste the link of your result page, or ' + helpWords() + '.';
        input.focus();
        return;
      }
      status.textContent = '';
      answersSource = found;
      RibaMemory.save(found);
      start(RibaCheck.readAnswers('#' + found));
      byId('rp-code-input').focus();
    });
  }

  var answers = findAnswers();

  if (answers === null) {
    setUpPasteBox();
    show('empty');
  } else {
    start(answers);
  }

})();
