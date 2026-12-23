/* ==========================================================================
   HIDING A REPORTED PLACE (step 3.2)
   Shows on: /map/, every city page and every place page, once the map's
   forms are switched on (MAP_FORMS_ON in scripts/build_site.py).

   When 2 people have reported a place, the helper (worker/places.js) puts it
   on a short list at /api/place/hidden. This file asks for that list and
     1. on a place's own page: shows "hidden while we check it again" instead;
     2. on the map and a city page: takes the place out and corrects the
        numbers.
   If the list does not come, the page simply stays as it is.
   ========================================================================== */

(function () {
  'use strict';
  if (!window.fetch) return;

  // "1 place", "5 places": the words the page maker writes.
  function inWords(number) { return number + (number === 1 ? ' place' : ' places'); }

  // How many places in this part of the page fit "all", "save", "borrow" or "give".
  function countIn(part, choice) {
    return Array.prototype.filter.call(part.querySelectorAll('[data-place]'), function (place) {
      return choice === 'all' || place.dataset.do.split(' ').indexOf(choice) >= 0;
    }).length;
  }

  // 1. A place's own page.
  function hideThisPage(hidden) {
    var note = document.getElementById('place-hidden');
    if (!note || hidden.indexOf(note.dataset.thisPlace) < 0) return;
    Array.prototype.forEach.call(note.parentNode.children, function (part) { part.hidden = part !== note; });
  }

  // 2. The map and the city pages.
  function takeOut(hidden) {
    var main = document.querySelector('main');
    var gone = Array.prototype.filter.call(main.querySelectorAll('[data-place]'), function (place) {
      return hidden.indexOf(place.dataset.place) >= 0;
    });
    if (!gone.length) return;
    gone.forEach(function (place) { place.remove(); });

    // A city with nothing left goes from the map's list.
    main.querySelectorAll('.state-city').forEach(function (city) {
      if (!city.querySelector('[data-place]')) city.remove();
    });

    // The numbers: beside each state, on the chips, at the top, by badge.
    main.querySelectorAll('.map-count').forEach(function (number) {
      number.textContent = inWords(countIn(number.closest('.state-line') || main, number.dataset.for));
    });
    main.querySelectorAll('[data-count]').forEach(function (number) {
      number.textContent = inWords(countIn(main, number.dataset.count));
    });
    main.querySelectorAll('[data-city-count]').forEach(function (number) {
      var left = main.querySelectorAll('.state-city').length;
      number.textContent = left + (left === 1 ? ' city' : ' cities');
    });
    main.querySelectorAll('[data-badge-count]').forEach(function (number) {
      number.textContent = main.querySelectorAll('[data-place][data-badge="' + number.dataset.badgeCount + '"]').length;
    });

    // The squares are drawn from the list, by map-page.js.
    document.dispatchEvent(new CustomEvent('places-changed'));
  }

  fetch('/api/place/hidden')
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (answer) {
      if (!answer || !Array.isArray(answer.places) || !answer.places.length) return;
      hideThisPage(answer.places);
      takeOut(answer.places);
    })
    .catch(function () { /* no list: the page stays as it is */ });
})();
