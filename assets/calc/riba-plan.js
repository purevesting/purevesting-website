/* ==========================================================================
   PUREVESTING — THE FULL PLAN MATHS ("Loan & Riba Free Plan", ₹149)
   Save at:  /assets/calc/riba-plan.js
   Shows on: /plan/ (the full plan, opened with the plan code) and its PDF.

   It works the plan out from the same answers as the Riba Check result page
   (/result/), on the visitor's phone. Nothing is sent or kept.

   THE SAME ENGINE AS THE RESULT PAGE
   The loans are run month by month by assets/calc/riba-check.js (the same
   function the result page uses for "Interest you could save"), so the plan
   and the result page can never disagree: the same extra money, the same
   order, the same interest saved, the same loan-free month.

   THE SUMS, IN PLAIN WORDS
   - Free money = take-home salary − household expenses − all monthly loan
     payments. Half of it (settings: freeMoneyShare) goes to the loans as
     extra; the other half stays with the family, for safety.
   - The plan: every loan keeps getting its own payment. The extra, plus the
     payment of every loan that has closed, goes to the open loan with the
     highest rate first (the costliest first). Month by month.
   - Paying only EMIs: the same loans, each with its own payment only. A loan
     that only ever pays its interest (a card paid with the minimum, a gold
     loan paid with interest only) never closes this way, and the plan says
     so instead of making up a date.
   - Interest saved: own payments only − the plan, over the same months
     (exactly the result page's number).
   - No free money: the plan shows what a small extra (settings: planBoost)
     would do, worked out the same way.
   - Purification: the interest received in a year (the result page's "riba
     you receive"), item by item. EPF interest is shown apart, never added.
   - Zakat: worked out by assets/calc/zakat.js (the zakat calculator's own
     maths), with its starting answers, from the savings, deposits,
     investments and gold bonds in the answers, less what is owed in the next
     12 months, against the silver nisab of the day (prices.json). An
     estimate: the form does not ask about jewellery or cash at home.

   Small "pure" functions: nothing here reads the page, the internet or the
   phone's storage. tests/riba-plan.test.js checks them, and a separate
   Python calculation checks the figures.
   ========================================================================== */

var RibaPlan = (function (Check, Zakat) {

  /* 1. THE PLAN CODE ======================================================= */

  // What a person typed, made ready to compare: no spaces anywhere, capital
  // letters. ' noor 1211 ' → 'NOOR1211'
  function normaliseCode(typed) {
    return String(typed === undefined || typed === null ? '' : typed).replace(/\s+/g, '').toUpperCase();
  }

  // True when the typed code is one of the codes in the settings file.
  function codeIsRight(typed, settings) {
    var code = normaliseCode(typed);
    if (code === '') return false;
    return (settings.planCodes || []).some(function (each) { return normaliseCode(each) === code; });
  }

  // The plan code in a page address, after # or ? ("…&code=NOOR1211"), or ''.
  function codeInAddress(text) {
    var match = /(?:^|[#?&])code=([^&#]*)/.exec(String(text || ''));
    if (!match) return '';
    try { return decodeURIComponent(match[1].replace(/\+/g, ' ')); } catch (e) { return match[1]; }
  }


  /* 2. DATES =============================================================== */

  var MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'
  ];

  // Month 1 is the month after `today`, month 2 the one after that.
  // (The same counting as the debt planner.) monthAfter(8 Dec 2026, 66)
  // → { year: 2032, month: 5, text: 'June 2032', short: 'Jun 2032' }
  function monthAfter(today, monthNumber) {
    var counted = today.getFullYear() * 12 + today.getMonth() + monthNumber;
    var year = Math.floor(counted / 12);
    var month = counted - year * 12;
    return {
      year: year,
      month: month,
      text: MONTH_NAMES[month] + ' ' + year,
      short: MONTH_NAMES[month].slice(0, 3) + ' ' + year
    };
  }

  // A day: { date, text: '1 January 2027' }.
  function dayOf(date) {
    return { date: date, text: date.getDate() + ' ' + MONTH_NAMES[date.getMonth()] + ' ' + date.getFullYear() };
  }

  function firstOfNextMonth(today) {
    return dayOf(new Date(today.getFullYear(), today.getMonth() + 1, 1));
  }

  function lastDayOfNextMonth(today) {
    return dayOf(new Date(today.getFullYear(), today.getMonth() + 2, 0));
  }

  function daysLater(today, days) {
    return dayOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() + days));
  }


  /* 3. THE LOANS =========================================================== */

  // The largest month in a list, or null when any is null (never closes).
  function lastMonth(months) {
    if (months.length === 0) return 0;
    if (months.some(function (month) { return month === null; })) return null;
    return Math.max.apply(null, months);
  }

  // The owed totals, one point a year (month 0, 12, 24 …) up to `months`,
  // and the last month itself when it does not fall on a year.
  function yearlyPoints(planOwed, ownOwed, months, today, loanFreeMonth) {
    var points = [];
    for (var month = 0; month <= months; month += 12) points.push(month);
    if (points[points.length - 1] !== months) points.push(months);
    // The loan-free month gets a point of its own, so the chart's line
    // reaches zero exactly there (not at the next yearly point).
    if (loanFreeMonth && loanFreeMonth < months && points.indexOf(loanFreeMonth) === -1) {
      points.push(loanFreeMonth);
      points.sort(function (a, b) { return a - b; });
    }
    return points.map(function (month) {
      return {
        month: month,
        label: month === 0 ? 'Now' : monthAfter(today, month).short,
        plan: Math.max(0, planOwed[month]),
        own: Math.max(0, ownOwed[month])
      };
    });
  }

  // The whole loan part of the plan, for loans that can be run (money owed
  // and a rate). extra = rupees a month on top of the EMIs.
  function loanPlan(report, extra, settings, today) {
    var simLoans = Check.simulationLoans(report.loans);
    var longest = settings.longestPlanMonths;
    var withPlan = Check.runMonths(simLoans, extra, true, longest);
    var ownOnly = Check.runMonths(simLoans, 0, false, longest);
    var compared = Check.compareWays(simLoans, extra, longest);

    var order = Check.priorityOrder(simLoans).map(function (position, place) {
      var loan = simLoans[position];
      var original = report.loans.filter(function (each) { return each.id === loan.id; })[0];
      var planCloses = withPlan.closedIn[position];
      var ownCloses = ownOnly.closedIn[position];
      return {
        place: place + 1,
        id: loan.id,
        balance: loan.balance,
        rate: loan.rate,
        pay: loan.pay,
        interestOnly: original.monthly <= loan.balance * loan.rate / 1200 + 0.005,
        interestYear: original.interestYear,
        planCloses: planCloses,
        planDate: planCloses === null ? null : monthAfter(today, planCloses),
        ownCloses: ownCloses,
        ownDate: ownCloses === null ? null : monthAfter(today, ownCloses)
      };
    });

    var planMonths = lastMonth(withPlan.closedIn);
    var ownMonths = lastMonth(ownOnly.closedIn);
    var chartMonths = Math.max(1, compared.horizon);

    return {
      simCount: simLoans.length,
      extra: extra,
      order: order,
      planMonths: planMonths,
      planDate: planMonths === null ? null : monthAfter(today, planMonths),
      ownMonths: ownMonths,
      ownDate: ownMonths === null ? null : monthAfter(today, ownMonths),
      ownNever: order.filter(function (loan) { return loan.ownCloses === null; }).map(function (loan) { return loan.id; }),
      monthsSooner: planMonths !== null && ownMonths !== null ? ownMonths - planMonths : null,
      interestSaved: Math.max(0, compared.interestSaved),
      horizon: compared.horizon,
      interestPlan: withPlan.cumulative[compared.horizon],
      interestOwn: ownOnly.cumulative[compared.horizon],
      owedNow: withPlan.owed[0],
      timeline: yearlyPoints(withPlan.owed, ownOnly.owed, chartMonths, today, planMonths)
    };
  }


  /* 4. PURIFICATION ======================================================== */

  // The interest received in a year, item by item (the result page's "riba
  // you receive"), and the EPF interest apart (scholars differ on it; it is
  // never in the total).
  function purification(report) {
    var items = report.received
      .filter(function (item) { return item.interestYear > 0; })
      .map(function (item) {
        return { id: item.id, amount: item.amount, rate: item.rate, estimated: item.estimated, interestYear: item.interestYear };
      });
    var epf = report.differ.filter(function (item) { return item.id === 'epf' && item.interestYear > 0; })[0] || null;
    return {
      total: report.ribaReceive,
      monthly: report.ribaReceive / 12,
      items: items,
      epf: epf ? { amount: epf.amount, interestYear: epf.interestYear } : null
    };
  }


  /* 5. ZAKAT =============================================================== */

  // The answers, in the shape the zakat calculator's maths (zakat.js) reads.
  //   Money:       the savings account, money lent out
  //   Investments: FD, RD, PPF, Sukanya, post office, debt funds (as deposits,
  //                at their value), funds and shares (their full value: the
  //                calculator's starting answer), gold bonds (their value)
  //   Owed:        the card amount not paid (due now), the family loan, and
  //                every other loan: the loan part of its next 12 months (the
  //                calculator's starting answer). A gold loan or a private
  //                lender is repaid in one go, so all of it counts (emi 0).
  //   Not counted: EPF and NPS (the calculator's starting answer: leave out).
  function zakatInput(num, report, rates) {
    var owedLoans = [];
    var cardBill = 0;
    report.loans.forEach(function (loan) {
      if (!(loan.balance > 0)) return;
      if (loan.id === 'card') { cardBill += loan.balance; return; }
      var repaidInOneGo = loan.id === 'gold' || loan.id === 'private';
      owedLoans.push({ left: loan.balance, ratePercent: loan.rate, emi: repaidInOneGo ? 0 : loan.monthly });
    });
    return {
      rates: rates,
      choices: {},
      money: { cashAndBank: num.sav, lent: num.lent },
      investments: {
        deposits: num.fd + num.rd + num.ppf + num.ssy + num.po + num.debt,
        shares: num.mf,
        goldFunds: num.sgb
      },
      owe: { cardBill: cardBill, familyLoans: num.fam_amt, loans: owedLoans }
    };
  }

  // The zakat estimate. rates: { asOf, gold24k, silver, … } from prices.json,
  // or null when they could not be loaded.
  //   status 'due'       wealth reaches the nisab: zakat is the 2.5%
  //          'belowNisab' wealth is under the nisab: no zakat this year
  //          'nothing'    nothing in the answers that zakat counts
  //          'noRates'    the day's gold and silver rates were not loaded;
  //                       the 2.5% is still shown, "if above the nisab"
  function zakat(num, report, rates) {
    var input = zakatInput(num, report, rates || { gold24k: 1, silver: 1 });
    var counted = num.sav + num.lent + input.investments.deposits + num.mf + num.sgb;
    if (!(counted > 0)) {
      return { status: 'nothing', counted: 0, takenOff: 0, result: 0, zakat: 0, nisab: null, asOf: rates ? rates.asOf : '' };
    }
    if (!rates) {
      var answerNoRates = Zakat.oneAnswer(input, Zakat.withStartingAnswers({}));
      return {
        status: 'noRates',
        counted: answerNoRates.counted,
        takenOff: answerNoRates.takenOff,
        result: answerNoRates.result,
        zakat: Math.max(0, Math.round(answerNoRates.result * 0.025)),
        nisab: null,
        asOf: ''
      };
    }
    var worked = Zakat.workOut(input);
    var answer = worked.low;   // no open questions here, so low = high
    return {
      status: answer.reachesNisab ? 'due' : 'belowNisab',
      counted: answer.counted,
      takenOff: answer.takenOff,
      result: answer.result,
      zakat: answer.zakat,
      nisab: answer.nisab.rupees,
      asOf: rates.asOf
    };
  }


  /* 6. THE NEXT 3 STEPS, WITH DATES ======================================== */

  // Each step: { id, date: { date, text }, … facts for its sentence }. The
  // words are in assets/tools/riba-plan-words.js.
  function pickSteps(plan, today) {
    var steps = [];
    var loans = plan.loans;

    if (plan.kind === 'loanFree' || plan.kind === 'noEnd') {
      var first = loans.order[0];
      steps.push({ id: 'startExtra', date: firstOfNextMonth(today), amount: plan.money.extra, loanId: first.id, rate: first.rate });
      if (loans.order.length > 1 && first.planDate) {
        var nextLoan = loans.order[1];
        steps.push({
          id: 'moveOn', date: dayOf(new Date(first.planDate.year, first.planDate.month + 1, 1)),
          closedId: first.id, closesOn: first.planDate, loanId: nextLoan.id, amount: plan.money.extra + first.pay
        });
      } else if (loans.planDate) {
        steps.push({ id: 'loanFreeDay', date: dayOf(new Date(loans.planDate.year, loans.planDate.month + 1, 1)), when: loans.planDate });
      }
    } else if (plan.kind === 'tight') {
      if (plan.boost) {
        steps.push({ id: 'findMoney', date: firstOfNextMonth(today), amount: plan.boost.amount, boost: plan.boost });
      }
      steps.push({ id: 'askLenders', date: daysLater(today, 14), loanId: loans && loans.order.length ? loans.order[0].id : null });
    }

    if (plan.purification.total > 0) {
      steps.push({ id: 'purify', date: lastDayOfNextMonth(today), amount: plan.purification.total });
    }
    if (steps.length < 3 && plan.zakat.zakat > 0 && plan.zakat.status !== 'belowNisab') {
      steps.push({ id: 'zakat', date: daysLater(today, 30), amount: plan.zakat.zakat });
    }
    if (steps.length < 3 && plan.cleanSavings.length > 0) {
      steps.push({ id: 'cleanSavings', date: daysLater(today, 60), items: plan.cleanSavings });
    }
    if (steps.length < 3) {
      steps.push({ id: 'checkAgain', date: dayOf(new Date(today.getFullYear(), today.getMonth() + 6, 1)) });
    }
    // The first three, shown in date order.
    return steps.slice(0, 3).sort(function (a, b) { return a.date.date - b.date.date; });
  }


  /* 7. THE WHOLE PLAN ====================================================== */

  // answers: from RibaCheck.readAnswers(…) · report: RibaCheck.analyse(…)
  // settings: riba-settings.js · today: a Date · rates: prices.json or null
  //
  // kind   'loanFree'  loans, free money, and every loan closes within 30 years
  //        'noEnd'     loans and free money, but not closed within 30 years
  //        'tight'     loans, but no free money (reason: 'noSalary',
  //                    'noFreeMoney') or loan details missing ('noDetails')
  //        'clean'     no loans (purification, zakat, cleaning savings)
  function build(answers, report, settings, today, rates) {
    var num = answers.num;
    var monthlyPayments = report.pressure.monthlyPayments;
    var freeMoney = report.salary - report.expenses - monthlyPayments;
    var hasLoans = report.loans.length > 0;
    var save = report.save;

    var plan = {
      name: report.name,
      today: dayOf(today),
      money: {
        salary: report.salary,
        expenses: report.expenses,
        emis: monthlyPayments,
        freeMoney: freeMoney,
        extra: save.state === 'saving' ? save.extra : 0,
        keep: save.state === 'saving' ? freeMoney - save.extra : 0,
        hasSalary: report.hasSalary
      },
      loans: null,
      boost: null,
      familyLoan: report.familyLoan,
      kind: 'clean',
      reason: ''
    };

    if (hasLoans) {
      if (save.state === 'saving') {
        plan.loans = loanPlan(report, save.extra, settings, today);
        plan.kind = plan.loans.planMonths !== null ? 'loanFree' : 'noEnd';
      } else {
        plan.kind = 'tight';
        plan.reason = save.reason === 'noDetails' ? 'noDetails' : (report.hasSalary ? 'noFreeMoney' : 'noSalary');
        if (save.reason !== 'noDetails') {
          plan.loans = loanPlan(report, 0, settings, today);
          var boosted = loanPlan(report, settings.planBoost, settings, today);
          plan.boost = {
            amount: settings.planBoost,
            planMonths: boosted.planMonths,
            planDate: boosted.planDate,
            interestSaved: boosted.interestSaved
          };
        }
      }
      plan.missingDetails = report.loans
        .filter(function (loan) { return !(loan.balance > 0 && loan.rate > 0); })
        .map(function (loan) { return loan.id; });
    }

    plan.purification = purification(report);
    plan.zakat = zakat(num, report, rates);
    plan.cleanSavings = plan.purification.items.map(function (item) { return item.id; });
    plan.steps = pickSteps(plan, today);
    return plan;
  }


  /* 8. WHAT OTHER FILES USE ================================================ */

  return {
    normaliseCode: normaliseCode,
    codeIsRight: codeIsRight,
    codeInAddress: codeInAddress,
    monthAfter: monthAfter,
    zakatInput: zakatInput,
    build: build
  };

})(
  typeof RibaCheck !== 'undefined' ? RibaCheck : require('./riba-check.js'),
  // The zakat maths is not loaded on /result/, which uses only the plan
  // code part of this file; there it is simply left out.
  typeof Zakat !== 'undefined' ? Zakat : (typeof require === 'function' ? require('./zakat.js') : null)
);

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaPlan;
}
