/* ==========================================================================
   THE MAP'S FILTER — remembers the chip from one map page to the next.
   Shows on: /map/ and every city page, like /map/telangana/hyderabad/.

   The chips (All, Save, Borrow, Give) work without this file: site.css,
   section 47, hides the cards that don't fit. This file does one more
   thing: when "Borrow" is on and you tap a city, the city page opens with
   "Borrow" on too. It puts the word at the end of the link (…/#do=borrow)
   and reads it when the page opens. Nothing is saved or sent.
   ========================================================================== */

(function () {
  'use strict';

  // 1. When the page opens: turn on the chip that the address names.
  var asked = /^#do=(save|borrow|give)$/.exec(window.location.hash);
  if (asked) {
    document.getElementById('do-' + asked[1]).checked = true;
  }

  // 2. When a chip is tapped: add its word to the city links.
  function markLinks() {
    var on = document.querySelector('.map-filter input:checked');
    var word = on.id.replace('do-', '');
    document.querySelectorAll('.map-city').forEach(function (link) {
      link.hash = word === 'all' ? '' : 'do=' + word;
    });
  }

  var filter = document.querySelector('.map-filter');
  if (filter) {
    filter.addEventListener('change', markLinks);
    markLinks();
  }
})();
