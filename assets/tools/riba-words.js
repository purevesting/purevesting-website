/* ==========================================================================
   PUREVESTING — THE RIBA CHECK WORDS
   Save at:  /assets/tools/riba-words.js
   Shows on: /result/ — every sentence on the page, and in the PDF.

   WHAT THIS FILE DOES
   It takes the numbers from assets/calc/riba-check.js (the "report") and
   turns them into the words the visitor reads: the heading, the two cards,
   the total, the EMI pressure, the 5 areas, the "scholars differ" box, the
   big saving, the 3 steps, the locked plan and the sources.
   It gives back ONE object, the "view". The page (riba-check-page.js) and
   the PDF (riba-check-pdf.js) both read the view, so they always say the
   same thing. It reads nothing from the page and sends nothing anywhere,
   so tests/riba-check.test.js can check every sentence.

   TO CHANGE A WORD, change it here. TO CHANGE A NUMBER (a rate, a limit,
   the code RIBA49 or the plan link), change assets/calc/riba-settings.js.

   THE VOICE (MAS, 8 Dec 2026): simple English with a light touch of
   Hinglish for warmth. Proper words for money things (loan, interest,
   purification, estimate). No advice words (README.md). After every "no",
   a "Do this instead". The one disclaimer line is in the footer, so it is
   not repeated here.
   ========================================================================== */

var RibaWords = (function () {

  // In the browser, assets/calc/riba-check.js has already made RibaCheck.
  // In the tests (Node), it is loaded here.
  var Check = typeof RibaCheck !== 'undefined' ? RibaCheck : require('../calc/riba-check.js');
  var rupees = Check.formatRupees;


  /* 1. THE NAMES ========================================================== */

  var MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'
  ];

  // Loans, as a heading and as a phrase inside a sentence.
  var LOAN_NAMES = {
    home: 'Home loan',
    personal: 'Personal loan',
    car: 'Car or bike loan',
    education: 'Education loan',
    business: 'Business loan',
    gold: 'Gold loan',
    private: 'Private lender',
    loanApp: 'Loan app',
    card: 'Credit card',
    payLater: 'Pay later (BNPL)'
  };
  var LOAN_PHRASES = {
    home: 'home loan',
    personal: 'personal loan',
    car: 'car or bike loan',
    education: 'education loan',
    business: 'business loan',
    gold: 'gold loan',
    private: 'private lender loan',
    loanApp: 'loan app',
    card: 'credit card',
    payLater: 'pay-later (BNPL) loan'
  };

  var RECEIVED_NAMES = {
    savings: 'Savings account',
    fixedDeposit: 'Fixed deposit (FD)',
    recurringDeposit: 'Recurring deposit (RD)',
    ppf: 'PPF',
    sukanya: 'Sukanya Samriddhi (SSY)',
    postOffice: 'Post office schemes',
    goldBond: 'Sovereign gold bond',
    debtFunds: 'Bonds and debt funds',
    moneyLent: 'Money lent on interest'
  };

  var DIFFER_NAMES = {
    epf: 'EPF',
    nps: 'NPS',
    lic: 'LIC or endowment policy',
    ulip: 'ULIP',
    term: 'Term insurance',
    health: 'Health insurance',
    child: 'Child plan',
    unknownPolicy: 'A policy you are not sure about',
    chit: 'Chit fund'
  };

  var AREA_NAMES = {
    loans: 'Loans',
    savings: 'Savings',
    investments: 'Investments',
    insurance: 'Insurance',
    salary: 'Salary'
  };

  // The word beside each light. The page draws the coloured dot.
  var LIGHT_WORDS = { red: 'Riba found', amber: 'Scholars differ', green: 'Clean' };
  var PRESSURE_WORDS = { green: 'Light', amber: 'Medium', red: 'Heavy' };

  // What each answer is called, for the line "We could not read …".
  var FIELD_NAMES = {
    sal: 'monthly salary', exp: 'monthly expenses',
    home_emi: 'home loan EMI', home_m: 'home loan months left', home_r: 'home loan rate',
    pl_emi: 'personal loan EMI', pl_m: 'personal loan months left', pl_r: 'personal loan rate',
    car_emi: 'car or bike loan EMI', car_m: 'car or bike loan months left', car_r: 'car or bike loan rate',
    edu_emi: 'education loan EMI', edu_amt: 'education loan amount left', edu_r: 'education loan rate',
    gold_amt: 'gold loan amount left', gold_int: 'gold loan interest a month',
    app_amt: 'loan app amount left', app_emi: 'loan app EMI',
    biz_emi: 'business loan EMI', biz_m: 'business loan months left', biz_r: 'business loan rate',
    pvt_amt: 'private lender amount left', pvt_int: 'private lender interest a month',
    cc_amt: 'unpaid credit card amount', bnpl_emi: 'pay-later EMI', bnpl_m: 'pay-later months left',
    fam_amt: 'family loan', sav: 'savings account', sav_int: 'savings account interest',
    fd: 'fixed deposits', rd: 'recurring deposits', ppf: 'PPF', ssy: 'Sukanya Samriddhi',
    po: 'post office schemes', sgb: 'gold bonds', debt: 'bonds and debt funds',
    mf: 'funds and shares', chit: 'chit fund', lent: 'money lent', epf: 'EPF', nps: 'NPS',
    lic: 'LIC premium', ulip: 'ULIP premium', term: 'term insurance premium',
    health: 'health insurance premium', child: 'child plan premium', unk: 'other policy premium'
  };


  /* 2. SMALL HELPERS ======================================================= */

  // 1 → "1 loan", 3 → "3 loans".
  function plural(count, one, many) {
    return count + ' ' + (count === 1 ? one : many);
  }

  // "2026-12-08" (or a Date) → "8 December 2026".
  function dateText(date) {
    var year, month, day;
    if (typeof date === 'string') {
      var parts = date.split('-');
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    } else {
      year = date.getFullYear();
      month = date.getMonth();
      day = date.getDate();
    }
    return day + ' ' + MONTH_NAMES[month] + ' ' + year;
  }

  // "Asha Khan" → "asha-khan", for the name of the saved file.
  function fileSafe(name) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  }

  function percentText(number) {
    return Check.formatPercent(number);
  }

  function firstUpper(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }


  /* 3. THE TOP: HEADING, TWO CARDS, THE TOTAL ============================== */

  function heading(report) {
    return {
      lead: report.name ? report.name + ', here is your ' : 'Here is your ',
      accent: 'Riba Check'
    };
  }

  function warmLine(report) {
    if (report.total === 0 && report.areasWithRiba === 0) {
      return 'Good news first: we found no riba in the numbers you gave. Here is the full picture.';
    }
    return 'Chalo, let’s see it together. Every number below comes from your own answers.';
  }

  function payCard(report) {
    var count = report.loans.length;
    return {
      label: 'Riba you pay',
      unit: 'a year',
      amount: rupees(report.ribaPay),
      line: count === 0
        ? 'No loans with interest in your answers.'
        : 'Interest on ' + plural(count, 'loan', 'loans') + ', over the next 12 months.'
    };
  }

  function getCard(report) {
    var count = report.received.length;
    return {
      label: 'Riba you receive',
      unit: 'a year',
      amount: rupees(report.ribaReceive),
      line: count === 0
        ? 'No savings or investments that earn interest in your answers.'
        : 'Interest on your savings, deposits and other money that earns it.'
    };
  }

  function totalCard(report) {
    var payShare = report.total > 0 ? Math.round(report.ribaPay * 100 / report.total) : 0;
    return {
      label: 'Your riba in a year',
      note: 'What you pay and what you receive, added up.',
      amount: rupees(report.total),
      share: report.percentOfSalary === null
        ? 'Your salary was not in your answers, so we cannot show this as a share of your income.'
        : percentText(report.percentOfSalary) + ' of your yearly salary',
      payPercent: payShare,
      getPercent: report.total > 0 ? 100 - payShare : 0,
      hasBar: report.total > 0
    };
  }


  /* 4. EMI PRESSURE ======================================================== */

  function pressureCard(report, settings) {
    var pressure = report.pressure;
    var limits = settings.pressure;
    var card = {
      label: 'EMI pressure',
      light: pressure.light,
      percent: pressure.shown === null ? '' : pressure.shown + '%',
      word: pressure.light ? PRESSURE_WORDS[pressure.light] : '',
      line: '',
      advice: '',
      scale: [
        '0–' + limits.lightBelow + '% light',
        limits.lightBelow + '–' + limits.heavyAbove + '% medium',
        'over ' + limits.heavyAbove + '% heavy'
      ],
      meter: null
    };

    if (pressure.monthlyPayments === 0) {
      card.line = 'You have no monthly loan payments in your answers.';
    } else if (report.hasSalary) {
      card.line = rupees(pressure.monthlyPayments) + ' of your ' + rupees(report.salary) +
        ' monthly salary goes to loan payments.';
    } else {
      card.line = 'Your monthly loan payments are ' + rupees(pressure.monthlyPayments) +
        '. Your salary was not in your answers, so we cannot show the share.';
    }

    if (pressure.light === 'green') {
      card.advice = 'Light: your EMIs leave you room to breathe.';
    } else if (pressure.light === 'amber') {
      card.advice = 'Medium: your EMIs take a big part of your salary.';
    } else if (pressure.light === 'red') {
      card.advice = 'Heavy: your EMIs take more than ' + limits.heavyAbove +
        '% of your salary. Do this instead: take no new loan, and start with the steps below.';
    }

    // The coloured bar: it runs from 0 to one and a half times the heavy
    // limit; the marker sits at the shown percent (never past the end).
    if (pressure.light) {
      var scaleEnd = limits.heavyAbove * 1.5;
      card.meter = {
        greenPercent: Math.round(limits.lightBelow * 1000 / scaleEnd) / 10,
        amberPercent: Math.round((limits.heavyAbove - limits.lightBelow) * 1000 / scaleEnd) / 10,
        markerPercent: Math.round(Math.min(pressure.shown, scaleEnd) * 1000 / scaleEnd) / 10
      };
    }
    return card;
  }


  /* 5. THE 5 AREAS ========================================================= */

  function fundsSentence(area) {
    var amount = rupees(area.funds);
    if (area.halalScreened === 'some') return 'You said only some of your ' + amount + ' in funds and shares is halal-screened.';
    if (area.halalScreened === 'no') return 'You said none of your ' + amount + ' in funds and shares is halal-screened.';
    if (area.halalScreened === 'unsure') return 'You are not sure if your ' + amount + ' in funds and shares is halal-screened.';
    return 'You did not say if your ' + amount + ' in funds and shares is halal-screened.';
  }

  function areaLine(area) {
    if (area.id === 'loans') {
      var family = area.familyLoan > 0
        ? ' Your ' + rupees(area.familyLoan) + ' family loan has no interest, so it is clean.'
        : '';
      if (area.light === 'green') return 'No loans with interest in your answers.' + family;
      var count = plural(area.loanCount, 'loan', 'loans');
      return (area.interestYear > 0
        ? 'You pay about ' + rupees(area.interestYear) + ' a year in interest on ' + count + '.'
        : 'You have ' + count + ' with interest, but some details were missing.') + family;
    }

    if (area.id === 'savings') {
      if (area.light === 'red') {
        return 'Your savings and deposits earn you about ' + rupees(area.interestYear) + ' a year in interest.';
      }
      if (area.light === 'amber') {
        return 'You put ' + rupees(area.chitPerMonth) + ' a month into a chit fund. Scholars differ on it.';
      }
      return 'No savings or deposits that earn interest in your answers.';
    }

    if (area.id === 'investments') {
      var parts = [];
      if (area.fundsNeedCheck) parts.push(fundsSentence(area));
      if (area.interestYear > 0) {
        parts.push('Bonds, debt funds, gold bonds or money lent earn you about ' +
          rupees(area.interestYear) + ' a year in interest.');
      }
      if (parts.length > 0) return parts.join(' ');
      return area.funds > 0
        ? 'You said all of your ' + rupees(area.funds) + ' in funds and shares is halal-screened.'
        : 'No funds, shares or bonds in your answers.';
    }

    if (area.id === 'insurance') {
      return area.light === 'amber'
        ? 'You pay ' + rupees(area.premiumsPerYear) + ' a year in premiums. Scholars differ on insurance.'
        : 'No insurance policies in your answers.';
    }

    // salary
    if (area.light === 'green') return 'No EPF or NPS in your answers.';
    if (area.epf > 0 && area.nps > 0) {
      return 'Your EPF earns about ' + rupees(area.epfInterestYear) + ' a year in interest, and you have ' +
        rupees(area.nps) + ' in NPS. Scholars differ on both.';
    }
    if (area.epf > 0) {
      return 'Your EPF earns about ' + rupees(area.epfInterestYear) + ' a year in interest. Scholars differ on EPF.';
    }
    return 'You have ' + rupees(area.nps) + ' in NPS. Scholars differ on NPS.';
  }

  function areasBlock(report) {
    return {
      title: 'Riba found in ' + report.areasWithRiba + ' of 5 areas',
      sub: report.areasToAsk > 0
        ? plural(report.areasToAsk, 'more area', 'more areas') + ' where scholars differ.'
        : '',
      rows: report.areas.map(function (area) {
        return {
          id: area.id,
          name: AREA_NAMES[area.id],
          light: area.light,
          word: LIGHT_WORDS[area.light],
          line: areaLine(area)
        };
      })
    };
  }


  /* 6. WHERE SCHOLARS DIFFER =============================================== */

  function differText(item) {
    if (item.id === 'epf') {
      return rupees(item.amount) + ' balance, about ' + rupees(item.interestYear) + ' interest a year';
    }
    if (item.kind === 'balance') return rupees(item.amount) + ' balance';
    if (item.kind === 'monthly') return rupees(item.amount) + ' a month';
    return rupees(item.amount) + ' premium a year';
  }

  function differBlock(report) {
    if (report.differ.length === 0) return null;
    return {
      title: 'Where scholars differ',
      intro: 'These are not in your total. Scholars give different answers on them, so ask a scholar you trust.',
      items: report.differ.map(function (item) {
        return { name: DIFFER_NAMES[item.id], text: differText(item) };
      })
    };
  }


  /* 7. THE ONE BIG NUMBER ================================================== */

  // Said when there is loan to close but no free money to close it with.
  // It is either because the money is all used (expenses and EMIs), or
  // because no salary was typed, so the free money cannot be worked out.
  // After this "no", a "Do this instead".
  function noFreeMoneyWords(report) {
    var why = report.hasSalary
      ? 'Your expenses and EMIs use all of your take-home, so there is no free money to put on your loans yet. '
      : 'Your salary was not in your answers, so we cannot work out your free money. ';
    return why + 'Do this instead: list your loans and ask each lender for the exact balance and rate. The steps below start there.';
  }

  function saveBlock(report, settings) {
    var save = report.save;

    if (save.state === 'saving') {
      var loan = LOAN_PHRASES[save.costliest.id];
      return {
        state: 'saving',
        label: 'Interest you could save',
        amount: rupees(save.interestSaved),
        text: 'Put half of your free money, ' + rupees(save.extra) + ' a month, on your ' + loan +
          ' (' + Check.formatRate(save.costliest.rate) + ') first, and keep paying every other EMI as usual. ' +
          'Compared with paying only your EMIs, you pay this much less interest.',
        small: 'Free money = salary − expenses − EMIs = ' + rupees(save.freeMoney) + ' a month.',
        link: null
      };
    }

    if (save.state === 'purify') {
      var extraLine = '';
      if (save.reason === 'noFreeMoney') {
        extraLine = ' ' + noFreeMoneyWords(report);
      } else if (save.reason === 'noDetails') {
        extraLine = ' Some loan details were missing, so we could not work out a saving on your loans.';
      }
      return {
        state: 'purify',
        label: 'Riba you receive this year that needs purification',
        amount: rupees(save.purifyAmount),
        text: 'This is not yours to keep. You give it away to be rid of it, with no reward intended.' + extraLine,
        small: '',
        link: { href: '/interest-to-give-away/', text: 'How to give it away' }
      };
    }

    // Nothing to save and nothing to give away.
    var none = 'We found no loan to close faster and no interest to give away.';
    if (save.reason === 'noFreeMoney') {
      none = noFreeMoneyWords(report);
    } else if (save.reason === 'noDetails') {
      none = 'Some loan details were missing, so we could not work out a saving on your loans.';
    }
    return {
      state: 'none',
      label: 'Nothing to save or give away yet',
      amount: '',
      text: none,
      small: '',
      link: null
    };
  }


  /* 8. THE STEPS FOR TODAY ================================================= */

  function stepWords(step, report, settings) {
    var rates = settings.rates;
    var save = report.save;

    if (step.id === 'stopCard') {
      return {
        title: 'Stop adding to your credit card',
        text: 'Until the old balance is cleared, use the card for nothing new. Every new spend adds interest at about ' +
          Check.formatRate(rates.creditCard) + ' a year.',
        href: '', linkText: ''
      };
    }
    if (step.id === 'closeCostliest') {
      return {
        title: 'Close your costliest loan first',
        text: 'Put ' + rupees(save.extra) + ' a month on your ' + LOAN_PHRASES[step.loanId] + ' (about ' +
          Check.formatRate(save.costliest.rate) + ') and keep paying every other EMI on time. When it closes, move that money to the next one.',
        href: '/debt-planner/', linkText: 'Open the debt planner'
      };
    }
    if (step.id === 'listLoans') {
      return {
        title: 'List your loans, costliest first',
        text: 'Ask each lender for the exact balance and rate, and write them down with the highest rate first. That is the order to close them in.',
        href: '/debt-planner/', linkText: 'Open the debt planner'
      };
    }
    if (step.id === 'purify') {
      return {
        title: 'Give away the interest you receive',
        text: 'About ' + rupees(report.ribaReceive) + ' a year. It is given away to be rid of it, with no reward intended.',
        href: '/interest-to-give-away/', linkText: 'See how to give it away'
      };
    }
    if (step.id === 'checkFunds') {
      return {
        title: 'Check your funds and shares',
        text: 'Find out which of your ' + rupees(report.areas[2].funds) + ' in funds and shares are halal-screened.',
        href: '/screener/', linkText: 'Check a stock'
      };
    }
    if (step.id === 'askScholar') {
      return {
        title: 'Ask a scholar you trust',
        text: 'Take the “Where scholars differ” box to a scholar. On these, their answer for you is the one that matters.',
        href: '', linkText: ''
      };
    }
    if (step.id === 'realRates') {
      return {
        title: 'Find your real rates',
        text: 'Some figures here use typical rates. Ask your lender, or look at your statement, for the real rate, and the numbers become sharper.',
        href: '', linkText: ''
      };
    }
    if (step.id === 'staysClean') {
      return {
        title: 'Keep it clean from here',
        text: 'Before any new loan, deposit or policy, check what it charges or pays you.',
        href: '/riba/', linkText: 'Read about riba'
      };
    }
    return {
      title: 'Ask me anything',
      text: 'Have a question about your result? Write it to me.',
      href: '/ask/', linkText: 'Ask me'
    };
  }

  function stepsBlock(report, settings) {
    var count = report.steps.length;
    return {
      title: count + (count === 1 ? ' step' : ' steps') + ' you can take today',
      items: report.steps.map(function (step) { return stepWords(step, report, settings); })
    };
  }


  /* 9. THE LOCKED PLAN ===================================================== */

  function lockedBlock(settings) {
    return {
      title: 'Your full plan includes',
      items: [
        'Your exact loan-free date',
        'The order to close your loans',
        'The interest you save',
        'Purification and zakat, worked out',
        'Your next 3 steps, with dates'
      ],
      button: 'Get my full Loan & Riba Free Plan',
      href: settings.planLink,
      coupon: 'Your ₹' + settings.paidRupees + ' is adjusted — use code ' + settings.couponCode +
        ' within ' + settings.couponDays + ' days.'
    };
  }


  /* 10. NOTES ABOUT INCOMPLETE ANSWERS ===================================== */

  var MISSING_WORDS = {
    months: 'the months left are missing',
    emi: 'the EMI is missing',
    amount: 'the amount left is missing',
    interest: 'the interest each month is missing'
  };

  function notesList(report) {
    var notes = report.notes.map(function (note) {
      return LOAN_NAMES[note.id] + ': ' + MISSING_WORDS[note.missing] + ', so its interest is not counted.';
    });
    if (report.unreadable.length > 0) {
      var names = report.unreadable.slice(0, 5).map(function (key) { return FIELD_NAMES[key] || key; });
      var more = report.unreadable.length - names.length;
      notes.push('We could not read ' + (report.unreadable.length === 1 ? 'this answer' : 'these answers') +
        ', so we counted ' + (report.unreadable.length === 1 ? 'it' : 'them') + ' as 0: ' +
        names.join(', ') + (more > 0 ? ' and ' + more + ' more' : '') + '.');
    }
    return notes;
  }


  /* 11. THE SOURCES, CLOSED AT THE BOTTOM ================================== */

  // "about 18% a year" for a gold loan or a private lender (worked back from
  // the interest paid each month), "15% a year (the rate you gave)", or
  // "8.5% a year (typical rate)".
  function rateLabel(loan) {
    if (loan.id === 'gold' || loan.id === 'private') {
      return loan.rate > 0 ? 'about ' + Check.formatRate(loan.rate) + ' a year' : 'no rate';
    }
    if (loan.rateGiven) return Check.formatRate(loan.rate) + ' a year (the rate you gave)';
    return Check.formatRate(loan.rate) + ' a year (typical rate)';
  }

  // One line for the "How your numbers were worked out" part of Sources.
  function loanDetail(loan) {
    var name = LOAN_NAMES[loan.id];
    if (loan.missing !== '') return name + ': not counted, ' + MISSING_WORDS[loan.missing] + '.';
    if (loan.id === 'gold' || loan.id === 'private') {
      return name + ': ' + rupees(loan.balance) + ' left, ' + rupees(loan.monthly) + ' interest a month (' +
        rateLabel(loan) + '), ' + rupees(loan.interestYear) + ' a year.';
    }
    // What is left on an EMI loan is worked back from the EMI, so it is "about".
    var workedBack = loan.id === 'home' || loan.id === 'personal' || loan.id === 'car' || loan.id === 'business';
    return name + ': ' + (workedBack ? 'about ' : '') + rupees(loan.balance) + ' left, ' + rateLabel(loan) +
      ', interest in the next 12 months ' + rupees(loan.interestYear) + '.';
  }

  function receivedDetail(item) {
    var name = RECEIVED_NAMES[item.id];
    if (!item.estimated) {
      return name + ': ' + rupees(item.amount) + ', and the interest you gave, ' + rupees(item.interestYear) + ' a year.';
    }
    return name + ': ' + rupees(item.amount) + ' at ' + Check.formatRate(item.rate) +
      ' a year (typical rate) = ' + rupees(item.interestYear) + ' a year.';
  }

  function sourcesBlock(report, settings, today) {
    var rates = settings.rates;
    var rateLines = [
      ['homeLoan', 'Home loan'], ['personalLoan', 'Personal loan'], ['carLoan', 'Car or bike loan'],
      ['educationLoan', 'Education loan'], ['businessLoan', 'Business loan'],
      ['loanApp', 'Loan app'], ['creditCard', 'Credit card, unpaid amount'], ['buyNowPayLater', 'Pay later (BNPL)'],
      ['savingsAccount', 'Savings account'], ['fixedDeposit', 'Fixed deposit'], ['recurringDeposit', 'Recurring deposit'],
      ['ppf', 'PPF'], ['sukanyaSamriddhi', 'Sukanya Samriddhi'], ['postOffice', 'Post office schemes'],
      ['sovereignGoldBond', 'Sovereign gold bond'], ['debtFunds', 'Bonds and debt funds'],
      ['moneyLent', 'Money lent on interest'], ['epf', 'EPF']
    ].map(function (pair) { return pair[1] + ': ' + Check.formatRate(rates[pair[0]]) + ' a year'; });

    return {
      asOf: dateText(settings.ratesAsOf),
      asOfIso: settings.ratesAsOf,
      intro: 'These are typical rates, set by Purevesting. Your own lender’s or bank’s rate may be different. ' +
        'Where you gave your own rate or your own interest, we used yours. Every figure here is an estimate.',
      rates: rateLines,
      yourLoans: report.loans.map(loanDetail),
      yourSavings: report.received.map(receivedDetail),
      method: [
        'Loans paid by EMI: what is left is worked back from your EMI, the months left and the rate. The riba is the interest in the next 12 months.',
        'Education loan: the amount left you gave. With an EMI, the interest in the next 12 months. With no EMI yet, the yearly rate on the amount.',
        'Gold loan and private lender: the interest you pay each month, times 12.',
        'Loan app, unpaid credit card and pay-later (BNPL): the yearly rate on what is left. A family loan has no interest, so it is not counted.',
        'Riba you receive: the typical rate on each amount. For the savings account, the interest you gave for the last 12 months, if you gave it.',
        'EMI pressure: all your monthly loan payments divided by your monthly salary. A credit card payment counts only if you gave an amount.',
        'Interest you could save: free money is salary, less expenses, less EMIs. Half of it goes each month to the loan with the highest rate, and every other EMI is paid as usual. This is compared, month by month, with paying only your EMIs.',
        'Where scholars differ (EPF, NPS, insurance and chit fund) is shown on its own and is not in your total.'
      ]
    };
  }


  /* 12. THE WHOLE VIEW ===================================================== */

  // report   from RibaCheck.analyse(...)
  // settings the contents of assets/calc/riba-settings.js
  // today    a Date (used for "Made on …" on the PDF)
  function build(report, settings, today) {
    return {
      name: report.name,
      heading: heading(report),
      warm: warmLine(report),
      pay: payCard(report),
      get: getCard(report),
      total: totalCard(report),
      pressure: pressureCard(report, settings),
      areas: areasBlock(report),
      notes: notesList(report),
      differ: differBlock(report),
      save: saveBlock(report, settings),
      steps: stepsBlock(report, settings),
      locked: lockedBlock(settings),
      sources: sourcesBlock(report, settings, today),
      madeOn: 'Made on ' + dateText(today),
      fileName: 'riba-check' + (fileSafe(report.name) ? '-' + fileSafe(report.name) : '') + '.pdf'
    };
  }


  /* 13. WHAT OTHER FILES MAY USE =========================================== */

  return {
    build: build,
    dateText: dateText,
    LOAN_NAMES: LOAN_NAMES,
    FIELD_NAMES: FIELD_NAMES
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaWords;
}
