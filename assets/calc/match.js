/* ==========================================================================
   PUREVESTING — MATCHING COMPANY NAMES TO A LIST
   Save at:  /assets/calc/match.js
   Shows on: nothing by itself. /check-my-stocks/ uses it (step 4.4). The
   tests are in tests/match.test.js.

   A visitor gives company names or symbols, typed or from a file. This file
   finds each one in the list and says: on the list, not on it, or unknown.
   It reads nothing from the page and sends nothing anywhere.

   TO CHANGE THE LIST LATER (our own screener in place of NSE's): change
   only part 1. Write a function that gives back the same kind of "list" as
   nseList() does, and use it in assets/tools/my-stocks-page.js, where
   nseList() is called. Parts 2 to 6 never mention NSE.

   THE PARTS, TOP TO BOTTOM
     1. THE LIST: where the answers come from
     2. Words: tidying a name
     3. Tidying what was typed
     4. Finding one company, then all of them
     5. Reading a holdings file (CSV)
     6. The line above the squares
   ========================================================================== */

var StockMatch = (function () {


  /* 1. THE LIST ===========================================================
     A "list" is all the page needs to know about where answers come from:

       name       what it is called in the big line
       source     what it is called in the source line
       asOf       its date, as 2026-11-30
       words      what the page writes for each answer
       companies  one { name, symbol, answer, address, oldNames } each.
                  answer is 'on' or 'off'; address is the page to open;
                  oldNames is a list of { name, note }.

     nseList() makes one from /assets/data/answers.json, which the page
     maker writes every month from NSE's Shariah index. The three words are
     the screener's own. When each company has a page of its own (step 4.1),
     change "address" here, and nothing else. */

  function nseList(answers) {
    return {
      name: 'NSE\'s Shariah list',
      source: 'NSE\'s Nifty500 Shariah index',
      asOf: answers.asOf || '',
      words: { on: 'Halal', off: 'Not halal', unknown: 'Don\'t know yet' },
      companies: (answers.companies || []).map(function (row) {
        return {
          name: row[0],
          symbol: row[1],
          answer: row[2] === 1 ? 'on' : 'off',
          address: '/screener/?q=' + encodeURIComponent(row[1]),
          oldNames: (row[3] || []).map(function (old) { return { name: old[0], note: old[1] || '' }; })
        };
      })
    };
  }


  /* 2. WORDS ==============================================================
     "Infosys Ltd.", "INFOSYS LIMITED" and "infosys" must be the same. */

  // No part of a name when two names are compared. "lt" is how some
  // brokers cut "Ltd" ("TATA CONSULTANCY SERV LT").
  var FILLER = ['ltd', 'limited', 'lt', 'the', 'and', 'of', 'co', 'company', 'corp', 'corporation'];

  // Small letters, no accents, "&" as "and", no apostrophes.
  function plain(text) {
    return String(text).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&amp;|&/g, ' and ').replace(/['\u2019]/g, '');
  }

  // The words of a name that count: "The Tata Power Co. Ltd" → tata, power.
  function wordsOf(name) {
    return plain(name).split(/[^a-z0-9]+/).filter(function (word) {
      return word && FILLER.indexOf(word) === -1;
    });
  }

  // Only the letters and digits: "BAJAJ-AUTO" → "bajajauto", "M&M" → "mm".
  function lettersOf(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  // The first letters: "State Bank of India" → "sbi".
  function initialsOf(words) {
    return words.map(function (word) { return word.charAt(0); }).join('');
  }

  // True when the two differ by one letter: "infosis" and "infosys".
  function oneLetterOff(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    var i = 0;
    while (i < a.length && a.charAt(i) === b.charAt(i)) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }


  /* 3. TIDYING WHAT WAS TYPED =============================================
     Only names are kept. Quantities, prices and values are dropped here,
     so they are never shown, saved or used. */

  var LONGEST_NAME = 80;     // longer than this is a sentence, not a name

  // One line, tidied: "1. Infosys - 25 shares" → "Infosys". A line with no
  // letters in it, or a total, gives ''.
  function cleanLine(text) {
    var line = String(text).replace(/\s+/g, ' ').trim()
      .replace(/^[-\u2022*\u00b7]+\s*/, '')          // a dash or a dot in front
      .replace(/^\d{1,3}[.)]\s+/, '');               // "1." or "1)" in front
    var before;
    do {                                             // numbers behind the name, one after another
      before = line;
      line = line.replace(/[\s:=@x\u00d7\u2013-]+(rs\.?|\u20b9)?\s*[\d.,]+\s*%?\s*(shares?|units?|qty|nos?)?\.?$/i, '').trim();
    } while (line !== before);
    if (!/[a-z]/i.test(line) || line.length > LONGEST_NAME) return '';
    if (/^(grand |sub ?)?total\b/i.test(line)) return '';
    return line;
  }

  // What is in the box, as names: one per line, or with commas between.
  function splitTyped(text) {
    return String(text).split(/[\n\r,;\t|]+/).map(cleanLine).filter(Boolean);
  }


  /* 4. FINDING ONE COMPANY, THEN ALL OF THEM ==============================
     A company gets an answer only when it is surely the one meant:
       a. its symbol, exactly (INFY, NSE:INFY, INFY-EQ, INFY.NS)
       b. its name, or an old name, whole (with or without "Ltd")
       c. two or more words of the name, cut short, that fit ONE company
          ("Tata Consultancy Serv").
     Everything else is "unknown". A single word is never enough: "PTC" is
     PTC India, not PTC Industries. For those the page can ask "Is it one
     of these?", with suggest(). */

  // The list with every name tidied once, so a search is quick.
  function prepare(list) {
    var ready = { list: list, bySymbol: Object.create(null), byName: Object.create(null), names: [] };
    list.companies.forEach(function (company) {
      ready.bySymbol[lettersOf(company.symbol)] = company;
      [{ name: company.name, note: null }].concat(company.oldNames).forEach(function (one, place) {
        var words = wordsOf(one.name);
        var entry = { company: company, words: words, old: place > 0 ? one : null };
        ready.names.push(entry);
        if (!ready.byName[words.join('')] || place === 0) ready.byName[words.join('')] = entry;
      });
    });
    return ready;
  }

  // "NSE:INFY", "INFY-EQ" and "INFY.NS" are all INFY.
  function bareSymbol(text) {
    return lettersOf(text.trim().replace(/^(nse|bse)\s*[:_]\s*/i, '').replace(/\.(ns|bo|nse|bse)$/i, '')
      .replace(/[-\s](eq|be|bz|sm|st)$/i, ''));
  }

  // Two words fit when they are equal, or one is the other cut short
  // ("serv" and "services").
  function wordsFit(a, b) {
    return a === b || (Math.min(a.length, b.length) >= 3 && (a.indexOf(b) === 0 || b.indexOf(a) === 0));
  }

  // The names that begin with these words.
  function namesStartingWith(ready, words, fits) {
    return ready.names.filter(function (entry) {
      return words.length <= entry.words.length && words.every(function (word, i) { return fits(word, entry.words[i]); });
    });
  }

  function differentCompanies(entries) {
    return entries.map(function (entry) { return entry.company; }).filter(function (company, i, all) {
      return all.indexOf(company) === i;
    });
  }

  // One name → { company, old, cutShort } or null. "old" is the old name it
  // matched; cutShort is true for c, so the page can show what was typed.
  function findCompany(ready, text) {
    var bySymbol = ready.bySymbol[bareSymbol(text)];
    if (bySymbol) return { company: bySymbol, old: null, cutShort: false };

    var words = wordsOf(text), whole = words.join('');
    if (whole && ready.byName[whole]) return { company: ready.byName[whole].company, old: ready.byName[whole].old, cutShort: false };

    if (words.length < 2) return null;
    var cutShort = namesStartingWith(ready, words, wordsFit);
    if (differentCompanies(cutShort).length !== 1) return null;
    return { company: cutShort[0].company, old: cutShort[0].old, cutShort: true };
  }

  // Companies the visitor may have meant, for a name with no sure answer:
  // names that begin with the same whole word ("HDFC"), the first letters
  // ("SBI", "HUL"), or one letter off ("Infosis"). At most six.
  function suggest(ready, text) {
    var words = wordsOf(text), whole = words.join('');
    if (whole.length < 2) return [];
    var close = ready.names.filter(function (entry) {
      var initials = initialsOf(entry.words);
      return whole.length > 2 && (whole === initials || whole === initials + 'l');      // "hul": the "l" is Limited
    }).concat(namesStartingWith(ready, words, function (typed, name) { return typed === name; }),
      ready.names.filter(function (entry) { return whole.length > 4 && oneLetterOff(whole, entry.words.join('')); }));
    return differentCompanies(close).slice(0, 6);
  }

  // Every name → { rows, counts }. A company given twice counts once. The
  // rows come in three groups: on the list, not on it, unknown.
  // Each row is { answer, typed, company, old, cutShort }; company is null
  // when unknown.
  function checkAll(ready, names) {
    var seen = Object.create(null), groups = { on: [], off: [], unknown: [] };
    names.forEach(function (typed) {
      var found = findCompany(ready, typed);
      var key = found ? 'known ' + found.company.symbol : 'unknown ' + lettersOf(typed);
      if (seen[key]) return;
      seen[key] = true;
      var answer = found ? found.company.answer : 'unknown';
      groups[answer].push({
        answer: answer, typed: typed,
        company: found ? found.company : null, old: found ? found.old : null, cutShort: !!found && found.cutShort
      });
    });
    var rows = groups.on.concat(groups.off, groups.unknown);
    return {
      rows: rows,
      counts: { on: groups.on.length, off: groups.off.length, unknown: groups.unknown.length, all: rows.length }
    };
  }


  /* 5. READING A HOLDINGS FILE (CSV) ======================================
     A CSV is a table written as text: one line per row, commas between the
     columns. We need one column: the one with the symbol or the name.
     Brokers call it different things, and some use codes of their own, so
     every likely column is tried against the list, and the one with the
     most companies we know wins. Nothing else leaves this part: not the
     quantities, not the prices, not the lines above the table. */

  // What brokers call the column, letters only ("Stock Name" → stockname).
  var HEADINGS = ['symbol', 'tradingsymbol', 'nsesymbol', 'stocksymbol', 'scripsymbol', 'symbolname', 'instrument',
    'instrumentname', 'ticker', 'scrip', 'scripname', 'script', 'scriptname', 'stock', 'stockname', 'company',
    'companyname', 'nameofcompany', 'nameofthecompany', 'security', 'securityname', 'nameofsecurity',
    'nameofthesecurity', 'securitydescription', 'share', 'sharename', 'equity', 'name'];
  var ISIN = /^IN[A-Z0-9]{10}$/i;                    // INE009A01021: a code, not a name
  var DATE = /^\d{1,4}[-\/ ][a-z]{3}\b/i;            // 12-Jan-2026
  var HEADING_WITHIN = 40;                           // the headings are in the first 40 lines

  // The text as rows of cells. Cells in "quotes" may hold commas.
  function readRows(text) {
    text = String(text).replace(/^\ufeff/, '');
    var start = text.slice(0, 5000), comma = ',';
    [';', '\t', '|'].forEach(function (mark) {
      if (start.split(mark).length > start.split(comma).length) comma = mark;
    });
    var rows = [], row = [], cell = '', quoted = false;
    for (var i = 0; i < text.length; i++) {
      var letter = text.charAt(i);
      if (quoted) {
        if (letter !== '"') cell += letter;
        else if (text.charAt(i + 1) === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (letter === '"' && !cell.trim()) { quoted = true; cell = ''; }
      else if (letter === comma) { row.push(cell.trim()); cell = ''; }
      else if (letter === '\n' || letter === '\r') {
        row.push(cell.trim()); cell = '';
        if (row.some(Boolean)) rows.push(row);
        row = [];
      } else cell += letter;
    }
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
    return rows;
  }

  // The names in one column, from one row down. Numbers, dates, ISINs and
  // totals are left out; a name given twice comes once.
  function namesInColumn(rows, column, fromRow) {
    var seen = Object.create(null);
    return rows.slice(fromRow).map(function (row) {
      var cell = row[column] || '';
      return ISIN.test(cell) || DATE.test(cell) ? '' : cleanLine(cell);
    }).filter(function (name) {
      if (!name || seen[name]) return false;
      seen[name] = true;
      return true;
    });
  }

  /* readHoldings(ready, text) gives back one of these:
       { names, heading }  the names, and the heading they were under
       { columns }         not sure: let the visitor pick one of these,
                           each { heading, names }
       { names: [] }       no names found */
  function readHoldings(ready, text) {
    var rows = readRows(text), choices = [];

    function add(column, headingRow, heading, sure) {
      var names = namesInColumn(rows, column, headingRow + 1);
      if (!names.length) return;
      var known = names.filter(function (name) { return findCompany(ready, name); }).length;
      choices.push({ heading: heading, names: names, known: known, row: headingRow, column: column, sure: sure || known * 2 >= names.length });
    }

    // Columns under a heading we know.
    rows.slice(0, HEADING_WITHIN).forEach(function (row, r) {
      row.forEach(function (cell, c) {
        if (HEADINGS.indexOf(lettersOf(cell)) !== -1) add(c, r, cell, true);
      });
    });

    // Every other column with words in it. The table starts at its fullest
    // row. When that row already names a company, there are no headings.
    var fullest = 0;
    function filled(row) { return row.filter(Boolean).length; }
    rows.slice(0, HEADING_WITHIN).forEach(function (row, r) { if (filled(row) > filled(rows[fullest])) fullest = r; });
    if (rows.length) {
      var noHeadings = rows[fullest].some(function (cell) { return cell && findCompany(ready, cell); });
      rows[fullest].forEach(function (cell, c) {
        var there = choices.some(function (choice) { return choice.column === c && choice.row === fullest; });
        if (!there) add(c, noHeadings ? fullest - 1 : fullest, noHeadings || !cell ? 'Column ' + (c + 1) : cell, false);
      });
    }
    if (!choices.length) return { names: [] };

    // The most companies we know; then a heading we know; then the lowest
    // heading (the lines above a table can say "Name" too).
    choices.sort(function (a, b) { return b.known - a.known || (b.sure ? 1 : 0) - (a.sure ? 1 : 0) || b.row - a.row; });
    var best = choices[0];
    if (best.sure && (best.known > 0 || choices.length === 1)) return { names: best.names, heading: best.heading };
    return { columns: choices.map(function (choice) { return { heading: choice.heading, names: choice.names }; }) };
  }


  /* 6. THE LINE ABOVE THE SQUARES =========================================
     whose is 'your' (on the page) or 'my' (on the share picture). It holds
     numbers only, never a name. */

  function headline(list, counts, whose) {
    if (counts.all === 1) {
      var one = whose === 'my' ? 'My company' : 'Your company';
      if (counts.unknown) return 'We don\'t know this company yet';
      return one + (counts.on ? ' is on ' : ' is not on ') + list.name;
    }
    return counts.on + ' of ' + whose + ' ' + counts.all + ' companies ' + (counts.on === 1 ? 'is' : 'are') + ' on ' + list.name;
  }

  return {
    nseList: nseList, prepare: prepare, splitTyped: splitTyped, cleanLine: cleanLine, findCompany: findCompany,
    suggest: suggest, checkAll: checkAll, readRows: readRows, readHoldings: readHoldings, headline: headline
  };

})();

if (typeof module !== 'undefined' && module.exports) module.exports = StockMatch;
