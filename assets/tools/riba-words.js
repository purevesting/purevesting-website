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
    home_amt: 'home loan amount', home_emi: 'home loan EMI', home_yrs: 'home loan years', home_start: 'home loan start year',
    pl_amt: 'personal loan amount', pl_emi: 'personal loan EMI', pl_yrs: 'personal loan years', pl_start: 'personal loan start year',
    car_amt: 'car or bike loan amount', car_emi: 'car or bike loan EMI', car_yrs: 'car or bike loan years', car_start: 'car or bike loan start year',
    edu_amt: 'education loan amount', edu_emi: 'education loan EMI', edu_yrs: 'education loan years', edu_start: 'education loan start year',
    app_amt: 'loan app amount', app_emi: 'loan app EMI', app_yrs: 'loan app years', app_start: 'loan app start year',
    biz_amt: 'business loan amount', biz_emi: 'business loan EMI', biz_yrs: 'business loan years', biz_start: 'business loan start year',
    gold_amt: 'gold loan amount left', gold_int: 'gold loan interest a month',
    pvt_amt: 'private lender amount left', pvt_int: 'private lender interest a month',
    cc_amt: 'unpaid credit card amount', bnpl_emi: 'pay-later EMI', bnpl_m: 'pay-later months left',
    fam_amt: 'family loan amount', sav: 'savings account', sav_int: 'savings account interest',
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
      var card = area.cardPaidInFull ? ' Your credit card is paid in full every month, so it is clean.' : '';
      if (area.light === 'green') return 'No loans with interest in your answers.' + family + card;
      var count = plural(area.loanCount, 'loan', 'loans');
      return (area.interestYear > 0
        ? 'You pay about ' + rupees(area.interestYear) + ' a year in interest on ' + count + '.'
        : 'You have ' + count + ' with interest, but some details were missing.') + family + card;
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


  /* 9. THE FULL-PLAN PITCH ================================================
     Shows on: /result/ (the teaser under the total, the green plan section
     and the phone's bar) and on the PDF (the box at the end).

     The pitch is made from the person's own numbers, and it fits them:
       loanFree  has loans, and a plan that closes them all inside 30 years
       saving    has loans and a saving, but no loan-free date
       loans     has loans, but no free money (or missing details) to plan with
       purify    has no loans, but has riba received to purify
       clean     has no loans and nothing to purify
     Someone with no loans never sees a "loan-free" line.

     Only what the plan truly adds is hidden behind dots (the close dates,
     zakat, where and when to give, the dates of the steps). A number the page
     already shows in plain text is never blurred again.

     The date itself is never put on the page: the page shows only dots
     where the month goes ("●●●●●●● 20●●"). */

  var MASK_MONTH = '●●●●●●●';
  var MASK_YEAR = '20●●';
  var MASK_MONEY = '₹●,●●●';

  function pitchKind(report) {
    var save = report.save;
    if (report.loans.length === 0) return report.ribaReceive > 0 ? 'purify' : 'clean';
    if (save.state === 'saving') {
      if (save.planEndsIn !== null && save.planEndsIn > 0) return 'loanFree';
      if (save.interestSaved >= 1000) return 'saving';
    }
    return 'loans';
  }

  // The line near the top of the page, under the total.
  function teaserWords(kind, report) {
    var save = report.save;
    var date = MASK_MONTH + ' ' + MASK_YEAR;
    if (kind === 'loanFree') {
      return {
        lead: 'You could be loan-free by',
        mask: date,
        tail: '. Your full plan shows the exact month' +
          (save.interestSaved >= 1000 ? ', and ' + rupees(save.interestSaved) + ' of interest it could save you.' : '.')
      };
    }
    if (kind === 'saving') {
      return {
        lead: '',
        mask: '',
        tail: rupees(save.interestSaved) + ' of interest could be saved. Your full plan shows exactly how.'
      };
    }
    if (kind === 'loans') {
      return {
        lead: '',
        mask: '',
        tail: 'Your riba on loans is ' + rupees(report.ribaPay) +
          ' a year. Your full plan shows which loan to close first.'
      };
    }
    if (kind === 'purify') {
      return {
        lead: '',
        mask: '',
        tail: rupees(report.ribaReceive) + ' of interest needs purification. Your full plan shows where and when to give it away, ' +
          'and what your zakat comes to.'
      };
    }
    return {
      lead: '',
      mask: '',
      tail: 'Your money looks clean today. Your full plan keeps it that way: zakat worked out, and clean options for your savings.'
    };
  }

  // What is inside, for this kind of person.
  function pitchItems(kind, report) {
    var next = 'Your next 3 steps, with dates';
    if (kind === 'loanFree') {
      return [
        'Your exact loan-free date',
        'The order to close your loans',
        'The interest you save',
        'Purification and zakat, worked out',
        next
      ];
    }
    if (kind === 'saving') {
      return [
        'The order to close your loans',
        'The interest you save, loan by loan',
        'Purification and zakat, worked out',
        next
      ];
    }
    if (kind === 'loans') {
      return [
        'The order to close your loans',
        'Purification and zakat, worked out',
        next
      ];
    }
    if (kind === 'purify') {
      return [
        'Where and when to give your riba away',
        'Zakat on your savings, worked out',
        'Clean options for your savings',
        next
      ];
    }
    return [
      'Zakat on your savings, worked out',
      'Clean options for your savings',
      next
    ];
  }

  // The headline of the green section, from the person's own numbers.
  function pitchHeadline(kind, report) {
    if (kind === 'loanFree') {
      return 'Your ' + rupees(report.ribaPay) + ' a year of riba can have an end date.';
    }
    if (kind === 'saving') return rupees(report.save.interestSaved) + ' of interest could stay in your pocket.';
    if (kind === 'loans') return rupees(report.ribaPay) + ' a year goes to riba. Let’s plan how to bring it down.';
    if (kind === 'purify') return rupees(report.ribaReceive) + ' is not yours to keep. Let’s clean it, step by step.';
    return 'Your money is clean today. Let’s keep it that way.';
  }

  function pitchSub(kind) {
    if (kind === 'loanFree' || kind === 'saving' || kind === 'loans') {
      return 'Chalo, make it a plan: month by month, loan by loan, worked out from your own numbers.';
    }
    return 'Chalo, make it a plan: worked out from your own numbers, with a date on every step.';
  }

  // The blurred peek: real loan names (or real headings), numbers as dots.
  function pitchPeek(kind, report) {
    var rows = [];
    if (report.loans.length > 0) {
      report.loans.filter(function (loan) { return loan.id !== 'card'; }).slice(0, 4).forEach(function (loan) {
        rows.push({ label: LOAN_NAMES[loan.id] + ' closes', value: '●●● ' + MASK_YEAR });
      });
    } else {
      if (kind === 'purify') rows.push({ label: 'Where and when to give it', value: '●●●●●●' });
      rows.push({ label: 'Zakat on your savings', value: MASK_MONEY });
      rows.push({ label: 'Clean options', value: '●●●●●' });
    }
    rows.push({ label: 'Your next step', value: '●● ●●● ' + MASK_YEAR });
    return { title: 'A peek at your plan', rows: rows };
  }

  // A price as written on the page: 149 -> "₹149".
  function priceText(amount) {
    return '₹' + amount;
  }

  // The link in the PDF has to work from a file on someone's phone, so it
  // is the full address (purevesting.com + the path).
  function fullAddress(href) {
    return /^https?:\/\//.test(href) ? href : 'https://purevesting.com' + (href.charAt(0) === '/' ? '' : '/') + href;
  }

  // What the visitor pays: the plan's price less the ₹49 already paid for
  // the Riba Check (149 − 49 = 100). Never below zero.
  function priceToPay(settings) {
    return Math.max(0, settings.planPrice - settings.paidRupees);
  }

  function pitchBlock(report, settings) {
    var kind = pitchKind(report);
    var teaser = teaserWords(kind, report);
    var toPay = priceToPay(settings);
    var coupon = 'On Topmate, use code ' + settings.couponCode + ' within ' + settings.couponDays +
      ' days: ' + priceText(settings.planPrice) + ' becomes ' + priceText(toPay) + '.';
    return {
      kind: kind,
      teaser: {
        lead: teaser.lead,
        mask: teaser.mask,
        tail: teaser.tail,
        hidden: teaser.mask ? '(a date, shown in your full plan)' : '',
        link: 'See what is inside'
      },
      eyebrow: 'Your full plan',
      headline: pitchHeadline(kind, report),
      sub: pitchSub(kind),
      itemsTitle: 'Inside your plan',
      items: pitchItems(kind, report),
      peek: pitchPeek(kind, report),
      plan: {
        name: settings.planName,
        tag: 'Your ' + priceText(settings.paidRupees) + ' already counts',
        fullPrice: priceText(settings.planPrice),
        paid: '− ' + priceText(settings.paidRupees) + ' already paid',
        price: priceText(toPay),
        priceLine: 'You pay ' + priceText(toPay),
        // Read out by a screen reader, which does not see the struck price.
        priceSpoken: 'Price ' + priceText(settings.planPrice) + ', less ' + priceText(settings.paidRupees) +
          ' already paid: you pay ' + priceText(toPay) + '.',
        button: 'Get my full plan',
        href: settings.planLink
      },
      // The "Plan + Call" box: shown only when showCallOption is true.
      call: {
        show: settings.showCallOption === true,
        name: 'Plan + Call',
        tag: 'Your plan, plus a ' + settings.callMinutes + '-minute call',
        price: priceText(settings.callPrice),
        button: 'Get plan + call',
        href: settings.callLink
      },
      coupon: coupon,
      // Keep the result link: after paying, people come back to this page
      // to open the plan.
      keep: {
        text: 'Before you pay, keep this page’s link: after paying, you come back here and type your plan code.',
        button: 'Copy my result link',
        copied: 'Copied. Paste it in your notes, or send it to yourself on WhatsApp.',
        failed: 'Could not copy here. Do this instead: bookmark this page, or keep your PDF: it has the link too.'
      },
      // The box where a paid visitor types the plan code.
      code: {
        title: 'Already paid? Open your plan',
        label: 'Your plan code',
        help: 'Topmate shows the code right after you pay.',
        button: 'Open my plan',
        wrong: 'That code does not match. Check it on your Topmate page, or write to ' + settings.helpEmail +
          ' or WhatsApp ' + settings.helpWhatsApp + '.',
        empty: 'Please type your plan code first.'
      },
      barLabel: 'Full plan',
      barButton: 'Get my full plan →',
      // The box at the end of the PDF.
      pdf: {
        hook: (teaser.lead ? teaser.lead + ' ' + teaser.mask : '') + teaser.tail,
        price: settings.planName + ': ' + priceText(settings.planPrice) + ' − ' + priceText(settings.paidRupees) +
          ' already paid = ' + priceText(toPay),
        coupon: coupon,
        help: 'Questions? ' + settings.helpEmail + '  ·  WhatsApp ' + settings.helpWhatsApp,
        linkText: 'Get my full plan: ' + fullAddress(settings.planLink).replace(/^https?:\/\//, '').replace(/\?.*$/, ''),
        href: fullAddress(settings.planLink)
      }
    };
  }


  /* 10. NOTES ABOUT INCOMPLETE ANSWERS ===================================== */

  var MISSING_WORDS = {
    details: 'the amount and the years are missing',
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
  // the interest paid each month), "8.3% a year (worked out from your
  // numbers)", or "8.5% a year (typical rate)".
  function rateLabel(loan) {
    if (loan.id === 'gold' || loan.id === 'private') {
      return loan.rate > 0 ? 'about ' + Check.formatRate(loan.rate) + ' a year' : 'no rate';
    }
    if (loan.rateWorked) return Check.formatRate(loan.rate) + ' a year (worked out from your numbers)';
    return Check.formatRate(loan.rate) + ' a year (typical rate)';
  }

  // The ways the visitor's numbers were put right, in words (Sources).
  var ADJUSTED_WORDS = {
    lakhs: 'the amount looked like lakhs, so it was read as lakhs',
    amount: 'the amount was smaller than one EMI, so it was left out',
    rate: 'your numbers did not give a believable rate, so the typical rate was used',
    dates: 'the start year and the years did not fit, so the loan is taken as half way through',
    emi: 'no EMI was given, so a typical EMI was worked out'
  };

  // One line for the "How your numbers were worked out" part of Sources.
  function loanDetail(loan) {
    var name = LOAN_NAMES[loan.id];
    if (loan.missing !== '') return name + ': not counted, ' + MISSING_WORDS[loan.missing] + '.';
    if (loan.id === 'gold' || loan.id === 'private') {
      return name + ': ' + rupees(loan.balance) + ' left, ' + rupees(loan.monthly) + ' interest a month (' +
        rateLabel(loan) + '), ' + rupees(loan.interestYear) + ' a year.';
    }
    // What is left on an EMI loan is worked back from the EMI, so it is "about".
    var workedBack = loan.id !== 'card' && loan.id !== 'payLater';
    var changes = (loan.adjusted || []).map(function (id) { return ADJUSTED_WORDS[id]; });
    return name + ': ' + (workedBack ? 'about ' : '') + rupees(loan.balance) + ' left, ' + rateLabel(loan) +
      ', interest in the next 12 months ' + rupees(loan.interestYear) + '.' +
      (changes.length > 0 ? ' Note: ' + changes.join('; ') + '.' : '');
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
        'For loans told in an amount, an EMI, years and a start year, we worked the rate out from your own numbers. ' +
        'Where you gave your own interest (savings, gold loan, private lender), we used yours. Every figure here is an estimate.',
      rates: rateLines,
      yourLoans: report.loans.map(loanDetail).concat(report.cardPaidInFull
        ? ['Credit card: paid in full every month, so no interest.'] : []),
      yourSavings: report.received.map(receivedDetail),
      method: [
        'Home, personal, car or bike, education, loan app and business loans: from the amount you took, your EMI and the years in all, we work out the rate. From the start year we work out how many EMIs you have paid, and so what is left today. The riba is the interest in the next 12 months.',
        'If your numbers do not fit together (the EMI is too small for the amount, the start year is in the future, the amount looks like lakhs, or something is missing), we use the typical rate for that kind of loan, or a sensible guess, and say so. An education loan with no EMI yet: the yearly rate on the amount.',
        'Gold loan and private lender: the interest you pay each month, times 12.',
        'Unpaid credit card and pay-later (BNPL): the yearly rate on what is left. A card paid in full every month has no interest. A family loan has no interest, so it is not counted.',
        'Riba you receive: the typical rate on each amount. For the savings account, the interest you gave for the last 12 months, if you gave it.',
        'EMI pressure: all your monthly loan payments divided by your monthly salary. Credit card payments are not counted.',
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
      pitch: pitchBlock(report, settings),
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
    LOAN_PHRASES: LOAN_PHRASES,
    RECEIVED_NAMES: RECEIVED_NAMES,
    FIELD_NAMES: FIELD_NAMES
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaWords;
}
