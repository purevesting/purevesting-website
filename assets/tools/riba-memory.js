/* ==========================================================================
   PUREVESTING — REMEMBERING THE RIBA CHECK ANSWERS ON THE VISITOR'S PHONE
   Save at:  /assets/tools/riba-memory.js
   Shows on: /result/ (remembers the answers) and /plan/ (uses them).

   WHY: after paying on Topmate, people land straight on purevesting.com/plan/
   and only type their plan code. /plan/ needs their answers to make the
   plan, so the result page keeps a copy of them in the visitor's OWN
   browser (localStorage, on their phone). Nothing is sent to any server.
   Another phone, another browser or a private window does not have the
   copy: /plan/ then asks the visitor to paste their result link.

   What is kept: only the answers text from the result link (the same text
   that is already in the visitor's link), under one name, KEY below. No
   plan code. "forget" deletes it.

   If the browser does not allow storage (some private windows), every part
   here quietly does nothing, and the pages work as before.
   ========================================================================== */

var RibaMemory = (function () {

  var KEY = 'purevesting-riba-answers';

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

  function forget() {
    try { window.localStorage.removeItem(KEY); } catch (e) { /* nothing to do */ }
  }

  return { KEY: KEY, save: save, load: load, forget: forget };

})();

// For the tests (Node). In a browser this does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RibaMemory;
}
