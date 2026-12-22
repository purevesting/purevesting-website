/* ==========================================================================
   PUREVESTING — THE MAP'S SMALL SUMS
   Save at:  /assets/calc/map.js
   Shows on: /map/ (India as squares, and the "Type your city" box).

   Small "pure" functions: each is given a list and gives back an answer.
   None of them reads the page, the internet or the phone's storage, so
   tests/map.test.js can check every one. Run the tests with:
   node --test tests/

   A PLACE, here, is only what these functions need to know:
     { does: ['save', 'borrow'], badge: 'registered' }
   does   what you can do there: save, borrow, give (or anything else the
          places sheet says)
   badge  visited      Moin has been there
          registered   its registration was checked online
          listed       listed, not checked yet

   The page's screen code (/assets/tools/map-page.js) uses these as
   IndiaMap.lookOf(...) and so on; the tests load this file with require().
   ========================================================================== */

var IndiaMap = (function () {

  /* 1. OLD AND NEW NAMES OF CITIES =========================================
     People still type the old name. Each line is: old name → name today.
     Add a line here when somebody types a name the box does not know. */
  var OLD_NAMES = {
    bangalore: 'bengaluru',
    bombay: 'mumbai',
    calcutta: 'kolkata',
    madras: 'chennai',
    calicut: 'kozhikode',
    cochin: 'kochi',
    trivandrum: 'thiruvananthapuram',
    mysore: 'mysuru',
    mangalore: 'mangaluru',
    poona: 'pune',
    baroda: 'vadodara',
    allahabad: 'prayagraj',
    benares: 'varanasi',
    banaras: 'varanasi',
    gurgaon: 'gurugram',
    vizag: 'visakhapatnam',
    aurangabad: 'chhatrapati sambhajinagar'
  };


  /* 2. SAVE, BORROW, GIVE ================================================== */

  // The places where you can do this one thing. "all" keeps every place.
  function placesFor(places, choice) {
    if (!choice || choice === 'all') return places.slice();
    return places.filter(function (place) { return place.does.indexOf(choice) !== -1; });
  }


  /* 3. THE COLOUR OF A SQUARE ============================================== */

  // The best badge in a state decides its square:
  //   'visited' (green) → 'registered' (blue) → 'listed' (a dashed edge,
  //   because nobody has checked it yet) → 'none' (pale).
  function lookOf(places) {
    var order = ['visited', 'registered', 'listed'];
    for (var i = 0; i < order.length; i++) {
      for (var j = 0; j < places.length; j++) {
        if (places[j].badge === order[i]) return order[i];
      }
    }
    return 'none';
  }


  /* 4. WORDS =============================================================== */

  // 0 → "Nothing yet", 1 → "1 place", 11 → "11 places".
  function placesInWords(count) {
    if (!count) return 'Nothing yet';
    return count + (count === 1 ? ' place' : ' places');
  }

  // What a square's colour means, for a screen reader.
  var LOOK_WORDS = { visited: 'visited by Moin', registered: 'registered', listed: 'not checked yet' };

  // "Telangana: 5 places, not checked yet" or "Kerala: Nothing yet".
  function squareInWords(stateName, places) {
    var look = LOOK_WORDS[lookOf(places)];
    return stateName + ': ' + placesInWords(places.length) + (look ? ', ' + look : '');
  }

  // Small letters, no dots or extra spaces: " New  Delhi." → "new delhi".
  function tidy(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim();
  }


  /* 5. TYPE YOUR CITY ====================================================== */

  // The names a city can be found by: its own, and every other name for it.
  function namesOf(cityName) {
    var name = tidy(cityName);
    var names = [name];
    Object.keys(OLD_NAMES).forEach(function (old) {
      if (OLD_NAMES[old] === name) names.push(old);
      if (old === name) names.push(OLD_NAMES[old]);
    });
    return names;
  }

  // The cities that match what is typed so far, at most `most` of them.
  // cities is [{ name: 'Hyderabad', state: 'Telangana' }, …]. Best first:
  // the name starts with it, then a later word of the name starts with it,
  // then the state's name starts with it. Inside each group the order is kept.
  function findCities(cities, typed, most) {
    var text = tidy(typed);
    if (!text) return [];
    var groups = [[], [], []];
    cities.forEach(function (city) {
      var names = namesOf(city.name);
      var starts = names.some(function (name) { return name.indexOf(text) === 0; });
      var later = names.some(function (name) { return name.indexOf(' ' + text) !== -1; });
      if (starts) groups[0].push(city);
      else if (later) groups[1].push(city);
      else if (tidy(city.state).indexOf(text) === 0) groups[2].push(city);
    });
    return groups[0].concat(groups[1], groups[2]).slice(0, most || 6);
  }


  /* 6. WHAT OTHER FILES MAY USE ============================================ */

  return {
    placesFor: placesFor,
    lookOf: lookOf,
    placesInWords: placesInWords,
    squareInWords: squareInWords,
    tidy: tidy,
    findCities: findCities
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = IndiaMap;
}
