/* ==========================================================================
   PUREVESTING — THE FULL PLAN'S WORDS
   Save at:  /assets/tools/riba-plan-words.js
   Shows on: /plan/ (the Loan & Riba Free Plan) and its PDF.

   Every sentence of the full plan is made here, from the plan that
   assets/calc/riba-plan.js worked out. The page (riba-plan-page.js) and the
   PDF (riba-plan-pdf.js) only put these words in place, so the screen and
   the PDF always say the same thing.

   THE WRITING RULES (README.md): simple English with a little Hinglish;
   professional words (loan, interest, purification, estimate); no advice
   words, no promises; after every "no", a "Do this instead".

   Needs, before it: riba-check.js (the rupee format) and riba-words.js (the
   names of loans and accounts).
   ========================================================================== */

var RibaPlanWords = (function (Check, Words) {

  var rupees = Check.formatRupees;
  var LOAN_NAMES = Words.LOAN_NAMES;
  var LOAN_PHRASES = Words.LOAN_PHRASES;
  var RECEIVED_NAMES = Words.RECEIVED_NAMES;


  /* 1. SMALL HELPERS ======================================================= */

  // The first word of the name, or '' (the result page greets the same way).
  function firstName(name) {
    return String(name || '').trim().split(/\s+/)[0] || '';
  }

  // "1 loan", "3 loans"
  function plural(count, one, many) {
    return count + ' ' + (count === 1 ? one : many);
  }

  // 18.2 → "18.2%", 8.330779 → "8.3%"
  function rate(number) {
    return Check.formatRate(number);
  }

  // "6 years 6 months", "1 year", "5 months"
  function duration(months) {
    var years = Math.floor(months / 12);
    var rest = months - years * 12;
    var parts = [];
    if (years > 0) parts.push(plural(years, 'year', 'years'));
    if (rest > 0) parts.push(plural(rest, 'month', 'months'));
    return parts.join(' ') || 'less than a month';
  }

  // "your credit card and gold loan"
  function listOfLoans(ids) {
    var names = ids.map(function (id) { return LOAN_PHRASES[id]; });
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }


  /* 2. THE TOP: title, the one-line answer, the four key figures =========== */

  function hero(plan) {
    var first = firstName(plan.name);
    var title = (first ? first + ', here is' : 'Here is') + ' your Loan & Riba Free Plan';
    var loans = plan.loans;
    var lead = '';
    var tiles = [];

    if (plan.kind === 'loanFree') {
      var sooner = loans.ownDate
        ? ', ' + duration(loans.monthsSooner) + ' sooner than paying only EMIs'
        : '';
      lead = 'You could be loan-free by ' + loans.planDate.text + sooner + '. Here is how, month by month.';
      tiles.push({ label: 'Loan-free by', value: loans.planDate.text, tone: 'gold' });
      tiles.push({ label: 'Interest saved', value: rupees(loans.interestSaved), tone: 'green' });
    } else if (plan.kind === 'noEnd') {
      lead = 'With your numbers, your loans do not close within 30 years. Here is the order that saves the most interest, and what you can change.';
      tiles.push({ label: 'Interest saved in 30 years', value: rupees(loans.interestSaved), tone: 'green' });
      tiles.push({ label: 'Extra each month', value: rupees(plan.money.extra), tone: 'gold' });
    } else if (plan.kind === 'tight') {
      if (plan.reason === 'noDetails') {
        lead = 'Some loan details were missing, so we could not build your month-by-month loan plan. Here is what to collect, and the rest of your plan.';
      } else if (plan.reason === 'noSalary') {
        lead = 'Your salary was not in your answers, so we cannot work out your free money. Here is your loan order, and what ' +
          rupees(plan.boost.amount) + ' extra a month would do.';
      } else {
        lead = 'Right now nothing is left after expenses and EMIs. That is hard, and still there is a path: here it is, step by step.';
      }
      if (loans) {
        tiles.push({ label: 'Owed today', value: rupees(loans.owedNow), tone: 'plain' });
        if (loans.planDate) tiles.push({ label: 'Loan-free by', value: loans.planDate.text, tone: 'gold' });
      }
    } else {
      lead = 'You have no loans with interest, alhamdulillah. Your plan is about the interest you receive, your zakat, and keeping your savings clean.';
    }

    tiles.push({ label: 'Purification this year', value: rupees(plan.purification.total), tone: 'amber' });
    tiles.push({
      label: plan.zakat.status === 'noRates' ? 'Zakat (estimate, if above nisab)' : 'Zakat this year (estimate)',
      value: rupees(plan.zakat.zakat),
      tone: 'sky'
    });

    return { eyebrow: 'Your Loan & Riba Free Plan', title: title, lead: lead, tiles: tiles.slice(0, 4) };
  }


  /* 3. YOUR MONEY EACH MONTH =============================================== */

  // The salary in parts: expenses, EMIs, extra to loans, kept for the family.
  function moneyBlock(plan) {
    var m = plan.money;
    if (!m.hasSalary) return null;
    var parts = [
      { id: 'expenses', label: 'Household expenses', amount: m.expenses },
      { id: 'emis', label: 'EMIs and loan payments', amount: m.emis }
    ];
    var line;
    if (m.extra > 0) {
      parts.push({ id: 'extra', label: 'Extra to your loans', amount: m.extra });
      parts.push({ id: 'keep', label: 'Kept for your family', amount: m.keep });
      line = 'Your free money is ' + rupees(m.freeMoney) + ' a month. Half of it, ' + rupees(m.extra) +
        ', goes to your loans; the other half stays with you, for emergencies and the family. Bas, that is the whole idea.';
    } else if (m.freeMoney > 0) {
      parts.push({ id: 'keep', label: 'Left over', amount: m.freeMoney });
      line = 'You have ' + rupees(m.freeMoney) + ' left each month after expenses' + (m.emis > 0 ? ' and EMIs' : '') + '.';
    } else {
      var short = -m.freeMoney;
      line = short > 0
        ? 'Expenses and EMIs come to ' + rupees(short) + ' more than your salary each month. Do this instead: the steps below include finding a little room, even ' + rupees(plan.boost ? plan.boost.amount : 1000) + ' a month.'
        : 'Expenses and EMIs take all of your salary. Do this instead: the steps below include finding a little room, even ' + rupees(plan.boost ? plan.boost.amount : 1000) + ' a month.';
    }
    var total = Math.max(m.salary, m.expenses + m.emis);
    parts.forEach(function (part) { part.percent = total > 0 ? Math.max(0, part.amount) / total * 100 : 0; });
    return {
      title: 'Your money each month',
      salary: 'Take-home salary: ' + rupees(m.salary),
      parts: parts.filter(function (part) { return part.amount > 0; }),
      line: line
    };
  }


  /* 4. THE ORDER TO CLOSE YOUR LOANS ======================================= */

  function orderBlock(plan) {
    var loans = plan.loans;
    var missing = (plan.missingDetails || []).length > 0
      ? 'Not in this plan: your ' + listOfLoans(plan.missingDetails) + ' (the amount or years were missing). Do this instead: ask the lender for the balance and the rate, and fill in the Riba Check again.'
      : '';
    var family = plan.familyLoan > 0
      ? 'Your family loan of ' + rupees(plan.familyLoan) + ' has no interest, so it is not in this order. Return it as you agreed, or once the interest loans are closed.'
      : '';
    if (!loans || loans.order.length === 0) {
      if (!missing && !family) return null;
      return { title: 'The order to close your loans', intro: '', rows: [], missing: missing, family: family };
    }

    var intro = plan.kind === 'tight'
      ? 'Costliest first. Even with no extra money, when one loan closes, move its EMI to the next one on this list.'
      : 'Costliest first: every rupee of extra goes to the top loan. When it closes, its EMI and the extra move to the next one.';

    var rows = loans.order.map(function (loan) {
      return {
        place: loan.place,
        id: loan.id,
        name: LOAN_NAMES[loan.id],
        rate: rate(loan.rate) + ' a year',
        owed: rupees(loan.balance) + ' left',
        plan: loan.planDate ? loan.planDate.text : 'not in 30 years',
        own: loan.ownDate ? loan.ownDate.text : 'never',
        ownNote: loan.ownDate ? '' : (loan.id === 'card'
          ? 'paying only the minimum covers the interest, not the amount'
          : 'paying only the interest never closes it')
      };
    });

    return {
      title: 'The order to close your loans',
      intro: intro,
      planHeading: plan.kind === 'tight' ? 'With EMIs moved on' : 'With your plan',
      ownHeading: 'EMIs only',
      rows: rows,
      missing: missing,
      family: family
    };
  }


  /* 5. THE TIMELINE (the chart) ============================================ */

  function timelineBlock(plan) {
    var loans = plan.loans;
    if (!loans) return null;
    var never = loans.ownNever.length > 0;
    var intro;
    if (loans.planDate) {
      intro = 'The green line is what you owe with your plan: it reaches zero in ' + loans.planDate.text + '. The grey line is paying only EMIs' +
        (never ? ': your ' + listOfLoans(loans.ownNever) + ' never close that way.' : ': it reaches zero in ' + loans.ownDate.text + '.');
    } else {
      intro = 'The green line is what you owe with your plan; the grey line is paying only EMIs. Within 30 years neither reaches zero.';
    }
    var max = loans.timeline.reduce(function (top, point) { return Math.max(top, point.plan, point.own); }, 0);
    return {
      title: 'Your timeline',
      intro: intro,
      planLabel: plan.kind === 'tight' ? 'EMIs moved on' : 'With your plan',
      ownLabel: 'Paying only EMIs',
      points: loans.timeline,
      max: max,
      // Where the gold "loan-free" dot goes on the chart (none if never).
      endMonth: loans.planDate ? loans.planMonths : null,
      endLabel: loans.planDate ? 'Loan-free: ' + loans.planDate.short : '',
      tableTitle: 'Year by year: what you still owe',
      rows: loans.timeline.map(function (point) {
        return { label: point.label, plan: rupees(point.plan), own: rupees(point.own) };
      })
    };
  }


  /* 6. INTEREST SAVED, and "what a little more would do" =================== */

  function savedBlock(plan) {
    var loans = plan.loans;
    if (!loans || !(loans.interestSaved > 0)) return null;
    var span = duration(loans.horizon);
    return {
      title: plan.kind === 'tight' ? 'Interest saved by moving EMIs on' : 'Total interest saved',
      amount: rupees(loans.interestSaved),
      text: 'Over the next ' + span + ', paying only EMIs costs ' + rupees(loans.interestOwn) + ' in interest; with this plan, ' +
        rupees(loans.interestPlan) + '. The difference stays with you.',
      own: rupees(loans.interestOwn),
      plan: rupees(loans.interestPlan)
    };
  }

  function boostBlock(plan) {
    if (!plan.boost || !plan.loans) return null;
    var boost = plan.boost;
    var now = plan.loans.planDate;
    var text;
    if (boost.planDate) {
      text = 'If you can find ' + rupees(boost.amount) + ' more a month (one less outing, one subscription, a small side income), you could be loan-free by ' +
        boost.planDate.text + (now ? ' instead of ' + now.text : '') + ', saving about ' + rupees(boost.interestSaved) + ' in interest.';
    } else {
      text = 'Even ' + rupees(boost.amount) + ' more a month saves about ' + rupees(boost.interestSaved) + ' in interest over 30 years.';
    }
    return { title: 'What ' + rupees(boost.amount) + ' more a month would do', text: text };
  }


  /* 7. PURIFICATION ======================================================== */

  function purificationBlock(plan) {
    var p = plan.purification;
    var rows = p.items.map(function (item) {
      return {
        name: RECEIVED_NAMES[item.id],
        detail: rupees(item.amount) + ' at ' + rate(item.rate) + (item.estimated ? ' (typical rate)' : ''),
        amount: rupees(item.interestYear)
      };
    });
    var text = p.total > 0
      ? 'This is the interest you receive in a year. It is not yours to keep: give it away to people in need, with no reward intended. About ' +
        rupees(p.monthly) + ' a month, or all at once when the interest comes in.'
      : 'No interest received in your answers. Nothing to purify, alhamdulillah.';
    return {
      title: 'Purification: interest to give away',
      amount: rupees(p.total) + ' a year',
      text: text,
      rows: rows,
      epf: p.epf
        ? 'Your EPF earns about ' + rupees(p.epf.interestYear) + ' a year in interest. Scholars differ on it, so it is not in the amount above.'
        : '',
      link: { href: '/interest-to-give-away/', text: 'How to give interest away' }
    };
  }


  /* 8. ZAKAT =============================================================== */

  function zakatBlock(plan) {
    var z = plan.zakat;
    var rows = [];
    var text;
    if (z.status === 'nothing') {
      text = 'Nothing in your answers that zakat counts (savings, deposits, investments or gold bonds). Do this instead: if you keep gold, silver or cash at home, work it out in the zakat calculator.';
    } else {
      rows.push({ label: 'Savings, deposits, investments and gold bonds', amount: rupees(z.counted) });
      rows.push({ label: 'Less what you owe in the next 12 months', amount: '−' + rupees(z.takenOff) });
      rows.push({ label: 'Counted for zakat', amount: rupees(Math.max(0, z.result)) });
      if (z.status === 'due') {
        text = 'Your counted wealth is above the nisab of ' + rupees(z.nisab) + ' (612.36 g of silver, IBJA rate of ' + dateWords(z.asOf) +
          '), so zakat is 2.5%: about ' + rupees(z.zakat) + '.';
      } else if (z.status === 'belowNisab') {
        text = 'After what you owe, your counted wealth is below the nisab of ' + rupees(z.nisab) + ' (612.36 g of silver, IBJA rate of ' +
          dateWords(z.asOf) + '), so no zakat is due on it this year.';
      } else {
        text = 'Today’s gold and silver rates could not be loaded, so we could not check the nisab. If your wealth is above it, zakat is 2.5%: about ' +
          rupees(z.zakat) + '. Open the plan again with the internet on to check.';
      }
    }
    return {
      title: 'Zakat this year (estimate)',
      amount: rupees(z.zakat),
      text: text,
      rows: rows,
      notes: [
        'An estimate from your answers. Gold and silver jewellery, cash at home and money owed to you were not asked, so they are not counted.',
        'EPF is left out: no zakat on it until you receive it. NPS is left out too: no fatwa on it is found yet. PPF is counted at its balance; strictly only the money you put in counts, not its interest.',
        'The interest inside your savings is for purification, not yours, so give it away as well as paying zakat.'
      ],
      link: { href: '/zakat-calculator/', text: 'Work out your exact zakat' }
    };
  }

  // '2026-12-08' → '8 December 2026'
  function dateWords(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!match) return 'today';
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return Number(match[3]) + ' ' + months[Number(match[2]) - 1] + ' ' + match[1];
  }


  /* 9. KEEPING YOUR SAVINGS CLEAN ========================================== */

  var CLEAN_PAGES = {
    savings: { href: '/save/', text: 'Save and bank: the clean ways' },
    fixedDeposit: { href: '/save/', text: 'Save and bank: the clean ways' },
    recurringDeposit: { href: '/save/', text: 'Save and bank: the clean ways' },
    ppf: { href: '/instruments/ppf/', text: 'Is PPF halal?' },
    sukanya: { href: '/instruments/sukanya-samriddhi/', text: 'Is Sukanya Samriddhi halal?' },
    postOffice: { href: '/save/', text: 'Save and bank: the clean ways' },
    goldBond: { href: '/instruments/', text: 'Instruments, checked one by one' },
    debtFunds: { href: '/compare/shariah-mutual-funds/', text: 'Halal mutual funds compared' },
    moneyLent: { href: '/riba/', text: 'Loans and riba' }
  };

  function cleanBlock(plan) {
    if (plan.purification.items.length === 0) return null;
    return {
      title: 'Keeping your savings clean',
      intro: 'Each of these pays you interest. What people do instead, one by one:',
      rows: plan.purification.items.map(function (item) {
        var page = CLEAN_PAGES[item.id] || { href: '/save/', text: 'Save and bank' };
        return {
          name: RECEIVED_NAMES[item.id],
          text: 'About ' + rupees(item.interestYear) + ' interest a year.',
          href: page.href,
          linkText: page.text
        };
      })
    };
  }


  /* 10. THE NEXT 3 STEPS, WITH DATES ======================================= */

  function stepWords(step) {
    var date = step.date.text;
    switch (step.id) {
      case 'startExtra':
        return {
          date: date,
          title: 'Start paying ' + rupees(step.amount) + ' extra on your ' + LOAN_PHRASES[step.loanId],
          text: 'From ' + date + ', every month, on top of its usual payment (' + rate(step.rate) + ', your costliest loan). Keep paying every other EMI as usual.'
        };
      case 'moveOn':
        return {
          date: date,
          title: 'Move ' + rupees(step.amount) + ' to your ' + LOAN_PHRASES[step.loanId],
          text: 'Your ' + LOAN_PHRASES[step.closedId] + ' closes in ' + step.closesOn.text + '. From ' + date + ', its payment and the extra go to your ' + LOAN_PHRASES[step.loanId] + ', the next on your list.'
        };
      case 'loanFreeDay':
        return {
          date: date,
          title: 'Loan-free',
          text: 'Your last loan closes in ' + step.when.text + '. From ' + date + ', the money that went to EMIs is yours again.'
        };
      case 'findMoney':
        return {
          date: date,
          title: 'Find ' + rupees(step.amount) + ' a month, and put it on your costliest loan',
          text: 'Look at last month’s spending and pick one thing to cut. ' +
            (step.boost.planDate ? 'With it you could be loan-free by ' + step.boost.planDate.text + '.' : 'Every rupee of it saves interest at your highest rate.')
        };
      case 'askLenders':
        return {
          date: date,
          title: 'Ask each lender for the exact balance and rate',
          text: 'A call or the app is enough. Start with ' + (step.loanId ? 'your ' + LOAN_PHRASES[step.loanId] : 'your costliest loan') + '. With the exact numbers, this plan becomes exact too.'
        };
      case 'purify':
        return {
          date: date,
          title: 'Give away ' + rupees(step.amount) + ' of interest (purification)',
          text: 'This year’s interest received, given to people in need, with no reward intended. You can also give it month by month.',
          href: '/interest-to-give-away/',
          linkText: 'How to give it away'
        };
      case 'zakat':
        return {
          date: date,
          title: 'Fix your zakat date and pay about ' + rupees(step.amount),
          text: 'Pick one date in the Islamic year and pay on it every year. Check the exact amount in the zakat calculator first.',
          href: '/zakat-calculator/',
          linkText: 'Zakat calculator'
        };
      case 'cleanSavings':
        return {
          date: date,
          title: 'Look at clean options for your ' + step.items.map(function (id) { return RECEIVED_NAMES[id]; }).slice(0, 2).join(' and '),
          text: 'Read what people do instead, then decide with your family. The links are in "Keeping your savings clean" above.',
          href: '/save/',
          linkText: 'Save and bank'
        };
      default:
        return {
          date: date,
          title: 'Look at your plan again',
          text: 'Six months on, fill in the Riba Check again with your new numbers and see how far you have come.'
        };
    }
  }


  /* 11. SOURCES (closed at the bottom) ===================================== */

  function sourcesBlock(plan, settings) {
    var method = [
      'Every figure is an estimate worked out on your phone from your answers in the Riba Check, with the same sums as your result page.',
      'Loans: each loan keeps its own payment. The extra (half of your free money) goes to the loan with the highest rate; when a loan closes, its payment moves on to the next. This is compared month by month with paying only your EMIs.',
      'A loan that only ever pays its interest (a card paid with the minimum, a gold loan paid with interest only) never closes by itself, and the plan says so.',
      'Dates count from this month: month 1 is next month. The real day depends on when each lender takes the payment.',
      'Purification: the interest your savings, deposits and other money earn in a year, at the rates below unless you gave your own.',
      'Zakat: worked out with the zakat calculator’s own maths and its starting answers, against the silver nisab (612.36 g) at IBJA’s rate' +
        (plan.zakat.asOf ? ' of ' + dateWords(plan.zakat.asOf) : '') + '.'
    ];
    return { title: 'Sources', method: method, asOf: settings.ratesAsOf, asOfWords: dateWords(settings.ratesAsOf) };
  }


  /* 11b. THE CHART'S SCALE (the page and the PDF draw the same chart) ===== */

  // ₹14,74,991 → "₹14.7L" (for the chart's side, where room is short).
  function shortRupees(amount) {
    function oneDecimal(number) { return (Math.round(number * 10) / 10).toString(); }
    if (amount >= 10000000) return '₹' + oneDecimal(amount / 10000000) + ' Cr';
    if (amount >= 100000) return '₹' + oneDecimal(amount / 100000) + 'L';
    if (amount >= 1000) return '₹' + Math.round(amount / 1000) + 'K';
    return '₹' + Math.round(amount);
  }

  // The size of one step on the chart's side: 1, 2, 2.5 or 5 times a power
  // of ten, at least `rough`. Four steps make the top of the chart.
  function niceStep(rough) {
    if (!(rough > 0)) return 1;
    var power = Math.pow(10, Math.floor(Math.log(rough) / Math.LN10));
    var steps = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] * power >= rough - 1e-9) return steps[i] * power;
    }
    return 10 * power;
  }

  // Which of `count` points get a date under them: at most `most`, the
  // first, the last and evenly in between.
  function pickTicks(count, most) {
    var picks = [];
    if (count <= most) {
      for (var j = 0; j < count; j++) picks.push(j);
      return picks;
    }
    for (var i = 0; i < most; i++) picks.push(Math.round(i * (count - 1) / (most - 1)));
    return picks;
  }


  /* 12. THE WHOLE VIEW ===================================================== */

  function fileSafe(name) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  }

  function build(plan, settings) {
    var first = firstName(plan.name);
    return {
      kind: plan.kind,
      firstName: first,
      hero: hero(plan),
      money: moneyBlock(plan),
      order: orderBlock(plan),
      timeline: timelineBlock(plan),
      saved: savedBlock(plan),
      boost: boostBlock(plan),
      purification: purificationBlock(plan),
      zakat: zakatBlock(plan),
      clean: cleanBlock(plan),
      steps: { title: 'Your next 3 steps', items: plan.steps.map(stepWords) },
      sources: sourcesBlock(plan, settings),
      madeOn: 'Made on ' + plan.today.text,
      footer: 'Estimates worked out on your phone from your own answers. Rates as of ' + dateWords(settings.ratesAsOf) + '.',
      fileName: 'loan-and-riba-free-plan' + (fileSafe(plan.name) ? '-' + fileSafe(plan.name) : '') + '.pdf'
    };
  }

  return {
    build: build,
    duration: duration,
    dateWords: dateWords,
    shortRupees: shortRupees,
    niceStep: niceStep,
    pickTicks: pickTicks
  };

})(
  typeof RibaCheck !== 'undefined' ? RibaCheck : require('../calc/riba-check.js'),
  typeof RibaWords !== 'undefined' ? RibaWords : require('./riba-words.js')
);

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaPlanWords;
}
