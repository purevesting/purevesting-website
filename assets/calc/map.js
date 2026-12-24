/* ==========================================================================
   PUREVESTING — THE MAP'S SMALL SUMS
   Save at:  /assets/calc/map.js
   Shows on: /map/ and every city page, like /map/telangana/hyderabad/.

   Small "pure" functions: each is given something and gives back an answer.
   None of them reads the page, the internet or the phone's storage, so
   tests/map.test.js can check every one. Run the tests with:
   node --test tests/

   The page's screen code (/assets/tools/map-page.js) uses these as
   HalalMap.findCities(...) and so on; the tests load this file with
   require().
   ========================================================================== */

var HalalMap = (function () {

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
    aurangabad: 'chhatrapati sambhajinagar',
    tiruchirappalli: 'trichy',
    ernakulam: 'kochi',
    alwaye: 'aluva'
  };


  /* 2. WORDS =============================================================== */

  // The four buildings, in their order, and how each heading ends. The page
  // maker has the same words (PLACE_NEEDS in scripts/build_site.py).
  var NEEDS = ['save', 'borrow', 'help', 'give'];
  var LEADS = {
    save: 'to save without interest',
    borrow: 'to borrow without interest',
    help: 'to get help',
    give: 'to give'
  };

  // 1 → "1 place", 11 → "11 places", 0 → nothing: the site never says
  // "0 places" (MAS, 24 Dec 2026).
  function placesInWords(count) {
    return count ? count + (count === 1 ? ' place' : ' places') : '';
  }

  // The heading over the cards. count: places for this need. total: all the
  // places in the city.
  function headingFor(need, count, total, city) {
    if (count) return placesInWords(count) + ' ' + LEADS[need] + ' in ' + city;
    return total ? 'Nothing found ' + LEADS[need] + ' in ' + city + ' yet' : 'Nothing found here yet';
  }


  /* 3. THE BUILDINGS ======================================================= */

  // How many places fit each building. places is a list like
  // [['help', 'give'], ['save']]: what can be done at each place.
  function countNeeds(places) {
    var counts = {};
    NEEDS.forEach(function (need) {
      counts[need] = places.filter(function (does) { return does.indexOf(need) !== -1; }).length;
    });
    return counts;
  }

  // The building to turn on when a city opens: the one that is on now if the
  // city has it, else the one with the most places.
  function bestNeed(counts, now) {
    if (counts[now]) return now;
    var best = now;
    NEEDS.forEach(function (need) { if (counts[need] > (counts[best] || 0)) best = need; });
    return best;
  }


  /* 4. TYPE YOUR CITY ====================================================== */

  // Small letters, no dots or extra spaces: " New  Delhi." → "new delhi".
  function tidy(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim();
  }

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

  // The cities to show before anything is typed: the ones with the most places.
  function biggestCities(cities, most) {
    return cities.slice().sort(function (a, b) { return b.places - a.places; }).slice(0, most || 6);
  }


  /* 5. WHAT OTHER FILES MAY USE ============================================ */

  return {
    NEEDS: NEEDS,
    placesInWords: placesInWords,
    headingFor: headingFor,
    countNeeds: countNeeds,
    bestNeed: bestNeed,
    tidy: tidy,
    findCities: findCities,
    biggestCities: biggestCities
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = HalalMap;
}
