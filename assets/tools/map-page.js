/* ==========================================================================
   PUREVESTING — THE MAP'S SCREEN CODE
   Save at:  /assets/tools/map-page.js
   Shows on: /map/ and every city page, like /map/telangana/hyderabad/.

   What it does, in five parts:
     1. A tap on a building (Save, Borrow, Get help, Give) shows the cards
        that fit. The stylesheet does the showing (site.css, section 47,
        part 1); this file moves the cards softly to their new spot.
     2. /map/ asks the phone where it is, and opens the city there. It never
        picks a city by itself (MAS, 24 Dec 2026). "Your city" shows matching
        cities while you type. The list of cities, with where each one is, is
        /assets/data/map-cities.json.
     3. Choosing a city fetches that city's own page, and takes its cards. So
        each place is written on one page only, and /map/ stays small.
     4. The address keeps the city and the building, so "back" from a place
        brings you to the same cards.
     5. Without JavaScript none of this runs: the buildings still work, and
        /map/ shows the cities as links.

   The small sums (which cities match, the words of the heading) are in
   /assets/calc/map.js. Nothing typed here leaves the phone, and nor does the
   phone's location: the nearest city is worked out here, on the phone.
   ========================================================================== */

(function () {
  'use strict';

  var main = document.querySelector('main[data-near]');
  var cards = document.querySelector('[data-near-cards]');
  if (!main || !cards || typeof HalalMap === 'undefined') return;

  var onCityPage = main.dataset.near === 'city';
  var heading = main.querySelector('.near-heading');
  var status = main.querySelector('[data-near-status]');
  var empty = main.querySelector('.near-empty');
  var more = main.querySelector('[data-near-more]');
  var rest = main.querySelector('[data-near-rest]');
  var form = main.querySelector('[data-near-find]');
  var box = document.getElementById('city-box');
  var list = document.getElementById('near-cities');

  var CARDS_AT_FIRST = 12;                      // more than this wait behind one button
  var CITIES_FILE = '/assets/data/map-cities.json';

  var locate = main.querySelector('[data-near-locate]');            // "Use my location", on /map/ only
  var locateWords = main.querySelector('[data-near-locate-words]');
  var nearestLink = main.querySelector('[data-near-nearest]');

  var city = cards.dataset.city;                // the city on the screen; empty: none chosen yet
  var nearest = null;                           // { city, km }: for a town with nothing, the nearest city that has places
  var cityUrl = '';                             // its page; empty while it is not known
  var need = main.dataset.need;                 // the building that is on
  var tapped = false;                           // true once the visitor has chosen a building
  var showAll = false;                          // true after "Show all"
  var hiddenPlaces = [];                        // reported places (map-hidden.js)

  function lessMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function allCards() { return Array.prototype.slice.call(cards.querySelectorAll('.place-card')); }
  function doesOf(card) { return card.dataset.for.split(' '); }
  function fits(card) { return doesOf(card).indexOf(need) !== -1; }


  /* 1. DRAW: the numbers, the heading and the cards for the city and the
     need that are on ====================================================== */

  function draw() {
    var everyCard = allCards();
    var counts = HalalMap.countNeeds(everyCard.map(doesOf));

    // The buildings: the one that is on, and how many places each has.
    main.dataset.need = need;
    document.getElementById('need-' + need).checked = true;
    main.querySelectorAll('[data-need-count]').forEach(function (number) {
      number.textContent = HalalMap.placesInWords(counts[number.dataset.needCount]);
    });

    // The heading has one line for each building; the stylesheet shows one.
    heading.querySelectorAll('[data-for]').forEach(function (line) {
      line.textContent = HalalMap.headingFor(line.dataset.for, counts[line.dataset.for], everyCard.length, city);
    });

    // "See what works all over India, or suggest a place" shows for a building with nothing.
    // Before a city is chosen there is nothing to say yet.
    empty.dataset.for = city ? HalalMap.NEEDS.filter(function (key) { return !counts[key]; }).join(' ') : '';
    main.toggleAttribute('data-near-start', !city);
    nearestLink.hidden = !nearest || everyCard.length > 0;
    if (nearest) {
      nearestLink.href = nearest.city.url;
      nearestLink.textContent = 'See ' + nearest.city.name + ', about ' + HalalMap.kmInWords(nearest.km);
    }

    // The first 12 cards, and one button for the others.
    var fitting = everyCard.filter(fits);
    everyCard.forEach(function (card) {
      card.classList.toggle('is-more', !showAll && fitting.indexOf(card) >= CARDS_AT_FIRST);
    });
    more.hidden = showAll || fitting.length <= CARDS_AT_FIRST;
    more.textContent = 'Show all ' + HalalMap.placesInWords(fitting.length);
  }

  // Tells a screen reader what is shown now.
  function say() {
    status.textContent = heading.querySelector('[data-for="' + need + '"]').textContent;
  }

  // Keeps the city and the building in the address: /map/#telangana/hyderabad/give
  // or, on a city page, /map/telangana/hyderabad/#give.
  function keepInAddress() {
    var page = cityUrl.replace(/^\/map\//, '');
    history.replaceState(history.state, '', '#' + (onCityPage || !page ? '' : page) + need);
  }


  /* 2. SOFT MOVEMENT ======================================================= */

  // Where each card (and the part under the cards) is on the screen now.
  function whereTheyAre() {
    var spots = new Map();
    allCards().concat(rest).forEach(function (thing) {
      var spot = thing.getBoundingClientRect();
      if (spot.height) spots.set(thing, spot);
    });
    return spots;
  }

  // Makes a change, then lets every card glide from its old spot to its new
  // one. A card that was not there before rises gently into view.
  function moveSoftly(change) {
    if (lessMotion() || !cards.animate) { change(); return; }
    var before = whereTheyAre();
    change();
    var after = whereTheyAre();
    var ease = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
    var newOnes = 0;
    after.forEach(function (spot, thing) {
      var old = before.get(thing);
      if (old) {
        var x = old.left - spot.left, y = old.top - spot.top;
        if (x || y) thing.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)' }, { transform: 'none' }], { duration: 420, easing: ease });
        var line = thing.querySelector('.place-line[data-for="' + need + '"]');
        if (line) line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      } else {
        thing.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
          { duration: 420, delay: 60 + Math.min(newOnes, 6) * 45, easing: ease, fill: 'backwards' });
        newOnes += 1;
      }
    });
    heading.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: ease });
  }

  // On a phone the cards can be below the screen. Slides just enough to show
  // the heading and the top of the first card; never away from the buildings.
  function bringIntoView() {
    var bar = document.querySelector('.bottom-bar');
    var floor = window.innerHeight - (bar ? bar.offsetHeight : 0);
    var missing = heading.getBoundingClientRect().bottom + 150 - floor;
    if (missing > 0) window.scrollBy({ top: missing, behavior: lessMotion() ? 'auto' : 'smooth' });
  }


  /* 3. A TAP ON A BUILDING ================================================= */

  main.querySelector('.needs').addEventListener('change', function (event) {
    var label = event.target.closest('.need');
    main.querySelectorAll('.need.is-tapped').forEach(function (old) { old.classList.remove('is-tapped'); });
    label.classList.add('is-tapped');
    moveSoftly(function () {
      need = event.target.value;
      tapped = true;
      showAll = false;
      draw();
    });
    say();
    keepInAddress();
    bringIntoView();
  });

  more.addEventListener('click', function () {
    var firstNew = allCards().filter(fits)[CARDS_AT_FIRST];
    moveSoftly(function () { showAll = true; draw(); });
    firstNew.querySelector('a.button[data-for="' + need + '"]').focus({ preventScroll: true });
  });


  /* 4. ANOTHER CITY ======================================================== */

  var pagesFetched = {};      // each city's page is fetched once

  // The cards of a city, from its own page.
  function fetchCity(url) {
    if (!pagesFetched[url]) {
      pagesFetched[url] = fetch(url).then(function (response) {
        if (!response.ok) throw new Error('no page');
        return response.text();
      }).then(function (text) {
        var page = new DOMParser().parseFromString(text, 'text/html').querySelector('[data-near-cards]');
        return { city: page.dataset.city, cards: Array.prototype.slice.call(page.querySelectorAll('.place-card')) };
      });
      pagesFetched[url].catch(function () { delete pagesFetched[url]; });
    }
    return pagesFetched[url];
  }

  // Puts a city's cards on the page. url is empty for a city we do not have.
  function putCity(name, url, newCards, wantedNeed, nearestCity) {
    moveSoftly(function () {
      city = name;
      nearest = nearestCity || null;
      if (locate) locate.hidden = true;
      cityUrl = url;
      showAll = false;
      cards.textContent = '';
      newCards.forEach(function (card) {
        if (hiddenPlaces.indexOf(card.dataset.place) < 0) cards.appendChild(document.importNode(card, true));
      });
      cards.removeAttribute('aria-busy');
      // The building the visitor chose stays on. If they chose none, the city
      // opens on a building that has something.
      need = wantedNeed || (tapped ? need : HalalMap.bestNeed(HalalMap.countNeeds(allCards().map(doesOf)), need));
      box.value = name;
      var nameInTitle = main.querySelector('[data-city-name]');
      if (nameInTitle) {
        nameInTitle.textContent = name;
        document.title = 'Halal money places in ' + name;
      }
      draw();
    });
    say();
  }

  var newest = 0;             // only the city asked for last is shown

  // Opens a city. wantedNeed: the building the address names, if any.
  function openCity(url, wantedNeed) {
    var mine = newest += 1;
    var slow = setTimeout(function () { cards.setAttribute('aria-busy', 'true'); }, 120);
    return fetchCity(url).then(function (page) {
      clearTimeout(slow);
      if (mine !== newest) return false;
      putCity(page.city, url, page.cards, wantedNeed);
      return true;
    }, function () {
      clearTimeout(slow);
      window.location.href = url;         // no luck: the phone opens the page itself
      return false;
    });
  }

  // A city from the list: open it, and remember it in the address.
  function chooseCity(chosen) {
    if (chosen.here) { closeList(); box.blur(); askWhere(true); return; }
    if (!chosen.url) { noSuchCity(chosen.name, chosen); return; }
    closeList();
    box.value = chosen.name;
    box.blur();
    openCity(chosen.url).then(function (shown) {
      if (!shown) return;
      if (onCityPage && window.location.pathname !== chosen.url) history.pushState(null, '', chosen.url + '#' + need);
      else keepInAddress();
      bringIntoView();
    });
  }

  // A city we do not have: say so, and offer the nearest city that has places
  // (spot: where the town is, if we know) and what works from any city.
  // quiet: the page found it by itself, so it does not scroll.
  function noSuchCity(typed, spot, quiet) {
    closeList();
    box.blur();
    newest += 1;
    putCity(typed, '', [], '', spot && HalalMap.nearestTo(spot, cities.filter(function (one) { return one.places; })));
    keepInAddress();
    if (!quiet) bringIntoView();
  }

  nearestLink.addEventListener('click', function (event) {
    event.preventDefault();
    chooseCity(nearest.city);
  });


  /* 5. THE CITY BOX ======================================================== */

  var cities = null;          // [{ name, state, url, places }], once fetched
  var matches = [];           // the cities in the drop-down now
  var active = -1;            // the one the arrow keys are on
  var asking = null;

  function fetchCities() {
    asking = asking || fetch(CITIES_FILE).then(function (response) {
      if (!response.ok) throw new Error('no list');
      return response.json();
    }).then(function (file) {
      cities = file.cities.map(function (one) {
        return { name: one[0], state: one[1], url: one[2], places: one[3], lat: one[4], lon: one[5] };
      });
      Object.keys(file.towns || {}).forEach(function (state) {
        file.towns[state].forEach(function (one) {
          cities.push({ name: one[0], state: state, url: '', places: 0, lat: one[1], lon: one[2], otherName: one[3] });
        });
      });
    });
    asking.catch(function () { asking = null; });
    return asking;
  }

  function closeList() {
    list.hidden = true;
    active = -1;
    box.setAttribute('aria-expanded', 'false');
    box.removeAttribute('aria-activedescendant');
  }

  function showNote(words) {
    var note = document.createElement('li');
    note.className = 'near-city-none';
    note.setAttribute('role', 'presentation');
    note.textContent = words;
    list.textContent = '';
    list.appendChild(note);
    list.hidden = false;
    status.textContent = words;
  }

  // No city matches what is typed: say so, with the same two links that stand
  // over the cards of a city with nothing.
  function showNothingHere() {
    showNote('Nothing found here yet. ');
    var links = empty.querySelectorAll('a');
    var words = document.createElement('span');
    [['See ', links[0], 'what works all over India'], [', or ', links[1], 'suggest a place']].forEach(function (part) {
      var link = document.createElement('a');
      link.href = part[1].getAttribute('href');
      link.textContent = part[2];
      words.append(part[0], link);
    });
    words.append('.');
    list.firstChild.appendChild(words);
    status.textContent = list.textContent;
  }

  // The drop-down: the cities that match; before anything is typed, "Use my
  // location" and the cities with the most places.
  function showMatches() {
    if (!cities) return;
    var typed = box.value.trim();
    var untouched = !typed || typed === city;
    matches = untouched ? HalalMap.biggestCities(cities, 6) : HalalMap.findCities(cities, typed, 6);
    if (untouched && navigator.geolocation) matches.unshift({ name: 'Use my location', state: '', here: true });
    active = -1;
    box.removeAttribute('aria-activedescendant');
    if (!matches.length) { showNothingHere(); return; }

    list.textContent = '';
    matches.forEach(function (found, number) {
      var row = document.createElement('li');
      row.className = 'near-city';
      row.id = 'near-city-' + number;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      var name = document.createElement('b');
      name.textContent = found.name;
      var state = document.createElement('span');
      state.textContent = found.state + (found.places ? ', ' + HalalMap.placesInWords(found.places) : '');
      row.appendChild(name);
      row.appendChild(state);
      list.appendChild(row);
    });
    list.hidden = false;
    box.setAttribute('aria-expanded', 'true');
    if (!untouched && matches.length < 3) {
      matches.filter(function (found) { return found.url; }).forEach(function (found) { fetchCity(found.url).catch(function () {}); });
    }
  }

  function openList() {
    fetchCities().then(showMatches, function () { showNote('The list of cities did not open. Please try again.'); });
  }

  function highlight(number) {
    active = (number + matches.length) % matches.length;
    Array.prototype.forEach.call(list.children, function (row, index) {
      row.setAttribute('aria-selected', String(index === active));
    });
    box.setAttribute('aria-activedescendant', 'near-city-' + active);
  }

  box.setAttribute('role', 'combobox');
  box.setAttribute('aria-controls', 'near-cities');
  box.setAttribute('aria-expanded', 'false');
  box.setAttribute('aria-autocomplete', 'list');
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Cities');

  box.addEventListener('focus', function () { box.select(); openList(); });
  box.addEventListener('click', function () { if (list.hidden) openList(); });
  box.addEventListener('input', openList);
  box.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !list.hidden) { closeList(); event.preventDefault(); }
    if (list.hidden || !matches.length) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); highlight(active + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); highlight(active < 0 ? -1 : active - 1); }
  });

  // The finger goes down on a row: keep the box from closing the list first.
  list.addEventListener('pointerdown', function (event) { event.preventDefault(); });
  list.addEventListener('click', function (event) {
    var row = event.target.closest('.near-city');
    if (row) chooseCity(matches[Array.prototype.indexOf.call(list.children, row)]);
    else if (event.target.closest('a')) { closeList(); box.blur(); }
  });

  // The green button, or Enter: the city the arrows are on, else the first match.
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var typed = box.value.trim();
    if (!typed) { box.focus(); return; }
    if (typed === city && active < 0) { closeList(); box.blur(); bringIntoView(); return; }
    fetchCities().then(function () {
      var chosen = active >= 0 ? matches[active] : HalalMap.findCities(cities, typed, 1)[0];
      if (chosen) chooseCity(chosen); else noSuchCity(typed);
    }, function () { showNote('The list of cities did not open. Please try again.'); });
  });

  // A tap anywhere else closes the list too, when the box itself is not open.
  document.addEventListener('click', function (event) {
    if (!list.hidden && !form.contains(event.target)) closeList();
  });

  // Leaving the box closes the list and puts the city's name back.
  box.addEventListener('blur', function () {
    setTimeout(function () {
      if (document.activeElement === box) return;
      closeList();
      if (!box.value.trim()) box.value = city;
    }, 150);
  });


  /* 6. REPORTED PLACES (step 3.2): map-hidden.js names them ================ */

  document.addEventListener('places-hidden', function (event) {
    hiddenPlaces = event.detail;
    allCards().forEach(function (card) {
      if (hiddenPlaces.indexOf(card.dataset.place) >= 0) card.remove();
    });
    draw();
  });


  /* 7. WHERE ARE YOU? ======================================================
     The phone asks its owner; we only get an answer after a "yes". Without
     one, no city is opened: the visitor types it. */

  function sayWhere(words) {
    if (!locate) { showNote(words); return; }
    locateWords.textContent = words;
    locateWords.hidden = false;
    if (city) showNote(words); else status.textContent = words;
  }

  // byTap: the visitor tapped "Use my location" (else the page has just opened).
  function askWhere(byTap) {
    var button = locate && locate.querySelector('button');
    var mine = newest += 1;           // a city chosen meanwhile wins
    function busy(on) {
      if (!button) return;
      button.disabled = on;
      button.textContent = on ? 'Finding your city…' : 'Use my location';
    }
    if (!navigator.geolocation) { sayWhere('This phone does not share its location here. Type your city above.'); return; }
    busy(true);
    if (locateWords) locateWords.hidden = true;
    var list = fetchCities();
    navigator.geolocation.getCurrentPosition(function (position) {
      list.then(function () {
        busy(false);
        if (mine !== newest || (!byTap && document.activeElement === box)) return;   // they chose, or are typing
        var found = HalalMap.cityAt({ lat: position.coords.latitude, lon: position.coords.longitude }, cities);
        if (!found) { sayWhere('No Indian city was found near you. Type your city above.'); return; }
        if (byTap) { chooseCity(found); return; }
        if (!found.url) { noSuchCity(found.name, found, true); return; }
        openCity(found.url).then(function (shown) { if (shown) keepInAddress(); });
      }, function () {
        busy(false);
        sayWhere('The list of cities did not open. Please try again.');
      });
    }, function (problem) {
      busy(false);
      if (mine !== newest) return;
      sayWhere(problem.code === 1 ? 'Your location is switched off for this site. Type your city above.'
        : 'Your phone did not find its location. Type your city above.');
    }, { timeout: 10000, maximumAge: 600000 });
  }

  if (locate) locate.querySelector('button').addEventListener('click', function () { askWhere(true); });


  /* 8. START: open what the address names; else ask where the phone is ===== */

  function readAddress() {
    var parts = /^#(?:([a-z0-9-]+\/[a-z0-9-]+\/))?(save|borrow|help|give)$/.exec(window.location.hash) || [];
    var url = onCityPage ? window.location.pathname : parts[1] && '/map/' + parts[1];
    if (url && url !== cityUrl) { openCity(url, parts[2]); return; }
    if (parts[2] && parts[2] !== need) need = parts[2];
    draw();
    if (city || !locate) return;
    locate.hidden = false;
    if (parts[2] || !window.location.hash) askWhere(false);     // a link to another part of the page asks nothing
  }

  if (onCityPage) {
    cityUrl = window.location.pathname;
    window.addEventListener('popstate', readAddress);
  }
  readAddress();
})();
