/* ==========================================================================
   PUREVESTING — THE DEBT PLANNER MATHS
   Save at:  /assets/calc/debt.js
   Shows on: /debt-planner/ ("In what order do I close my loans, and when
   am I debt-free?"), and "My debt plan" on /me/.

   The visitor types one row per loan or card: what is still owed, the
   yearly rate in %, and what they pay each month. One more box: an extra
   amount they can pay each month (it may be 0). These small "pure"
   functions do the arithmetic. None of them reads the page, the internet
   or the phone's storage, so tests/debt.test.js can check every one. Run
   the tests with:  node --test tests/

   THE SUM, IN PLAIN WORDS
   Every month, for every loan that still has money owed:
     1. The month's interest is added: owed × yearly rate ÷ 12.
     2. The loan's own payment is paid (never more than what is owed).
     3. The extra, plus the payments of loans that are already closed,
        plus any unused part of a payment (when a loan needs less than its
        payment to close), goes to the open loan with the highest rate.
        If that loan closes, what is left goes to the loan with the next
        highest rate.
   This repeats until nothing is owed. Nothing is rounded along the way,
   only what is shown. If money is still owed after 600 months (50 years),
   the plan "does not end".
   The same loans are also worked out with their own payments only (no
   extra, and nothing passed on), so the page can say how much sooner and
   how much less interest the plan gives.

   This is arithmetic. It never tells anyone to stop paying a loan.

   The page's screen code (/assets/tools/debt-page.js) uses these as
   Debt.plan(...) and so on; the tests load the same file with require().
   ========================================================================== */

var Debt = (function () {

  /* 1. THE LIMITS ========================================================= */

  // After this many months (50 years) a plan that still owes money is
  // called "this does not end".
  var MAX_MONTHS = 600;

  // A loan with less than this left (a millionth of a rupee) counts as
  // closed. It only hides the tiny errors computers make with decimals.
  var CLOSED_BELOW = 0.000001;

  // A yearly rate above this is taken as a typing mistake.
  var HIGHEST_RATE = 1000;

  // Up to this many months the row of squares has one square per month;
  // beyond it, one square per year, so the row stays short.
  var MONTH_SQUARES_UP_TO = 120;

  var MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'
  ];


  /* 2. READING WHAT THE VISITOR TYPED ====================================== */

  function isBlank(typed) {
    return String(typed === undefined || typed === null ? '' : typed).trim() === '';
  }

  // An amount in rupees. Commas (1,23,456), spaces and a ₹ sign are left
  // out. Empty, or anything that is not a plain number of zero or more,
  // counts as 0.
  function amountIn(typed) {
    var text = String(typed === undefined || typed === null ? '' : typed).replace(/[,\s₹]/g, '');
    var looksLikeANumber = /^\d*\.?\d*$/.test(text) && /\d/.test(text);
    return looksLikeANumber ? parseFloat(text) : 0;
  }

  // A yearly rate in per cent: "42", "42%", " 11.5 % ". Gives back null
  // when it is empty, not a plain number, or above 1000 (a typing
  // mistake). 0 is allowed: some loans carry no interest.
  function rateIn(typed) {
    var text = String(typed === undefined || typed === null ? '' : typed).replace(/[\s%]/g, '');
    var looksLikeANumber = /^\d*\.?\d*$/.test(text) && /\d/.test(text);
    if (!looksLikeANumber) return null;
    var rate = parseFloat(text);
    return rate > HIGHEST_RATE ? null : rate;
  }

  // Turns the typed rows into loans. Each row looks like
  //   { kind: 'Credit card', owed: '60,000', rate: '42', pay: '3,000' }
  // A row with no name picked is called "Loan 1", "Loan 2"… by its place.
  // A row with nothing typed is skipped. A row with something typed but
  // not all three of owed, rate and payment is "unfinished": it is left
  // out of the sum, and listed in `unfinished` with the first thing that
  // is missing ('owed', 'rate' or 'pay'), so the page can say what to type.
  function readRows(rows) {
    var loans = [];
    var unfinished = [];
    (rows || []).forEach(function (row, index) {
      row = row || {};
      if (isBlank(row.owed) && isBlank(row.rate) && isBlank(row.pay)) return;
      var owed = amountIn(row.owed);
      var rate = rateIn(row.rate);
      var pay = amountIn(row.pay);
      if (owed <= 0) {
        unfinished.push({ index: index, missing: 'owed' });
      } else if (rate === null) {
        unfinished.push({ index: index, missing: 'rate' });
      } else if (pay <= 0) {
        unfinished.push({ index: index, missing: 'pay' });
      } else {
        loans.push({
          index: index,
          kind: isBlank(row.kind) ? 'Loan ' + (index + 1) : String(row.kind).trim(),
          owed: owed,
          rate: rate,
          pay: pay
        });
      }
    });
    return { loans: loans, unfinished: unfinished };
  }


  /* 3. ONE MONTH'S INTEREST ================================================ */

  // The interest a loan adds in one month: owed × yearly rate ÷ 12.
  // monthlyInterest(60000, 42) → 2100
  function monthlyInterest(owed, ratePercent) {
    return owed * ratePercent / 100 / 12;
  }


  /* 4. THE MONTH-BY-MONTH SUM ============================================== */

  function isOpen(state) {
    return state.owed > CLOSED_BELOW;
  }

  // Marks a loan closed, in the month it first has nothing left.
  function closeIfDone(state, month) {
    if (state.owed <= CLOSED_BELOW) {
      state.owed = 0;
      if (state.closesIn === null) state.closesIn = month;
    }
  }

  // The order the extra money goes in: highest rate first. The same rate:
  // the smaller amount first. Still the same: the order they were typed.
  // Gives back the positions in `loans`, in that order.
  function priorityOrder(loans) {
    return loans.map(function (loan, position) { return position; }).sort(function (a, b) {
      if (loans[b].rate !== loans[a].rate) return loans[b].rate - loans[a].rate;
      if (loans[a].owed !== loans[b].owed) return loans[a].owed - loans[b].owed;
      return a - b;
    });
  }

  // Runs the months. passOn = true: the extra, the payments of closed
  // loans and unused parts of payments go to the highest rate (the plan).
  // passOn = false: each loan only ever gets its own payment (the
  // comparison, "own payments only"; extra is ignored).
  // Gives back, for every loan in the same order as `loans`:
  //   closesIn      the month it closes, or null if it never does
  //   firstInterest the interest added in month 1
  // and for the whole: never, months, interestTotal (null when it never ends).
  function runMonths(loans, extra, passOn) {
    var states = loans.map(function (loan) {
      return { owed: loan.owed, rate: loan.rate, pay: loan.pay, closesIn: null, firstInterest: 0 };
    });
    var order = priorityOrder(loans);
    var month = 0;
    var interestTotal = 0;

    while (month < MAX_MONTHS && states.some(isOpen)) {
      month += 1;

      // Payments of loans that closed in an earlier month are free again.
      var freedPayments = 0;
      states.forEach(function (state) {
        if (!isOpen(state)) freedPayments += state.pay;
      });

      // 1. Every open loan adds its month's interest.
      states.forEach(function (state) {
        if (!isOpen(state)) return;
        var interest = monthlyInterest(state.owed, state.rate);
        state.owed += interest;
        interestTotal += interest;
        if (month === 1) state.firstInterest = interest;
      });

      // 2. Every open loan pays its own payment (never more than owed).
      var pool = passOn ? extra + freedPayments : 0;
      states.forEach(function (state) {
        if (!isOpen(state)) return;
        var paid = Math.min(state.pay, state.owed);
        state.owed -= paid;
        if (passOn) pool += state.pay - paid;
        closeIfDone(state, month);
      });

      // 3. The pool goes to the open loan with the highest rate; what a
      //    closed loan does not need moves on to the next highest rate.
      if (passOn) {
        order.forEach(function (position) {
          var state = states[position];
          if (pool <= 0 || !isOpen(state)) return;
          var paid = Math.min(pool, state.owed);
          state.owed -= paid;
          pool -= paid;
          closeIfDone(state, month);
        });
      }
    }

    var never = states.some(isOpen);
    return {
      never: never,
      months: never ? null : month,
      interestTotal: never ? null : interestTotal,
      states: states
    };
  }


  /* 5. THE PLAN ============================================================ */

  // The whole answer for the page.
  //   loans: from readRows(...).loans      extra: rupees a month (0 is fine)
  // Gives back:
  //   never          true when money is still owed after 600 months
  //   months         months until nothing is owed (null when it never ends)
  //   interestTotal  all the interest still to pay (null when it never ends)
  //   order          the loans, highest rate first, each with: position
  //                  (1, 2, 3…), index (its row), kind, owed, rate, pay,
  //                  firstInterest, closesIn (null if never), ownClosesIn
  //                  (the month with its own payments only), neverEndsAlone
  //   ownOnly        { never, months, interestTotal } for own payments only
  //   monthsSooner   own-only months minus plan months
  //   interestSaved  own-only interest minus plan interest
  //   rescued        true when own payments alone never end, but the plan does
  // monthsSooner and interestSaved are null unless both ends.
  function plan(loans, extra) {
    loans = loans || [];
    var extraRupees = extra > 0 ? extra : 0;
    var withPlan = runMonths(loans, extraRupees, true);
    var ownOnly = runMonths(loans, 0, false);

    var order = priorityOrder(loans).map(function (position, place) {
      var loan = loans[position];
      return {
        position: place + 1,
        index: loan.index,
        kind: loan.kind,
        owed: loan.owed,
        rate: loan.rate,
        pay: loan.pay,
        firstInterest: withPlan.states[position].firstInterest,
        closesIn: withPlan.states[position].closesIn,
        ownClosesIn: ownOnly.states[position].closesIn,
        neverEndsAlone: ownOnly.states[position].closesIn === null
      };
    });

    var bothEnd = !withPlan.never && !ownOnly.never && loans.length > 0;
    return {
      never: withPlan.never,
      months: withPlan.months,
      interestTotal: withPlan.interestTotal,
      order: order,
      ownOnly: { never: ownOnly.never, months: ownOnly.months, interestTotal: ownOnly.interestTotal },
      monthsSooner: bothEnd ? ownOnly.months - withPlan.months : null,
      interestSaved: bothEnd ? ownOnly.interestTotal - withPlan.interestTotal : null,
      rescued: loans.length > 0 && !withPlan.never && ownOnly.never
    };
  }

  // True when this loan, paid only with its own payment, is not closed in
  // 600 months. The page shows "At this payment this loan never ends."
  function neverEndsAlone(loan) {
    return runMonths([loan], 0, false).never;
  }


  /* 6. MONTH NAMES ========================================================= */

  // Month 1 is the month after `today`, month 2 the one after that, and
  // so on. today is a Date. monthName(new Date(2026, 11, 6), 22) gives
  //   { year: 2028, name: 'October', text: 'October 2028', short: 'Oct 2028' }
  function monthName(today, monthNumber) {
    var counted = today.getFullYear() * 12 + today.getMonth() + monthNumber;
    var year = Math.floor(counted / 12);
    var name = MONTH_NAMES[counted - year * 12];
    return {
      year: year,
      name: name,
      text: name + ' ' + year,
      short: name.slice(0, 3) + ' ' + year
    };
  }


  /* 7. THE ROW OF SQUARES ================================================== */

  // The small squares under the answer: one per month until the last loan
  // closes (one per year when that is more than 120 months). Each square
  // lists, in `closes`, the numbers (1, 2, 3… as in the order) of the loans
  // that close in it, so the page can mark it; and in `closedBefore`, how
  // many loans closed in an earlier square, so the page can tint the
  // squares more as loans close.
  // Gives { unit: 'month' or 'year',
  //         squares: [ { closes: [1], closedBefore: 0 }, … ] }.
  function monthSquares(thePlan) {
    if (thePlan.never || !thePlan.months) return { unit: 'month', squares: [] };
    var monthsPerSquare = thePlan.months > MONTH_SQUARES_UP_TO ? 12 : 1;
    var squares = [];
    for (var i = 0; i < Math.ceil(thePlan.months / monthsPerSquare); i++) {
      squares.push({ closes: [], closedBefore: 0 });
    }
    thePlan.order.forEach(function (loan) {
      if (loan.closesIn === null) return;
      squares[Math.ceil(loan.closesIn / monthsPerSquare) - 1].closes.push(loan.position);
    });
    var closedSoFar = 0;
    squares.forEach(function (square) {
      square.closedBefore = closedSoFar;
      closedSoFar += square.closes.length;
    });
    return { unit: monthsPerSquare === 1 ? 'month' : 'year', squares: squares };
  }


  /* 8. HOW MUCH IS PAID ====================================================
     For the ring on /me/. The first plan someone saves is the start. When
     they come back, type what is owed now and save again, the difference
     is what they paid. */

  // What all the rows still owe together, finished rows or not.
  function totalOwed(rows) {
    return (Array.isArray(rows) ? rows : []).reduce(function (sum, row) {
      return sum + amountIn(row && row.owed);
    }, 0);
  }

  // The amount to measure from: the most ever owed in a saved plan. A new
  // loan that takes the total higher moves the start up with it.
  // saved: the plan saved before ({ rows, start }), or null.
  function startOwed(saved, rowsNow) {
    var before = saved ? Math.max(amountIn(saved.start), totalOwed(saved.rows)) : 0;
    return Math.max(before, totalOwed(rowsNow));
  }

  // How many whole per cent are paid: startOwed 1,00,000 and 60,000 owed
  // now → 40. Rounded down, so 100 means nothing is owed.
  function percentPaid(start, owedNow) {
    if (!(start > 0) || owedNow >= start) return 0;
    return Math.floor((start - owedNow) / start * 100);
  }


  /* 9. WRITING NUMBERS ===================================================== */

  // Indian commas on a whole number: 1234567 → "12,34,567".
  function withIndianCommas(whole) {
    var digits = String(whole);
    if (digits.length <= 3) return digits;
    var lastThree = digits.slice(-3);
    var rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return rest + ',' + lastThree;
  }

  // Whole rupees with Indian commas, no paise: 55856.6 → "₹55,857",
  // 108638.36 → "₹1,08,638". Only the shown figure is rounded.
  function formatRupees(amount) {
    var rupees = Math.abs(Math.round(amount));
    return '₹' + withIndianCommas(rupees);
  }

  // A yearly rate: 42 → "42%", 11.5 → "11.5%".
  function formatRate(rate) {
    return String(Math.round(rate * 100) / 100) + '%';
  }


  /* 10. WHAT OTHER FILES MAY USE ============================================ */

  return {
    MAX_MONTHS: MAX_MONTHS,
    amountIn: amountIn,
    rateIn: rateIn,
    readRows: readRows,
    monthlyInterest: monthlyInterest,
    plan: plan,
    neverEndsAlone: neverEndsAlone,
    monthName: monthName,
    monthSquares: monthSquares,
    totalOwed: totalOwed,
    startOwed: startOwed,
    percentPaid: percentPaid,
    withIndianCommas: withIndianCommas,
    formatRupees: formatRupees,
    formatRate: formatRate
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Debt;
}
