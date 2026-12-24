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
    pondicherry: 'puducherry',
    cuddapah: 'kadapa',
    mewat: 'nuh',
    dehli: 'new delhi',
    lakhnau: 'lucknow',
    faizabad: 'ayodhya',
    gulbarga: 'kalaburagi',
    belgaum: 'belagavi',
    hubli: 'hubballi',
    shimoga: 'shivamogga',
    bijapur: 'vijayapura',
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

  // The heading of /map/ before a city is chosen.
  var WHICH_CITY = 'Which city are you in?';

  // 1 → "1 place", 11 → "11 places", 0 → nothing: the site never says
  // "0 places" (MAS, 24 Dec 2026).
  function placesInWords(count) {
    return count ? count + (count === 1 ? ' place' : ' places') : '';
  }

  // The heading over the cards. count: places for this need. total: all the
  // places in the city.
  function headingFor(need, count, total, city) {
    if (!city) return WHICH_CITY;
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

  // The same for one city of the list, with the other name the list gives it.
  function everyNameOf(city) {
    return namesOf(city.name).concat(city.otherName ? [tidy(city.otherName)] : []);
  }

  // The cities that match what is typed so far, at most `most` of them.
  // cities is [{ name: 'Hyderabad', state: 'Telangana', places: 5 }, …]; a
  // town with no place has places: 0. Best first: the whole name is typed;
  // then cities with a place (the name starts with it, a later word starts
  // with it, the state starts with it); then towns with no place yet.
  // Inside each group the order is kept. Nothing matches? Then "Patna, Bihar"
  // is tried without the state, and then a small spelling mistake is forgiven.
  function findCities(cities, typed, most) {
    var text = tidy(typed);
    if (!text) return [];
    most = most || 6;
    var found = citiesThatMatch(cities, text);
    if (!found.length) found = citiesWithState(cities, text);
    if (!found.length) found = citiesSpelledLike(cities, text);
    return found.slice(0, most);
  }

  function citiesThatMatch(cities, text) {
    var groups = [[], [], [], [], [], []];
    cities.forEach(function (city) {
      var names = everyNameOf(city);
      var starts = names.some(function (name) { return name.indexOf(text) === 0; });
      var later = names.some(function (name) { return name.indexOf(' ' + text) !== -1; });
      var empty = city.places === 0;
      if (names.indexOf(text) !== -1) groups[0].push(city);
      else if (starts) groups[empty ? 4 : 1].push(city);
      else if (later) groups[empty ? 5 : 2].push(city);
      else if (!empty && tidy(city.state).indexOf(text) === 0) groups[3].push(city);
    });
    return Array.prototype.concat.apply([], groups);
  }

  // "patna bihar" → Patna: the city's name, and then its state (or the start of it).
  function citiesWithState(cities, text) {
    return cities.filter(function (city) {
      return everyNameOf(city).some(function (name) {
        return text.indexOf(name + ' ') === 0 && tidy(city.state).indexOf(text.slice(name.length + 1)) === 0;
      });
    });
  }

  // "hydrabad" → Hyderabad. One wrong letter is forgiven in a name of 5 or 6
  // letters, two in a longer one. The closest name first; of two that are as
  // close, the city with more places.
  function citiesSpelledLike(cities, text) {
    var allowed = text.length < 5 ? 0 : text.length < 7 ? 1 : 2;
    if (!allowed) return [];
    var close = [];
    cities.forEach(function (city) {
      var wrong = Math.min.apply(null, everyNameOf(city).map(function (name) {
        return Math.abs(name.length - text.length) > allowed ? 99 : lettersWrong(name, text);
      }));
      if (wrong <= allowed) close.push({ city: city, wrong: wrong });
    });
    close.sort(function (a, b) { return a.wrong - b.wrong || b.city.places - a.city.places; });
    return close.map(function (one) { return one.city; });
  }

  // How many letters must be added, taken away, changed or swapped with the
  // next one to turn one word into the other: "banglore", "bangalore" → 1.
  function lettersWrong(one, other) {
    var rows = [];
    for (var i = 0; i <= one.length; i += 1) {
      rows[i] = [i];
      for (var j = 1; j <= other.length; j += 1) {
        if (!i) { rows[i][j] = j; continue; }
        var same = one[i - 1] === other[j - 1];
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1));
        var swapped = i > 1 && j > 1 && one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1];
        if (swapped) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
    return rows[one.length][other.length];
  }

  // The cities to show before anything is typed: the ones with the most places.
  function biggestCities(cities, most) {
    return cities.slice().sort(function (a, b) { return b.places - a.places; }).slice(0, most || 6);
  }


  /* 5. WHERE THE VISITOR IS (MAS, 24 Dec 2026) ============================= */

  var SAME_CITY_KM = 30;      // a city with places this near is "your city": Noida is New Delhi
  var KNOWN_TOWN_KM = 60;     // further than this from every town we know: we name no town

  // How far apart two spots are, in km, in a straight line over the round
  // earth. A spot is { lat: 17.38, lon: 78.46 }.
  function kmBetween(a, b) {
    var turn = Math.PI / 180;
    var up = Math.sin((b.lat - a.lat) * turn / 2), across = Math.sin((b.lon - a.lon) * turn / 2);
    return 12742 * Math.asin(Math.sqrt(up * up + Math.cos(a.lat * turn) * Math.cos(b.lat * turn) * across * across));
  }

  // The nearest of these cities: { city, km }, or null. A city whose position
  // we do not know is passed over.
  function nearestTo(spot, cities) {
    var best = null;
    cities.forEach(function (city) {
      if (typeof city.lat !== 'number') return;
      var km = kmBetween(spot, city);
      if (!best || km < best.km) best = { city: city, km: km };
    });
    return best;
  }

  // Which city to open for a visitor at this spot: a city with places if one
  // is near; else the town they are in, though it has nothing yet; else null.
  function cityAt(spot, cities) {
    var withPlaces = nearestTo(spot, cities.filter(function (city) { return city.places > 0; }));
    if (withPlaces && withPlaces.km <= SAME_CITY_KM) return withPlaces.city;
    var any = nearestTo(spot, cities);
    return any && any.km <= KNOWN_TOWN_KM ? any.city : null;
  }

  // 3.2 → "5 km", 47 → "45 km", 253 → "250 km": it is only "about".
  function kmInWords(km) {
    var step = km < 100 ? 5 : 10;
    return Math.max(step, Math.round(km / step) * step) + ' km';
  }


  /* 6. WHAT OTHER FILES MAY USE ============================================ */

  return {
    NEEDS: NEEDS,
    placesInWords: placesInWords,
    headingFor: headingFor,
    countNeeds: countNeeds,
    bestNeed: bestNeed,
    tidy: tidy,
    findCities: findCities,
    biggestCities: biggestCities,
    kmBetween: kmBetween,
    nearestTo: nearestTo,
    cityAt: cityAt,
    kmInWords: kmInWords
  };

})();

// Lets the tests (in Node) load this same file. In a browser this line
// does nothing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = HalalMap;
}
