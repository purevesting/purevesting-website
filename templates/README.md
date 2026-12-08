Page templates for the page maker (scripts/build_site.py): one Jinja2 file for each kind of page it makes from a data file.

- `asked.html` — one answered question, made from one line of `data/asked.csv` (step 2.7): /asked/<slug>/.
- `asked-index.html` — the list of every answered question, grouped by room: /asked/.

(See README.md, "People asked", and the list PAGES_FROM_DATA at the top of scripts/build_site.py.)
