/* ==========================================================================
   PUREVESTING — THE COMPANY CHECK MATHS
   Save at:  /assets/calc/screen.js
   Shows on: /check-a-stock/ (all six limits) and /methodology/ (the small
   tool "Try it", which uses two of the six).

   Two sets of limits check a company's money: NSE's and the international
   standard's. Each has three. These small "pure" functions work out a
   company's six percentages and say which are within their limit. None of
   them reads the page, the internet or the phone's storage, so
   tests/screen.test.js can check every one. Run the tests with:
   node --test tests/

   THE SUM, IN PLAIN WORDS
   Each check is one number as a percentage of a bigger one:
   part × 100 ÷ whole. Then it is compared with the limit.
     "Up to 25%"  the limit itself is still within.
     "Under 5%"   the limit itself is already over.
   Nothing is rounded before it is compared, only what is shown.

   THE LIMITS ARE THE TABLE'S on /methodology/. If a limit changes, change
   it in that table, in CHECKS below and in the words on /check-a-stock/.
   The test fails until all three agree.

   The pages use these as StockScreen.checkCompany(...) and so on; the
   tests load the same file with require().
   ========================================================================== */

var StockScreen = (function () {

  /* 1. THE SIX CHECKS =====================================================
     id      the name of the check, used in the page's ids
     screen  whose limit it is: 'nse' or 'intl' (the international standard)
     parts   the boxes that are added up on top
     whole   the box they are divided by
     limit   the limit, in %
     rule    'upTo' (the limit itself is within) or 'under' (it is over)
     scale   the % at the right end of the bar */

  var CHECKS = [
    { id: 'nse-debt', screen: 'nse', limit: 25, rule: 'upTo', scale: 50,
      parts: ['debt'], whole: 'assets' },
    { id: 'nse-income', screen: 'nse', limit: 2.5, rule: 'upTo', scale: 5,
      parts: ['interest'], whole: 'income' },
    { id: 'nse-cash', screen: 'nse', limit: 90, rule: 'upTo', scale: 100,
      parts: ['receivables', 'cash'], whole: 'assets' },

    { id: 'intl-debt', screen: 'intl', limit: 30, rule: 'upTo', scale: 50,
      parts: ['debt'], whole: 'marketValue' },
    { id: 'intl-deposits', screen: 'intl', limit: 30, rule: 'upTo', scale: 50,
      parts: ['deposits'], whole: 'marketValue' },
    // Interest is itself income that is not allowed, so this check adds the
    // two together (the paper in the page's Sources counts it that way too).
    { id: 'intl-income', screen: 'intl', limit: 5, rule: 'under', scale: 10,
      parts: ['interest', 'notAllowed'], whole: 'income' }
  ];

  // Computers make tiny errors with decimals. This allowance stops them
  // from putting a company that sits exactly on a limit on the wrong side.
  var TINY = 1e-9;

  // One check, by its id: findCheck('nse-debt').
  function findCheck(id) {
    return CHECKS.filter(function (check) { return check.id === id; })[0];
  }


  /* 2. READING A BOX ======================================================
     "8,000", "₹ 8,000" and "8000.50" are numbers. An empty box, a minus or
     a word gives null: "no number here", which is not the same as 0. */

  function amountIn(typed) {
    var plain = String(typed === null || typed === undefined ? '' : typed).replace(/[₹,\s]/g, '');
    return /^(\d+\.?\d*|\.\d+)$/.test(plain) ? parseFloat(plain) : null;
  }


  /* 3. ONE CHECK ========================================================== */

  // The part as a percentage of the whole. null when it can't be worked
  // out: a number is missing, the part is below zero, or the whole is not
  // above zero.
  function percentOf(part, whole) {
    if (part === null || whole === null || !(whole > 0) || !(part >= 0)) return null;
    return part * 100 / whole;
  }

  function isWithin(percent, check) {
    return check.rule === 'under' ? percent < check.limit - TINY : percent <= check.limit + TINY;
  }

  // How far along its track the bar goes, 0 to 100. A figure past the end
  // of the scale stops at the end.
  function barLength(percent, check) {
    return percent === null ? 0 : Math.min(percent, check.scale) * 100 / check.scale;
  }

  // Where the limit's line stands on the same track, 0 to 100.
  function limitPlace(check) {
    return check.limit * 100 / check.scale;
  }

  // The figure in words: "27.50%", or a dash when there is none. If
  // rounding would put it on the wrong side of the limit ("25.00%" for
  // 25.004%, which is over), it is shown with more decimals.
  function percentText(percent, check, decimals) {
    if (percent === null) return '—';
    var places = decimals;
    while (places < 6 && isWithin(Number(percent.toFixed(places)), check) !== isWithin(percent, check)) places += 1;
    return percent.toFixed(places) + '%';
  }


  /* 4. THE WHOLE COMPANY ==================================================
     "numbers" holds the nine boxes, each a number or null: assets, debt,
     receivables, cash, deposits, income, interest, notAllowed and
     marketValue, all in ₹ crore. Gives back one result per check:
       percent     the figure, or null when it can't be worked out
       within      true, false, or null when there is no figure
       empty       the boxes this check still needs
       zeroWhole   the box to divide by, if it holds 0 */

  function checkCompany(numbers) {
    return CHECKS.map(function (check) {
      var needed = check.parts.concat(check.whole);
      var empty = needed.filter(function (name) { return typeof numbers[name] !== 'number'; });
      var percent = null;
      if (empty.length === 0) {
        var part = check.parts.reduce(function (sum, name) { return sum + numbers[name]; }, 0);
        percent = percentOf(part, numbers[check.whole]);
      }
      return {
        id: check.id,
        check: check,
        percent: percent,
        within: percent === null ? null : isWithin(percent, check),
        empty: empty,
        zeroWhole: numbers[check.whole] === 0 ? check.whole : null
      };
    });
  }

  // The one line above the two cards. Until all six are worked out it only
  // counts them; it never says "within" early.
  function headline(results) {
    var done = results.filter(function (result) { return result.percent !== null; });
    if (done.length < results.length) return done.length + ' of ' + results.length + ' worked out';

    var over = results.filter(function (result) { return !result.within; });
    if (over.length === 0) return 'Within all six limits';

    var nseOver = over.some(function (result) { return result.check.screen === 'nse'; });
    var intlOver = over.some(function (result) { return result.check.screen === 'intl'; });
    if (!nseOver) return 'Within NSE\'s limits, over the international standard\'s';
    if (!intlOver) return 'Within the international standard\'s limits, over NSE\'s';
    return 'Over ' + over.length + ' of ' + results.length + ' limits';
  }


  return {
    CHECKS: CHECKS,
    findCheck: findCheck,
    amountIn: amountIn,
    percentOf: percentOf,
    isWithin: isWithin,
    barLength: barLength,
    limitPlace: limitPlace,
    percentText: percentText,
    checkCompany: checkCompany,
    headline: headline
  };
})();

// Lets the tests load this file. A browser has no "module", so it skips this.
if (typeof module !== 'undefined' && module.exports) { module.exports = StockScreen; }
