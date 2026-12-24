/* ==========================================================================
   HIDING A REPORTED PLACE (step 3.2)
   Shows on: /map/, every city page and every place page, once the map's
   forms are switched on (MAP_FORMS_ON in scripts/build_site.py).

   When 2 people have reported a place, the helper (worker/places.js) puts it
   on a short list at /api/place/hidden. This file asks for that list and
     1. on a place's own page: shows "hidden while we check it again" instead;
     2. on the map and a city page: tells map-page.js, which takes the place
        out and corrects the numbers.
   If the list does not come, the page simply stays as it is.
   ========================================================================== */

(function () {
  'use strict';
  if (!window.fetch) return;

  // 1. A place's own page.
  function hideThisPage(hidden) {
    var note = document.getElementById('place-hidden');
    if (!note || hidden.indexOf(note.dataset.thisPlace) < 0) return;
    Array.prototype.forEach.call(note.parentNode.children, function (part) { part.hidden = part !== note; });
  }

  fetch('/api/place/hidden')
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (answer) {
      if (!answer || !Array.isArray(answer.places) || !answer.places.length) return;
      hideThisPage(answer.places);                                                    // 1
      document.dispatchEvent(new CustomEvent('places-hidden', { detail: answer.places }));   // 2
    })
    .catch(function () { /* no list: the page stays as it is */ });
})();
