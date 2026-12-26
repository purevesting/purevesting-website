/* ==========================================================================
   PUREVESTING — THE SUMS OF "WHAT I GAVE"
   Save at:  /assets/calc/giving.js
   Shows on: /me/, a member's yearly record (step 5.4). It is loaded only
             while the membership is open.

   A gift is one thing somebody gave on one day:
     { id: 'g1a2b3', day: '2026-03-12', what: 'zakat', amount: 2500 }
   "what" is 'zakat', 'purification' or 'interest'. The amount is in rupees,
   with paise when there are some.

   A year is January to December, by the day of the gift.

   Small "pure" functions: they read no page, no internet and no storage.
   tests/giving.test.js checks them.
   ========================================================================== */

var Giving = (function () {

  // The three kinds, in the order they show.
  var KINDS = ['zakat', 'purification', 'interest'];
  var MOST_RUPEES = 1000000000;       // ₹100 crore: anything above is a typing mistake

  // Adds rupees without the tiny errors computers make with decimals.
  function add(gifts) {
    return gifts.reduce(function (paise, gift) { return paise + Math.round(gift.amount * 100); }, 0) / 100;
  }

  // One year's gifts, the newest first, with the total of each kind.
  //   yearOf(gifts, 2026) → { year, gifts: [...], zakat: 2500, purification: 0, interest: 412.5, all: 2912.5 }
  function yearOf(gifts, year) {
    var mine = gifts.filter(function (gift) { return Number(gift.day.slice(0, 4)) === year; })
      .sort(function (one, other) { return one.day === other.day ? 0 : one.day < other.day ? 1 : -1; });
    var found = { year: year, gifts: mine, all: add(mine) };
    KINDS.forEach(function (kind) {
      found[kind] = add(mine.filter(function (gift) { return gift.what === kind; }));
    });
    return found;
  }

  // The years to choose from, the newest first. This year is always there.
  function years(gifts, today) {
    var found = [Number(today.slice(0, 4))];
    gifts.forEach(function (gift) {
      var year = Number(gift.day.slice(0, 4));
      if (found.indexOf(year) === -1) found.push(year);
    });
    return found.sort(function (one, other) { return other - one; });
  }

  // "2,500" or "₹ 2500.50" → 2500 or 2500.5. Anything else → 0.
  function amountIn(typed) {
    var text = String(typed === undefined || typed === null ? '' : typed).replace(/[,\s₹]/g, '');
    var amount = /^(\d+\.?\d*|\.\d+)$/.test(text) ? Math.round(parseFloat(text) * 100) / 100 : 0;
    return amount <= MOST_RUPEES ? amount : 0;
  }

  // What is wrong with a gift that was typed in: 'what', 'amount', 'day', or
  // '' when it is fine. A gift can't be given on a day that has not come.
  function problemWith(gift, today) {
    if (KINDS.indexOf(gift.what) === -1) return 'what';
    if (!(gift.amount > 0)) return 'amount';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(gift.day) || gift.day < '2000-01-01' || gift.day > today) return 'day';
    return '';
  }

  return { KINDS: KINDS, yearOf: yearOf, years: years, amountIn: amountIn, problemWith: problemWith };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Giving;
}
