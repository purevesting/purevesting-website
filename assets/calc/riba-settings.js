/* ==========================================================================
   PUREVESTING — THE RIBA CHECK SETTINGS
   Save at:  /assets/calc/riba-settings.js
   Shows on: /result/ — the page people reach after they pay ₹49 and fill
   in the Riba Check form (step: "the Riba Check result", 8 Dec 2026).

   THIS IS THE ONE FILE TO EDIT when a rate, a limit or a link changes.
   Nothing in it works anything out: it is a list of numbers and words,
   and the other files read it:
     assets/calc/riba-check.js     does the sums
     assets/tools/riba-words.js    turns the sums into sentences
     assets/tools/riba-check-page.js  shows them on the page

   After you change a number, run the tests (they check the page's own
   test link, so a changed rate shows up as a changed expected figure):
       node --test tests/
   and change "ratesAsOf" to the day you changed it. The page shows that
   date, and every rate below, in its closed Sources part.

   RATES ARE ESTIMATES (MAS, 8 Dec 2026). They are typical rates, not
   the visitor's own: where the visitor typed their own rate or their own
   interest figure, that is used instead and these are not.
   ========================================================================== */

var RibaSettings = {


  /* 1. THE DATE OF THE RATES ===============================================
     Shows on: the Sources part at the bottom of /result/ and the PDF. Year,
     month, day. Change it together with any rate below. */

  ratesAsOf: '2026-12-08',


  /* 2. RIBA YOU PAY — rates a year, in % ===================================
     The first five are used only when the visitor leaves the rate box
     empty (or types 0). The last three are one fixed rate on what is left
     (loan app, unpaid credit card, buy now pay later). A gold loan and a
     private lender have no rate here: the visitor types the interest they
     pay each month. */

  rates: {
    homeLoan:      8.5,
    personalLoan:  14,
    carLoan:       10,    // car or bike
    educationLoan: 10.5,
    businessLoan:  14,

    loanApp:       33,
    creditCard:    42,
    buyNowPayLater: 15,


    /* 3. RIBA YOU RECEIVE — rates a year, in % ===========================
       The savings account rate is used only when the visitor did not type
       the interest they were paid in the last 12 months. */

    savingsAccount:   2.75,
    fixedDeposit:     7,
    recurringDeposit: 6.7,
    ppf:              7.1,
    sukanyaSamriddhi: 8.2,
    postOffice:       7.7,
    sovereignGoldBond: 2.5,
    debtFunds:        7,     // bonds and debt mutual funds
    moneyLent:        12,    // money lent out on interest (an estimate)


    /* 4. WHERE SCHOLARS DIFFER — kept apart from the total =================
       The yearly interest credited on the EPF balance. */

    epf: 8.25
  },


  /* 5. EMI PRESSURE ========================================================
     All monthly loan payments ÷ monthly salary. Under "lightBelow" is
     light (green); from there up to "heavyAbove", inclusive, is medium
     (amber); above "heavyAbove" is heavy (red). The page works with the
     whole number it shows: 40.4% is shown as 40% and is medium. */

  pressure: {
    lightBelow: 20,
    heavyAbove: 40
  },


  /* 6. THE SAVING (the page's one big number) ==============================
     Free money = salary − expenses − all monthly loan payments. This share
     of it (in %) is put on the loan with the highest rate, first; every
     EMI is still paid as usual. "longestPlanMonths" is how far ahead the
     two ways of paying are compared at most (360 months = 30 years). */

  freeMoneyShare: 50,
  longestPlanMonths: 360,


  /* 7. THE PAGE ============================================================ */

  // How long the "analysing" screen shows, in seconds. Five steps tick one
  // after another inside this time. A phone that asks for less motion
  // skips it and shows the result at once.
  analysingSeconds: 7,

  // PUT YOUR FULL-PLAN LINK HERE, between the quote marks: the address the
  // button "Get my full Loan & Riba Free Plan" opens. Until you do, the
  // button opens /ask/, so nobody is stuck and you hear about it.
  planLink: '/ask/',

  // The line under that button: "Your ₹49 is adjusted — use code RIBA49
  // within 7 days." Change the words of the line in assets/tools/riba-words.js.
  paidRupees: 49,
  couponCode: 'RIBA49',
  couponDays: 7
};

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaSettings;
}
