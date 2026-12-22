Page templates for the page maker (scripts/build_site.py): one Jinja2 file for each kind of page it makes from a data file.

- `asked.html` — one answered question, made from one line of `data/asked.csv` (step 2.7): /asked/<slug>/.
- `asked-index.html` — the list of every answered question, grouped by room: /asked/.
- `map.html` — the halal map, made from every line of `data/places.csv` (step 3.1): /map/.
- `map-city.html` — one city: /map/<state>/<city>/.
- `map-place.html` — one place: /map/place/<name>/.
- `map-parts.html` — the parts those three share (the top of the page, the chips, the badge). Not a page by itself.
- `map-squares.html` — the squares, the city box and the A-to-Z list inside /map/ (step 3.3). Not a page by itself.
- `map-missing.html` — what does not exist in India yet, made from every line of `data/missing.csv` (step 3.3): /map/missing/.

(See README.md, "People asked" and "The halal map", and the list PAGES_FROM_DATA at the top of scripts/build_site.py.)
