/* ==========================================================================
   PUREVESTING — SHARE CARDS
   Save at:  /assets/share-card.js
   Shows on: the "Share as image" button under the answer of an article
   (the instrument pages, /halal-stocks/, /methodology/, the mutual funds
   page), and the zakat calculator's share picture (since step 1.4).
   Every page loads this file; a page with no answer box gets no button.

   THE ZAKAT PICTURE (step 1.4, MAS, 30 Nov 2026): "I worked out my
   zakat. Have you?", with our logo, a few squares and
   purevesting.com/zakat, in three sizes: 1200 × 630 (wide, for
   WhatsApp and links), 1080 × 1080 (square, for Instagram) and
   1080 × 1920 (tall, for Status and Stories). It shows NO amount, unless
   the visitor turns on "Show my amount" (off at the start). The picture
   is drawn on the visitor's own phone; nothing is sent anywhere. The
   zakat calculator's screen code (assets/tools/zakat-page.js) asks for
   it through window.PurevestingShare (section 7). The words are in
   section 0, so the tests (tests/share-card.test.js) can check them.

   Puts a "Share as image" button under the main answer of a page — the
   first answer box (<div class="answer">) — and nowhere else (MAS,
   6 Nov 2026: not under tables). Tapping it draws a picture of the answer
   — logo, heading, the answer, its date and the page address — 1080
   pixels wide, the size WhatsApp and Instagram use. On a phone it opens
   the share sheet. On a computer, which can't share files, the picture
   downloads instead.

   The code that draws a table (section 4) is kept, unused, in case table
   cards are wanted again: start-up (section 6) no longer calls it.

   Nothing here is needed to read the site. With JavaScript switched off
   the buttons never appear, and everything else works as normal.

   HOW IT'S BUILT, TOP TO BOTTOM
     1. Settings — card size, colours, fonts (same tokens as site.css)
     2. Reading the page — pulls the text out of a box or table
     3. Text helpers — measuring and wrapping text to a width
     4. Drawing — the card itself, and the table inside it
     5. Sharing — share sheet on phones, download everywhere else
     6. Start-up — waits for the fonts and logo, then adds the button
     7. The zakat picture — drawn in three sizes, for the zakat calculator
     8. The debt picture — the same three sizes, for the debt planner
     9. The company check's picture — six bars, for /check-a-stock/
    10. The "my stocks" picture — squares, for /check-my-stocks/

   THE DEBT PICTURE (step 2.5, MAS, 6 Dec 2026): "I made my plan to be
   debt-free", with our logo, a few squares that fill with green as loans
   close, and purevesting.com/debt-planner, in the same three sizes. It
   shows NO amount, ever, and has no switch to add one. The debt planner's
   screen code (assets/tools/debt-page.js) asks for it through
   window.PurevestingShare (section 8). Its words are in section 0 too.

   THE COMPANY CHECK'S PICTURE (step 4.3, MAS, 25 Dec 2026): the six bars
   with their limits, the line above them, our logo and
   purevesting.com/check-a-stock, in the same three sizes. It has no
   company name and no amount: only percentages. The page's screen code
   (assets/tools/screen-page.js) asks for it (section 9).

   THE "MY STOCKS" PICTURE (step 4.4, MAS, 25 Dec 2026): "[x] of my [y]
   companies are on NSE's Shariah list", one square per company, our logo
   and purevesting.com/check-my-stocks, in the same three sizes. It is given
   only the counts, so no company's name can be on it. The page's screen
   code (assets/tools/my-stocks-page.js) asks for it (section 10).

   Section 0, before them all, holds the pictures' words: plain code with
   no page in it, so the tests can load it in Node.
   ========================================================================== */


/* 0. THE PICTURES' WORDS =================================================
   Shows on: the share pictures of the zakat calculator, the debt planner,
   /check-a-stock/ and /check-my-stocks/.
   What each picture says, and the three sizes. zakatWords() gives back
   the words for one zakat picture: the amount is there ONLY when "Show
   my amount" is on and there is an amount; otherwise it is null and the
   picture has no amount at all. debtWords() is the debt picture's: it
   takes nothing and has no amount to show, so none can ever get in. */

var ShareCardWords = (function () {
  'use strict';

  // The three sizes, in pixels (MAS, step 1.4).
  var ZAKAT_SIZES = {
    wide:   { width: 1200, height: 630 },    // WhatsApp, links
    square: { width: 1080, height: 1080 },   // Instagram posts
    story:  { width: 1080, height: 1920 }    // Status and Stories
  };

  function zakatWords(amountWords, showAmount) {
    var amount = String(amountWords || '').trim();
    return {
      firstLine: 'I worked out my zakat.',
      secondLine: 'Have you?',
      amountLabel: 'My zakat',
      amount: showAmount === true && amount !== '' ? amount : null,
      address: 'purevesting.com/zakat'
    };
  }

  // The debt picture (step 2.5): "I made my plan to be debt-free", over
  // two lines. No amount, no figure of any kind: it takes no input.
  // shareText is what the phone's share sheet sends with the picture.
  function debtWords() {
    return {
      firstLine: 'I made my plan',
      secondLine: 'to be debt-free.',
      address: 'purevesting.com/debt-planner',
      shareText: 'I made my plan to be debt-free. https://purevesting.com/debt-planner'
    };
  }

  // The squares of the debt picture, in reading order, for `count`
  // squares: l grey until the first loan closes (about a third of the
  // way), t pale green after it, and G green on the squares where a loan
  // closes (a third, two thirds, and the last one). It fills as loans
  // close, like the planner's own row of squares.
  function debtSquares(count) {
    var firstClose = Math.round(count * 0.35);
    var secondClose = Math.round(count * 0.7);
    var colours = '';
    for (var i = 0; i < count; i++) {
      if (i === firstClose || i === secondClose || i === count - 1) colours += 'G';
      else colours += i < firstClose ? 'l' : 't';
    }
    return colours;
  }

  // The company check's picture (step 4.3): the names of the six bars, by
  // the ids in assets/calc/screen.js. There is no place for a company name.
  function screenWords() {
    return {
      cards: [
        { name: 'NSE', bars: [
          { id: 'nse-debt', name: 'Debt', limit: 'up to 25%' },
          { id: 'nse-income', name: 'Interest income', limit: 'up to 2.5%' },
          { id: 'nse-cash', name: 'Cash + receivables', limit: 'up to 90%' }
        ] },
        { name: 'International standard', bars: [
          { id: 'intl-debt', name: 'Debt', limit: 'up to 30%' },
          { id: 'intl-deposits', name: 'Deposits', limit: 'up to 30%' },
          { id: 'intl-income', name: 'Income not allowed', limit: 'under 5%' }
        ] }
      ],
      address: 'purevesting.com/check-a-stock',
      shareText: 'I checked a company against six Shariah limits. https://purevesting.com/check-a-stock'
    };
  }

  // The "my stocks" picture (step 4.4): the words under the squares, from
  // the three counts. A zero is left out. There is no place for a name.
  function stocksWords(counts) {
    return {
      key: [
        { kind: 'on', count: counts.on, words: 'on the list' },
        { kind: 'off', count: counts.off, words: 'not on it' },
        { kind: 'unknown', count: counts.unknown, words: 'don\'t know yet' }
      ].filter(function (part) { return part.count > 0; }),
      address: 'purevesting.com/check-my-stocks',
      shareText: 'See how many of your companies are on NSE\'s Shariah list. https://purevesting.com/check-my-stocks'
    };
  }

  return {
    ZAKAT_SIZES: ZAKAT_SIZES,
    zakatWords: zakatWords,
    debtWords: debtWords,
    debtSquares: debtSquares,
    screenWords: screenWords,
    stocksWords: stocksWords
  };
})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ShareCardWords;
}


(function () {
  'use strict';

  // In Node (the tests) there is no page: stop here.
  if (typeof window === 'undefined') return;

  // Very old browsers can't draw or share the card, so they get no buttons.
  if (!window.Promise || !document.fonts || !window.HTMLCanvasElement) return;


  /* 1. SETTINGS ========================================================== */

  var W       = 1080;         // card width in pixels
  var MIN_H   = 1080;         // shortest card: a square
  var MAX_H   = 1350;         // tallest card: Instagram's 4:5 portrait
  var PAD     = 72;           // space around the edge of the card
  var INNER   = W - PAD * 2;  // width left for the content
  var MAX_COLUMNS = 6;        // wider tables are too cramped to share

  // Text sizes to try, largest first (1 = full size). An answer shrinks
  // further so it always fits whole. A table stops shrinking sooner and
  // drops its last rows instead, so the card stays readable on a phone.
  var ANSWER_SCALES = [1, 0.92, 0.85, 0.78, 0.72];
  var TABLE_SCALES  = [1, 0.92, 0.85];

  var C = {                   // the colours from site.css, section 2
    mist: '#EFF6FA', white: '#FFFFFF', ink: '#12222D', ink2: '#465763',
    ink3: '#566773', line: '#D5E4ED', green: '#0BA36F',
    greenDeep: '#08805A', greenTint: '#D3F6E6', greenInk: '#076A4B',
    goldDeep: '#946200', goldInk: '#6B4700', goldTint: '#FFF3CF',
    skyDeep: '#0A6CA8', skyInk: '#0B4A6F', sky: '#1C96E3', skyTint: '#DFF2FE',
    steelLight: '#C3D3DE'
  };

  var FONT = {                // the fonts from site.css
    display: '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif',
    body:    '"Plus Jakarta Sans", system-ui, sans-serif',
    mono:    '"Plus Jakarta Sans", system-ui, sans-serif'   // numbers: the
  };                          // same font as the text (two fonts, 6 Nov 2026)

  function font(weight, size, family) {
    return weight + ' ' + Math.round(size) + 'px ' + family;
  }


  /* 2. READING THE PAGE ================================================== */

  // Collapse runs of spaces and line breaks into single spaces. A
  // non-breaking space (&nbsp; in the HTML) is kept, so words joined by one
  // — "Size&nbsp;(₹&nbsp;cr)" — stay on one line on the card too.
  function clean(text) {
    return (text || '').replace(/[ \t\r\n\f]+/g, ' ').trim();
  }

  // An element's text without any source panel a reader has opened inside
  // it (see the tappable figures in site.js), so the card never shows one.
  function textOf(el) {
    var copy = el.cloneNode(true);
    copy.querySelectorAll('.source-panel').forEach(function (pop) { pop.remove(); });
    return clean(copy.textContent);
  }

  // The page address without "https://", e.g. purevesting.com/instruments/epf/
  function pageAddress() {
    var link = document.querySelector('link[rel="canonical"]');
    var url = link ? link.href : location.origin + location.pathname;
    return url.replace(/^https?:\/\//, '');
  }

  // The date in the byline, e.g. "Last updated 24 September 2026".
  function lastUpdated() {
    var t = document.querySelector('.byline time');
    return t ? 'Last updated ' + clean(t.textContent) : '';
  }

  // The H1 split into coloured pieces, so the green words stay green.
  function headingPieces() {
    var h1 = document.querySelector('h1');
    var pieces = [];
    if (!h1) return pieces;
    h1.childNodes.forEach(function (node) {
      var green = node.nodeType === 1 && node.classList.contains('word-green');
      pieces.push({ text: node.textContent, color: green ? C.green : C.ink });
    });
    return pieces;
  }

  // One table cell: its main text, its small second line (if any), and
  // whether it is a number column or a pass / fail chip.
  // A cell can carry data-share-text="…" to say something shorter on the
  // card than on the page — e.g. a chip whose "see note" points at a note
  // the card doesn't show.
  function readCell(cell, isNumColumn) {
    var copy = cell.cloneNode(true);
    copy.querySelectorAll('.source-panel').forEach(function (pop) { pop.remove(); });
    var note = copy.querySelector('.cell-note');
    var noteText = note ? clean(note.textContent) : '';
    if (note) note.remove();
    var chip = cell.querySelector('.chip');
    return {
      text: cell.getAttribute('data-share-text') || clean(copy.textContent),
      note: noteText,
      num: isNumColumn || cell.classList.contains('num'),
      chip: chip ? (chip.classList.contains('chip-pass') ? 'pass' : 'fail') : null
    };
  }

  // A whole table: header cells and body rows.
  // A column whose <th> has data-share="skip" is left off the card — use it
  // for a column that only repeats what another one says, so the rest have
  // room. Rows opened by tapping a figure (class "source-panel-row") are not data.
  function readTable(table) {
    var headCells = table.querySelectorAll('thead th');
    var numCols = [];
    var skip = [];
    var head = [];
    headCells.forEach(function (th, i) {
      skip[i] = th.getAttribute('data-share') === 'skip';
      numCols[i] = th.classList.contains('num');
      if (!skip[i]) head.push(clean(th.textContent));
    });
    var rows = [];
    table.querySelectorAll('tbody tr').forEach(function (tr) {
      if (tr.classList.contains('source-panel-row')) return;
      var cells = [];
      tr.querySelectorAll('th, td').forEach(function (cell, i) {
        if (!skip[i]) cells.push(readCell(cell, numCols[i]));
      });
      rows.push(cells);
    });
    return { head: head, rows: rows };
  }

  // The source line for a table's card. A table can have more than one
  // source note under it (the compare page's first table has three); the
  // card takes the part of each that starts at "Source", so every source is
  // named and the explanations are left for the page. If no note names a
  // source, the first note goes on the card whole.
  function tableSource(notes) {
    var parts = [];
    notes.forEach(function (note) {
      var text = textOf(note);
      var at = text.search(/\bSources?\b/);
      if (at >= 0) parts.push(text.slice(at));
    });
    if (parts.length) return parts.join(' ');
    return notes.length ? textOf(notes[0]) : '';
  }

  // A table is worth sharing only if it has rows, isn't too wide, and
  // isn't still waiting for its data (every value a dash).
  function tableIsShareable(data) {
    if (!data.rows.length) return false;
    var cols = Math.max(data.head.length, data.rows[0].length);
    if (cols > MAX_COLUMNS) return false;
    var filled = 0;
    data.rows.forEach(function (row) {
      row.slice(1).forEach(function (cell) {
        if (cell.text && cell.text !== '—' && cell.text !== '-') filled++;
      });
    });
    return filled > 0;
  }

  // The title for a table's card: its hidden caption if it has one,
  // otherwise the heading of the section it sits in.
  function tableTitle(table) {
    var caption = table.querySelector('caption');
    if (caption && clean(caption.textContent)) return clean(caption.textContent);
    var section = table.closest('section');
    var h = section && section.querySelector('h2, h3');
    return h ? clean(h.textContent) : clean(document.title);
  }


  /* 3. TEXT HELPERS ====================================================== */

  // Splits text into lines that fit maxWidth, using the font already set
  // on ctx. A single word too long for a line is broken by letters.
  function wrap(ctx, text, maxWidth) {
    var words = clean(text).split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (!line || ctx.measureText(test).width <= maxWidth) {
        line = test;
      } else {
        lines.push(line);
        line = word;
      }
    });
    if (line) lines.push(line);

    var out = [];
    lines.forEach(function (l) {
      while (ctx.measureText(l).width > maxWidth && l.length > 1) {
        var cut = l.length - 1;
        while (cut > 1 && ctx.measureText(l.slice(0, cut)).width > maxWidth) cut--;
        out.push(l.slice(0, cut));
        l = l.slice(cut);
      }
      out.push(l);
    });
    return out;
  }

  // The same, for text made of coloured pieces (the H1). Returns lines,
  // each a list of { text, color } pieces ready to draw left to right.
  function wrapPieces(ctx, pieces, maxWidth) {
    var words = [[]];                         // each word: list of pieces
    pieces.forEach(function (p) {
      p.text.replace(/\s+/g, ' ').split(/( )/).forEach(function (part) {
        if (part === ' ') { if (words[words.length - 1].length) words.push([]); }
        else if (part) words[words.length - 1].push({ text: part, color: p.color });
      });
    });
    words = words.filter(function (w) { return w.length; });

    function width(word) {
      return word.reduce(function (sum, p) { return sum + ctx.measureText(p.text).width; }, 0);
    }
    var space = ctx.measureText(' ').width;
    var lines = [];
    var line = [];
    var lineWidth = 0;
    words.forEach(function (word) {
      var w = width(word);
      if (line.length && lineWidth + space + w > maxWidth) {
        lines.push(line);
        line = [];
        lineWidth = 0;
      }
      if (line.length) { line.push({ text: ' ', color: C.ink }); lineWidth += space; }
      word.forEach(function (p) { line.push(p); });
      lineWidth += w;
    });
    if (line.length) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }


  /* 4. DRAWING =========================================================== */

  // Every card has the same frame: logo and name at the top, a heading,
  // the content (an answer or a table), then the source and the address.
  // The content is drawn by "body": it reports its height when asked to
  // measure, and draws itself when given a position.
  //
  // Everything is laid out at a "scale" — 1 is full size. If the card
  // would be taller than MAX_H, it is laid out again slightly smaller.

  var LOGO = new Image();

  function layoutCard(ctx, card, scale) {
    var s = scale;
    var titleSize = card.titleSize * s;
    ctx.font = font(800, titleSize, FONT.display);
    var titleLines = card.titlePieces
      ? wrapPieces(ctx, card.titlePieces, INNER)
      : wrap(ctx, card.title, INNER).map(function (t) { return [{ text: t, color: C.ink }]; });

    var sourceSize = 24;
    ctx.font = font(400, sourceSize, FONT.body);
    var allSource = card.source ? wrap(ctx, card.source, INNER) : [];
    // A note that starts with an explanation can be too long for five
    // lines. Then the explanation is dropped, so the card keeps the part
    // that names the source.
    var sourceAt = card.source ? card.source.search(/\bSources?\b/) : -1;
    if (allSource.length > 5 && sourceAt > 0) {
      allSource = wrap(ctx, card.source.slice(sourceAt), INNER);
    }
    var sourceLines = allSource.slice(0, 5);
    if (allSource.length > 5) {               // cut short: end on a whole word and "…"
      var last = sourceLines[4];
      while (ctx.measureText(last + '…').width > INNER && last.indexOf(' ') > 0) {
        last = last.slice(0, last.lastIndexOf(' '));
      }
      sourceLines[4] = last + '…';
    }

    var body = card.body(ctx, s);             // measures the content
    var brandH = 56, gapAfterBrand = 48;
    var titleH = titleLines.length * titleSize * 1.12, gapAfterTitle = 40;
    var gapAfterBody = 36;
    var sourceH = sourceLines.length * sourceSize * 1.45;
    var footerH = 26 * 1.4;                   // the address line

    var height = PAD + brandH + gapAfterBrand + titleH + gapAfterTitle +
                 body.height + gapAfterBody + sourceH + 24 + footerH + PAD;

    return {
      height: height, body: body, titleSize: titleSize, titleLines: titleLines,
      sourceSize: sourceSize, sourceLines: sourceLines,
      brandH: brandH, gapAfterBrand: gapAfterBrand, titleH: titleH,
      gapAfterTitle: gapAfterTitle, gapAfterBody: gapAfterBody, sourceH: sourceH,
      footerH: footerH
    };
  }

  // The logo and "Purevesting" at (x, y). At size 1 the logo is 56
  // pixels and the name 40.
  function drawBrand(ctx, x, y, size) {
    var logo = 56 * size, name = 40 * size, gap = 16 * size;
    ctx.textBaseline = 'top';
    if (LOGO.complete && LOGO.naturalWidth) ctx.drawImage(LOGO, x, y, logo, logo);
    ctx.font = font(800, name, FONT.display);
    ctx.fillStyle = C.ink;
    ctx.fillText('Purevesting', x + logo + gap, y + 8 * size);

    // The green dot after the name, as in the site header: sitting on the
    // baseline like a full stop. alphabeticBaseline says how far below the
    // top of the text the baseline is; 31 is the same figure for browsers
    // too old to report it.
    var wordmark = ctx.measureText('Purevesting');
    var drop = typeof wordmark.alphabeticBaseline === 'number' ? -wordmark.alphabeticBaseline : 31 * size;
    var dot = name * 0.13;
    ctx.fillStyle = C.green;
    ctx.beginPath();
    ctx.arc(x + logo + gap + wordmark.width + name * 0.06 + dot, y + 8 * size + drop - dot, dot, 0, 2 * Math.PI);
    ctx.fill();
  }

  function drawCard(card) {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');

    // Find the largest scale at which everything fits in MAX_H.
    var scales = card.scales;
    var L;
    for (var i = 0; i < scales.length; i++) {
      L = layoutCard(ctx, card, scales[i]);
      if (L.height <= MAX_H && L.body.fits !== false) break;
    }
    // Still too tall at the smallest size: let the table drop rows.
    if (L.height > MAX_H && card.fitRows) {
      card.fitRows(ctx, scales[scales.length - 1], L.body.height - (L.height - MAX_H));
      L = layoutCard(ctx, card, scales[scales.length - 1]);
    }

    var H = Math.max(MIN_H, Math.min(MAX_H, Math.ceil(L.height)));
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';

    // Background
    ctx.fillStyle = C.mist;
    ctx.fillRect(0, 0, W, H);

    // Logo and name
    var y = PAD;
    drawBrand(ctx, PAD, y, 1);
    y += L.brandH + L.gapAfterBrand;

    // Heading
    ctx.font = font(800, L.titleSize, FONT.display);
    L.titleLines.forEach(function (line) {
      var x = PAD;
      line.forEach(function (p) {
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, x, y);
        x += ctx.measureText(p.text).width;
      });
      y += L.titleSize * 1.12;
    });
    y += L.gapAfterTitle;

    // The content
    L.body.draw(ctx, PAD, y);
    y += L.body.height + L.gapAfterBody;

    // Source, then the page address pinned to the bottom
    ctx.font = font(400, L.sourceSize, FONT.body);
    ctx.fillStyle = C.ink3;
    L.sourceLines.forEach(function (line) {
      ctx.fillText(line, PAD, y);
      y += L.sourceSize * 1.45;
    });

    var footerY = H - PAD - L.footerH;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, footerY - 20);
    ctx.lineTo(W - PAD, footerY - 20);
    ctx.stroke();
    ctx.font = font(700, 26, FONT.body);
    ctx.fillStyle = C.greenDeep;
    ctx.fillText(card.address, PAD, footerY);

    return canvas;
  }

  // The content of an answer box: its text on the pale blue
  // panel with the sky-blue line the site uses for answers.
  function answerBody(text) {
    return function (ctx, s) {
      var size = 36 * s, lh = size * 1.5, padIn = 44 * s;
      ctx.font = font(400, size, FONT.body);
      var lines = wrap(ctx, text, INNER - padIn * 2);
      var height = lines.length * lh + padIn * 2;
      return {
        height: height,
        draw: function (ctx, x, y) {
          ctx.fillStyle = C.skyTint;
          roundRect(ctx, x, y, INNER, height, 24);
          ctx.fill();
          ctx.strokeStyle = C.sky;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.font = font(400, size, FONT.body);
          ctx.fillStyle = C.ink;
          lines.forEach(function (line, i) {
            ctx.fillText(line, x + padIn, y + padIn + i * lh + (lh - size) / 2);
          });
        }
      };
    };
  }

  // The content of a table: header row, then each row, with column widths
  // worked out from how much text each column holds.
  function tableBody(data) {
    var keep = data.rows.length;       // rows shown; fitRows() can lower it

    function layout(ctx, s) {
      var cellSize = 28 * s, noteSize = 21 * s, headSize = 23 * s;
      var padX = 18 * s, padY = 16 * s, lhCell = cellSize * 1.35, lhNote = noteSize * 1.4;
      var cols = Math.max(data.head.length, data.rows[0].length);
      var rows = data.rows.slice(0, keep);

      function cellFont(cell, col) {
        if (cell.num) return font(400, cellSize, FONT.mono);
        return font(col === 0 ? 600 : 400, cellSize, FONT.body);
      }

      // Narrowest and widest each column could sensibly be.
      var minW = [], maxW = [];
      for (var c = 0; c < cols; c++) { minW[c] = 0; maxW[c] = 0; }
      function consider(text, fnt, c) {
        ctx.font = fnt;
        var longestWord = 0;
        clean(text).split(' ').forEach(function (w) {
          longestWord = Math.max(longestWord, ctx.measureText(w).width);
        });
        minW[c] = Math.max(minW[c], Math.min(longestWord, INNER * 0.45) + padX * 2);
        maxW[c] = Math.max(maxW[c], ctx.measureText(clean(text)).width + padX * 2);
      }
      data.head.forEach(function (t, c) { consider(t, font(600, headSize, FONT.body), c); });
      rows.forEach(function (row) {
        row.forEach(function (cell, c) {
          if (cell.chip) {
            // A chip never wraps, so its column must fit the whole pill.
            ctx.font = cellFont(cell, c);
            var pill = ctx.measureText(cell.text).width + 24 * s + padX * 2;
            minW[c] = Math.max(minW[c], pill);
            maxW[c] = Math.max(maxW[c], pill);
          } else {
            consider(cell.text, cellFont(cell, c), c);
          }
          if (cell.note) consider(cell.note, font(400, noteSize, FONT.body), c);
        });
      });

      // Share out the width: every column gets its minimum, and the spare
      // room goes to the columns with the most text.
      var sumMin = 0, sumMax = 0;
      for (c = 0; c < cols; c++) { sumMin += minW[c]; sumMax += maxW[c]; }
      var widths = [];
      for (c = 0; c < cols; c++) {
        if (sumMax <= INNER) {
          widths[c] = maxW[c] * INNER / sumMax;
        } else {
          var flex = sumMax - sumMin;
          widths[c] = minW[c] + (flex ? (maxW[c] - minW[c]) * (INNER - sumMin) / flex : 0);
        }
      }
      var fits = sumMin <= INNER;

      // Wrap every cell and work out each row's height.
      ctx.font = font(600, headSize, FONT.body);
      var headLines = data.head.map(function (t, c) { return wrap(ctx, t, widths[c] - padX * 2); });
      var headH = padY * 2 + Math.max.apply(null, headLines.map(function (l) { return l.length; }).concat([1])) * headSize * 1.3;

      var laid = rows.map(function (row) {
        var cells = row.map(function (cell, c) {
          ctx.font = cellFont(cell, c);
          var lines = cell.chip ? [cell.text] : wrap(ctx, cell.text, widths[c] - padX * 2);
          ctx.font = font(400, noteSize, FONT.body);
          var notes = cell.note ? wrap(ctx, cell.note, widths[c] - padX * 2) : [];
          var h = lines.length * lhCell + (notes.length ? 6 + notes.length * lhNote : 0);
          return { cell: cell, lines: lines, notes: notes, h: h };
        });
        var rowH = padY * 2 + Math.max.apply(null, cells.map(function (x) { return x.h; }));
        return { cells: cells, h: rowH };
      });

      var height = headH + laid.reduce(function (sum, r) { return sum + r.h; }, 0);
      var more = data.rows.length - rows.length;
      if (more > 0) height += lhCell + padY * 2;

      return {
        fits: fits, height: height,
        draw: function (ctx, x, y) {
          ctx.fillStyle = C.white;
          roundRect(ctx, x, y, INNER, height, 16);
          ctx.fill();
          ctx.strokeStyle = C.line;
          ctx.lineWidth = 2;
          ctx.stroke();

          var cx, cy = y;

          // Header row
          ctx.font = font(600, headSize, FONT.body);
          ctx.fillStyle = C.ink3;
          cx = x;
          headLines.forEach(function (lines, c) {
            var right = rows.length && rows[0][c] && rows[0][c].num;
            lines.forEach(function (line, i) {
              var tx = right ? cx + widths[c] - padX - ctx.measureText(line).width : cx + padX;
              ctx.fillText(line, tx, cy + padY + i * headSize * 1.3);
            });
            cx += widths[c];
          });
          cy += headH;

          // Body rows, each with a line above it
          laid.forEach(function (row) {
            ctx.strokeStyle = C.line;
            ctx.beginPath();
            ctx.moveTo(x, cy);
            ctx.lineTo(x + INNER, cy);
            ctx.stroke();

            cx = x;
            row.cells.forEach(function (lc, c) {
              var cell = lc.cell, ty = cy + padY;
              ctx.font = cellFont(cell, c);

              if (cell.chip) {
                // Pass / fail chip: a pill with the symbol and the word,
                // never colour alone.
                var tw = ctx.measureText(cell.text).width;
                var ph = cellSize * 1.35, pw = tw + 24 * s;
                roundRect(ctx, cx + padX, ty, pw, ph, ph / 2);
                ctx.fillStyle = cell.chip === 'pass' ? C.greenTint : C.mist;
                ctx.fill();
                if (cell.chip !== 'pass') { ctx.strokeStyle = C.line; ctx.stroke(); }
                ctx.fillStyle = cell.chip === 'pass' ? C.greenInk : C.ink2;
                ctx.fillText(cell.text, cx + padX + 12 * s, ty + (ph - cellSize) / 2);
              } else {
                ctx.fillStyle = C.ink;
                lc.lines.forEach(function (line, i) {
                  var tx = cell.num ? cx + widths[c] - padX - ctx.measureText(line).width : cx + padX;
                  ctx.fillText(line, tx, ty + i * lhCell + (lhCell - cellSize) / 2);
                });
              }

              if (lc.notes.length) {
                ctx.font = font(400, noteSize, FONT.body);
                ctx.fillStyle = C.ink3;
                var ny = ty + lc.lines.length * lhCell + 6;
                lc.notes.forEach(function (line, i) {
                  ctx.fillText(line, cx + padX, ny + i * lhNote);
                });
              }
              cx += widths[c];
            });
            cy += row.h;
          });

          // "…and N more rows" when the table had to be cut short
          if (more > 0) {
            ctx.strokeStyle = C.line;
            ctx.beginPath();
            ctx.moveTo(x, cy);
            ctx.lineTo(x + INNER, cy);
            ctx.stroke();
            ctx.font = font(600, cellSize, FONT.body);
            ctx.fillStyle = C.ink3;
            ctx.fillText('…and ' + more + ' more row' + (more > 1 ? 's' : '') + ' on the page',
                         x + padX, cy + padY + (lhCell - cellSize) / 2);
          }
        }
      };
    }

    return {
      body: layout,
      fitRows: function (ctx, s, room) {
        while (keep > 1 && layout(ctx, s).height > room) keep--;
      }
    };
  }


  /* 5. SHARING =========================================================== */

  // Can this browser share picture files (most phones can)? Checked once.
  var CAN_SHARE_FILES = (function () {
    try {
      var test = new File([new Uint8Array(1)], 'test.png', { type: 'image/png' });
      return !!(navigator.canShare && navigator.canShare({ files: [test] }));
    } catch (e) {
      return false;
    }
  })();

  // The picture as a file. Done without waiting on anything, because a
  // phone only lets a page open the share sheet straight after a tap.
  function canvasToFile(canvas, name) {
    var data = atob(canvas.toDataURL('image/png').split(',')[1]);
    var bytes = new Uint8Array(data.length);
    for (var i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
    return new File([bytes], name, { type: 'image/png' });
  }

  function download(file) {
    var url = URL.createObjectURL(file);
    var a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function share(card, fileName) {
    shareFile(canvasToFile(drawCard(card), fileName), document.title, 'https://' + card.address);
  }

  // Opens the share sheet with one picture, or downloads it on a computer.
  function shareFile(file, title, text) {
    if (!CAN_SHARE_FILES) return download(file);
    try {
      navigator.share({ files: [file], title: title, text: text })
        .catch(function (err) {
          // Closing the share sheet isn't an error. Anything else: download.
          if (err && err.name !== 'AbortError') download(file);
        });
    } catch (e) {
      download(file);
    }
  }

  // "purevesting-instruments-epf-2.png"
  function fileName(n) {
    var slug = location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';
    return 'purevesting-' + slug + '-' + n + '.png';
  }


  /* 6. START-UP ========================================================== */

  function addButton(after, onClick) {
    var row = document.createElement('div');
    row.className = 'share-row';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'share-button';
    button.textContent = CAN_SHARE_FILES ? 'Share as image' : 'Download as image';
    button.addEventListener('click', onClick);
    row.appendChild(button);
    after.parentNode.insertBefore(row, after.nextSibling);
  }

  // One button, under the page's main answer: the first answer box. No
  // other answer box and no table gets one (MAS, 6 Nov 2026).
  // An answer drawn as a picture (the instrument pages' two side-by-side
  // parts) carries its answer as plain sentences in data-share-text, so
  // the shared picture reads as sentences, not as a jumble of labels.
  // An answer box with data-no-share gets no button (/interest-to-give-away/,
  // where the box is not the page's main answer).
  function start() {
    var box = document.querySelector('.answer:not([data-no-share])');
    if (!box) return;
    addButton(box, function () {
      share({
        titlePieces: headingPieces(),
        titleSize: 60,
        scales: ANSWER_SCALES,
        body: answerBody(box.getAttribute('data-share-text') || textOf(box)),
        source: lastUpdated(),
        address: pageAddress()
      }, fileName(1));
    });
  }

  // Wait for the fonts and the logo, so the very first card is drawn with
  // them. If either fails to load, start anyway with fallbacks. (Every
  // page already loads both fonts and the logo, so this costs nothing.)
  var ready = [
    document.fonts.load('800 40px "Bricolage Grotesque"'),
    document.fonts.load('400 30px "Plus Jakarta Sans"'),
    document.fonts.load('600 30px "Plus Jakarta Sans"'),
    document.fonts.load('700 30px "Plus Jakarta Sans"'),
    new Promise(function (resolve) {
      LOGO.onload = LOGO.onerror = resolve;
      LOGO.src = '/assets/img/logo.svg';
    })
  ];
  var allReady = Promise.all(ready.map(function (p) { return p.catch(function () {}); }));
  allReady.then(start);


  /* 7. THE ZAKAT PICTURE =================================================
     Shows on: the zakat calculator, when Share is tapped.
     One picture: the white page, a pale gold circle, the logo and name,
     "I worked out my zakat." and, in green, "Have you?", a few squares
     (gold, green and grey, like the home page's squares), the amount only
     if asked for, and purevesting.com/zakat at the bottom. The same parts
     in all three sizes; only where they sit changes:
       wide   — the words on the left, the squares on the right;
       square — the squares above the words;
       story  — the same, bigger, kept clear of the top and bottom of the
                screen, where Status and Stories put their own buttons. */

  // Where things sit in each size. pad: the space at the edges; top and
  // bottom: the space kept clear at the top and bottom; title: the size
  // of the two lines; squares: how many across and down, their size and
  // the gap between them.
  var ZAKAT_LAYOUT = {
    wide:   { pad: 64, top: 64, bottom: 56, brand: 1, title: 66, amount: 60,
              squares: { across: 4, down: 4, size: 50, gap: 14 } },
    square: { pad: 84, top: 84, bottom: 76, brand: 1.15, title: 96, amount: 84,
              squares: { across: 6, down: 2, size: 64, gap: 16 } },
    story:  { pad: 96, top: 230, bottom: 270, brand: 1.4, title: 116, amount: 100,
              squares: { across: 5, down: 4, size: 96, gap: 22 } }
  };

  // The colour of each square, in reading order: g gold, G green, l grey.
  var SQUARE_COLOURS = 'gGlgGgllGgGlgglGlgGgGlgl';

  function drawSquares(ctx, x, y, layout) {
    var sq = layout.squares;
    var colours = { g: C.goldDeep, G: C.green, l: C.line };
    for (var row = 0; row < sq.down; row++) {
      for (var col = 0; col < sq.across; col++) {
        var which = SQUARE_COLOURS.charAt((row * sq.across + col) % SQUARE_COLOURS.length);
        ctx.fillStyle = colours[which];
        roundRect(ctx, x + col * (sq.size + sq.gap), y + row * (sq.size + sq.gap), sq.size, sq.size, sq.size * 0.2);
        ctx.fill();
      }
    }
  }

  function squaresWidth(layout) {
    var sq = layout.squares;
    return sq.across * sq.size + (sq.across - 1) * sq.gap;
  }

  function squaresHeight(layout) {
    var sq = layout.squares;
    return sq.down * sq.size + (sq.down - 1) * sq.gap;
  }

  // The amount on a white panel with a gold edge (as the calculator's
  // answer card), only when the visitor asked for it. The figure shrinks
  // until it fits on one line.
  function amountPanel(ctx, words, layout, width) {
    var edge = 10, padIn = layout.amount * 0.45;
    var labelSize = layout.amount * 0.42;
    var size = layout.amount;
    ctx.font = font(800, size, FONT.body);
    while (size > 24 && ctx.measureText(words.amount).width > width - edge - padIn * 2) {
      size -= 2;
      ctx.font = font(800, size, FONT.body);
    }
    var height = padIn * 2 + labelSize * 1.3 + size * 1.15;
    return {
      height: height,
      draw: function (x, y) {
        ctx.fillStyle = C.white;
        roundRect(ctx, x, y, width, height, 18);
        ctx.fill();
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = C.goldDeep;
        ctx.fillRect(x, y + 10, edge, height - 20);
        ctx.font = font(700, labelSize, FONT.body);
        ctx.fillStyle = C.goldInk;
        ctx.fillText(words.amountLabel, x + padIn, y + padIn);
        ctx.font = font(800, size, FONT.body);
        ctx.fillStyle = C.ink;
        ctx.fillText(words.amount, x + padIn, y + padIn + labelSize * 1.3);
      }
    };
  }

  // Draws one zakat picture and gives back the canvas.
  // sizeName: 'wide', 'square' or 'story'. amountWords: the amount as the
  // page writes it ("₹2,500", or "₹1,800 to ₹2,500"). showAmount: true
  // only when "Show my amount" is on.
  function drawZakatPicture(sizeName, amountWords, showAmount) {
    var size = ShareCardWords.ZAKAT_SIZES[sizeName] || ShareCardWords.ZAKAT_SIZES.wide;
    var base = ZAKAT_LAYOUT[sizeName] || ZAKAT_LAYOUT.wide;
    // A copy, so dropping a row of squares (below) never changes the
    // settings for the next picture.
    var layout = JSON.parse(JSON.stringify(base));
    var words = ShareCardWords.zakatWords(amountWords, showAmount);
    var W2 = size.width, H2 = size.height, pad = layout.pad;

    var canvas = document.createElement('canvas');
    canvas.width = W2;
    canvas.height = H2;
    var ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';

    // The white page, and a pale gold circle in the top right corner.
    ctx.fillStyle = C.mist;
    ctx.fillRect(0, 0, W2, H2);
    ctx.fillStyle = C.goldTint;
    ctx.beginPath();
    ctx.arc(W2 - pad * 0.6, pad * 0.6, Math.min(W2, H2) * 0.42, 0, 2 * Math.PI);
    ctx.fill();

    // The logo and name, top left.
    drawBrand(ctx, pad, layout.top, layout.brand);
    var brandBottom = layout.top + 56 * layout.brand;

    // The address at the bottom, with a thin line above it.
    var addressSize = Math.round(layout.title * 0.4);
    var addressY = H2 - layout.bottom - addressSize * 1.2;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, addressY - addressSize * 0.8);
    ctx.lineTo(W2 - pad, addressY - addressSize * 0.8);
    ctx.stroke();
    ctx.font = font(700, addressSize, FONT.body);
    ctx.fillStyle = C.greenDeep;
    ctx.fillText(words.address, pad, addressY);

    // The width the words may take: beside the squares on a wide
    // picture, the whole width otherwise.
    var wide = sizeName === 'wide';
    var textWidth = wide ? W2 - pad * 3 - squaresWidth(layout) : W2 - pad * 2;

    // The two lines, each wrapped to that width.
    ctx.font = font(800, layout.title, FONT.display);
    var lineH = layout.title * 1.08;
    var first = wrap(ctx, words.firstLine, textWidth);
    var second = wrap(ctx, words.secondLine, textWidth);
    var titleH = (first.length + second.length) * lineH;

    var panel = words.amount ? amountPanel(ctx, words, layout, Math.min(textWidth, W2 - pad * 2)) : null;
    var gap = layout.title * 0.5;

    // Everything between the logo and the address is centred in that
    // space, top to bottom.
    var spaceTop = brandBottom + gap;
    var spaceBottom = addressY - addressSize * 0.8 - gap;
    var room = spaceBottom - spaceTop;
    var blockH = titleH + (panel ? gap + panel.height : 0);
    if (!wide) {
      // With the amount there may be too little room: the squares give
      // way, a row at a time (one row always stays).
      while (layout.squares.down > 1 && blockH + squaresHeight(layout) + gap * 1.4 > room) {
        layout.squares.down -= 1;
      }
      blockH += squaresHeight(layout) + gap * 1.4;
    }
    var y = spaceTop + Math.max(0, (room - blockH) / 2);

    if (wide) {
      var sqY = spaceTop + Math.max(0, (spaceBottom - spaceTop - squaresHeight(layout)) / 2);
      drawSquares(ctx, W2 - pad - squaresWidth(layout), sqY, layout);
    } else {
      drawSquares(ctx, pad, y, layout);
      y += squaresHeight(layout) + gap * 1.4;
    }

    ctx.font = font(800, layout.title, FONT.display);
    ctx.fillStyle = C.ink;
    first.forEach(function (line) { ctx.fillText(line, pad, y); y += lineH; });
    ctx.fillStyle = C.green;
    second.forEach(function (line) { ctx.fillText(line, pad, y); y += lineH; });

    if (panel) panel.draw(pad, y + gap);
    return canvas;
  }

  // Shares one zakat picture (or downloads it on a computer). Call it
  // straight from a tap: a phone opens the share sheet only then.
  function shareZakatPicture(sizeName, amountWords, showAmount) {
    var canvas = drawZakatPicture(sizeName, amountWords, showAmount);
    var file = canvasToFile(canvas, 'purevesting-zakat-' + sizeName + '.png');
    shareFile(file, 'Zakat calculator', 'I worked out my zakat. Have you? https://purevesting.com/zakat');
  }


  /* 8. THE DEBT PICTURE ==================================================
     Shows on: the debt planner, when Share is tapped.
     One picture, never with an amount: the white page, a pale blue circle,
     the logo and name, "I made my plan" and, in green, "to be
     debt-free.", a few squares that fill with green as loans close (grey,
     then pale green, then green), and purevesting.com/debt-planner at the
     bottom. The same three sizes and the same places as the zakat picture
     (section 7), so it sits the same way in WhatsApp, Instagram and
     Stories. It takes no amount, so none can get in. */

  function drawDebtSquares(ctx, x, y, layout) {
    var sq = layout.squares;
    var colours = ShareCardWords.debtSquares(sq.across * sq.down);
    var paint = { l: C.line, t: C.greenTint, G: C.green };
    for (var row = 0; row < sq.down; row++) {
      for (var col = 0; col < sq.across; col++) {
        ctx.fillStyle = paint[colours.charAt(row * sq.across + col)];
        roundRect(ctx, x + col * (sq.size + sq.gap), y + row * (sq.size + sq.gap), sq.size, sq.size, sq.size * 0.2);
        ctx.fill();
      }
    }
  }

  // Draws one debt picture and gives back the canvas.
  // sizeName: 'wide', 'square' or 'story'.
  function drawDebtPicture(sizeName) {
    var size = ShareCardWords.ZAKAT_SIZES[sizeName] || ShareCardWords.ZAKAT_SIZES.wide;   // the same three sizes
    var layout = ZAKAT_LAYOUT[sizeName] || ZAKAT_LAYOUT.wide;
    var words = ShareCardWords.debtWords();
    var W2 = size.width, H2 = size.height, pad = layout.pad;

    var canvas = document.createElement('canvas');
    canvas.width = W2;
    canvas.height = H2;
    var ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';

    // The white page, and a pale blue circle in the top right corner.
    ctx.fillStyle = C.mist;
    ctx.fillRect(0, 0, W2, H2);
    ctx.fillStyle = C.skyTint;
    ctx.beginPath();
    ctx.arc(W2 - pad * 0.6, pad * 0.6, Math.min(W2, H2) * 0.42, 0, 2 * Math.PI);
    ctx.fill();

    // The logo and name, top left.
    drawBrand(ctx, pad, layout.top, layout.brand);
    var brandBottom = layout.top + 56 * layout.brand;

    // The address at the bottom, with a thin line above it.
    var addressSize = Math.round(layout.title * 0.4);
    var addressY = H2 - layout.bottom - addressSize * 1.2;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, addressY - addressSize * 0.8);
    ctx.lineTo(W2 - pad, addressY - addressSize * 0.8);
    ctx.stroke();
    ctx.font = font(700, addressSize, FONT.body);
    ctx.fillStyle = C.greenDeep;
    ctx.fillText(words.address, pad, addressY);

    // The width the words may take: beside the squares on a wide picture,
    // the whole width otherwise.
    var wide = sizeName === 'wide';
    var textWidth = wide ? W2 - pad * 3 - squaresWidth(layout) : W2 - pad * 2;

    // The two lines, each wrapped to that width.
    ctx.font = font(800, layout.title, FONT.display);
    var lineH = layout.title * 1.08;
    var first = wrap(ctx, words.firstLine, textWidth);
    var second = wrap(ctx, words.secondLine, textWidth);
    var titleH = (first.length + second.length) * lineH;
    var gap = layout.title * 0.5;

    // Everything between the logo and the address is centred in that
    // space, top to bottom.
    var spaceTop = brandBottom + gap;
    var spaceBottom = addressY - addressSize * 0.8 - gap;
    var room = spaceBottom - spaceTop;
    var blockH = titleH + (wide ? 0 : squaresHeight(layout) + gap * 1.4);
    var y = spaceTop + Math.max(0, (room - blockH) / 2);

    if (wide) {
      var sqY = spaceTop + Math.max(0, (room - squaresHeight(layout)) / 2);
      drawDebtSquares(ctx, W2 - pad - squaresWidth(layout), sqY, layout);
    } else {
      drawDebtSquares(ctx, pad, y, layout);
      y += squaresHeight(layout) + gap * 1.4;
    }

    ctx.font = font(800, layout.title, FONT.display);
    ctx.fillStyle = C.ink;
    first.forEach(function (line) { ctx.fillText(line, pad, y); y += lineH; });
    ctx.fillStyle = C.green;
    second.forEach(function (line) { ctx.fillText(line, pad, y); y += lineH; });

    return canvas;
  }

  // Shares one debt picture (or downloads it on a computer). Call it
  // straight from a tap: a phone opens the share sheet only then.
  function shareDebtPicture(sizeName) {
    var canvas = drawDebtPicture(sizeName);
    var file = canvasToFile(canvas, 'purevesting-debt-plan-' + sizeName + '.png');
    shareFile(file, 'Debt planner', ShareCardWords.debtWords().shareText);
  }


  /* 9. THE COMPANY CHECK'S PICTURE =======================================
     Shows on: /check-a-stock/, when Share is tapped.
     The logo and name, the line above the cards, the six bars in two
     groups (side by side on a wide picture, one under the other on the
     tall ones), and purevesting.com/check-a-stock at the bottom. Each bar
     is drawn as on the page, with its limit as a dark line. */

  // Sizes in each picture. head: the line at the top; name: a group's
  // name; text: the words of a bar; track: its thickness; row: the height
  // of one bar with its words; across: groups side by side.
  var SCREEN_LAYOUT = {
    wide:   { pad: 64, top: 48, bottom: 44, brand: 0.9, head: 46, name: 28, text: 22, track: 16, row: 80, address: 26, across: 2 },
    square: { pad: 84, top: 68, bottom: 60, brand: 1.05, head: 58, name: 36, text: 28, track: 20, row: 88, address: 34, across: 1 },
    story:  { pad: 96, top: 230, bottom: 270, brand: 1.4, head: 76, name: 46, text: 34, track: 26, row: 126, address: 44, across: 1 }
  };

  // One bar: its name and limit on the left, the figure and "Within" or
  // "Over" on the right, and the track under them with the limit's line.
  function drawScreenBar(ctx, x, y, width, words, bar, layout) {
    var text = layout.text;
    ctx.font = font(700, text, FONT.body);
    ctx.fillStyle = C.ink;
    ctx.fillText(words.name, x, y);
    var nameWidth = ctx.measureText(words.name).width;

    var answer = bar.value + (bar.within === null ? '' : (bar.within ? '  ✓ Within' : '  ✗ Over'));
    ctx.textAlign = 'right';
    ctx.font = font(800, text, FONT.body);
    ctx.fillStyle = bar.within === true ? C.greenDeep : C.ink;
    ctx.fillText(answer, x + width, y);
    ctx.textAlign = 'left';
    var answerWidth = ctx.measureText(answer).width;

    // The limit in words, unless a very long figure leaves no room for it.
    ctx.font = font(400, text * 0.86, FONT.body);
    ctx.fillStyle = C.ink2;
    if (nameWidth + ctx.measureText(words.limit).width + answerWidth + text * 0.9 < width) {
      ctx.fillText(words.limit, x + nameWidth + text * 0.45, y + text * 0.12);
    }

    var trackY = y + text * 1.65, thick = layout.track;
    ctx.fillStyle = C.skyTint;
    roundRect(ctx, x, trackY, width, thick, thick / 2);
    ctx.fill();
    if (bar.length > 0) {
      ctx.fillStyle = C.sky;
      roundRect(ctx, x, trackY, Math.max(thick, width * bar.length / 100), thick, thick / 2);
      ctx.fill();
    }
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + width * bar.limitAt / 100 - 2, trackY - 6, 4, thick + 12);
  }

  // Draws one picture and gives back the canvas. headline: the line above
  // the cards. bars: one { id, value, within, length, limitAt } per check.
  function drawScreenPicture(sizeName, headline, bars) {
    var size = ShareCardWords.ZAKAT_SIZES[sizeName] || ShareCardWords.ZAKAT_SIZES.wide;   // the same three sizes
    var layout = SCREEN_LAYOUT[sizeName] || SCREEN_LAYOUT.wide;
    var words = ShareCardWords.screenWords();
    var pad = layout.pad, inner = size.width - pad * 2;

    var canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    var ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, size.width, size.height);

    drawBrand(ctx, pad, layout.top, layout.brand);
    var addressY = size.height - layout.bottom - layout.address * 1.2;
    ctx.font = font(700, layout.address, FONT.body);
    ctx.fillStyle = C.greenDeep;
    ctx.fillText(words.address, pad, addressY);

    // Everything between the logo and the address, centred in that space.
    ctx.font = font(800, layout.head, FONT.display);
    var lines = wrap(ctx, headline, inner);
    var lineH = layout.head * 1.12;
    var groupH = layout.name * 1.7 + layout.row * 3;
    var groupsDown = words.cards.length / layout.across;
    var blockH = lines.length * lineH + layout.head * 0.55 + groupH * groupsDown + layout.name * (groupsDown - 1) * 0.6;
    var spaceTop = layout.top + 56 * layout.brand;
    var y = spaceTop + Math.max(layout.head * 0.4, (addressY - spaceTop - blockH) / 2);

    ctx.fillStyle = C.ink;
    lines.forEach(function (line) { ctx.fillText(line, pad, y); y += lineH; });
    y += layout.head * 0.55;

    var gutter = 56;
    var groupW = layout.across === 2 ? (inner - gutter) / 2 : inner;
    words.cards.forEach(function (card, index) {
      var x = pad + (layout.across === 2 ? index * (groupW + gutter) : 0);
      var top = y + (layout.across === 2 ? 0 : index * (groupH + layout.name * 0.6));
      ctx.font = font(800, layout.name, FONT.display);
      ctx.fillStyle = C.skyInk;
      ctx.fillText(card.name, x, top);
      card.bars.forEach(function (barWords, place) {
        var bar = bars.filter(function (one) { return one.id === barWords.id; })[0];
        if (bar) drawScreenBar(ctx, x, top + layout.name * 1.7 + place * layout.row, groupW, barWords, bar, layout);
      });
    });
    return canvas;
  }

  // Shares one picture (or downloads it on a computer). Call it straight
  // from a tap: a phone opens the share sheet only then.
  function shareScreenPicture(sizeName, headline, bars) {
    var file = canvasToFile(drawScreenPicture(sizeName, headline, bars), 'purevesting-company-check-' + sizeName + '.png');
    shareFile(file, 'Check a company yourself', ShareCardWords.screenWords().shareText);
  }


  /* 10. THE "MY STOCKS" PICTURE ==========================================
     Shows on: /check-my-stocks/, when Share is tapped.
     The logo and name, the line, one square per company (green for on the
     list, grey for not, a dashed outline for "don't know yet"), what the
     colours mean, the source with its date, and the page's address. */

  // Sizes in each picture. head: the line; square: the biggest a square may
  // be; text: the words under the squares; address: the page's address.
  var STOCKS_LAYOUT = {
    wide:   { pad: 64, top: 48, bottom: 44, brand: 0.9, head: 62, square: 76, text: 24, address: 26 },
    square: { pad: 84, top: 72, bottom: 64, brand: 1.05, head: 84, square: 116, text: 32, address: 34 },
    story:  { pad: 96, top: 230, bottom: 270, brand: 1.4, head: 104, square: 140, text: 40, address: 44 }
  };

  // The biggest square that lets `count` of them fit in the space.
  function squareSize(count, width, height, biggest) {
    var size = biggest;
    while (size > 6) {
      var step = size * 1.2;                                     // a square and its gap
      var across = Math.max(1, Math.floor((width + size * 0.2) / step));
      if (Math.ceil(count / across) * step - size * 0.2 <= height) break;
      size -= 1;
    }
    return size;
  }

  // One square, or one small one in the key under them.
  function drawStocksSquare(ctx, x, y, size, kind) {
    roundRect(ctx, x, y, size, size, size * 0.2);
    ctx.fillStyle = kind === 'on' ? C.green : (kind === 'off' ? C.steelLight : C.white);
    ctx.fill();
    if (kind !== 'unknown') return;
    var line = Math.max(2, size * 0.05);
    ctx.save();
    roundRect(ctx, x + line / 2, y + line / 2, size - line, size - line, size * 0.18);
    ctx.strokeStyle = C.ink3;
    ctx.lineWidth = line;
    ctx.setLineDash([size * 0.14, size * 0.1]);
    ctx.stroke();
    ctx.restore();
  }

  // Draws one picture and gives back the canvas. about: { line, source, on,
  // off, unknown }: two lines of words and three counts.
  function drawStocksPicture(sizeName, about) {
    var size = ShareCardWords.ZAKAT_SIZES[sizeName] || ShareCardWords.ZAKAT_SIZES.wide;   // the same three sizes
    var layout = STOCKS_LAYOUT[sizeName] || STOCKS_LAYOUT.wide;
    var words = ShareCardWords.stocksWords(about);
    var pad = layout.pad, inner = size.width - pad * 2, text = layout.text;

    var canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    var ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, size.width, size.height);

    drawBrand(ctx, pad, layout.top, layout.brand);
    var addressY = size.height - layout.bottom - layout.address * 1.2;
    ctx.font = font(700, layout.address, FONT.body);
    ctx.fillStyle = C.greenDeep;
    ctx.fillText(words.address, pad, addressY);

    // The space between the logo and the address, and what goes in it.
    ctx.font = font(800, layout.head, FONT.display);
    var lines = wrap(ctx, about.line, inner);
    for (var narrow = inner; narrow > inner / 2; narrow -= 20) {   // lines of about the same length, so no word is left alone
      var evener = wrap(ctx, about.line, narrow);
      if (evener.length > lines.length) break;
      lines = evener;
    }
    var headH = lines.length * layout.head * 1.1, gap = layout.head * 0.45;
    ctx.font = font(700, text, FONT.body);
    var keyX = 0, keyLine = 0;                                   // where each part of the key goes; a full line starts a new one
    var key = words.key.map(function (part) {
      var line = part.count + ' ' + part.words, wide = text * 1.4 + ctx.measureText(line).width;
      if (keyX && keyX + wide > inner) { keyX = 0; keyLine += 1; }
      var place = { kind: part.kind, line: line, x: pad + keyX, down: keyLine * text * 1.6 };
      keyX += wide + text * 1.2;
      return place;
    });
    var keyH = (keyLine + 1) * text * 1.6;
    var wordsH = gap + keyH + text * 1.5;                        // the key, then the source
    var spaceTop = layout.top + 56 * layout.brand + gap * 0.8;
    var room = addressY - gap * 0.8 - spaceTop;
    var count = about.on + about.off + about.unknown;
    var square = squareSize(count, inner, room - headH - gap - wordsH, layout.square);
    var step = square * 1.2;
    var across = Math.max(1, Math.floor((inner + square * 0.2) / step));
    var squaresH = Math.ceil(count / across) * step - square * 0.2;
    var y = spaceTop + Math.max(0, (room - headH - gap - squaresH - wordsH) / 2);

    ctx.font = font(800, layout.head, FONT.display);
    ctx.fillStyle = C.ink;
    lines.forEach(function (line) { ctx.fillText(line, pad, y); y += layout.head * 1.1; });
    y += gap;

    for (var i = 0; i < count; i++) {
      var kind = i < about.on ? 'on' : (i < about.on + about.off ? 'off' : 'unknown');
      drawStocksSquare(ctx, pad + (i % across) * step, y + Math.floor(i / across) * step, square, kind);
    }
    y += squaresH + gap;

    // The key: a small square, then "3 on the list".
    ctx.font = font(700, text, FONT.body);
    key.forEach(function (part) {
      drawStocksSquare(ctx, part.x, y + part.down + text * 0.1, text, part.kind);
      ctx.fillStyle = C.ink;
      ctx.fillText(part.line, part.x + text * 1.4, y + part.down);
    });
    y += keyH;
    ctx.font = font(400, text * 0.86, FONT.body);
    ctx.fillStyle = C.ink2;
    ctx.fillText(about.source, pad, y);
    return canvas;
  }

  // Shares one picture (or downloads it on a computer). Call it straight
  // from a tap: a phone opens the share sheet only then.
  function shareStocksPicture(sizeName, about) {
    var file = canvasToFile(drawStocksPicture(sizeName, about), 'purevesting-my-stocks-' + sizeName + '.png');
    shareFile(file, 'Check my stocks', ShareCardWords.stocksWords(about).shareText);
  }

  // What the tools' screen code may use.
  window.PurevestingShare = {
    canShareFiles: CAN_SHARE_FILES,
    whenReady: function (then) { allReady.then(then); },
    drawZakatPicture: drawZakatPicture,
    shareZakatPicture: shareZakatPicture,
    drawDebtPicture: drawDebtPicture,
    shareDebtPicture: shareDebtPicture,
    drawScreenPicture: drawScreenPicture,
    shareScreenPicture: shareScreenPicture,
    drawStocksPicture: drawStocksPicture,
    shareStocksPicture: shareStocksPicture
  };
})();