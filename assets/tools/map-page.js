/* ==========================================================================
   PUREVESTING — THE MAP PAGE'S SCREEN CODE
   Save at:  /assets/tools/map-page.js
   Shows on: /map/

   What it does, in five lines:
     1. Reads the states, cities and places from the A-to-Z list that is
        already on the page. Nothing is fetched, so it is quick on a small phone.
     2. "Type your city" shows matching cities while you type; a tap opens one.
     3. A tap on a square opens that state's cities and places right under
        the squares. Another square swaps them. The same square closes them.
     4. Save / Borrow / Give changes which squares light up, and which places
        the opened state shows.
     5. Without JavaScript none of this runs: a square is a link that jumps
        to its state in the A-to-Z list.

   The rules (which colour, which cities match) are in /assets/calc/map.js.
   Nothing typed here leaves the phone.
   ========================================================================== */

(function () {
  'use strict';

  var map = document.getElementById('india');
  if (!map || typeof IndiaMap === 'undefined') return;

  var cityBox = document.getElementById('city-box');
  var matchList = document.getElementById('city-matches');
  var cityNote = document.getElementById('city-note');
  var openCard = document.getElementById('india-open');
  var squares = Array.prototype.slice.call(map.querySelectorAll('.india-square'));

  var choice = 'all';      // all, save, borrow or give
  var openState = null;    // the state shown under the squares


  /* 1. READ THE A-TO-Z LIST ================================================ */

  var states = {};         // by short address: { slug, name, cities }
  var cities = [];         // every city, for the box

  function readTheList() {
    states = {};
    cities = [];
    map.querySelectorAll('.state-line').forEach(readOneState);
  }

  function readOneState(line) {
    var state = { slug: line.dataset.state, name: line.dataset.name, cities: [] };
    line.querySelectorAll('.state-city').forEach(function (block) {
      var city = {
        name: block.dataset.city,
        state: state.name,
        link: block.querySelector('h3 a'),      // map-filter.js keeps the chip's word in this link
        places: Array.prototype.map.call(block.querySelectorAll('li'), function (item) {
          return { does: item.dataset.do.split(' '), badge: item.dataset.badge, item: item };
        })
      };
      state.cities.push(city);
      cities.push(city);
    });
    states[state.slug] = state;
  }

  readTheList();

  // Step 3.2: map-hidden.js took a place out of the list, so read it again.
  document.addEventListener('places-changed', function () {
    readTheList();
    openState = openState && states[openState.slug];
    colourSquares();
    drawOpenState();
    showMatches();
  });

  // A state's places that fit the Save / Borrow / Give button.
  function placesIn(state) {
    var all = [];
    state.cities.forEach(function (city) { all = all.concat(city.places); });
    return IndiaMap.placesFor(all, choice);
  }

  // Makes one element with words in it.
  function make(tag, className, words) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (words) element.textContent = words;
    return element;
  }


  /* 2. THE SQUARES ========================================================= */

  // Colours every square and writes its count, for the chosen button.
  function colourSquares() {
    squares.forEach(function (square) {
      var state = states[square.dataset.state];
      var places = placesIn(state);
      square.className = 'india-square is-' + IndiaMap.lookOf(places);
      square.querySelector('.india-square-count').textContent = places.length || '';
      square.setAttribute('aria-label', IndiaMap.squareInWords(state.name, places));
      square.setAttribute('aria-expanded', String(state === openState));
    });
  }


  /* 3. THE STATE THAT IS OPEN ============================================== */

  function drawOpenState() {
    openCard.hidden = !openState;
    openCard.textContent = '';
    if (!openState) return;

    var count = placesIn(openState).length;
    var head = make('h2', 'india-open-name', openState.name + ' ');
    head.appendChild(make('span', 'india-open-count', !count && openState.cities.length ? '' : IndiaMap.placesInWords(count)));
    openCard.appendChild(head);

    openState.cities.forEach(function (city) {
      var places = IndiaMap.placesFor(city.places, choice);
      if (!places.length) return;
      var block = make('div', 'state-city');
      var title = make('h3');
      title.appendChild(city.link.cloneNode(true));
      block.appendChild(title);
      var list = make('ul');
      places.forEach(function (place) { list.appendChild(place.item.cloneNode(true)); });
      block.appendChild(list);
      openCard.appendChild(block);
    });

    // Nothing to show: either the state is empty, or it only has places for
    // another button (then say so, or "nothing yet" would be wrong).
    if (!count && openState.cities.length) {
      openCard.appendChild(make('p', 'india-open-empty', 'Nothing for this button. Tap All to see this state’s other places.'));
    } else if (!count) {
      var empty = make('p', 'india-open-empty', 'Know a place here? ');
      var ask = make('a', '', 'Tell me');
      ask.href = '/ask/';
      empty.appendChild(ask);
      openCard.appendChild(empty);
    }
  }

  // Opens a state, and brings the card into view if it is off the screen.
  function openThe(state) {
    openState = state;
    colourSquares();
    drawOpenState();
    if (!state) return;
    openCard.focus({ preventScroll: true });
    var lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    openCard.scrollIntoView({ block: 'nearest', behavior: lessMotion ? 'auto' : 'smooth' });
  }

  squares.forEach(function (square) {
    square.setAttribute('role', 'button');
    square.setAttribute('aria-controls', 'india-open');
    square.addEventListener('click', function (event) {
      event.preventDefault();
      var state = states[square.dataset.state];
      openThe(state === openState ? null : state);
    });
    // A button also answers to the space bar.
    square.addEventListener('keydown', function (event) {
      if (event.key === ' ') { event.preventDefault(); square.click(); }
    });
  });


  /* 4. SAVE · BORROW · GIVE ================================================ */

  // The chips are the ones every map page has. Each is a round button named
  // do-all, do-save, do-borrow or do-give.
  function readChoice() {
    choice = map.querySelector('.map-filter input:checked').id.replace('do-', '');
  }

  map.querySelector('.map-filter').addEventListener('change', function () {
    readChoice();
    colourSquares();
    drawOpenState();
    showMatches();
  });


  /* 5. TYPE YOUR CITY ====================================================== */

  function showMatches() {
    var found = IndiaMap.findCities(cities, cityBox.value, 6);
    var typed = cityBox.value.trim();
    matchList.textContent = '';
    matchList.hidden = !found.length;
    found.forEach(function (city) {
      var line = make('li');
      var link = make('a', 'city-match');
      link.href = city.link.getAttribute('href');
      link.appendChild(make('strong', '', city.name));
      link.appendChild(make('span', '', city.state + ' · ' + IndiaMap.placesInWords(city.places.length)));
      line.appendChild(link);
      matchList.appendChild(line);
    });

    cityNote.textContent = '';
    if (typed && !found.length) {
      cityNote.textContent = 'Nothing listed in “' + typed + '” yet. ';
      var ask = make('a', '', 'Know a place? Tell me');
      ask.href = '/ask/';
      cityNote.appendChild(ask);
    }
  }

  cityBox.addEventListener('input', showMatches);

  // The Enter key opens the first match.
  cityBox.addEventListener('keydown', function (event) {
    var first = matchList.querySelector('a');
    if (event.key === 'Enter' && first) { event.preventDefault(); first.click(); }
  });


  /* 6. START =============================================================== */

  map.querySelector('.india-find').hidden = false;
  readChoice();        // map-filter.js may have turned a chip on, from the address
  colourSquares();
  if (cityBox.value) showMatches();
})();
