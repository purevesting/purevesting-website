/* ==========================================================================
   PUREVESTING — THE MEMBERSHIP'S SETTINGS (step 5.4)
   Save at:  /assets/tools/members-settings.js
   Shows on: /members/, /me/, /plan/ and /privacy/, only while it is open.

   THIS IS THE SWITCH. While the two lines below are empty, the membership is
   closed: there is no page /members/, and no page speaks of it.

   HOW TO OPEN IT: say "open membership" in a Claude Code chat, with the price
   and the payment link. (Or fill in both lines, then run
   python3 scripts/build_site.py and publish.) The login must be open first.

     price   rupees for one year, only the number: '365'
     link    the page where people pay. It starts with https://
   ========================================================================== */

var MembersSettings = {
  price: '',
  link: ''
};

// Is the membership open? Both lines must be filled in.
MembersSettings.isOpen = function () {
  return /^[1-9][0-9]{0,5}$/.test(MembersSettings.price) && /^https:\/\/\S+$/.test(MembersSettings.link);
};

// Lets the helper (worker/members.js) and the tests load this same file. In a
// browser this line does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MembersSettings;
}
