/* ==========================================================================
   PUREVESTING — THE INTEREST MATHS
   Save at:  /assets/calc/interest.js
   Shows on: /interest-to-give-away/ ("How much bank interest should I give
   away?").

   The visitor types one row per "interest credited" line of a bank
   statement. These small "pure" functions add the rows up and write the
   total the way the page shows it. None of them reads the page, the
   internet or the phone's storage, so tests/interest.test.js can check
   every one. Run the tests with:  node --test tests/

   The page's screen code (/assets/tools/interest-page.js) uses them as
   Interest.addUp([...]) and so on; the tests load the same file with
   require().
   ========================================================================== */

var Interest = (function () {

  /* 1. READING ONE ROW ===================================================
     What the visitor typed, as a number of rupees. Commas (1,234.50),
     spaces and a ₹ sign are left out. An empty row, or anything that is
     not a plain number of zero or more, counts as 0, so it never changes
     the total. */

  function amountIn(typed) {
    var text = String(typed === undefined || typed === null ? '' : typed).replace(/[,\s₹]/g, '');
    var looksLikeANumber = /^\d*\.?\d*$/.test(text) && /\d/.test(text);
    return looksLikeANumber ? parseFloat(text) : 0;
  }


  /* 2. ADDING THE ROWS UP ================================================
     The total of every row, to the paisa. Computers make tiny errors with
     decimals (0.1 + 0.2 comes out as 0.30000000000000004), so the total
     is rounded to two decimals at the end.
     addUp(['412', '398', '455', '431']) → 1696 */

  function addUp(rows) {
    var total = (rows || []).reduce(function (sum, row) {
      return sum + amountIn(row);
    }, 0);
    return Math.round(Number((total * 100).toFixed(6))) / 100;
  }


  /* 3. WRITING A TOTAL ===================================================
     In rupees with Indian commas: 1696 → "₹1,696", 123456.5 →
     "₹1,23,456.50". Paise show only when there are some. */

  // Indian commas on a whole number: 1234567 → "12,34,567".
  function withIndianCommas(whole) {
    var digits = String(whole);
    if (digits.length <= 3) return digits;
    var lastThree = digits.slice(-3);
    var rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return rest + ',' + lastThree;
  }

  function formatRupees(amount) {
    var paise = Math.round(amount * 100);
    var rupees = Math.floor(paise / 100);
    var left = paise % 100;
    var words = '₹' + withIndianCommas(rupees);
    if (left > 0) words += '.' + (left < 10 ? '0' : '') + left;
    return words;
  }


  /* 4. WHAT OTHER FILES MAY USE ========================================== */

  return {
    amountIn: amountIn,
    addUp: addUp,
    withIndianCommas: withIndianCommas,
    formatRupees: formatRupees
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Interest;
}
