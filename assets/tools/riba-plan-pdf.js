/* ==========================================================================
   PUREVESTING — THE FULL PLAN'S PDF ("Loan & Riba Free Plan")
   Save at:  /assets/tools/riba-plan-pdf.js
   Shows on: /plan/ — the buttons "Download my plan (PDF)".

   WHAT IT DOES
   Draws the visitor's full plan as A4 pages on hidden canvases, with the
   same words as the page (it reads the "view" that riba-plan-words.js
   made), and wraps the pictures in a PDF the phone saves. All of it
   happens on the phone: nothing is sent anywhere.

   HOW THE PAGES ARE FILLED
   The plan is a list of blocks (the top, your money, the order, the
   timeline, interest saved, purification, zakat, clean savings, the 3
   steps, how it was worked out). Each block is first only measured. Blocks
   go on a page one after another; a block that does not fit goes to the
   top of the next page, so no block is ever cut in two.

   Every page has a footer: the plan's name, the person's first name, the
   page number, and "Open my result again", a link that can be tapped (to
   their own result page, where the plan code opens the plan again).

   The colours and fonts are read from site.css (section 2), and the PDF
   file itself is made by the same small parts as the Riba Check report
   (riba-check-pdf.js, RibaPdf.parts).

   Used by riba-plan-page.js as RibaPlanPdf.download(view).
   ========================================================================== */

var RibaPlanPdf = (function () {

  var parts = RibaPdf.parts;
  var PAGE_WIDTH = parts.PAGE_WIDTH;
  var PAGE_HEIGHT = parts.PAGE_HEIGHT;
  var SCALE = parts.PIXELS_PER_POINT;

  var MARGIN = 36;
  var FOOTER_ROOM = 34;
  var WIDTH = PAGE_WIDTH - 2 * MARGIN;
  var BLOCK_GAP = 18;


  /* 1. THE PEN: small drawing helpers ====================================== */

  // A pen draws on `ctx`. While `pen.painting` is false nothing is drawn:
  // the helpers only give back sizes, which is how a block is measured.
  function makePen(ctx, colours, fonts) {
    var pen = { ctx: ctx, colours: colours, fonts: fonts, painting: true };

    pen.font = function (weight, size, family) {
      ctx.font = weight + ' ' + size + 'px ' + (family || fonts.body);
    };

    // Breaks a text into lines no wider than maxWidth.
    pen.wrap = function (text, maxWidth) {
      var lines = [];
      var current = '';
      String(text).split(/\s+/).forEach(function (word) {
        if (word === '') return;
        var tried = current === '' ? word : current + ' ' + word;
        if (current === '' || ctx.measureText(tried).width <= maxWidth) {
          current = tried;
        } else {
          lines.push(current);
          current = word;
        }
      });
      if (current !== '') lines.push(current);
      return lines;
    };

    // Wrapped text. Gives back its height.
    pen.paragraph = function (text, x, top, maxWidth, weight, size, colour, family) {
      if (!text) return 0;
      pen.font(weight, size, family);
      var lines = pen.wrap(text, maxWidth);
      var step = size * 1.42;
      if (pen.painting) {
        ctx.fillStyle = colour;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        lines.forEach(function (line, i) { ctx.fillText(line, x, top + i * step + (step - size) / 2); });
      }
      return lines.length * step;
    };

    // One line, not wrapped. Gives back its width.
    pen.line = function (text, x, top, weight, size, colour, align, family) {
      pen.font(weight, size, family);
      if (pen.painting) {
        ctx.fillStyle = colour;
        ctx.textBaseline = 'top';
        ctx.textAlign = align || 'left';
        ctx.fillText(text, x, top);
      }
      return ctx.measureText(text).width;
    };

    pen.box = function (x, top, w, h, radius, fill, stroke) {
      if (!pen.painting) return;
      ctx.beginPath();
      ctx.moveTo(x + radius, top);
      ctx.arcTo(x + w, top, x + w, top + h, radius);
      ctx.arcTo(x + w, top + h, x, top + h, radius);
      ctx.arcTo(x, top + h, x, top, radius);
      ctx.arcTo(x, top, x + w, top, radius);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.8; ctx.stroke(); }
    };

    pen.dot = function (cx, cy, radius, colour) {
      if (!pen.painting) return;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = colour;
      ctx.fill();
    };

    pen.rule = function (x, top, w, colour) {
      if (!pen.painting) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x, top, w, 0.8);
    };

    // Measures `content(top)` with drawing off, draws a box that tall, then
    // draws the content on it. Gives back the height.
    pen.card = function (x, top, w, fill, stroke, content) {
      var was = pen.painting;
      pen.painting = false;
      var h = content(top);
      pen.painting = was;
      pen.box(x, top, w, h, 12, fill, stroke);
      content(top);
      return h;
    };

    // A section heading. Gives back its height.
    pen.heading = function (text, top) {
      pen.line(text, MARGIN, top, '800', 15, colours.ink, 'left', fonts.display);
      return 24;
    };

    return pen;
  }


  /* 2. THE BLOCKS ==========================================================
     Each block is function (pen, top) that draws itself from `top` and
     gives back its height. The list is made for this person: a block with
     nothing to say is left out. */

  function blocksFor(view) {
    var blocks = [];
    var left = MARGIN;

    // THE TOP: a deep green band with the title and the key figures.
    blocks.push(function (pen, top) {
      var c = pen.colours;
      return pen.card(left, top, WIDTH, c.forest, null, function (boxTop) {
        var pad = 20;
        var inner = WIDTH - 2 * pad;
        var h = pad;
        pen.line(view.hero.eyebrow.toUpperCase(), left + pad, boxTop + h, '800', 8.5, c.amber);
        h += 18;
        h += pen.paragraph(view.hero.title, left + pad, boxTop + h, inner, '800', 21, c['forest-text'], pen.fonts.display) + 6;
        h += pen.paragraph(view.hero.lead, left + pad, boxTop + h, inner, '500', 10.5, c['forest-text']) + 14;

        // The figures, side by side.
        var tiles = view.hero.tiles;
        var gap = 8;
        var tileW = (inner - gap * (tiles.length - 1)) / tiles.length;
        var tileH = 50;
        var tone = { gold: c.amber, green: c['forest-text'], plain: c['forest-text'], amber: c['amber-soft'], sky: c['sky-soft'] };
        tiles.forEach(function (tile, i) {
          var x = left + pad + i * (tileW + gap);
          pen.box(x, boxTop + h, tileW, tileH, 8, null, i === 0 ? c.amber : c['forest-text-2']);
          pen.line(tile.label, x + 9, boxTop + h + 9, '600', 7.5, c['forest-text-2']);
          var size = tileW < 120 ? 13 : 15;
          pen.line(tile.value, x + 9, boxTop + h + 24, '800', size, tone[tile.tone] || c['forest-text'], 'left', pen.fonts.display);
        });
        h += tileH + 12;
        pen.line(view.madeOn, left + pad, boxTop + h, '600', 7.5, c['forest-text-2']);
        h += 10;
        return h + pad - 6;
      });
    });

    // YOUR MONEY EACH MONTH: the bar and its legend.
    if (view.money) {
      blocks.push(function (pen, top) {
        var c = pen.colours;
        var h = pen.heading(view.money.title, top);
        h += pen.paragraph(view.money.salary, left, top + h, WIDTH, '600', 9.5, c['ink-2']) + 6;
        var fill = { expenses: c['ink-3'], emis: c.danger, extra: c.green, keep: c.sky };
        var parts = view.money.parts;
        if (parts.length) {
          var at = left;
          pen.box(left, top + h, WIDTH, 11, 5.5, c['sky-soft'], null);
          if (pen.painting) {
            pen.ctx.save();
            pen.box(left, top + h, WIDTH, 11, 5.5, null, null);
            pen.ctx.clip();
            parts.forEach(function (part) {
              var w = WIDTH * Math.max(part.percent, 1) / 100;
              pen.ctx.fillStyle = fill[part.id];
              pen.ctx.fillRect(at, top + h, w, 11);
              at += w;
            });
            pen.ctx.restore();
          }
          h += 19;
          var colW = WIDTH / 2;
          parts.forEach(function (part, i) {
            var x = left + (i % 2) * colW;
            var y = top + h + Math.floor(i / 2) * 15;
            pen.dot(x + 4, y + 4.5, 3.5, fill[part.id]);
            pen.line(part.label, x + 13, y, '600', 8.5, c.ink);
            pen.line(Check().formatRupees(part.amount), x + colW - 14, y, '800', 8.5, c.ink, 'right');
          });
          h += Math.ceil(parts.length / 2) * 15 + 4;
        }
        h += pen.paragraph(view.money.line, left, top + h, WIDTH, '400', 9, c['ink-2']);
        return h;
      });
    }

    // THE ORDER TO CLOSE YOUR LOANS: a table, the costliest first.
    if (view.order) {
      blocks.push(function (pen, top) {
        var c = pen.colours;
        var h = pen.heading(view.order.title, top);
        h += pen.paragraph(view.order.intro, left, top + h, WIDTH, '400', 9, c['ink-2']) + 8;

        var col = { name: left + 30, rate: left + 200, owed: left + 300, plan: left + 400, own: left + WIDTH };
        pen.box(left, top + h, WIDTH, 20, 6, c['sky-tint'], null);
        pen.line('Loan', col.name, top + h + 6, '700', 7.5, c['sky-ink']);
        pen.line('Rate', col.rate, top + h + 6, '700', 7.5, c['sky-ink']);
        pen.line('Left to pay', col.owed, top + h + 6, '700', 7.5, c['sky-ink']);
        pen.line(view.order.planHeading, col.plan, top + h + 6, '700', 7.5, c['green-ink']);
        pen.line(view.order.ownHeading, col.own - 8, top + h + 6, '700', 7.5, c['sky-ink'], 'right');
        h += 26;

        view.order.rows.forEach(function (row) {
          var y = top + h;
          pen.dot(left + 10, y + 6, 9, c.forest);
          pen.line(String(row.place), left + 10, y + 1.5, '800', 9, c.amber, 'center', pen.fonts.display);
          pen.line(row.name, col.name, y + 1, '700', 9.5, c.ink);
          pen.line(row.rate.replace(' a year', ''), col.rate, y + 1, '700', 9, c['danger-ink']);
          pen.line(row.owed.replace(' left', ''), col.owed, y + 1, '600', 9, c.ink);
          pen.box(col.plan - 6, y - 3, 96, 18, 5, c['green-tint'], null);
          pen.line(row.plan, col.plan, y + 1, '800', 9, c['green-ink']);
          pen.line(row.own, col.own - 8, y + 1, '700', 9, c['ink-2'], 'right');
          var rowH = 20;
          if (row.ownNote) {
            pen.line('EMIs only: ' + row.ownNote + '.', col.name, y + 17, '400', 7.5, c['ink-3']);
            rowH += 11;
          }
          h += rowH;
          pen.rule(left, top + h - 3, WIDTH, c.line);
          h += 4;
        });
        if (view.order.missing) h += 4 + pen.paragraph(view.order.missing, left, top + h + 4, WIDTH, '400', 8.5, c['ink-2']);
        if (view.order.family) h += 4 + pen.paragraph(view.order.family, left, top + h + 4, WIDTH, '400', 8.5, c['ink-2']);
        return h;
      });
    }

    // THE TIMELINE: the chart, then interest saved and the boost.
    if (view.timeline) {
      blocks.push(function (pen, top) {
        var c = pen.colours;
        var h = pen.heading(view.timeline.title, top);
        h += pen.paragraph(view.timeline.intro, left, top + h, WIDTH, '400', 9, c['ink-2']) + 8;
        h += chart(pen, view, top + h);
        return h;
      });
    }

    if (view.saved || view.boost) {
      blocks.push(function (pen, top) {
        var c = pen.colours;
        var both = view.saved && view.boost;
        var w = both ? (WIDTH - 12) / 2 : WIDTH;
        var hSaved = 0;
        var hBoost = 0;
        function savedCard(x, t) {
          return pen.card(x, t, w, c['green-tint'], null, function (boxTop) {
            var h = 14;
            pen.line(view.saved.title, x + 14, boxTop + h, '700', 9, c['green-ink']);
            h += 16;
            pen.line(view.saved.amount, x + 14, boxTop + h, '800', 22, c['green-deep'], 'left', pen.fonts.display);
            h += 30;
            h += pen.paragraph(view.saved.text, x + 14, boxTop + h, w - 28, '400', 8.5, c.ink);
            return h + 14;
          });
        }
        function boostCard(x, t) {
          return pen.card(x, t, w, c['gold-tint'], null, function (boxTop) {
            var h = 14;
            h += pen.paragraph(view.boost.title, x + 14, boxTop + h, w - 28, '700', 9.5, c['gold-ink']) + 4;
            h += pen.paragraph(view.boost.text, x + 14, boxTop + h, w - 28, '400', 8.5, c.ink);
            return h + 14;
          });
        }
        if (view.saved) hSaved = savedCard(left, top);
        if (view.boost) hBoost = boostCard(both ? left + w + 12 : left, both ? top : top + (hSaved ? hSaved + 10 : 0));
        return both ? Math.max(hSaved, hBoost) : hSaved + hBoost + (view.saved && view.boost ? 10 : 0);
      });
    }

    // PURIFICATION.
    blocks.push(function (pen, top) {
      return givingCard(pen, top, view.purification.title, view.purification.amount, view.purification.text,
        view.purification.rows.map(function (row) { return { label: row.name + '  ·  ' + row.detail, amount: row.amount }; }),
        view.purification.epf ? [view.purification.epf] : [], 'gold');
    });

    // ZAKAT.
    blocks.push(function (pen, top) {
      return givingCard(pen, top, view.zakat.title, view.zakat.amount, view.zakat.text, view.zakat.rows, view.zakat.notes, 'sky');
    });

    // KEEPING YOUR SAVINGS CLEAN.
    if (view.clean && view.clean.rows.length) {
      blocks.push(function (pen, top) {
        var c = pen.colours;
        var h = pen.heading(view.clean.title, top);
        h += pen.paragraph(view.clean.intro, left, top + h, WIDTH, '400', 9, c['ink-2']) + 6;
        view.clean.rows.forEach(function (row) {
          pen.line(row.name, left, top + h, '700', 9.5, c.ink);
          h += 14;
          h += pen.paragraph(row.text + (row.linkText ? '  Read: ' + row.linkText + ' (purevesting.com' + row.href + ')' : ''),
            left, top + h, WIDTH, '400', 8.5, c['ink-2']) + 6;
        });
        return h;
      });
    }

    // YOUR NEXT 3 STEPS.
    blocks.push(function (pen, top) {
      var c = pen.colours;
      var h = pen.heading(view.steps.title, top);
      view.steps.items.forEach(function (step, i) {
        h += pen.card(left, top + h, WIDTH, c.white, c.line, function (boxTop) {
          var x = left + 14;
          var inner = WIDTH - 28 - 30;
          var hh = 12;
          pen.dot(x + 9, boxTop + hh + 9, 10, c['green-tint']);
          pen.line(String(i + 1), x + 9, boxTop + hh + 4, '800', 10, c['green-ink'], 'center');
          var dateW = pen.line(step.date, left + WIDTH - 14, boxTop + hh + 2, '700', 8.5, c['gold-ink'], 'right');
          if (pen.painting) {
            pen.box(left + WIDTH - 14 - dateW - 8, boxTop + hh - 3, dateW + 16, 17, 8.5, c['gold-tint'], null);
            pen.line(step.date, left + WIDTH - 14, boxTop + hh + 2, '700', 8.5, c['gold-ink'], 'right');
          }
          hh += pen.paragraph(step.title, x + 30, boxTop + hh, inner - dateW - 20, '700', 10, c.ink) + 3;
          hh += pen.paragraph(step.text, x + 30, boxTop + hh, inner, '400', 8.5, c['ink-2']);
          return hh + 12;
        }) + 8;
      });
      return h;
    });

    // HOW YOUR PLAN WAS WORKED OUT (the same lines as Sources on the page).
    blocks.push(function (pen, top) {
      var c = pen.colours;
      var h = 0;
      pen.line('HOW YOUR PLAN WAS WORKED OUT', left, top, '800', 8, c['ink-3']);
      h += 14;
      view.sources.method.forEach(function (line) {
        pen.dot(left + 2.5, top + h + 5, 1.6, c['ink-3']);
        h += pen.paragraph(line, left + 9, top + h, WIDTH - 9, '400', 7.5, c['ink-2']) + 2;
      });
      return h;
    });

    return blocks;
  }

  // RibaCheck, for the rupee format.
  function Check() { return RibaCheck; }

  // A purification or zakat card: title, big amount, text, rows, notes.
  function givingCard(pen, top, title, amount, text, rows, notes, tone) {
    var c = pen.colours;
    var left = MARGIN;
    var ink = tone === 'gold' ? c['gold-deep'] : c['sky-deep'];
    var fill = tone === 'gold' ? c['gold-tint'] : c['sky-tint'];
    return pen.card(left, top, WIDTH, fill, null, function (boxTop) {
      var pad = 16;
      var inner = WIDTH - 2 * pad;
      var h = pad;
      pen.line(title, left + pad, boxTop + h, '700', 10, c.ink);
      pen.line(amount, left + WIDTH - pad, boxTop + h - 4, '800', 18, ink, 'right', pen.fonts.display);
      h += 22;
      h += pen.paragraph(text, left + pad, boxTop + h, inner, '400', 8.5, c.ink) + 6;
      rows.forEach(function (row) {
        pen.rule(left + pad, boxTop + h, inner, c.line);
        h += 5;
        pen.line(row.label, left + pad, boxTop + h, '600', 8.5, c.ink);
        pen.line(row.amount, left + WIDTH - pad, boxTop + h, '800', 8.5, c.ink, 'right');
        h += 14;
      });
      notes.forEach(function (note) {
        h += 3 + pen.paragraph(note, left + pad, boxTop + h + 3, inner, '400', 7.5, c['ink-2']);
      });
      return h + pad;
    });
  }

  // The timeline chart, drawn like the page's: green plan with its area,
  // grey dashes for EMIs only, a gold dot where the plan reaches zero.
  function chart(pen, view, top) {
    var c = pen.colours;
    var height = 190;
    if (!pen.painting) return height + 22;
    var ctx = pen.ctx;
    var t = view.timeline;
    var points = t.points;
    var left = MARGIN + 46;
    var right = MARGIN + WIDTH - 8;
    var chartTop = top + 22;
    var bottom = chartTop + height - 24;
    var lastMonth = points[points.length - 1].month || 1;
    var step = RibaPlanWords.niceStep(t.max / 4);
    var topValue = step * 4;
    function x(month) { return left + (right - left) * month / lastMonth; }
    function y(value) { return bottom - (bottom - chartTop) * value / topValue; }

    // The key.
    ctx.fillStyle = c.green;
    ctx.fillRect(MARGIN, top + 4, 16, 3);
    pen.line(t.planLabel, MARGIN + 22, top + 1, '600', 8, c.ink);
    var keyX = MARGIN + 30 + pen.ctx.measureText(t.planLabel).width + 16;
    ctx.strokeStyle = c['ink-3'];
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(keyX, top + 5.5); ctx.lineTo(keyX + 16, top + 5.5); ctx.stroke();
    ctx.setLineDash([]);
    pen.line(t.ownLabel, keyX + 22, top + 1, '600', 8, c.ink);

    for (var i = 0; i <= 4; i++) {
      var value = step * i;
      ctx.fillStyle = i === 0 ? c['ink-3'] : c.line;
      ctx.fillRect(left, y(value), right - left, 0.8);
      pen.line(RibaPlanWords.shortRupees(value), left - 6, y(value) - 4, '600', 7.5, c['ink-3'], 'right');
    }
    var picks = RibaPlanWords.pickTicks(points.length, 6);
    // A date too close to the last one is left out, so two never overlap.
    var lastX = x(points[picks[picks.length - 1]].month);
    picks = picks.filter(function (index, n) {
      return n === 0 || n === picks.length - 1 || lastX - x(points[index].month) > 50;
    });
    picks.forEach(function (index, n) {
      var align = n === 0 ? 'left' : (n === picks.length - 1 ? 'right' : 'center');
      pen.line(points[index].label, x(points[index].month), bottom + 7, '600', 7.5, c['ink-3'], align);
    });

    function trace(key) {
      ctx.beginPath();
      points.forEach(function (point, index) {
        if (index === 0) ctx.moveTo(x(point.month), y(point[key]));
        else ctx.lineTo(x(point.month), y(point[key]));
      });
    }
    trace('plan');
    ctx.lineTo(x(lastMonth), y(0));
    ctx.lineTo(x(0), y(0));
    ctx.closePath();
    ctx.fillStyle = c['green-tint'];
    ctx.fill();

    trace('own');
    ctx.strokeStyle = c['ink-3'];
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    trace('plan');
    ctx.strokeStyle = c.green;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();

    if (t.endMonth && t.endMonth <= lastMonth) {
      pen.dot(x(t.endMonth), y(0), 5, c.forest);
      pen.dot(x(t.endMonth), y(0), 3.5, c.amber);
      var near = x(t.endMonth) > right - 90;
      pen.line(t.endLabel, x(t.endMonth) + (near ? -8 : 8), y(0) - 16, '800', 9, c.forest, near ? 'right' : 'left', pen.fonts.display);
    }
    return height + 22;
  }


  /* 3. PUTTING THE BLOCKS ON PAGES ========================================= */

  // Which blocks go on which page, and where: [[{ block, top }], …].
  function placeBlocks(blocks, pen) {
    var limit = PAGE_HEIGHT - MARGIN - FOOTER_ROOM;
    var pages = [[]];
    var y = MARGIN;
    pen.painting = false;
    blocks.forEach(function (block) {
      var h = block(pen, y);
      if (y + h > limit && pages[pages.length - 1].length > 0) {
        pages.push([]);
        y = MARGIN;
        h = block(pen, y);
      }
      pages[pages.length - 1].push({ block: block, top: y });
      y += h + BLOCK_GAP;
    });
    pen.painting = true;
    return pages;
  }

  // The footer of every page. Gives back where the tappable link is.
  function drawFooter(pen, view, number, count) {
    var c = pen.colours;
    var y = PAGE_HEIGHT - MARGIN - 6;
    pen.rule(MARGIN, y - 10, WIDTH, c.line);
    var who = view.firstName ? ' · ' + view.firstName : '';
    var help = typeof RibaSettings !== 'undefined'
      ? ' · Help: ' + RibaSettings.helpEmail + ' · WhatsApp ' + RibaSettings.helpWhatsApp : '';
    pen.line('Loan & Riba Free Plan' + who + ' · page ' + number + ' of ' + count + help, MARGIN, y, '600', 7.5, c['ink-3']);
    var words = view.resultLink ? 'Open my result again  →' : 'purevesting.com';
    var w = pen.line(words, PAGE_WIDTH - MARGIN, y, '800', 8, c['green-deep'], 'right', pen.fonts.display);
    if (!view.resultLink) return null;
    return { x: PAGE_WIDTH - MARGIN - w - 4, top: y - 6, width: w + 8, height: 20, href: view.resultLink };
  }

  // Draws every page; gives back [{ canvas, links }].
  function drawPages(view) {
    var colours = parts.readColours();
    var fonts = { display: parts.token('font-display'), body: parts.token('font-body') };
    var blocks = blocksFor(view);
    var scratch = makePen(document.createElement('canvas').getContext('2d'), colours, fonts);
    var pages = placeBlocks(blocks, scratch);

    return pages.map(function (placed, index) {
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(PAGE_WIDTH * SCALE);
      canvas.height = Math.round(PAGE_HEIGHT * SCALE);
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = colours.white;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(SCALE, SCALE);
      var pen = makePen(ctx, colours, fonts);
      placed.forEach(function (item) { item.block(pen, item.top); });
      var link = drawFooter(pen, view, index + 1, pages.length);
      ctx.restore();
      return { canvas: canvas, links: link ? [link] : [] };
    });
  }


  /* 4. WHAT THE PAGE USES ================================================== */

  // The PDF as a Blob.
  function make(view) {
    return parts.loadFonts().then(function () {
      var drawn = drawPages(view);
      return Promise.all(drawn.map(function (page) { return parts.jpegBytes(page.canvas); })).then(function (jpegs) {
        var pages = drawn.map(function (page, i) {
          return { jpeg: jpegs[i], pixelWidth: page.canvas.width, pixelHeight: page.canvas.height, links: page.links };
        });
        return new Blob([parts.pdfWithPictures(pages, 'Loan and Riba Free Plan')], { type: 'application/pdf' });
      });
    });
  }

  // Makes the PDF and starts the download. Gives back { url, fileName }.
  function download(view) {
    return make(view).then(function (blob) { return parts.saveBlob(blob, view.fileName); });
  }

  return { make: make, download: download };

})();
