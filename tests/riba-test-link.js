/* ==========================================================================
   THE RIBA CHECK TEST LINKS — shared by the Riba Check tests
   Save at:  tests/riba-test-link.js
   Not a test itself (the name does not end in ".test.js"), so
   "node --test tests/" does not run it; the Riba Check test files load it.
   Not published on the site (tests/ is in .assetsignore).

   ASHA_LINK  The made-up person "Asha". This is the link MAS opens to try
              the page. The same words are in README.md (the test in
              riba-check-page.test.js makes sure they match). If you change
              a number here, change README.md the same way, and the figures
              that the tests expect.
   Two more links are only for the tests: a person with nothing but one
   small loan, and a person with every answer filled in.
   ========================================================================== */

const ASHA_LINK =
  'name=Asha&sal=60000&exp=25000&home_emi=12000&home_m=180&home_r=&pl_emi=5000&pl_m=24&pl_r=15' +
  '&gold_amt=100000&gold_int=1500&cc_amt=40000&cc_pay=Minimum%20only&bnpl_emi=1000&bnpl_m=4' +
  '&fam_amt=50000&sav=150000&sav_int=&fd=200000&ppf=120000&mf=80000&mf_sh=Some&chit=2000' +
  '&epf=450000&lic=24000&term=12000&health=18000';

// One small personal loan and a little in a savings account.
const SIMPLE_LINK = 'name=Zaid&sal=45000&exp=20000&pl_emi=4000&pl_m=18&pl_r=15&sav=30000';

// Every answer the page knows, filled in (a long name, to see it cut).
const FULL_LINK =
  'name=Abdurrahmaanabdurrahmaanabdurrahmaan&sal=95000&exp=30000' +
  '&home_emi=22000&home_m=200&home_r=8.7&pl_emi=6000&pl_m=30&pl_r=14.5' +
  '&car_emi=9000&car_m=40&car_r=9.5&edu_emi=7000&edu_amt=600000&edu_r=10' +
  '&gold_amt=150000&gold_int=2200&app_amt=15000&app_emi=3000' +
  '&biz_emi=8000&biz_m=36&biz_r=15&pvt_amt=80000&pvt_int=2400' +
  '&cc_amt=60000&cc_pay=Minimum%20only&bnpl_emi=2500&bnpl_m=6&fam_amt=100000' +
  '&sav=250000&sav_int=7000&fd=400000&rd=60000&ppf=300000&ssy=80000&po=100000&sgb=50000' +
  '&debt=70000&mf=150000&mf_sh=No&chit=5000&lent=40000' +
  '&epf=900000&nps=200000&lic=36000&ulip=24000&term=15000&health=22000&child=18000&unk=9000';

// Every answer name in the link, in the order of the form. (50 of them.)
const ALL_KEYS = [
  'name', 'sal', 'exp',
  'home_emi', 'home_m', 'home_r',
  'pl_emi', 'pl_m', 'pl_r',
  'car_emi', 'car_m', 'car_r',
  'edu_emi', 'edu_amt', 'edu_r',
  'gold_amt', 'gold_int',
  'app_amt', 'app_emi',
  'biz_emi', 'biz_m', 'biz_r',
  'pvt_amt', 'pvt_int',
  'cc_amt', 'cc_pay',
  'bnpl_emi', 'bnpl_m',
  'fam_amt',
  'sav', 'sav_int', 'fd', 'rd', 'ppf', 'ssy', 'po', 'sgb', 'debt',
  'mf', 'mf_sh', 'chit', 'lent',
  'epf', 'nps', 'lic', 'ulip', 'term', 'health', 'child', 'unk'
];

module.exports = { ASHA_LINK, SIMPLE_LINK, FULL_LINK, ALL_KEYS };
