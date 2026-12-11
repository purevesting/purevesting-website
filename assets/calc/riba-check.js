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

   EVERY FIGURE IS AN ESTIMATE. People type only what they remember, and
   this file works out the rest. Where a number is missing or does not fit
   the others, a typical rate from the settings file is used and the loan
   is marked "estimated" so the page can say so.

   THE SUMS, IN PLAIN WORDS
     A loan told in four numbers (home, personal, car or bike, education,
     loan app, business): the amount taken, the EMI, the years in all, and
     the year it started.
        1. The rate is worked out from the amount, the EMI and the years:
           the rate at which that EMI, paid for that long, repays that
           amount. If it is not a believable rate (settings: rateBands),
           the typical rate for that kind of loan is used.
        2. How much is left today: the start year gives how many EMIs have
           been paid (the loan is taken to have started in June of that
           year); what is left is worked back from the EMI, the EMIs still
           to pay and the rate:  owed = EMI × (1 − (1 + r)^−months) ÷ r,
           where r is the rate for one month (yearly rate ÷ 12 ÷ 100). It
           is never more than the amount taken.
        3. The riba you pay is the interest on that over the next 12 months.
        When the numbers do not fit, it is handled like this:
          the amount looks like lakhs (under ₹1,000)  read as lakhs
          the amount is smaller than one EMI          the amount is ignored
          the EMI is too small for the amount         typical rate
          no start year, a start year in the future,
            or the loan ended long ago by it          taken as half way
          the loan ended less than 6 months ago
            by the start year                         its last EMI is left
          no years                                    worked out from the
                                                      amount and the EMI
          no EMI                                      a typical EMI is
                                                      worked out
          an education loan with no EMI yet           the yearly rate on
                                                      the amount
     A gold loan or a private lender
        The visitor gives the interest they pay each month; × 12.
     An unpaid credit card, pay-later (BNPL)
        One fixed yearly rate on what is left (42%, 15%). A card paid in
        full every month has no interest: it is clean.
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

  // A loan told in years: more than this many years is taken as months
  // (240 → 20 years).
  var MOST_YEARS = 40;

  // A year number above this is a typing mistake.
  var LATEST_YEAR_TYPED = 3000;

  // A loan amount under this (₹1,000) is no real loan: it was typed in
  // lakhs (25 → ₹25,00,000). Not for loan apps, whose loans can be small.
  var SMALLEST_REAL_LOAN = 1000;
  var LAKH = 100000;

  // The form gives only the year a loan started, so the date is out by up to
  // this many months either way.
  var MONTHS_OF_DOUBT = 6;

  // The longest name shown. The name is only ever shown as plain text.
  var LONGEST_NAME = 30;

  // A loan with less than this left (a millionth of a rupee) counts as
  // closed. It only hides the tiny errors computers make with decimals.
  var CLOSED_BELOW = 0.000001;


  /* 2. THE NAMES USED IN THE LINK ========================================== */

  // Answers in rupees (or rupees a month, or a year: see the README).
  var AMOUNT_KEYS = [
    'sal', 'exp',
    'home_amt', 'home_emi', 'pl_amt', 'pl_emi', 'car_amt', 'car_emi',
    'edu_amt', 'edu_emi', 'app_amt', 'app_emi', 'biz_amt', 'biz_emi',
    'gold_amt', 'gold_int', 'pvt_amt', 'pvt_int', 'cc_amt', 'bnpl_emi', 'fam_amt',
    'sav', 'sav_int', 'fd', 'rd', 'ppf', 'ssy', 'po', 'sgb', 'debt', 'mf', 'chit', 'lent',
    'epf', 'nps', 'lic', 'ulip', 'term', 'health', 'child', 'unk'
  ];

  // Answers in months left (pay-later only).
  var MONTH_KEYS = ['bnpl_m'];

  // Answers in years: how long the loan is in all (may have a decimal: 0.5).
  var YEAR_KEYS = ['home_yrs', 'pl_yrs', 'car_yrs', 'edu_yrs', 'app_yrs', 'biz_yrs'];

  // Answers that are a year: the year the loan started (2023).
  var START_KEYS = ['home_start', 'pl_start', 'car_start', 'edu_start', 'app_start', 'biz_start'];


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

  // The name for the greeting. The form asks for the full name; the page
  // greets with the first word only. Control characters and < > are taken
  // out, spaces tidied, cut at 30 characters.
  function cleanName(typed) {
    var name = String(typed === undefined || typed === null ? '' : typed)
      .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')[0];
    return name.length > LONGEST_NAME ? name.slice(0, LONGEST_NAME).trim() : name;
  }

  // "Are your funds and shares halal-screened?" The form's choices are
  // "Yes All Halal", "Some", "No" and "Not Sure". Gives back 'all', 'some',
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

  // "How do you pay your credit card?" The form's choices are "Full bill
  // every month", "Only the minimum due", "Part of the bill" and "It
  // changes every month". Gives back { kind } where kind is
  //   'full'     no card interest: the card is clean
  //   'minimum' | 'part' | 'changes'   interest is charged on what is left
  //   ''         not answered
  function readCardPay(typed) {
    if (isBlank(typed) || saysNone(typed)) return { kind: '' };
    var text = String(typed).toLowerCase();
    if (/more than|part|some/.test(text)) return { kind: 'part' };
    if (/min/.test(text)) return { kind: 'minimum' };
    if (/full|whole|total|clear|complete/.test(text)) return { kind: 'full' };
    return { kind: 'changes' };
  }

  // Everything the page needs from the link. Gives back:
  //   found       true when at least one number is in the link
  //   name        the cleaned name ('' when there is none)
  //   num         every number, 0 when missing: num.sal, num.home_emi, …
  //   mfShariah   'all' | 'some' | 'no' | 'unsure' | ''
  //   cardPay     { kind } (see readCardPay)
  //   unreadable  the names of answers that were typed but are not a plain
  //               number (or are far too big). They count as 0.
  function readAnswers(link) {
    var typed = splitLink(link);
    var answers = {
      found: false,
      name: '',
      num: {},
      mfShariah: '',
      cardPay: { kind: '' },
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
    YEAR_KEYS.forEach(function (key) {
      answers.num[key] = readNumber(key, /[,\s]/g, 1000);
    });
    START_KEYS.forEach(function (key) {
      answers.num[key] = readNumber(key, /\s/g, LATEST_YEAR_TYPED);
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
  //   rateGiven     true when the visitor gave the interest (gold, private)
  //   rateWorked    true when the rate was worked out from the visitor's
  //                 amount, EMI and years
  //   estimated     true when something was guessed: a typical rate, or
  //                 the start year
  //   interestYear  the riba paid over the next 12 months
  //   missing       '' when all is well; otherwise what was left out so
  //                 the interest could not be worked out: 'details',
  //                 'months', 'emi', 'amount' or 'interest'
  //   adjusted      a list of the ways the numbers were put right, for
  //                 Sources: 'lakhs', 'amount', 'rate', 'dates', 'emi'

  /* 4a. SMALL STEPS FOR THE LOANS TOLD IN FOUR NUMBERS ===================== */

  // The EMI that repays `amount` in `months` months at a yearly rate in %.
  function paymentFor(amount, months, ratePercent) {
    var monthly = ratePercent / 1200;
    if (monthly === 0) return amount / months;
    return amount * monthly / (1 - Math.pow(1 + monthly, -months));
  }

  // How many months an EMI takes to repay `amount` at a yearly rate in %.
  // 0 when the EMI does not even cover the interest.
  function monthsToRepay(amount, emi, ratePercent) {
    var monthly = ratePercent / 1200;
    if (!(amount > 0) || !(emi > 0)) return 0;
    if (monthly === 0) return Math.ceil(amount / emi);
    if (emi <= amount * monthly) return 0;
    return Math.ceil(-Math.log(1 - amount * monthly / emi) / Math.log(1 + monthly));
  }

  // The yearly rate (in %) at which `months` EMIs of `emi` repay `amount`.
  // null when there is no believable answer: any of the three missing, the
  // EMIs together are not even the amount, or the rate would be over 300%.
  function rateFromEmi(amount, emi, months) {
    if (!(amount > 0) || !(emi > 0) || !(months > 0)) return null;
    if (emi * months <= amount) return null;
    var low = 0;
    var high = 0.25;
    if (balanceFromEmi(emi, months, high * 1200) > amount) return null;
    for (var step = 0; step < 60; step++) {
      var middle = (low + high) / 2;
      if (balanceFromEmi(emi, months, middle * 1200) > amount) low = middle; else high = middle;
    }
    return (low + high) / 2 * 1200;
  }

  // The years the form gives, as whole months. 20 → 240. A number over 40 is
  // taken as months (240 → 240). 0 when there is nothing believable.
  function tenureMonths(years) {
    if (!(years > 0)) return 0;
    if (years > MOST_YEARS) return years <= MOST_YEARS * 12 ? Math.round(years) : 0;
    return Math.max(1, Math.round(years * 12));
  }

  // The year the loan started: 2023, or "23" for 2023. 0 when there is no
  // year, it is in the future, or it is not a year.
  function startYearOf(typed, thisYear) {
    var year = typed > 0 && typed < 100 ? typed + 2000 : typed;
    return year >= 1970 && year <= thisYear ? Math.round(year) : 0;
  }

  // EMIs paid so far, taking the loan to have started in June of its start
  // year (the form gives only the year).
  function monthsSinceStart(year, today) {
    return Math.max(0, (today.getFullYear() - year) * 12 + (today.getMonth() + 1 - 6));
  }

  /* 4b. THE LOANS TOLD IN FOUR NUMBERS ===================================== */

  // Home, personal, car or bike, education, loan app, business. `prefix` is
  // the start of their names in the link ('home' → home_amt, home_emi,
  // home_yrs, home_start). Gives a loan (see the shape above) or null.
  function termLoan(id, prefix, num, settings, today) {
    var rateKey = { home: 'homeLoan', personal: 'personalLoan', car: 'carLoan', education: 'educationLoan',
      business: 'businessLoan', loanApp: 'loanApp' }[id];
    var adjusted = [];

    // The amount: under ₹1,000 is lakhs (not for a loan app); an amount
    // smaller than one EMI cannot be right and is ignored.
    var emi = num[prefix + '_emi'];
    var amount = num[prefix + '_amt'];
    if (amount > 0 && id !== 'loanApp' && amount < SMALLEST_REAL_LOAN) {
      amount = amount * LAKH;
      adjusted.push('lakhs');
    } else if (amount > 0 && emi > 0 && amount < emi) {
      amount = 0;
      adjusted.push('amount');
    }
    if (!(amount > 0) && !(emi > 0)) return null;

    var months = tenureMonths(num[prefix + '_yrs']);
    var gaveStart = num[prefix + '_start'] > 0;
    var startYear = startYearOf(num[prefix + '_start'], today.getFullYear());

    // The rate: from the visitor's own numbers, if it is a believable one.
    var worked = rateFromEmi(amount, emi, months);
    var band = settings.rateBands[rateKey];
    var rateWorked = worked !== null && worked >= band[0] && worked <= band[1];
    var rate = rateWorked ? worked : settings.rates[rateKey];
    if (!rateWorked && amount > 0 && emi > 0 && months > 0) adjusted.push('rate');

    var loan = {
      id: id, balance: 0, monthly: emi, rate: rate, rateGiven: false,
      rateWorked: rateWorked, estimated: true, interestYear: 0, missing: '', adjusted: adjusted
    };

    // An education loan whose EMI has not started: nothing is repaid yet,
    // so the yearly rate on the amount.
    if (id === 'education' && !(emi > 0)) {
      loan.balance = amount;
      loan.interestYear = amount * rate / 100;
      return loan;
    }

    // No EMI: a typical one is worked out from the amount and the years.
    // With no years either, the whole amount is taken as still owed.
    if (!(emi > 0)) {
      if (!(months > 0)) {
        loan.balance = amount;
        loan.interestYear = amount * rate / 100;
        return loan;
      }
      emi = paymentFor(amount, months, rate);
      loan.monthly = emi;
      adjusted.push('emi');
    }

    // No years: how long the EMI takes to repay the amount.
    if (!(months > 0)) {
      months = amount > 0 ? Math.min(MAX_MONTHS_LEFT, monthsToRepay(amount, emi, rate)) : 0;
      if (!(months > 0)) {
        if (amount > 0) {
          // The EMI does not even cover the interest: the amount stays.
          loan.balance = amount;
          loan.interestYear = amount * rate / 100;
        } else {
          loan.missing = 'details';
        }
        return loan;
      }
    }

    // EMIs paid so far. The form gives only the year, so the date can be
    // wrong by up to 6 months: a loan the dates say ended less than half a
    // year ago still has its last EMI. No start year, a start year in the
    // future, or a loan that ended long ago: taken as half way.
    var paid = startYear > 0 ? monthsSinceStart(startYear, today) : months + MONTHS_OF_DOUBT;
    var usedStart = startYear > 0 && paid < months + MONTHS_OF_DOUBT;
    if (usedStart) {
      paid = Math.min(paid, months - 1);
    } else {
      if (gaveStart) adjusted.push('dates');
      paid = Math.floor(months / 2);
    }
    loan.estimated = !(rateWorked && usedStart);

    var left = Math.max(1, months - paid);
    var balance = balanceFromEmi(emi, left, rate);
    if (amount > 0) balance = Math.min(balance, amount);
    loan.balance = balance;
    loan.interestYear = interestOver(balance, emi, rate, 12);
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

  // Unpaid credit card: the amount left, what is paid each month (0 when
  // not given), and one fixed yearly rate.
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

  // All the loans the visitor gave, in the order of the form. A credit card
  // paid in full every month has no interest, so it is not a loan here.
  function collectLoans(answers, settings, today) {
    var num = answers.num;
    var cardCarriesInterest = answers.cardPay.kind !== 'full' && num.cc_amt > 0;
    return [
      termLoan('home', 'home', num, settings, today),
      termLoan('personal', 'pl', num, settings, today),
      termLoan('car', 'car', num, settings, today),
      termLoan('education', 'edu', num, settings, today),
      termLoan('business', 'biz', num, settings, today),
      interestOnlyLoan('gold', num.gold_amt, num.gold_int),
      interestOnlyLoan('private', num.pvt_amt, num.pvt_int),
      termLoan('loanApp', 'app', num, settings, today),
      cardCarriesInterest ? flatRateLoan('card', num.cc_amt, 0, settings.rates.creditCard) : null,
      payLaterLoan(num.bnpl_emi, num.bnpl_m, settings.rates.buyNowPayLater)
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
  //   owed        the total still owed, after 0, 1, 2 … months (the full
  //               plan, /plan/, draws its chart from this)
  function runMonths(loans, extra, passOn, months) {
    var states = loans.map(function (loan) {
      return { owed: loan.balance, rate: loan.rate, pay: loan.pay, closedIn: null };
    });
    var order = priorityOrder(loans);
    var cumulative = [0];
    var interestTotal = 0;
    var owed = [states.reduce(function (sum, state) { return sum + state.owed; }, 0)];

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
      owed.push(states.reduce(function (sum, state) { return sum + state.owed; }, 0));
    }

    return {
      cumulative: cumulative,
      closedIn: states.map(function (state) { return state.closedIn; }),
      owed: owed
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
  //   today     a Date: it gives the year and month for "EMIs paid so far"
  //             (the page passes new Date(); the tests pass a fixed day)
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
  //   familyLoan       the amount borrowed from family (no interest, not counted)
  //   cardPaidInFull   true when the card is paid in full every month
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
  function analyse(answers, settings, today) {
    var num = answers.num;
    var rates = settings.rates;
    today = today || new Date();

    var loans = collectLoans(answers, settings, today);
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
        familyLoan: num.fam_amt,
        cardPaidInFull: answers.cardPay.kind === 'full'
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
      cardPaidInFull: answers.cardPay.kind === 'full',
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
    // Used by the full plan (assets/calc/riba-plan.js), so the plan and the
    // result page always work the loans out the same way.
    simulationLoans: simulationLoans,
    priorityOrder: priorityOrder,
    runMonths: runMonths,
    costliestOf: costliestOf,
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
