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
   small loan, and a person with every answer filled in. TEST_DAY is the
   day the tests pretend it is (8 December 2026).
   ========================================================================== */

const ASHA_LINK =
  'name=Asha%20Khan&sal=60000&exp=25000' +
  '&home_amt=1400000&home_emi=12000&home_yrs=20&home_start=2021' +
  '&pl_amt=200000&pl_emi=5000&pl_yrs=5&pl_start=2024' +
  '&gold_amt=100000&gold_int=1500&cc_amt=40000&cc_pay=Only%20the%20minimum%20due&bnpl_emi=1000&bnpl_m=4' +
  '&fam_amt=50000&sav=150000&sav_int=&fd=200000&ppf=120000&mf=80000&mf_sh=Some&chit=2000' +
  '&epf=450000&lic=24000&term=12000&health=18000';

// The day the tests pretend it is. The page counts the EMIs paid up to
// today, so its figures move a little every month; the tests do not.
const TEST_DAY = new Date(2026, 11, 8);

// One small personal loan and a little in a savings account.
const SIMPLE_LINK = 'name=Zaid%20Ali&sal=45000&exp=20000&pl_amt=80000&pl_emi=4000&pl_yrs=2&pl_start=2025&sav=30000';

// Every answer the page knows, filled in (a long full name, to see it cut).
const FULL_LINK =
  'name=Abdurrahmaanabdurrahmaanabdurrahmaan%20Sheikh&sal=95000&exp=30000' +
  '&home_amt=2500000&home_emi=22000&home_yrs=20&home_start=2022' +
  '&pl_amt=300000&pl_emi=9000&pl_yrs=4&pl_start=2025' +
  '&car_amt=700000&car_emi=15000&car_yrs=5&car_start=2024' +
  '&edu_amt=600000&edu_emi=7000&edu_yrs=8&edu_start=2023' +
  '&app_amt=15000&app_emi=3000&app_yrs=0.5&app_start=2026' +
  '&biz_amt=800000&biz_emi=20000&biz_yrs=5&biz_start=2024' +
  '&gold_amt=150000&gold_int=2200&pvt_amt=80000&pvt_int=2400' +
  '&cc_amt=60000&cc_pay=Part%20of%20the%20bill&bnpl_emi=2500&bnpl_m=6&fam_amt=100000' +
  '&sav=250000&sav_int=7000&fd=400000&rd=60000&ppf=300000&ssy=80000&po=100000&sgb=50000' +
  '&debt=70000&mf=150000&mf_sh=No&chit=5000&lent=40000' +
  '&epf=900000&nps=200000&lic=36000&ulip=24000&term=15000&health=22000&child=18000&unk=9000';

// Every answer name in the link, in the order of the form. (57 of them.)
const ALL_KEYS = [
  'name', 'sal', 'exp',
  'home_amt', 'home_emi', 'home_yrs', 'home_start',
  'pl_amt', 'pl_emi', 'pl_yrs', 'pl_start',
  'car_amt', 'car_emi', 'car_yrs', 'car_start',
  'edu_amt', 'edu_emi', 'edu_yrs', 'edu_start',
  'app_amt', 'app_emi', 'app_yrs', 'app_start',
  'biz_amt', 'biz_emi', 'biz_yrs', 'biz_start',
  'gold_amt', 'gold_int',
  'pvt_amt', 'pvt_int',
  'cc_amt', 'cc_pay',
  'bnpl_emi', 'bnpl_m',
  'fam_amt',
  'sav', 'sav_int', 'fd', 'rd', 'ppf', 'ssy', 'po', 'sgb', 'debt',
  'mf', 'mf_sh', 'chit', 'lent',
  'epf', 'nps', 'lic', 'ulip', 'term', 'health', 'child', 'unk'
];

// THE FULL PLAN'S TEST PEOPLE (tests/riba-plan.test.js), next to Asha:
// heavy loans, savings only (no loans), and no money left each month.
const HEAVY_LINK =
  'name=Imran%20Shaikh&sal=95000&exp=25000' +
  '&home_amt=3500000&home_emi=30000&home_yrs=20&home_start=2022' +
  '&car_amt=800000&car_emi=17000&car_yrs=5&car_start=2024' +
  '&pl_amt=400000&pl_emi=13000&pl_yrs=3&pl_start=2025' +
  '&app_amt=40000&app_emi=7500&app_yrs=1&app_start=2026' +
  '&cc_amt=120000&cc_pay=Part%20of%20the%20bill&sav=40000';
const SAVINGS_LINK = 'name=Sana%20Fatima&sal=50000&exp=20000&sav=150000&fd=200000&mf=60000&mf_sh=Yes%20All%20Halal';
const TIGHT_LINK =
  'name=Faisal%20Khan&sal=40000&exp=30000&pl_amt=300000&pl_emi=9000&pl_yrs=3&pl_start=2025' +
  '&cc_amt=50000&cc_pay=Only%20the%20minimum%20due&gold_amt=80000&gold_int=1200&sav=20000';

module.exports = { ASHA_LINK, SIMPLE_LINK, FULL_LINK, ALL_KEYS, TEST_DAY, HEAVY_LINK, SAVINGS_LINK, TIGHT_LINK };
