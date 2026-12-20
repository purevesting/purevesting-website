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
     For the six loans the form describes with four numbers (the amount
     taken, the EMI, the years in all, the year it started) the page works
     the rate out from those numbers. The first five rates below, and the
     loan app's, are used only when the numbers do not give a believable
     rate: something is missing, the EMI is too small for the amount, the
     amount was typed in lakhs, and so on. The credit card and pay-later
     rates are one fixed rate on what is left. A gold loan and a private
     lender have no rate here: the visitor types the interest they pay
     each month. */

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


  /* 2b. A BELIEVABLE RATE, FOR LOANS WORKED OUT FROM THE FORM ==============
     The page works a loan's rate out from the amount, the EMI and the
     years. If the answer is outside these limits (lowest, highest, in % a
     year) the visitor most likely remembered a number wrongly, so the
     typical rate above is used instead and Sources says so. Same names as
     the rates above. */

  rateBands: {
    homeLoan:      [5, 20],
    personalLoan:  [8, 45],
    carLoan:       [5, 25],
    educationLoan: [5, 20],
    businessLoan:  [8, 45],
    loanApp:       [10, 150]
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

  /* THE FULL PLAN: names, prices and links ================================
     Shows on: /result/ (the teaser near the top, the green plan section, the
     phone's "Get my full plan" bar), at the end of the PDF, and /plan/ (the
     full plan itself, opened with the plan code).
     Change a price or a link here and every place follows. Prices are in
     rupees, plain numbers (149, not "₹149"). */

  // The plan.
  planName: 'Loan & Riba Free Plan',
  planPrice: 149,          // the founding price
  // The full plan on Topmate (₹149, with the RIBA49 code already applied,
  // so people pay ₹100). The "Get my full plan" buttons and the result PDF
  // open it.
  planLink: 'https://topmate.io/purevesting/2463342?coupon_code=RIBA49',

  // The Riba Check itself on Topmate (₹49): for any place that asks people
  // to buy or start the Riba Check. Today: the button on /riba-check/,
  // where the same address is typed in the HTML (change both).
  checkLink: 'https://topmate.io/purevesting/2462333',

  // HELP: shown with the email wherever the result page, the plan page and
  // the PDFs say where to get help. Digits only; the WhatsApp link is
  // made from it (wa.me/91…).
  helpEmail: 'salam@purevesting.com',
  helpWhatsApp: '9440013753',

  // THE PLAN CODE. After paying on Topmate, people get this code and type
  // it on /plan/ (or their result page); the full plan then opens.
  // The code stays fixed (MAS, 20 Dec 2026: no weekly change). A new code
  // can still be put FIRST, keeping the older ones after it.
  // Delete a code only when you no longer want it to work. Small letters
  // and spaces typed by people do not matter (riba49 = RIBA49).
  // NOTE: this file can be read by anyone who looks at the website's code,
  // so the code is an honour lock, not a safe.
  planCodes: ['NOOR1211'],

  // "What if you found a little more money each month?" When someone has
  // loans but no free money, the plan shows what this much extra a month
  // (in rupees) would do.
  planBoost: 1000,

  // The plan plus a call. Hidden for now: change false to true to show the
  // "Plan + Call" box again on the result page.
  showCallOption: false,
  callPrice: 300,
  callMinutes: 20,
  // PUT YOUR "PLAN + CALL" LINK HERE (same idea as above).
  callLink: '/ask/',

  // What was already paid for the Riba Check, and the Topmate code that
  // takes it off. The result page shows ₹149 struck through, "− ₹49 already
  // paid" and "You pay ₹100" (planPrice − paidRupees), and under the button:
  // "On Topmate, use code RIBA49 within 7 days: ₹149 becomes ₹100."
  // Change the words of the line in assets/tools/riba-words.js.
  paidRupees: 49,
  couponCode: 'RIBA49',
  couponDays: 7
};

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaSettings;
}
