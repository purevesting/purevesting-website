/* ==========================================================================
   PUREVESTING — THE SWITCH AND THE TWO PUBLIC VALUES OF THE LOGIN
   Save at:  /assets/tools/account-settings.js
   Shows on: nothing while the login is closed. When it is open, every page
             with a Save button loads this file, then account.js.
             The helper (worker/) reads it too.

   THE ONE SWITCH IS openSince.
     ''            the login is closed. No page loads this file, and the site
                   is as if there were no login at all.
     '2027-01-15'  the login is open, since this day. The privacy page prints
                   this day as its date.
   After you change anything here, run:  python3 scripts/build_site.py
   (or say "open login" in a chat, and the chat does both).

   THE TWO PUBLIC VALUES come from Supabase (TODO.md, section 0, item 66).
   Everybody may see them: the rules in supabase/schema.sql protect the data,
   not these. The SECRET key (it starts with sb_secret_) must never be here.
   The page maker stops if it is.
   ========================================================================== */

var AccountSettings = {

  // THE SWITCH: empty = closed, a date like '2027-01-15' = open.
  openSince: '',

  // Supabase calls this the "Project URL". Like 'https://abcdefgh.supabase.co'
  projectUrl: 'PASTE-THE-PROJECT-URL-HERE',

  // Supabase calls this the "Publishable key". Like 'sb_publishable_…'
  publicKey: 'PASTE-THE-PUBLISHABLE-KEY-HERE'

};

// Lets the tests and the helper read this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AccountSettings;
}
