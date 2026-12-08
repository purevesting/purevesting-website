/* ==========================================================================
   PUREVESTING — THE RIBA CHECK PDF
   Save at:  /assets/tools/riba-check-pdf.js
   Shows on: /result/ — the button "Download my report (PDF)".

   WHAT IT DOES
   Draws the visitor's result as one clean A4 page on a hidden canvas (the
   same words as the page: it reads the "view" that riba-words.js made),
   turns the drawing into a picture (JPEG), and wraps the picture in a small
   PDF file that the phone saves. All of it happens on the phone: nothing is
   sent to any server, and the file is not kept anywhere by the page.

   WHY A PICTURE: a PDF with real text needs the fonts written into the file,
   and the ₹ sign is not in the fonts a PDF has built in. A picture of the
   page is always right, in the site's own fonts and colours. (The words in
   it cannot be selected or searched, which is fine for a one-page report.)

   THE COLOURS AND FONTS are read from site.css (section 2), so the PDF
   always matches the site.

   IF THE CONTENT IS LONG (many loans, many policies) the whole page is
   drawn a little smaller, step by step, until everything fits on one page.

   Used by riba-check-page.js as RibaPdf.download(view). RibaPdf.make(view)
   gives back the PDF as a Blob, for tests.
   ========================================================================== */

var RibaPdf = (function () {

  /* 1. THE PAGE ============================================================ */

  // A4, in PDF points (1/72 inch).
  var PAGE_WIDTH = 595.28;
  var PAGE_HEIGHT = 841.89;

  // The canvas is this many pixels for every point: about 216 pixels per
  // inch, sharp enough to print.
  var PIXELS_PER_POINT = 3;

  // The empty edge of the page, and the room kept at the bottom for the
  // footer line.
  var MARGIN = 34;
  var FOOTER_ROOM = 26;

  // Everything is first tried a little bigger than the basic size (1.15, so
  // the smallest words print at about 9 points and are easy to read), then 5%
  // smaller each time until it fits, but never smaller than the last number.
  var LARGEST_SIZE = 1.15;
  var SMALLEST_SIZE = 0.55;


  /* 2. COLOURS AND FONTS FROM site.css ===================================== */

  // The value of a name from site.css section 2: token('green') reads --green.
  function token(name) {
    return window.getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
  }

  function readColours() {
    var names = [
      'white', 'bone', 'line', 'ink', 'ink-2', 'ink-3',
      'green', 'green-deep', 'green-ink', 'green-tint',
      'danger', 'danger-tint', 'danger-ink',
      'amber', 'amber-soft', 'gold-deep', 'gold-ink', 'gold-tint',
      'sky-tint', 'sky-soft', 'sky-ink'
    ];
    var colours = {};
    names.forEach(function (name) { colours[name] = token(name); });
    return colours;
  }

  // Makes sure the fonts (and the ₹ sign, which sits in its own small font
  // file) are loaded before anything is measured or drawn.
  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var loads = ['400', '600', '700', '800'].map(function (weight) {
      return document.fonts.load(weight + ' 20px "Plus Jakarta Sans"', 'Aa₹');
    });
    loads.push(document.fonts.load('800 20px "Bricolage Grotesque"', 'Aa₹'));
    return Promise.all(loads).catch(function () { /* draw with whatever is there */ });
  }


  /* 3. DRAWING THE REPORT ================================================== */

  // Draws the whole report on `ctx` at size `k` (1 = full size). With
  // `draw` false nothing is drawn and the result is only the height the
  // report needs: that is how the right size is found. Gives back the y
  // (in points) just under the last thing on the page.
  //
  // Every box on the page is made in two moves: first its content is only
  // measured, to learn how tall the box must be; then the box is drawn, and
  // the content is drawn on top of it.
  function layoutReport(ctx, view, colours, fonts, k, draw) {
    var left = MARGIN;
    var width = PAGE_WIDTH - 2 * MARGIN;
    var gap = 12 * k;
    var half = (width - gap) / 2;
    var painting = draw;

    function u(n) { return n * k; }

    function setFont(weight, size, family) {
      ctx.font = weight + ' ' + (size * k).toFixed(2) + 'px ' + family;
    }

    // Runs `work` with drawing switched off and gives back what it returns.
    function measure(work) {
      var was = painting;
      painting = false;
      var result = work();
      painting = was;
      return result;
    }

    // Breaks a text into lines no wider than maxWidth (ctx.font is set).
    function wrap(text, maxWidth) {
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
    }

    // Wrapped text. Gives back its height.
    function paragraph(text, x, top, maxWidth, weight, size, colour) {
      setFont(weight, size, fonts.body);
      var lines = wrap(text, maxWidth);
      var step = u(size * 1.42);
      if (painting) {
        ctx.fillStyle = colour;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        lines.forEach(function (text, i) { ctx.fillText(text, x, top + i * step + (step - u(size)) / 2); });
      }
      return lines.length * step;
    }

    // One line of text, not wrapped. Gives back its width.
    function line(text, x, top, weight, size, colour, align, family) {
      setFont(weight, size, family || fonts.body);
      if (painting) {
        ctx.fillStyle = colour;
        ctx.textBaseline = 'top';
        ctx.textAlign = align || 'left';
        ctx.fillText(text, x, top);
      }
      return ctx.measureText(text).width;
    }

    function roundedBox(x, top, w, h, radius, fill, stroke) {
      if (!painting) return;
      ctx.beginPath();
      ctx.moveTo(x + radius, top);
      ctx.arcTo(x + w, top, x + w, top + h, radius);
      ctx.arcTo(x + w, top + h, x, top + h, radius);
      ctx.arcTo(x, top + h, x, top, radius);
      ctx.arcTo(x, top, x + w, top, radius);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.8; ctx.stroke(); }
    }

    function dot(cx, cy, radius, colour) {
      if (!painting) return;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = colour;
      ctx.fill();
    }

    // A bar made of coloured parts, with round ends: [[width, colour], …].
    function bar(x, top, w, h, parts) {
      if (!painting) return;
      var at = 0;
      parts.forEach(function (part) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x + at, top, part[0], h);
        ctx.clip();
        roundedBox(x, top, w, h, h / 2, part[1], null);
        ctx.restore();
        at += part[0];
      });
    }

    var lightColour = { red: colours.danger, amber: colours.amber, green: colours.green };
    var pillFill = { red: colours['danger-tint'], amber: colours['amber-soft'], green: colours['green-tint'] };
    var pillInk = { red: colours['danger-ink'], amber: colours['gold-ink'], green: colours['green-ink'] };

    // A small rounded word with a dot, like "● Riba found". rightX is where
    // its right edge goes.
    function pill(text, rightX, top, light) {
      setFont('700', 8, fonts.body);
      var w = ctx.measureText(text).width + u(24);
      var h = u(15);
      var x = rightX - w;
      roundedBox(x, top, w, h, h / 2, pillFill[light], null);
      dot(x + u(9), top + h / 2, u(3), lightColour[light]);
      line(text, x + u(16), top + u(3.4), '700', 8, pillInk[light], 'left');
    }

    // A box: measures `content(top)`, draws the box, then draws the content.
    // `content` takes the top of the box and gives back its own height.
    function box(x, top, w, fill, stroke, content) {
      var h = measure(function () { return content(top); });
      roundedBox(x, top, w, h, u(12), fill, stroke);
      content(top);
      return h;
    }

    // Two boxes side by side, both as tall as the taller one.
    function pair(top, contentLeft, fillLeft, contentRight, fillRight) {
      var h = Math.max(
        measure(function () { return contentLeft(top); }),
        measure(function () { return contentRight(top); })
      );
      roundedBox(left, top, half, h, u(12), fillLeft, colours.line);
      roundedBox(left + half + gap, top, half, h, u(12), fillRight, colours.line);
      contentLeft(top);
      contentRight(top);
      return h;
    }

    var pad = u(14);
    var y = MARGIN;


    /* The top line: the brand on the left, the date on the right. */
    line('Purevesting', left, y, '800', 14, colours['green-deep'], 'left', fonts.display);
    line(view.madeOn, left + width, y + u(3), '600', 8.5, colours['ink-3'], 'right');
    y += u(24);
    if (painting) {
      ctx.fillStyle = colours.line;
      ctx.fillRect(left, y, width, 0.8);
    }
    y += u(14);


    /* The heading: the name, then "Riba Check" in green. */
    setFont('800', 25, fonts.display);
    var words = [];
    view.heading.lead.split(/\s+/).forEach(function (w) { if (w) words.push({ text: w, colour: colours.ink }); });
    view.heading.accent.split(/\s+/).forEach(function (w) { if (w) words.push({ text: w, colour: colours.green }); });
    var headingLines = [[]];
    var usedWidth = 0;
    words.forEach(function (word) {
      var wordWidth = ctx.measureText(word.text + ' ').width;
      if (usedWidth + wordWidth > width && headingLines[headingLines.length - 1].length > 0) {
        headingLines.push([]);
        usedWidth = 0;
      }
      headingLines[headingLines.length - 1].push(word);
      usedWidth += wordWidth;
    });
    headingLines.forEach(function (lineWords) {
      var x = left;
      lineWords.forEach(function (word) {
        line(word.text, x, y, '800', 25, word.colour, 'left', fonts.display);
        setFont('800', 25, fonts.display);
        x += ctx.measureText(word.text + ' ').width;
      });
      y += u(30);
    });
    y += u(6);


    /* Two cards side by side: riba you pay, riba you receive. */
    function moneyCard(x, card, dotColour) {
      return function (top) {
        var h = pad;
        dot(x + pad + u(4), top + h + u(6.5), u(4), dotColour);
        line(card.label, x + pad + u(14), top + h, '700', 9.5, colours['ink-2']);
        h += u(19);
        var amountWidth = line(card.amount, x + pad, top + h, '800', 23, colours.ink);
        line(card.unit, x + pad + amountWidth + u(5), top + h + u(11), '600', 8.5, colours['ink-3']);
        h += u(31);
        h += paragraph(card.line, x + pad, top + h, half - 2 * pad, '400', 8.5, colours['ink-2']);
        return h + pad;
      };
    }
    y += pair(y,
      moneyCard(left, view.pay, colours.danger), colours.bone,
      moneyCard(left + half + gap, view.get, colours.amber), colours.bone) + u(12);


    /* The total (left) and EMI pressure (right). */
    function totalCard(top) {
      var x = left;
      var inner = half - 2 * pad;
      var h = pad;
      line(view.total.label, x + pad, top + h, '700', 9.5, colours['ink-2']);
      h += u(19);
      line(view.total.amount, x + pad, top + h, '800', 28, colours.ink);
      h += u(38);
      h += paragraph(view.total.share, x + pad, top + h, inner, '700', 9, colours.ink) + u(8);
      if (view.total.hasBar) {
        var payWidth = inner * view.total.payPercent / 100;
        bar(x + pad, top + h, inner, u(8), [[payWidth, colours.danger], [inner - payWidth, colours.amber]]);
        h += u(18);
        dot(x + pad + u(3), top + h + u(5), u(3), colours.danger);
        var payTextWidth = line('You pay ' + view.total.payPercent + '%', x + pad + u(11), top + h, '600', 8, colours['ink-2']);
        var secondX = x + pad + u(11) + payTextWidth + u(14);
        dot(secondX + u(3), top + h + u(5), u(3), colours.amber);
        line('You receive ' + view.total.getPercent + '%', secondX + u(11), top + h, '600', 8, colours['ink-2']);
        h += u(14);
      }
      return h + pad;
    }

    function pressureCard(top) {
      var x = left + half + gap;
      var p = view.pressure;
      var inner = half - 2 * pad;
      var h = pad;
      line(p.label, x + pad, top + h, '700', 9.5, colours['ink-2']);
      if (p.light) pill(p.word, x + half - pad, top + h - u(3), p.light);
      h += u(19);
      line(p.percent === '' ? '–' : p.percent, x + pad, top + h, '800', 28, colours.ink);
      h += u(38);
      h += paragraph(p.line, x + pad, top + h, inner, '400', 8.5, colours['ink-2']) + u(8);
      if (p.meter) {
        var greenWidth = inner * p.meter.greenPercent / 100;
        var amberWidth = inner * p.meter.amberPercent / 100;
        bar(x + pad, top + h, inner, u(8), [
          [greenWidth, colours.green], [amberWidth, colours.amber], [inner - greenWidth - amberWidth, colours.danger]
        ]);
        var markerX = x + pad + inner * p.meter.markerPercent / 100;
        dot(markerX, top + h + u(4), u(7), colours.ink);
        dot(markerX, top + h + u(4), u(4.2), colours.white);
        h += u(20);
        line(p.scale.join('  ·  '), x + pad, top + h, '600', 7, colours['ink-3']);
        h += u(14);
      }
      if (p.advice) h += paragraph(p.advice, x + pad, top + h, inner, '600', 8, colours['ink-2']);
      return h + pad;
    }

    y += pair(y, totalCard, colours.white, pressureCard, colours.white) + u(16);


    /* The five areas. */
    line(view.areas.title, left, y, '800', 13, colours.ink, 'left', fonts.display);
    if (view.areas.sub) line(view.areas.sub, left + width, y + u(3), '600', 8.5, colours['ink-3'], 'right');
    y += u(23);
    view.areas.rows.forEach(function (row) {
      dot(left + u(4), y + u(6.5), u(3.6), lightColour[row.light]);
      line(row.name, left + u(16), y, '700', 10, colours.ink);
      pill(row.word, left + width, y - u(2.5), row.light);
      var h = u(15) + paragraph(row.line, left + u(16), y + u(14), width - u(16), '400', 8.5, colours['ink-2']);
      y += h + u(5);
    });
    y += u(6);


    /* Where scholars differ. */
    if (view.differ) {
      y += box(left, y, width, colours['gold-tint'], null, function (top) {
        var inner = width - 2 * pad;
        var h = pad;
        dot(left + pad + u(4), top + h + u(6), u(3.8), colours.amber);
        line(view.differ.title, left + pad + u(14), top + h, '800', 10.5, colours['gold-ink']);
        h += u(18);
        h += paragraph(view.differ.intro, left + pad, top + h, inner, '400', 8.5, colours['ink']) + u(6);
        var columnWidth = (inner - gap) / 2;
        var items = view.differ.items;
        for (var i = 0; i < items.length; i += 2) {
          var rowHeight = 0;
          [items[i], items[i + 1]].forEach(function (item, side) {
            if (!item) return;
            var x = left + pad + side * (columnWidth + gap);
            line(item.name, x, top + h, '700', 8.5, colours.ink);
            var textHeight = paragraph(item.text, x, top + h + u(11.5), columnWidth, '400', 8, colours['ink-2']);
            rowHeight = Math.max(rowHeight, u(11.5) + textHeight);
          });
          h += rowHeight + u(5);
        }
        return h + u(5);
      }) + u(14);
    }


    /* The one big number. */
    var saveState = view.save.state;
    var saveFill = saveState === 'saving' ? colours['green-tint']
      : (saveState === 'purify' ? colours['gold-tint'] : colours.bone);
    var saveInk = saveState === 'saving' ? colours['green-ink']
      : (saveState === 'purify' ? colours['gold-ink'] : colours.ink);
    y += box(left, y, width, saveFill, null, function (top) {
      var inner = width - 2 * pad;
      var h = pad;
      line(view.save.label, left + pad, top + h, '700', 9.5, colours.ink);
      h += u(18);
      if (view.save.amount) {
        line(view.save.amount, left + pad, top + h, '800', 26, saveInk);
        h += u(36);
      }
      h += paragraph(view.save.text, left + pad, top + h, inner, '400', 8.5, colours.ink);
      if (view.save.small) h += u(3) + paragraph(view.save.small, left + pad, top + h, inner, '400', 8, colours['ink-2']);
      return h + pad;
    }) + u(16);


    /* The steps. */
    line(view.steps.title, left, y, '800', 13, colours.ink, 'left', fonts.display);
    y += u(23);
    view.steps.items.forEach(function (step, i) {
      dot(left + u(8), y + u(8), u(8), colours['green-tint']);
      line(String(i + 1), left + u(8), y + u(3.2), '800', 9, colours['green-ink'], 'center');
      line(step.title, left + u(24), y, '700', 9.5, colours.ink);
      var h = paragraph(step.text, left + u(24), y + u(13), width - u(24), '400', 8.5, colours['ink-2']);
      y += u(13) + h + u(6);
    });

    return y;
  }

  // Draws the page's footer line at the very bottom (always the same place).
  function drawFooter(ctx, view, colours, fonts) {
    var y = PAGE_HEIGHT - MARGIN - 8;
    ctx.fillStyle = colours.line;
    ctx.fillRect(MARGIN, y - 9, PAGE_WIDTH - 2 * MARGIN, 0.8);
    ctx.textBaseline = 'top';
    ctx.fillStyle = colours['ink-3'];
    ctx.font = '600 7.5px ' + fonts.body;
    ctx.textAlign = 'left';
    ctx.fillText('Estimates, worked out on your phone with typical rates as of ' + view.sources.asOf + '.', MARGIN, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = colours['green-deep'];
    ctx.font = '800 8px ' + fonts.display;
    ctx.fillText('purevesting.com', PAGE_WIDTH - MARGIN, y);
  }

  // Draws the whole page on a new canvas, at the largest size that fits.
  function drawPage(view) {
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE_WIDTH * PIXELS_PER_POINT);
    canvas.height = Math.round(PAGE_HEIGHT * PIXELS_PER_POINT);
    var ctx = canvas.getContext('2d');
    var colours = readColours();
    var fonts = { display: token('font-display'), body: token('font-body') };

    // Find the largest size that fits: measure only, nothing is drawn.
    var limit = PAGE_HEIGHT - MARGIN - FOOTER_ROOM;
    var k = LARGEST_SIZE;
    while (k > SMALLEST_SIZE && layoutReport(ctx, view, colours, fonts, k, false) > limit) {
      k = Math.round((k - 0.05) * 100) / 100;
    }

    // Draw it for real, on a white page.
    ctx.fillStyle = colours.white;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(PIXELS_PER_POINT, PIXELS_PER_POINT);
    layoutReport(ctx, view, colours, fonts, k, true);
    drawFooter(ctx, view, colours, fonts);
    ctx.restore();
    return canvas;
  }


  /* 4. THE PICTURE BECOMES A PDF =========================================== */

  // The canvas as JPEG bytes (a Uint8Array).
  function jpegBytes(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error('The picture could not be made.')); return; }
        var reader = new FileReader();
        reader.onload = function () { resolve(new Uint8Array(reader.result)); };
        reader.onerror = function () { reject(new Error('The picture could not be read.')); };
        reader.readAsArrayBuffer(blob);
      }, 'image/jpeg', 0.92);
    });
  }

  // Letters of a plain-text PDF line as bytes (all are plain letters, digits
  // and signs, so one byte each).
  function asciiBytes(text) {
    var bytes = new Uint8Array(text.length);
    for (var i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 255;
    return bytes;
  }

  // The smallest correct PDF with one page, and that page is one picture
  // that fills it. Six objects: the catalogue, the list of pages, the page,
  // the picture, the instruction "draw the picture", and a title. Then the
  // table (xref) that says where each object starts.
  function pdfWithPicture(jpeg, pixelWidth, pixelHeight) {
    var parts = [];
    var length = 0;
    var starts = {};

    function add(bytes) { parts.push(bytes); length += bytes.length; }
    function addText(text) { add(asciiBytes(text)); }
    function startObject(number) { starts[number] = length; addText(number + ' 0 obj\n'); }
    function pad10(number) { return ('0000000000' + number).slice(-10); }

    addText('%PDF-1.4\n%âãÏÓ\n');

    startObject(1);
    addText('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    startObject(2);
    addText('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    startObject(3);
    addText('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_WIDTH + ' ' + PAGE_HEIGHT + '] ' +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');

    startObject(4);
    addText('<< /Type /XObject /Subtype /Image /Width ' + pixelWidth + ' /Height ' + pixelHeight +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
    add(jpeg);
    addText('\nendstream\nendobj\n');

    var drawIt = 'q\n' + PAGE_WIDTH + ' 0 0 ' + PAGE_HEIGHT + ' 0 0 cm\n/Im0 Do\nQ\n';
    startObject(5);
    addText('<< /Length ' + drawIt.length + ' >>\nstream\n' + drawIt + 'endstream\nendobj\n');

    startObject(6);
    addText('<< /Title (Riba Check report) /Producer (Purevesting) >>\nendobj\n');

    var tableAt = length;
    var table = 'xref\n0 7\n0000000000 65535 f \n';
    for (var n = 1; n <= 6; n++) table += pad10(starts[n]) + ' 00000 n \n';
    addText(table + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + tableAt + '\n%%EOF\n');

    var file = new Uint8Array(length);
    var at = 0;
    parts.forEach(function (bytes) { file.set(bytes, at); at += bytes.length; });
    return file;
  }


  /* 5. WHAT THE PAGE USES ================================================== */

  // The PDF as a Blob, for the view `view`.
  function make(view) {
    return loadFonts().then(function () {
      var canvas = drawPage(view);
      return jpegBytes(canvas).then(function (jpeg) {
        return new Blob([pdfWithPicture(jpeg, canvas.width, canvas.height)], { type: 'application/pdf' });
      });
    });
  }

  // Makes the PDF and starts the phone's download. Gives back
  // { url, fileName } so the page can offer "open it here" if the phone
  // does not save it by itself (some in-app browsers do not).
  function download(view) {
    return make(view).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = view.fileName;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return { url: url, fileName: view.fileName };
    });
  }

  return {
    make: make,
    download: download
  };

})();
