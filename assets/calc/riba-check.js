/* ==========================================================================
   PUREVESTING — THE RIBA CHECK MATHS
   Save at:  /assets/calc/riba-check.js
   Shows on: /result/ — the page people reach after they pay ₹49 and fill
   in the Riba Check form (step: "the Riba Check result", 8 Dec 2026).

   WHAT THIS FILE DOES, IN PLAIN WORDS
     1. readAnswers   reads the visitor's answers out of the link.
     2. analyse       works out from those answers: the riba they pay in a
                      year, the riba they receive, the total (and what part
                      of their salary it is), how heavy their EMIs are,
                      which of the 5 areas have riba, what putting extra
                      money on the costliest loan first would save, and
                      the steps for today.
     3. Small helpers write numbers: ₹1,49,644 and 24.5%.
   Every rate comes from assets/calc/riba-settings.js. The page hands that
   file in as `settings`; this file never reads it by itself.

   These are small "pure" functions. None of them reads the page, the
   internet or the phone's storage, and none sends or saves anything, so
   tests/riba-check.test.js can check every one. Run the tests with:
       node --test tests/
   The page's screen code (/assets/tools/riba-check-page.js) uses them as
   RibaCheck.readAnswers(...) and so on; the tests load this same file with
   require().

   EVERY FIGURE IS AN ESTIMATE. Where the visitor typed their own rate or
   their own interest, that is used. Where they did not, a typical rate from
   the settings file is used, and the loan is marked "estimated" so the page
   can say so.

   THE SUMS, IN PLAIN WORDS
     A loan paid by EMI (home, personal, car or bike, business)
        What is still owed is worked back from the EMI, the months left and
        the yearly rate:  owed = EMI × (1 − (1 + r)^−months) ÷ r,
        where r is the rate for one month (yearly rate ÷ 12 ÷ 100). The
        riba you pay is the interest on that over the next 12 months.
     An education loan
        The amount left is given. With an EMI, it is the interest over the
        next 12 months while paying that EMI. With no EMI yet, it is the
        yearly rate on the amount.
     A gold loan or a private lender
        The visitor gives the interest they pay each month; × 12.
     A loan app, an unpaid credit card, pay-later (BNPL)
        One fixed yearly rate on what is left (33%, 42%, 15%).
     A family loan
        No interest, so no riba. It is not counted.
     Riba you receive
        savings account: the interest the visitor gave for the last 12
        months, or the amount × the savings rate. FD, RD, PPF, SSY, post
        office, gold bond, debt funds and money lent: the amount × the rate.
     Scholars differ (kept apart, never in the total)
        EPF, NPS, insurance premiums and a chit fund.
     EMI pressure
        All monthly loan payments ÷ monthly salary.
     The saving
        Free money = salary − expenses − all monthly loan payments. If it is
        more than 0, half of it goes every month to the loan with the
        highest rate (the smaller amount first when rates are equal); when
        that loan closes, its payment moves on to the next costliest. This
        is compared with paying only each loan's own payment. Both are run
        month by month for the same number of months (until the plan ends
        or the last loan that closes alone does), and the difference in
        interest is the saving.
   This is arithmetic. It never tells anyone to stop paying a loan.
   ========================================================================== */

var RibaCheck = (function () {

  /* 1. THE LIMITS ========================================================= */

  // A loan can have at most this many months left (50 years). More than
  // that is taken as a typing mistake and cut to this.
  var MAX_MONTHS_LEFT = 600;

  // An amount above this (₹1,00,000 crore) is taken as a typing mistake and
  // counted as 0, and listed in `unreadable`.
  var MOST_RUPEES = 1000000000000;

  // A yearly rate above this (in %) is taken as a typing mistake. It is
  // left out, so the typical rate is used, and listed in `unreadable`.
  var HIGHEST_RATE = 100;

  // The longest name shown. The name is only ever shown as plain text.
  var LONGEST_NAME = 30;

  // A loan with less than this left (a millionth of a rupee) counts as
  // closed. It only hides the tiny errors computers make with decimals.
  var CLOSED_BELOW = 0.000001;


  /* 2. THE NAMES USED IN THE LINK ========================================== */

  // Answers in rupees (or rupees a month, or a year: see the README).
  var AMOUNT_KEYS = [
    'sal', 'exp',
    'home_emi', 'pl_emi', 'car_emi', 'edu_emi', 'edu_amt', 'gold_amt', 'gold_int',
    'app_amt', 'app_emi', 'biz_emi', 'pvt_amt', 'pvt_int', 'cc_amt', 'bnpl_emi', 'fam_amt',
    'sav', 'sav_int', 'fd', 'rd', 'ppf', 'ssy', 'po', 'sgb', 'debt', 'mf', 'chit', 'lent',
    'epf', 'nps', 'lic', 'ulip', 'term', 'health', 'child', 'unk'
  ];

  // Answers in months left.
  var MONTH_KEYS = ['home_m', 'pl_m', 'car_m', 'biz_m', 'bnpl_m'];

  // Answers in per cent a year (all optional).
  var RATE_KEYS = ['home_r', 'pl_r', 'car_r', 'edu_r', 'biz_r'];


  /* 3. READING THE LINK ==================================================== */

  function isBlank(typed) {
    return String(typed === undefined || typed === null ? '' : typed).trim() === '';
  }

  // A person who has nothing may tick or type "None", "Nil", "No" or "N/A"
  // in a money box. That means 0, not "we could not read this". (Only used
  // for money boxes and the credit card question; the choice about
  // halal-screened funds keeps its own words, where "No" matters.)
  // Shows on: the result page, any answer that is a number.
  function saysNone(typed) {
    return /^\s*(none|nil|no|n\/?a|not applicable|no\s+(loan|card|credit card|savings|investment|policy|insurance)s?|i\s+(do\s*not|don.?t)\s+have\s+(any|one|a card)?)\s*[.!]?\s*$/i
      .test(String(typed === undefined || typed === null ? '' : typed));
  }

  // "Mohammed%20Ali" → "Mohammed Ali"; "a+b" → "a b". A broken % code is
  // left as it was typed.
  function decodePart(part) {
    var spaced = part.replace(/\+/g, ' ');
    try {
      return decodeURIComponent(spaced);
    } catch (error) {
      return spaced;
    }
  }

  // "?name=Asha&sal=60000" (or "#name=…", or no mark at all) → an object
  // { name: 'Asha', sal: '60000' }. Names are lower-cased. If a name is
  // there twice, the first one counts.
  function splitLink(link) {
    var typed = {};
    var text = String(link === undefined || link === null ? '' : link).replace(/^[?#]+/, '');
    text.split('&').forEach(function (pair) {
      if (pair === '') return;
      var at = pair.indexOf('=');
      var key = decodePart(at === -1 ? pair : pair.slice(0, at)).trim().toLowerCase();
      var value = at === -1 ? '' : decodePart(pair.slice(at + 1));
      if (key !== '' && !Object.prototype.hasOwnProperty.call(typed, key)) typed[key] = value;
    });
    return typed;
  }

  // A plain number once the signs in `ignore` are taken out. Gives back
  // null when it is not a plain number of 0 or more ("abc", "-5", "1e5").
  function numberIn(typed, ignore) {
    var text = String(typed).replace(ignore, '');
    var looksLikeANumber = /^\d*\.?\d*$/.test(text) && /\d/.test(text);
    return looksLikeANumber ? parseFloat(text) : null;
  }

  // The name for the greeting: control characters and < > taken out, spaces
  // tidied, cut at 30 characters.
  function cleanName(typed) {
    var name = String(typed === undefined || typed === null ? '' : typed)
      .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return name.length > LONGEST_NAME ? name.slice(0, LONGEST_NAME).trim() : name;
  }

  // "Are your funds and shares halal-screened?" The form's choices are
  // "Yes, all", "Some", "No" and "Not sure". Gives back 'all', 'some',
  // 'no', 'unsure' — or '' when it was not answered.
  function readShariahAnswer(typed) {
    if (isBlank(typed)) return '';
    var text = String(typed).toLowerCase().trim();
    if (/some|part|few|mix/.test(text)) return 'some';
    if (/not sure|unsure|don.?t know|maybe/.test(text)) return 'unsure';
    if (/^yes|^all\b/.test(text)) return 'all';
    if (/^no\b/.test(text)) return 'no';
    return 'unsure';
  }

  // "How do you pay your credit card?" It may be a number (what is paid each
  // month) or words ("Full amount", "Minimum only", "Part"). Gives back
  //   { kind: 'amount' | 'full' | 'minimum' | 'part' | 'unsure' | '',
  //     amount: rupees a month, only for kind 'amount' }
  function readCardPay(typed) {
    if (isBlank(typed)) return { kind: '', amount: 0 };
    if (saysNone(typed)) return { kind: '', amount: 0 };
    var amount = numberIn(typed, /[,\s₹]/g);
    if (amount !== null) return { kind: 'amount', amount: amount > MOST_RUPEES ? 0 : amount };
    var text = String(typed).toLowerCase();
    if (/more than|part|some/.test(text)) return { kind: 'part', amount: 0 };
    if (/min/.test(text)) return { kind: 'minimum', amount: 0 };
    if (/full|whole|total|clear|complete/.test(text)) return { kind: 'full', amount: 0 };
    return { kind: 'unsure', amount: 0 };
  }

  // Everything the page needs from the link. Gives back:
  //   found       true when at least one number is in the link
  //   name        the cleaned name ('' when there is none)
  //   num         every number, 0 when missing: num.sal, num.home_emi, …
  //   mfShariah   'all' | 'some' | 'no' | 'unsure' | ''
  //   cardPay     { kind, amount } (see readCardPay)
  //   unreadable  the names of answers that were typed but are not a plain
  //               number (or are far too big). They count as 0.
  function readAnswers(link) {
    var typed = splitLink(link);
    var answers = {
      found: false,
      name: '',
      num: {},
      mfShariah: '',
      cardPay: { kind: '', amount: 0 },
      unreadable: []
    };

    function typedValue(key) {
      return Object.prototype.hasOwnProperty.call(typed, key) ? typed[key] : '';
    }

    // One number: gives back what it reads as. Blank is 0. Not a plain
    // number is 0 too, and its name goes into `unreadable`.
    function readNumber(key, ignore, biggest) {
      var value = typedValue(key);
      if (isBlank(value)) return 0;
      answers.found = true;
      if (saysNone(value)) return 0;
      var number = numberIn(value, ignore);
      if (number === null || number > biggest) {
        answers.unreadable.push(key);
        return 0;
      }
      return number;
    }

    AMOUNT_KEYS.forEach(function (key) {
      answers.num[key] = readNumber(key, /[,\s₹]/g, MOST_RUPEES);
    });
    MONTH_KEYS.forEach(function (key) {
      answers.num[key] = Math.min(MAX_MONTHS_LEFT, Math.round(readNumber(key, /[,\s]/g, MOST_RUPEES)));
    });
    RATE_KEYS.forEach(function (key) {
      answers.num[key] = readNumber(key, /[,\s%]/g, HIGHEST_RATE);
    });

    answers.name = cleanName(typedValue('name'));
    answers.mfShariah = readShariahAnswer(typedValue('mf_sh'));
    answers.cardPay = readCardPay(typedValue('cc_pay'));
    return answers;
  }


  /* 4. ONE LOAN AT A TIME ================================================== */

  // What is still owed on a loan paid by EMI, worked back from the EMI, the
  // months left and the yearly rate in %. balanceFromEmi(12000, 180, 8.5)
  // → 1218596.32. With 0% there is no interest: EMI × months.
  function balanceFromEmi(emi, monthsLeft, ratePercent) {
    if (!(emi > 0) || !(monthsLeft > 0)) return 0;
    var monthly = ratePercent / 1200;
    if (monthly === 0) return emi * monthsLeft;
    return emi * (1 - Math.pow(1 + monthly, -monthsLeft)) / monthly;
  }

  // The interest added over the next `months` months while paying `emi`
  // every month. A loan that closes sooner adds interest only until then.
  function interestOver(owed, emi, ratePercent, months) {
    var monthly = ratePercent / 1200;
    var interest = 0;
    for (var month = 0; month < months && owed > CLOSED_BELOW; month++) {
      var added = owed * monthly;
      interest += added;
      owed += added;
      owed -= Math.min(emi, owed);
    }
    return interest;
  }

  // Every loan below comes back in the same shape (or null when the
  // visitor gave nothing about it):
  //   id            which loan ('home', 'personal', 'car', 'education',
  //                 'business', 'gold', 'private', 'loanApp', 'card',
  //                 'payLater')
  //   balance       what is still owed (0 when it could not be worked out)
  //   monthly       what is paid each month (0 when not given)
  //   rate          the yearly rate in % that was used
  //   rateGiven     true when the visitor typed the rate
  //   estimated     true when the rate is a typical one, not the visitor's
  //   interestYear  the riba paid over the next 12 months
  //   missing       '' when all is well; otherwise what was left out so
  //                 the interest could not be worked out: 'months', 'emi',
  //                 'amount' or 'interest'

  // Home, personal, car or bike, business: EMI, months left, optional rate.
  function emiLoan(id, emi, monthsLeft, typedRate, defaultRate) {
    if (!(emi > 0) && !(monthsLeft > 0)) return null;
    var rateGiven = typedRate > 0;
    var rate = rateGiven ? typedRate : defaultRate;
    var loan = {
      id: id, balance: 0, monthly: emi, rate: rate,
      rateGiven: rateGiven, estimated: !rateGiven, interestYear: 0, missing: ''
    };
    if (emi > 0 && monthsLeft > 0) {
      loan.balance = balanceFromEmi(emi, monthsLeft, rate);
      loan.interestYear = interestOver(loan.balance, emi, rate, 12);
    } else {
      loan.missing = emi > 0 ? 'months' : 'emi';
    }
    return loan;
  }

  // Education: the amount left, an EMI (may be 0 while the studies go on),
  // optional rate.
  function educationLoan(amountLeft, emi, typedRate, defaultRate) {
    if (!(amountLeft > 0) && !(emi > 0)) return null;
    var rateGiven = typedRate > 0;
    var rate = rateGiven ? typedRate : defaultRate;
    var loan = {
      id: 'education', balance: amountLeft, monthly: emi, rate: rate,
      rateGiven: rateGiven, estimated: !rateGiven, interestYear: 0, missing: ''
    };
    if (amountLeft > 0) {
      loan.interestYear = emi > 0
        ? interestOver(amountLeft, emi, rate, 12)
        : amountLeft * rate / 100;
    } else {
      loan.missing = 'amount';
    }
    return loan;
  }

  // Gold loan, private lender: the amount left and the interest paid each
  // month. The rate shown is worked back from those two.
  function interestOnlyLoan(id, amountLeft, interestPerMonth) {
    if (!(amountLeft > 0) && !(interestPerMonth > 0)) return null;
    return {
      id: id,
      balance: amountLeft,
      monthly: interestPerMonth,
      rate: amountLeft > 0 ? interestPerMonth * 12 / amountLeft * 100 : 0,
      rateGiven: true,
      estimated: false,
      interestYear: interestPerMonth * 12,
      missing: interestPerMonth > 0 ? '' : 'interest'
    };
  }

  // Loan app, unpaid credit card: the amount left, what is paid each month
  // (0 when not given), and one fixed yearly rate.
  function flatRateLoan(id, amountLeft, monthly, rate) {
    if (!(amountLeft > 0) && !(monthly > 0)) return null;
    return {
      id: id, balance: amountLeft, monthly: monthly, rate: rate,
      rateGiven: false, estimated: true,
      interestYear: amountLeft * rate / 100,
      missing: amountLeft > 0 ? '' : 'amount'
    };
  }

  // Pay later (BNPL): what is left is the EMI × the months left.
  function payLaterLoan(emi, monthsLeft, rate) {
    if (!(emi > 0) && !(monthsLeft > 0)) return null;
    var amountLeft = emi > 0 && monthsLeft > 0 ? emi * monthsLeft : 0;
    return {
      id: 'payLater', balance: amountLeft, monthly: emi, rate: rate,
      rateGiven: false, estimated: true,
      interestYear: amountLeft * rate / 100,
      missing: amountLeft > 0 ? '' : (emi > 0 ? 'months' : 'emi')
    };
  }

  // All the loans the visitor gave, in the order of the form.
  function collectLoans(answers, rates) {
    var num = answers.num;
    return [
      emiLoan('home', num.home_emi, num.home_m, num.home_r, rates.homeLoan),
      emiLoan('personal', num.pl_emi, num.pl_m, num.pl_r, rates.personalLoan),
      emiLoan('car', num.car_emi, num.car_m, num.car_r, rates.carLoan),
      educationLoan(num.edu_amt, num.edu_emi, num.edu_r, rates.educationLoan),
      emiLoan('business', num.biz_emi, num.biz_m, num.biz_r, rates.businessLoan),
      interestOnlyLoan('gold', num.gold_amt, num.gold_int),
      interestOnlyLoan('private', num.pvt_amt, num.pvt_int),
      flatRateLoan('loanApp', num.app_amt, num.app_emi, rates.loanApp),
      num.cc_amt > 0 ? flatRateLoan('card', num.cc_amt, answers.cardPay.amount, rates.creditCard) : null,
      payLaterLoan(num.bnpl_emi, num.bnpl_m, rates.buyNowPayLater)
    ].filter(function (loan) { return loan !== null; });
  }


  /* 5. RIBA YOU RECEIVE ==================================================== */

  // Savings, deposits, bonds, money lent. Each item that has an amount
  // comes back as
  //   { id, area ('savings' or 'investments'), amount, rate, estimated,
  //     interestYear }
  // The savings account uses the interest the visitor gave for the last 12
  // months when there is one (then estimated is false).
  function collectReceived(num, rates) {
    var items = [];

    function add(id, area, amount, rate) {
      if (amount > 0) {
        items.push({
          id: id, area: area, amount: amount, rate: rate,
          estimated: true, interestYear: amount * rate / 100
        });
      }
    }

    if (num.sav_int > 0) {
      items.push({
        id: 'savings', area: 'savings', amount: num.sav,
        rate: num.sav > 0 ? num.sav_int * 100 / num.sav : 0,
        estimated: false, interestYear: num.sav_int
      });
    } else {
      add('savings', 'savings', num.sav, rates.savingsAccount);
    }
    add('fixedDeposit', 'savings', num.fd, rates.fixedDeposit);
    add('recurringDeposit', 'savings', num.rd, rates.recurringDeposit);
    add('ppf', 'savings', num.ppf, rates.ppf);
    add('sukanya', 'savings', num.ssy, rates.sukanyaSamriddhi);
    add('postOffice', 'savings', num.po, rates.postOffice);
    add('goldBond', 'investments', num.sgb, rates.sovereignGoldBond);
    add('debtFunds', 'investments', num.debt, rates.debtFunds);
    add('moneyLent', 'investments', num.lent, rates.moneyLent);
    return items;
  }


  /* 6. WHERE SCHOLARS DIFFER =============================================== */

  // The items that are shown apart and never added to the total. Each comes
  // back as { id, kind, amount }: kind 'balance' (EPF, NPS), 'premium'
  // (rupees a year) or 'monthly' (the chit fund). EPF also has
  // interestYear: the interest credited on the balance in a year.
  function collectDiffer(num, rates) {
    var items = [];

    function add(id, kind, amount) {
      if (amount > 0) items.push({ id: id, kind: kind, amount: amount });
    }

    add('epf', 'balance', num.epf);
    if (items.length > 0) items[0].interestYear = num.epf * rates.epf / 100;
    add('nps', 'balance', num.nps);
    add('lic', 'premium', num.lic);
    add('ulip', 'premium', num.ulip);
    add('term', 'premium', num.term);
    add('health', 'premium', num.health);
    add('child', 'premium', num.child);
    add('unknownPolicy', 'premium', num.unk);
    add('chit', 'monthly', num.chit);
    return items;
  }


  /* 7. EMI PRESSURE ======================================================== */

  // All monthly loan payments ÷ monthly salary, as a whole number in %, and
  // a light: 'green' under limits.lightBelow, 'amber' up to limits.heavyAbove
  // (included), 'red' above it. The light follows the whole number that is
  // shown, so 40.4% is shown as 40% and is amber.
  // Without a salary there is no percent and no light (both null).
  function pressureOf(monthlyPayments, salary, limits) {
    if (!(salary > 0)) {
      return { monthlyPayments: monthlyPayments, percent: null, shown: null, light: null };
    }
    var shown = Math.round(monthlyPayments * 100 / salary);
    var light = shown < limits.lightBelow ? 'green' : (shown <= limits.heavyAbove ? 'amber' : 'red');
    return {
      monthlyPayments: monthlyPayments,
      percent: monthlyPayments * 100 / salary,
      shown: shown,
      light: light
    };
  }


  /* 8. THE SAVING ========================================================== */

  function isOpen(state) {
    return state.owed > CLOSED_BELOW;
  }

  // Marks a loan closed, in the month it first has nothing left.
  function closeIfDone(state, month) {
    if (state.owed <= CLOSED_BELOW) {
      state.owed = 0;
      if (state.closedIn === null) state.closedIn = month;
    }
  }

  // The loans that can be part of the comparison: money is still owed and
  // there is a rate. Each pays its own payment, or at least its month's
  // interest, so what is owed never grows on its own.
  function simulationLoans(loans) {
    return loans
      .filter(function (loan) { return loan.balance > 0 && loan.rate > 0; })
      .map(function (loan) {
        return {
          id: loan.id,
          balance: loan.balance,
          rate: loan.rate,
          pay: Math.max(loan.monthly, loan.balance * loan.rate / 1200)
        };
      });
  }

  // The order the extra money goes in: highest rate first. The same rate:
  // the smaller amount first. Still the same: the order of the form.
  function priorityOrder(loans) {
    return loans.map(function (loan, position) { return position; }).sort(function (a, b) {
      if (loans[b].rate !== loans[a].rate) return loans[b].rate - loans[a].rate;
      if (loans[a].balance !== loans[b].balance) return loans[a].balance - loans[b].balance;
      return a - b;
    });
  }

  // Runs `months` months. Every month, every open loan adds its interest
  // (owed × yearly rate ÷ 12) and then pays its own payment (never more than
  // is owed). passOn = true is the plan: the extra, the payments of loans
  // that are already closed, and any unused part of a payment go to the open
  // loan with the highest rate, and what a closing loan does not need moves
  // on to the next one. passOn = false is the comparison: each loan only
  // ever gets its own payment.
  // Gives back
  //   cumulative  the interest paid so far, after 0, 1, 2 … months
  //   closedIn    for every loan, the month it closed, or null if it did
  //               not close within `months`
  function runMonths(loans, extra, passOn, months) {
    var states = loans.map(function (loan) {
      return { owed: loan.balance, rate: loan.rate, pay: loan.pay, closedIn: null };
    });
    var order = priorityOrder(loans);
    var cumulative = [0];
    var interestTotal = 0;

    for (var month = 1; month <= months; month++) {

      // Payments of loans that closed in an earlier month are free again.
      var freedPayments = 0;
      states.forEach(function (state) {
        if (!isOpen(state) && state.closedIn !== null) freedPayments += state.pay;
      });

      // 1. Every open loan adds its month's interest.
      states.forEach(function (state) {
        if (!isOpen(state)) return;
        var interest = state.owed * state.rate / 1200;
        state.owed += interest;
        interestTotal += interest;
      });

      // 2. Every open loan pays its own payment.
      var pool = passOn ? extra + freedPayments : 0;
      states.forEach(function (state) {
        if (!isOpen(state)) return;
        var paid = Math.min(state.pay, state.owed);
        state.owed -= paid;
        if (passOn) pool += state.pay - paid;
        closeIfDone(state, month);
      });

      // 3. The pool goes to the open loan with the highest rate.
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

      cumulative.push(interestTotal);
    }

    return {
      cumulative: cumulative,
      closedIn: states.map(function (state) { return state.closedIn; })
    };
  }

  // The plan against own payments only, for the same number of months: the
  // months until the plan has closed every loan, or until the last loan
  // that closes on its own has, whichever is later (never more than
  // `longest`). Loans that never close on their own, like a gold loan paid
  // with interest only, are counted up to that month.
  // Gives back
  //   interestSaved  interest with own payments only − interest with the plan
  //   horizon        how many months were compared
  //   planEndsIn     the month the plan closes the last loan (null if not
  //                  within `longest` months)
  function compareWays(loans, extra, longest) {
    var withPlan = runMonths(loans, extra, true, longest);
    var ownOnly = runMonths(loans, 0, false, longest);

    var planClosed = withPlan.closedIn.every(function (month) { return month !== null; });
    var planEndsIn = planClosed ? Math.max.apply(null, withPlan.closedIn) : null;
    var ownClosings = ownOnly.closedIn.filter(function (month) { return month !== null; });
    var lastOwnClosing = ownClosings.length > 0 ? Math.max.apply(null, ownClosings) : 0;
    var horizon = planEndsIn === null ? longest : Math.min(longest, Math.max(planEndsIn, lastOwnClosing));

    return {
      interestSaved: ownOnly.cumulative[horizon] - withPlan.cumulative[horizon],
      horizon: horizon,
      planEndsIn: planEndsIn
    };
  }

  // The loan the extra money goes to first (the highest rate; the smaller
  // amount when rates are equal). Gives { id, rate } or null.
  function costliestOf(loans) {
    if (loans.length === 0) return null;
    var first = loans[priorityOrder(loans)[0]];
    return { id: first.id, rate: first.rate };
  }


  /* 9. THE STEPS FOR TODAY ================================================= */

  // Up to 3 steps, most useful first, picked from the answers. Each comes
  // back as { id } (and extra facts for the sentence); the words are in
  // assets/tools/riba-words.js. Never a product, never buy or sell advice.
  function pickSteps(facts) {
    var steps = [];
    if (facts.cardBalance > 0) steps.push({ id: 'stopCard' });
    if (facts.save.state === 'saving') {
      steps.push({ id: 'closeCostliest', loanId: facts.save.costliest.id });
    } else if (facts.loanCount > 0) {
      steps.push({ id: 'listLoans' });
    }
    if (facts.ribaReceive > 0) steps.push({ id: 'purify' });
    if (facts.fundsNeedCheck) steps.push({ id: 'checkFunds' });
    if (facts.differCount > 0) steps.push({ id: 'askScholar' });
    if (facts.anyEstimated) steps.push({ id: 'realRates' });
    steps.push({ id: 'staysClean' });
    steps.push({ id: 'askMe' });
    return steps.slice(0, 3);
  }


  /* 10. THE WHOLE REPORT =================================================== */

  function sumOf(items, field) {
    return items.reduce(function (sum, item) { return sum + item[field]; }, 0);
  }

  // The whole answer for the page.
  //   answers   from readAnswers(...)
  //   settings  the contents of assets/calc/riba-settings.js
  // Gives back:
  //   name, salary, expenses, hasSalary
  //   loans            the loans (see section 4)
  //   ribaPay          riba paid in a year, whole rupees
  //   received         the savings and investments that earn interest
  //   ribaReceive      riba received in a year, whole rupees
  //   total            ribaPay + ribaReceive
  //   percentOfSalary  total ÷ yearly salary × 100 (null with no salary)
  //   pressure         { monthlyPayments, percent, shown, light }
  //   differ           the "scholars differ" items (never in the total)
  //   premiumsPerYear  insurance premiums added up
  //   familyLoan       the family loan amount (no interest, not counted)
  //   areas            the 5 areas in order: loans, savings, investments,
  //                    insurance, salary — each { id, light, … }
  //                    where light is 'red', 'amber' or 'green'
  //   areasWithRiba    how many of the 5 are red
  //   areasToAsk       how many are amber (scholars differ)
  //   save             { state: 'saving' | 'purify' | 'none', … } the one
  //                    big number; see the notes in section 8
  //   steps            up to 3 of { id, … }
  //   notes            [{ id: loan id, missing }] loans whose interest could
  //                    not be worked out
  //   unreadable       answers that could not be read (from readAnswers)
  function analyse(answers, settings) {
    var num = answers.num;
    var rates = settings.rates;

    var loans = collectLoans(answers, rates);
    var ribaPay = Math.round(sumOf(loans, 'interestYear'));
    var monthlyPayments = sumOf(loans, 'monthly');

    var received = collectReceived(num, rates);
    var ribaReceive = Math.round(sumOf(received, 'interestYear'));

    var total = ribaPay + ribaReceive;
    var salary = num.sal;
    var expenses = num.exp;
    var hasSalary = salary > 0;

    var differ = collectDiffer(num, rates);
    var premiumsPerYear = sumOf(differ.filter(function (item) { return item.kind === 'premium'; }), 'amount');
    var epf = differ.filter(function (item) { return item.id === 'epf'; })[0];

    // The 5 areas.
    var savingsReceived = sumOf(received.filter(function (item) { return item.area === 'savings'; }), 'interestYear');
    var investmentsReceived = sumOf(received.filter(function (item) { return item.area === 'investments'; }), 'interestYear');
    var fundsNeedCheck = num.mf > 0 && answers.mfShariah !== 'all';
    var areas = [
      {
        id: 'loans',
        light: loans.length > 0 ? 'red' : 'green',
        interestYear: ribaPay,
        loanCount: loans.length,
        familyLoan: num.fam_amt
      },
      {
        id: 'savings',
        light: savingsReceived > 0 ? 'red' : (num.chit > 0 ? 'amber' : 'green'),
        interestYear: Math.round(savingsReceived),
        chitPerMonth: num.chit
      },
      {
        id: 'investments',
        light: fundsNeedCheck || investmentsReceived > 0 ? 'red' : 'green',
        interestYear: Math.round(investmentsReceived),
        funds: num.mf,
        fundsNeedCheck: fundsNeedCheck,
        halalScreened: answers.mfShariah
      },
      {
        id: 'insurance',
        light: premiumsPerYear > 0 ? 'amber' : 'green',
        premiumsPerYear: premiumsPerYear
      },
      {
        id: 'salary',
        light: num.epf > 0 || num.nps > 0 ? 'amber' : 'green',
        epf: num.epf,
        epfInterestYear: epf ? epf.interestYear : 0,
        nps: num.nps
      }
    ];

    // The one big number.
    var freeMoney = salary - expenses - monthlyPayments;
    var simLoans = simulationLoans(loans);
    var save;
    if (simLoans.length > 0 && freeMoney > 0) {
      var extra = freeMoney * settings.freeMoneyShare / 100;
      var ways = compareWays(simLoans, extra, settings.longestPlanMonths);
      save = {
        state: 'saving',
        freeMoney: freeMoney,
        extra: extra,
        interestSaved: Math.max(0, ways.interestSaved),
        horizonMonths: ways.horizon,
        planEndsIn: ways.planEndsIn,
        costliest: costliestOf(simLoans)
      };
    } else {
      // Why there is no saving to show.
      var reason = loans.length === 0 ? 'noLoans' : (simLoans.length === 0 ? 'noDetails' : 'noFreeMoney');
      save = {
        state: ribaReceive > 0 ? 'purify' : 'none',
        reason: reason,
        freeMoney: freeMoney,
        purifyAmount: ribaReceive
      };
    }

    var notes = loans
      .filter(function (loan) { return loan.missing !== ''; })
      .map(function (loan) { return { id: loan.id, missing: loan.missing }; });

    var cardLoan = loans.filter(function (loan) { return loan.id === 'card'; })[0];
    var steps = pickSteps({
      cardBalance: cardLoan ? cardLoan.balance : 0,
      save: save,
      loanCount: loans.length,
      ribaReceive: ribaReceive,
      fundsNeedCheck: fundsNeedCheck,
      differCount: differ.length,
      anyEstimated: loans.some(function (loan) { return loan.estimated; }) ||
        received.some(function (item) { return item.estimated; })
    });

    return {
      name: answers.name,
      salary: salary,
      expenses: expenses,
      hasSalary: hasSalary,
      loans: loans,
      ribaPay: ribaPay,
      received: received,
      ribaReceive: ribaReceive,
      total: total,
      percentOfSalary: hasSalary ? total / (salary * 12) * 100 : null,
      pressure: pressureOf(monthlyPayments, salary, settings.pressure),
      differ: differ,
      premiumsPerYear: premiumsPerYear,
      familyLoan: num.fam_amt,
      areas: areas,
      areasWithRiba: areas.filter(function (area) { return area.light === 'red'; }).length,
      areasToAsk: areas.filter(function (area) { return area.light === 'amber'; }).length,
      save: save,
      steps: steps,
      notes: notes,
      unreadable: answers.unreadable
    };
  }


  /* 11. WRITING NUMBERS ==================================================== */

  // Indian commas on a whole number: 1234567 → "12,34,567".
  function withIndianCommas(whole) {
    var digits = String(whole);
    if (digits.length <= 3) return digits;
    var lastThree = digits.slice(-3);
    var rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return rest + ',' + lastThree;
  }

  // Whole rupees with Indian commas, no paise: 149643.63 → "₹1,49,644".
  // Only the shown figure is rounded.
  function formatRupees(amount) {
    var rupees = Math.round(Math.abs(amount));
    return (amount < 0 && rupees > 0 ? '−' : '') + '₹' + withIndianCommas(rupees);
  }

  // A share in %, one decimal at most: 24.4845 → "24.5%", 10 → "10%".
  function formatPercent(percent) {
    return String(Math.round(percent * 10) / 10) + '%';
  }

  // A yearly rate in %, two decimals at most: 8.5 → "8.5%", 42 → "42%".
  function formatRate(rate) {
    return String(Math.round(rate * 100) / 100) + '%';
  }


  /* 12. WHAT OTHER FILES MAY USE =========================================== */

  return {
    readAnswers: readAnswers,
    analyse: analyse,
    balanceFromEmi: balanceFromEmi,
    interestOver: interestOver,
    compareWays: compareWays,
    withIndianCommas: withIndianCommas,
    formatRupees: formatRupees,
    formatPercent: formatPercent,
    formatRate: formatRate
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaCheck;
}
