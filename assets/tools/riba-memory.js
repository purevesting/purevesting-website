/* ==========================================================================
   PUREVESTING — REMEMBERING THE RIBA CHECK ANSWERS ON THE VISITOR'S PHONE
   Save at:  /assets/tools/riba-memory.js
   Shows on: /result/ (remembers the answers), /plan/ (uses them) and, while
             the membership is open (step 5.4), /me/ (a member can keep them
             in their account).

   WHY: after paying on Topmate, people land straight on purevesting.com/plan/
   and only type their plan code. /plan/ needs their answers to make the
   plan, so the result page keeps a copy of them in the visitor's OWN
   browser (localStorage, on their phone). Nothing is sent to any server.
   Another phone, another browser or a private window does not have the
   copy: /plan/ then asks the visitor to paste their result link.

   What is kept: only the answers text from the result link (the same text
   that is already in the visitor's link), under one name, KEY below. No
   plan code. "forget" deletes it. While the membership is open, /plan/ also
   writes down that the full plan was opened here (KEY_PLAN), so that /me/
   can keep the way to it.

   If the browser does not allow storage (some private windows), every part
   here quietly does nothing, and the pages work as before.
   ========================================================================== */

var RibaMemory = (function () {

  var KEY = 'purevesting-riba-answers';
  var KEY_PLAN = 'purevesting-riba-plan';

  // Keeps the answers text, without any "code=" part.
  function save(text) {
    var clean = String(text || '').split('&').filter(function (part) {
      return part !== '' && part.indexOf('code=') !== 0;
    }).join('&');
    if (clean === '') return;
    try { window.localStorage.setItem(KEY, clean); } catch (e) { /* storage not allowed: nothing kept */ }
  }

  // The kept answers text, or '' when there is none.
  function load() {
    try { return window.localStorage.getItem(KEY) || ''; } catch (e) { return ''; }
  }

  // The full plan was opened on this phone with a right code.
  function rememberPlan() {
    try { window.localStorage.setItem(KEY_PLAN, 'opened'); } catch (e) { /* storage not allowed */ }
  }
  function hadPlan() {
    try { return window.localStorage.getItem(KEY_PLAN) === 'opened'; } catch (e) { return false; }
  }

  function forget() {
    try { window.localStorage.removeItem(KEY); } catch (e) { /* nothing to do */ }
  }

  return { KEY: KEY, save: save, load: load, rememberPlan: rememberPlan, hadPlan: hadPlan, forget: forget };

})();

// For the tests (Node). In a browser this does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaMemory;
}
