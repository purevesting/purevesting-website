/* ==========================================================================
   PUREVESTING — THE LOAN CALCULATOR MATHS
   Save at:  /assets/calc/loan.js
   Shows on: /loan-calculator/ ("How much does a loan really cost?").

   A loan has four numbers:
     1. the amount borrowed      3. the EMI (what is paid each month)
     2. the interest a year, %   4. the time, in months
   Anyone who knows three of them can work out the fourth. Part 2 below has
   one small function for each: findEmi, findRate, findAmount, findMonths.
   Part 3 then runs the loan month by month, for the totals and the table.

   These are "pure" functions: they only do sums. None of them reads the
   page, so tests/loan.test.js can check every one. Run the tests with:
     node --test tests/

   THE SUM, IN PLAIN WORDS
     EMI = amount × m × (1 + m)^months ÷ ((1 + m)^months − 1),
     where m = the yearly rate ÷ 12 ÷ 100.
   The other three are the same sum, worked backwards. Nothing is rounded
   along the way, only what is shown.
   ========================================================================== */

var Loan = (function () {

  /* 1. THE LIMITS ========================================================= */

  // A yearly rate above this is taken as a typing mistake.
  var HIGHEST_RATE = 200;

  // The longest loan, in months (50 years).
  var MAX_MONTHS = 600;

  // Banks round an EMI to a whole rupee, so a real EMI can leave a few
  // rupees over at the end. When what is left is less than a tenth of one
  // EMI, it is added to the last payment and not counted as one more month.
  var SMALL_LEFTOVER = 0.1;


  /* 2. FINDING THE ONE MISSING NUMBER ====================================== */

  // The yearly rate in % as a monthly part: 12 → 0.01.
  function monthlyRate(ratePercent) {
    return ratePercent / 100 / 12;
  }

  // The EMI. findEmi(3000000, 8.5, 240) → 26034.70
  function findEmi(amount, ratePercent, months) {
    var m = monthlyRate(ratePercent);
    if (m === 0) return amount / months;
    return amount * m / (1 - Math.pow(1 + m, -months));
  }

  // The amount an EMI pays for. findAmount(26034.70, 8.5, 240) → 3000000
  function findAmount(emi, ratePercent, months) {
    return emi / findEmi(1, ratePercent, months);
  }

  // The interest a year, in %. No short sum gives it, so this tries a rate
  // in the middle, sees if its EMI is too big or too small, and halves the
  // gap, 60 times. findRate(3000000, 26034.70, 240) → 8.5
  // Gives back null when no rate fits:
  //   the payments add up to less than the loan, or
  //   the rate would be above HIGHEST_RATE.
  function findRate(amount, emi, months) {
    var paid = emi * months;
    if (Math.abs(paid - amount) < 0.000001 * amount) return 0;   // no interest
    if (paid < amount) return null;
    if (emi > findEmi(amount, HIGHEST_RATE, months)) return null;
    var low = 0, high = HIGHEST_RATE;
    for (var i = 0; i < 60; i++) {
      var middle = (low + high) / 2;
      if (findEmi(amount, middle, months) > emi) high = middle;
      else low = middle;
    }
    return (low + high) / 2;
  }

  // The number of months until nothing is owed (a whole number).
  // findMonths(3000000, 8.5, 26034.70) → 240
  // Gives back null when the EMI is not more than the interest: that loan
  // never ends.
  function findMonths(amount, ratePercent, emi) {
    var m = monthlyRate(ratePercent);
    var exact;
    if (m === 0) {
      exact = amount / emi;
    } else {
      if (emi <= amount * m) return null;
      exact = -Math.log(1 - amount * m / emi) / Math.log(1 + m);
    }
    var whole = Math.floor(exact);
    var months = exact - whole < SMALL_LEFTOVER ? whole : whole + 1;
    return Math.max(1, months);
  }


  /* 3. THE LOAN, MONTH BY MONTH ============================================ */

  // Runs the whole loan. The last payment is whatever is left to pay, so
  // the loan always ends at exactly 0. Gives back:
  //   total      everything paid back
  //   interest   how much of it is interest
  //   years      one row a year: { paid, interest, owed }
  function run(amount, ratePercent, months, emi) {
    var m = monthlyRate(ratePercent);
    var owed = amount, total = 0, years = [];
    for (var month = 1; month <= months; month++) {
      if (month % 12 === 1) years.push({ paid: 0, interest: 0, owed: 0 });
      var year = years[years.length - 1];
      var interest = owed * m;
      var paid = month === months ? owed + interest : emi;
      owed = month === months ? 0 : owed + interest - paid;
      total += paid;
      year.paid += paid;
      year.interest += interest;
      year.owed = owed;
    }
    return { total: total, interest: total - amount, years: years };
  }


  /* 4. THE WHOLE ANSWER ==================================================== */

  function isAmount(x) { return x > 0 && isFinite(x); }
  function isRate(x) { return x >= 0 && x <= HIGHEST_RATE; }
  function isTime(x) { return x >= 1 && x <= MAX_MONTHS; }

  // What the page asks for. `find` is the number to work out: 'emi',
  // 'rate', 'amount' or 'time'. `known` holds the other three:
  //   { amount, rate, emi, months }
  // Gives back { amount, rate, emi, months, total, interest, years }, or
  // { problem: … } when there is no answer:
  //   'amount', 'rate', 'emi' or 'time'   that box is empty or out of range
  //   'pays-too-little'  the payments add up to less than the loan
  //   'rate-too-high'    the rate would be above HIGHEST_RATE
  //   'never-ends'       the EMI does not even cover the interest
  //   'too-long'         it would take more than MAX_MONTHS
  function answer(find, known) {
    var amount = known.amount, rate = known.rate, emi = known.emi, months = known.months;

    if (find !== 'amount' && !isAmount(amount)) return { problem: 'amount' };
    if (find !== 'emi' && !isAmount(emi)) return { problem: 'emi' };
    if (find !== 'rate' && !isRate(rate)) return { problem: 'rate' };
    if (find !== 'time' && !isTime(months)) return { problem: 'time' };

    if (find === 'emi') emi = findEmi(amount, rate, months);
    if (find === 'amount') amount = findAmount(emi, rate, months);
    if (find === 'rate') {
      rate = findRate(amount, emi, months);
      if (rate === null) return { problem: emi * months < amount ? 'pays-too-little' : 'rate-too-high' };
    }
    if (find === 'time') {
      months = findMonths(amount, rate, emi);
      if (months === null) return { problem: 'never-ends' };
      if (months > MAX_MONTHS) return { problem: 'too-long' };
    }

    var whole = run(amount, rate, months, emi);
    return {
      amount: amount, rate: rate, emi: emi, months: months,
      total: whole.total, interest: whole.interest, years: whole.years
    };
  }


  /* 5. WRITING THE TIME AND THE RATE ======================================= */

  // 240 → "20 years", 13 → "1 year 1 month", 9 → "9 months".
  function timeInWords(months) {
    var years = Math.floor(months / 12), rest = months % 12, parts = [];
    if (years) parts.push(years + (years === 1 ? ' year' : ' years'));
    if (rest) parts.push(rest + (rest === 1 ? ' month' : ' months'));
    return parts.join(' ');
  }

  // Two decimals at most: 8.4999 → "8.5%", 12.6824 → "12.68%".
  function formatRate(ratePercent) {
    return String(Math.round(ratePercent * 100) / 100) + '%';
  }


  /* 6. WHAT OTHER FILES MAY USE ============================================ */

  return {
    HIGHEST_RATE: HIGHEST_RATE,
    MAX_MONTHS: MAX_MONTHS,
    findEmi: findEmi,
    findRate: findRate,
    findAmount: findAmount,
    findMonths: findMonths,
    run: run,
    answer: answer,
    timeInWords: timeInWords,
    formatRate: formatRate
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Loan;
}
