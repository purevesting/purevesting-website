"""
THE PAGE MAKER — keeps the header, the footer and the bottom bar the same on every page,
makes pages from data, writes sitemap.xml, and (since step 2.3) writes the
answers file the search box reads. Since step 2.1 (6 Dec 2026).

    python3 scripts/build_site.py            does the work, then runs the checker
    python3 scripts/build_site.py --check    changes nothing; says what it would change

(Run it from the purevesting-website folder. On Windows, if "python3" is
not found, type "python" or "py" instead of "python3".)

WHAT IT DOES, IN SIX LINES
  1. The header, the footer and (since step 2.2) the bottom bar a phone
     shows come from ONE copy each: partials/header.html,
     partials/footer.html and partials/bottom-bar.html. The page maker
     copies them into every page, between that page's marker comments.
  2. A page can be made from data: one template + one data file make many
     pages. The list is at the top of this file (PAGES_FROM_DATA). Since
     step 2.7 it makes the "People asked" pages from data/asked.csv:
     /asked/ (the list) and /asked/<slug>/ (one page for each question).
     Since step 3.1 it also makes the halal map from data/places.csv:
     /map/, one page for each city and one for each place.
  3. It rewrites sitemap.xml from the pages that exist. A page keeps its
     date unless its own words changed (a new header or footer is not
     that); a new page gets today's date. It leaves out pages marked
     noindex, 404.html and offline/.
  4. It writes assets/data/answers.json (since step 2.3): what the one
     search box looks in. It is made from the short answer every page
     keeps in its own pv-answer block, from every company in the newest
     month of data/shariah-history.csv, from the old company names in
     data/stock-names.csv and from the extra search words in
     data/search-words.csv. README.md, "How the one box works", says more.
  5. It changes only what needs changing, so running it twice changes
     nothing the second time. It never deletes a file.
  6. It ends by running scripts/check_site.py (the checker).

  7. It opens and closes the login (since step 5.3). The switch is
     "openSince" in assets/tools/account-settings.js; the words that change
     are in partials/login.html. README.md, "How to open the login".

THE MARKERS. Every page has three pairs of comment lines, each on a line of
its own, with the header, the footer and the bottom bar between them: a
HEADER START and a HEADER END line around the header, a FOOTER START and a
FOOTER END line around the footer, and (since step 2.2) a BOTTOM BAR START
and a BOTTOM BAR END line just before </body> (_template.html shows them).
Everything between a pair is replaced by the partial, so never edit a
header, a footer or a bottom bar inside a page: edit the partial, then run
the page maker. The page maker stops, changing
nothing, if a page has more or fewer than one line of each kind.

--check is for the checker (scripts/check_site.py): it prints one line,
"WOULD CHANGE <file>", for each file a real run would change, and writes
nothing. Exit code 0: nothing to change. 1: something would change. 2: the
page maker cannot work it out (a line "PROBLEM <what is wrong>" says why).

JINJA2. Only pages made from data need it (the "People asked" pages, since
step 2.7, and the halal map, since step 3.1). Install it
once, on Windows:    py -m pip install -r requirements.txt
(On Mac or Linux:    python3 -m pip install -r requirements.txt)

Not published on the site (scripts/ is in .assetsignore).
"""

import argparse
import datetime
import io
import json
import re
import subprocess
import sys
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from xml.sax.saxutils import escape as xml_escape

# The checker already knows which pages go live (it reads .assetsignore),
# so the page maker asks it, and both always agree. (Python would save a
# copy of check_site.py in a scripts/__pycache__ folder that nobody needs;
# the first line stops that.)
sys.dont_write_bytecode = True
import check_site
import check_places      # the places checker: the three badges have one spelling, kept there


# ==========================================================================
# THE LIST — pages made from data. Add one line for each template.
# Each line says: this template + this data file -> these pages.
# ==========================================================================

PAGES_FROM_DATA = [
    # PEOPLE ASKED (step 2.7). data/asked.csv has one line for each question
    # I answered. The first line makes one page for each question
    # (asked/<slug>/index.html); the second makes the list page /asked/.
    # (The address of the second has no {slug}: that means "one page made
    # from ALL the lines".) The CSV's rules are in README.md, "People asked".
    ("templates/asked.html", "data/asked.csv", "asked/{slug}/index.html"),
    ("templates/asked-index.html", "data/asked.csv", "asked/index.html"),

    # THE HALAL MAP (step 3.1). data/places.csv has one line for each place.
    # The first line makes one page for each place, the second one page for
    # each city, the third the map itself, /map/. ("by city" is the same
    # CSV, grouped: see read_place_cities below.)
    ("templates/map-place.html", "data/places.csv", "map/place/{slug}/index.html"),
    ("templates/map-city.html", "data/places.csv, by city", "map/{state_slug}/{city_slug}/index.html"),
    ("templates/map.html", "data/places.csv, by city", "map/index.html"),
    # The places that work all over India (step 3.5) are together on one page.
    # With none in the CSV, the page is not made (NOT_WHEN_EMPTY).
    ("templates/map-all-india.html", "data/places.csv, all India", "map/all-india/index.html"),

    # WHAT DOES NOT EXIST IN INDIA YET (step 3.3). data/missing.csv has one
    # line for each missing thing (an Islamic bank, a halal home loan…). All
    # the lines make one page, /map/missing/. (README.md, "The missing list".)
    ("templates/map-missing.html", "data/missing.csv", "map/missing/index.html"),

    # THE MEMBERSHIP (step 5.4). The price and the link make one page,
    # /members/. While they are empty the page is not made, and one that was
    # made before is taken away (TAKEN_AWAY_WHEN_EMPTY).
    ("templates/members.html", "assets/tools/members-settings.js", "members/index.html"),

    # EXAMPLE of a JSON data file. The line below is a comment, so it does
    # nothing. Take the "#" off to use it:
    #
    #   ("templates/company.html", "data/companies.json", "company/{slug}/index.html"),
    #
    # templates/company.html is a page with holes in it, written for
    # Jinja2, like  <h1>{{ name }}</h1>.  Start it from _template.html:
    # its marker comments are already there, and the page maker puts the
    # header, the footer and the bottom bar between them.
    # data/companies.json is a list, one item for each page, written as
    # JSON:   [ {"slug": "tcs", "name": "TCS"}, {"slug": "infosys", "name": "Infosys"} ]
    # The third part is where each page goes; {slug} is filled in from the
    # item. These three make company/tcs/index.html and
    # company/infosys/index.html. All three paths are from the site
    # folder (purevesting-website).
]


# ==========================================================================
# THE SETTINGS — these rarely change.
# ==========================================================================

# The purevesting-website folder: the folder above scripts/.
SITE = Path(__file__).resolve().parent.parent

# The header, the footer and the bottom bar: the name in their marker
# comments, and the file that holds the one copy of each. (The bottom bar,
# the five tabs a phone shows, was added in step 2.2.)
SHARED_PARTS = [
    ("HEADER", "partials/header.html"),
    ("FOOTER", "partials/footer.html"),
    ("BOTTOM BAR", "partials/bottom-bar.html"),
]

# The first line of every page this script makes from data. A page that
# starts with it is never written by hand.
MADE_BY = "<!-- MADE BY scripts/build_site.py — change the data or the template, not this file -->"

# The sitemap, and the comment at its top.
SITEMAP_FILE = "sitemap.xml"
SITEMAP_COMMENT = """<!-- SITEMAP — the list of pages Google should read on purevesting.com.
     Written by scripts/build_site.py (the page maker): run it, and this
     file is right. Don't add or remove lines by hand. It lists every page
     that goes live, except pages marked noindex, 404.html and offline/. A
     page keeps its date here. A new page gets today's date, and so does a
     page made from data when its own words change. A new header, footer or
     bottom bar moves no date. A date you change by hand is kept. -->"""

# THE ANSWERS FILE (step 2.3). The one search box reads it.
ANSWERS_FILE = "assets/data/answers.json"

# THE LOGIN (step 5.3).
LOGIN_SETTINGS = "assets/tools/account-settings.js"   # the switch and the two public values
LOGIN_WORDS = "partials/login.html"                   # what changes in a page when the login opens
LOGIN_PRIVACY_PAGE = "privacy/index.html"             # its date moves to the day the login opened
# THE MEMBERSHIP (step 5.4).
MEMBERS_SETTINGS = "assets/tools/members-settings.js"  # the switch: the price and the link
MEMBERS_WORDS = "partials/members.html"                # what changes in a page when the membership opens
SAVING_SCRIPT = '<script src="/assets/tools/my-store.js"></script>'       # a page with this line has a Save button
LOGIN_SCRIPTS = ('<script src="/assets/tools/account-settings.js"></script>\n'
                 '<script src="/assets/tools/account.js"></script>')     # they come right after it
HISTORY_FILE = "data/shariah-history.csv"      # every Nifty 500 company, month by month
STOCK_NAMES_FILE = "data/stock-names.csv"      # old company names: old_name, symbol, note
SEARCH_WORDS_FILE = "data/search-words.csv"    # extra search words: word, means
ANSWER_BLOCK_ID = "pv-answer"                  # the id of the block each page keeps

# The words a pv-answer block may use (README.md, "Signs" and "The four rooms").
ANSWER_SIGNS = ("yes", "no", "differ", "open", "note", "none")
ANSWER_ROOMS = ("riba", "save", "invest", "zakat", "help")
ANSWER_WORDS_MIN, ANSWER_WORDS_MAX = 2, 5      # "a" is 2 to 5 words
ANSWER_QUESTION_MAX = 80                       # letters in "q"

# Pages that need no pv-answer block: nobody searches for them. (A block on
# one of them is still read.)
NO_ANSWER_NEEDED = ("404.html", "offline/index.html", "search/index.html", "start/index.html", "result/index.html",
                    "plan/index.html")

# PEOPLE ASKED (step 2.7): the file, its columns and its limits.
ASKED_FILE = "data/asked.csv"
ASKED_COLUMNS = ["slug", "question", "short_answer", "sign", "room", "full_answer", "links", "date", "video"]
ASKED_FULL_ANSWER_MAX = 120                    # words in the full answer
ASKED_FIRST_DAY = "2026-12-08"                  # the day "People asked" began (step 2.7)
ASKED_EXAMPLE_MARK = "EXAMPLE"                 # a question that starts with this is an example row
# The room names a visitor reads, and the page each one links to. The "help"
# room has no page of its own, so the group is named for what it holds.
ROOM_NAMES = {
    "riba": ("Loans & riba", "/riba/"),
    "save": ("Save & bank", "/save/"),
    "invest": ("Invest", "/invest/"),
    "zakat": ("Zakat & giving", "/zakat/"),
    "help": ("Other questions", ""),
}
ASKED_SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
# A YouTube link in any of its usual shapes; the 11 letters are the video's name.
ASKED_YOUTUBE = re.compile(
    r"^https?://(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:[^#]*&)?v=|shorts/|live/)|youtu\.be/)"
    r"([A-Za-z0-9_-]{11})(?:[&?#/].*)?$")

# SHOW THE MAP? False: the map's pages (everything under /map/) are published,
# but marked noindex, and left out of sitemap.xml and of the search box. Only
# somebody who types the address finds them. True: all of that is switched on.
# The menu, two tiles, the links on the safety pages and the app's saved pages
# are not here: README.md, "The halal map". (MAS said "show the map", 24 Dec 2026)
SHOW_THE_MAP = True

# THE HALAL MAP (step 3.1): the file, its columns and the words it may use.
PLACES_FILE = "data/places.csv"
PLACES_BY_CITY = "data/places.csv, by city"     # the same file, one item for each city
PLACES_ALL_INDIA = "data/places.csv, all India" # the same file, only what works everywhere (step 3.5)
PLACES_COLUMNS = ["slug", "name", "official_name", "type", "can_do", "about", "card_save", "card_borrow",
                  "card_get_help", "card_give", "card_invest", "works_in", "state", "city", "area", "address", "latitude",
                  "longitude", "phone", "email", "timings", "other_offices", "website", "registration_law",
                  "registration_number", "how_to_join", "cost_in_their_words", "shariah_check_as_they_say", "badge",
                  "checked_on", "checked_how", "found_on", "sources", "hidden", "database_id"]
# What each place from the database offers (step 3.5): one line for each thing,
# written by scripts/import_places.py. "database_id" says whose it is.
PLACE_SERVICES_FILE = "data/place-services.csv"
PLACE_SERVICES_COLUMNS = ["database_id", "service", "need", "name", "who_can_join", "where", "smallest_amount",
                          "largest_amount", "fee", "papers_needed", "how_to_join", "link"]
ALL_INDIA = "all India"                         # in "works_in": the place is on /map/all-india/, not on a city
ALL_INDIA_PAGE = "/map/all-india/"
NOT_WHEN_EMPTY = ("map/all-india/index.html", "members/index.html")  # pages that are not made when they would hold nothing
TAKEN_AWAY_WHEN_EMPTY = ("members/index.html",)         # and the page maker also deletes the one it made before
# THE MAP'S TWO FORMS, "Suggest a place" and "Report a problem" (step 3.2).
# False: the map pages show a plain link to /ask/ instead. Turn it to True
# only when the helper is set up (TODO.md, section 0, item 46, job 7).
MAP_FORMS_ON = False
PLACES_FIRST_DAY = "2026-12-22"                 # the day the map began (step 3.1)
PLACE_IS_HIDDEN = "data-place-is-hidden"        # the mark the templates put on a hidden place's page
PLACE_TYPES = {"cooperative": "Cooperative society", "trust": "Charity trust", "charity": "Charity",
               "company": "Company", "network": "Network of local groups", "government": "Government", "other": "Other"}
# THE FOUR NEEDS (step 3.6): the four buildings on /map/ and the city pages, in
# their order. For each: the words in can_do, the building's name, the end of
# the heading ("4 places … in Hyderabad"), the column with the card's one line,
# and the words on the card's button.
PLACE_NEEDS = {
    "save": {"can_do": "save", "name": "Save", "lead": "to save without interest", "column": "card_save", "button": "How to save there"},
    "borrow": {"can_do": "borrow", "name": "Borrow", "lead": "to borrow without interest", "column": "card_borrow", "button": "How to borrow there"},
    "help": {"can_do": "get help", "name": "Get help", "lead": "to get help", "column": "card_get_help", "button": "How to get help"},
    "give": {"can_do": "give", "name": "Give", "lead": "to give", "column": "card_give", "button": "How to give"},
}
# Investing has no building: it is only on /map/all-india/ (step 3.5).
ALL_NEEDS = {**PLACE_NEEDS,
             "invest": {"can_do": "invest", "name": "Invest", "lead": "to invest", "column": "card_invest", "button": "How to invest"}}
WHICH_CITY = "Which city are you in?"           # the heading of /map/ before a city is chosen
FIRST_NEED = "help"                             # the building that is on when the page opens
CARD_LINE_MAX = 110                             # letters: a longer card line makes the cards uneven
PLACE_TINTS = ["green", "gold", "sky"]          # the colours behind a place's two letters, in turn
# Each badge: the short key site.css uses, and the words before its date.
PLACE_BADGES = {check_places.REGISTERED: ("registered", "Checked"),
                check_places.LISTED: ("listed", "Found online"),
                check_places.VISITED: ("visited", "Visited")}
# Words that would turn a listing into praise or a promise (CLAUDE.md, "Never" 2 and 4).
PLACE_WORDS_NOT_ALLOWED = ["best", "recommend", "assured", "top rated", "trusted", "insured", "fixed profit"]
# "bank" in words about a cooperative (CLAUDE.md, "Never" 4). A "bank cheque" is only a paper to bring.
CALLED_A_BANK = re.compile(r"\bbank(?!\s+(?:cheque|transfer|account|passbook|statement)s?\b)", re.I)

# THE MISSING LIST (step 3.3): the file and its columns.
MISSING_FILE = "data/missing.csv"
MISSING_PAGE = "/map/missing/"
MISSING_COLUMNS = ["slug", "name", "means", "question", "short_answer", "room", "search_words", "true_today",
                   "meanwhile", "meanwhile_link", "checked_on", "source_1", "source_1_link", "source_2", "source_2_link"]

# The 28 states and 8 union territories, so a wrong spelling in data/places.csv
# is caught before it makes a page of its own.
INDIA_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
    "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
]
# The list the city box reads (step 3.6), written by the page maker.
CITIES_FILE = "assets/data/map-cities.json"
# Where the towns of India are (24 Dec 2026), so the map can find the city
# nearest to a visitor, and the city box knows a town that has no place yet.
INDIA_CITIES_FILE = "data/india-cities.csv"
INDIA_CITIES_COLUMNS = ["name", "state", "other_name", "latitude", "longitude"]

# What to tell someone who has not installed Jinja2.
JINJA_HELP = ("Jinja2 is not installed, and a page is made from data. Install it once "
              "(on Windows):  py -m pip install -r requirements.txt   "
              "(on Mac or Linux:  python3 -m pip install -r requirements.txt)")


# ==========================================================================
# WHAT WENT WRONG — every problem is collected here and printed together.
# Shows on: nothing a visitor sees. It is what you read in the window.
# ==========================================================================

problems = []   # each one: a sentence saying what is wrong and where
notes = []      # things to know, that stop nothing
records_read = {}   # each data file's lines, once read: {file: lines}


class Stop(Exception):
    """Something is wrong that makes it pointless to go on. The words of
    the exception say what, in plain English."""


# ==========================================================================
# READING AND WRITING FILES — a file keeps its own line breaks.
# Windows may use two characters for a line break (\r\n), Mac and Linux
# one (\n). Inside this script every line break is one \n; a file is
# written back with the kind it already had, so a page that does not
# change is never touched.
# ==========================================================================

def read_page(path):
    """A file's text, with every line break turned into \\n, and the line
    break the file really uses."""
    raw = path.read_bytes().decode("utf-8")
    line_break = "\r\n" if "\r\n" in raw else "\n"
    return raw.replace("\r\n", "\n"), line_break


def write_page(path, text, line_break):
    """Writes a file with the line break it should have."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(text.replace("\n", line_break).encode("utf-8"))


# ==========================================================================
# THE PARTIALS — the one copy of the header, of the footer and of the bottom bar.
# Shows on: every page (the header at the top, the footer at the bottom, the
# bottom bar on a phone only).
# ==========================================================================

def start_line(name):
    return "<!-- " + name + " START -->"


def end_line(name):
    return "<!-- " + name + " END -->"


def read_partials():
    """The text of partials/header.html, partials/footer.html and
    partials/bottom-bar.html, as {"HEADER": text, "FOOTER": text,
    "BOTTOM BAR": text}. The line breaks around the text are
    dropped (an editor adds one at the end when you save); the text itself
    is copied exactly."""
    partials = {}
    for name, rel_file in SHARED_PARTS:
        path = SITE / rel_file
        if not path.is_file():
            raise Stop(f"{rel_file} is missing. It holds the one copy of the {name.lower()}.")
        text, _ = read_page(path)
        # (Some editors put an invisible mark, a BOM, at the very start of a
        # file. It is taken off here.)
        text = text.lstrip("\ufeff").strip("\n")
        if not text.strip():
            raise Stop(f"{rel_file} is empty.")
        if start_line(name) in text or end_line(name) in text:
            raise Stop(f"{rel_file} has a marker comment inside it. Only a page has those: "
                       f"the partial is what goes between them.")
        partials[name] = text
    return partials


def without_shared_parts(text):
    """The page's text with its header, its footer and its bottom bar left
    out (everything between each START line and END line). What is left is
    the page's own words. It tells whether a page's words changed, because a
    new header, footer or bottom bar is not that."""
    lines = text.split("\n")
    for name, _ in SHARED_PARTS:
        starts = [i for i, line in enumerate(lines) if line.strip() == start_line(name)]
        ends = [i for i, line in enumerate(lines) if line.strip() == end_line(name)]
        if len(starts) == 1 and len(ends) == 1 and starts[0] < ends[0]:
            del lines[starts[0] + 1:ends[0]]
    return "\n".join(lines)


def put_partials_in(text, partials, rel_path):
    """The page's text with the header, the footer and the bottom bar
    replaced by the partials: everything between the START line and the
    END line of each pair. Raises Stop if the page does not have exactly one of each line."""
    lines = text.split("\n")
    for name, _ in SHARED_PARTS:
        starts = [i for i, line in enumerate(lines) if line.strip() == start_line(name)]
        ends = [i for i, line in enumerate(lines) if line.strip() == end_line(name)]
        if len(starts) != 1 or len(ends) != 1 or ends[0] < starts[0]:
            raise Stop(f"{rel_path} needs exactly one line {start_line(name)} and, after it, exactly "
                       f"one line {end_line(name)}, each on a line of its own, around the "
                       f"{name.lower()} (see _template.html). It has {len(starts)} START "
                       f"line{'s' if len(starts) != 1 else ''} and {len(ends)} END line{'s' if len(ends) != 1 else ''}.")
        lines[starts[0] + 1:ends[0]] = partials[name].split("\n")
    return "\n".join(lines)


# ==========================================================================
# PAGES MADE FROM DATA — one template + one data file -> many pages.
# Shows on: the pages in the list at the top: /asked/, /map/ and the pages under them.
# A data file is a JSON list, or a CSV that has its own reader (DATA_READERS,
# below: data/asked.csv and data/places.csv). An address with {slug} in it makes one
# page for each item; an address without makes ONE page out of all of them.
# ==========================================================================

def read_records(data_file):
    """The items in a data file: a JSON list, one item for each page. A CSV
    file is read by its own reader (DATA_READERS)."""
    if data_file in DATA_READERS:
        return DATA_READERS[data_file]()
    path = SITE / data_file
    if not path.is_file():
        raise Stop(f"{data_file} is missing (the list PAGES_FROM_DATA, at the top of "
                   f"scripts/build_site.py, names it).")
    try:
        records = json.loads(path.read_text(encoding="utf-8-sig"))
    except json.JSONDecodeError as problem:
        raise Stop(f"{data_file} is not valid JSON ({problem.msg}, line {problem.lineno}). "
                   f"Look for a missing comma, quote or bracket there.")
    if not isinstance(records, list) or not all(isinstance(item, dict) for item in records):
        raise Stop(f'{data_file} must be a list of items, one for each page, each written '
                   f'like {{"slug": "tcs", "name": "TCS"}}.')
    return records


def jinja_environment():
    """Jinja2, ready to read templates from the site folder. Loaded only
    now, so a site with no page made from data needs nothing installed."""
    try:
        import jinja2
    except ImportError:
        raise Stop(JINJA_HELP)
    environment = jinja2.Environment(
        loader=jinja2.FileSystemLoader(str(SITE)),
        autoescape=jinja2.select_autoescape(),     # a "&" in the data becomes &amp;
        undefined=jinja2.StrictUndefined,          # a name missing in the data is an error, not a blank
        keep_trailing_newline=True,
    )
    # A long email may go on to a second line, but only after its "@".
    environment.filters["break_after_at"] = lambda email: jinja2.utils.markupsafe.escape(email).replace("@", jinja2.utils.markupsafe.Markup("@<wbr>"))
    environment.globals["map_forms_key"] = map_forms_key()     # every template may ask "are the forms on?"
    environment.globals["show_the_map"] = SHOW_THE_MAP      # the map's templates ask for it
    environment.globals["all_india_page"] = all_india_page  # and for the page "Works all over India", if there is one
    return environment, jinja2


def make_pages_from_data(partials):
    """Every page in PAGES_FROM_DATA, ready: {page: its text}."""
    made = {}
    if not PAGES_FROM_DATA:
        return made
    environment, jinja2 = jinja_environment()
    records_of = records_read            # each data file is read once, even if two lines use it
    for template_file, data_file, where in PAGES_FROM_DATA:
        if data_file not in records_of:
            records_of[data_file] = read_records(data_file)
        records = records_of[data_file]

        # An address with no {slug}: ONE page, made from ALL the items.
        if "{" not in where:
            if not records and where in NOT_WHEN_EMPTY:
                continue
            extras = LIST_PAGE_EXTRAS.get(data_file, lambda items: {})(records)
            try:
                text = environment.get_template(template_file).render(items=records, **extras)
                text = MADE_BY + "\n" + text
                made[where] = put_partials_in(text, partials, f"{template_file} (for {where})")
            except jinja2.TemplateError as problem:
                problems.append(f"{template_file}, for {where}: {problem}")
            except Stop as problem:
                problems.append(str(problem))
            continue

        # An address with {slug}: one page for each item.
        for number, record in enumerate(records, start=1):
            label = f"item {number} of {data_file}"
            try:
                rel_path = where.format(**record)
            except (KeyError, IndexError) as missing:
                problems.append(f"{label}: the address {where} needs {missing}, which the item does not have.")
                continue
            if rel_path.startswith(("/", "\\")) or ".." in rel_path.split("/") or not rel_path.endswith(".html"):
                problems.append(f"{label}: the address {rel_path} must be a path inside the site "
                                f"folder that ends in .html, like company/tcs/index.html.")
                continue
            if rel_path in made:
                problems.append(f"{label}: {rel_path} is made twice. Give each item its own address.")
                continue
            if check_site.is_ignored(rel_path):
                problems.append(f"{label}: {rel_path} would not go live, because .assetsignore keeps it off the site.")
                continue
            try:
                text = environment.get_template(template_file).render(**record)
                text = MADE_BY + "\n" + text
                made[rel_path] = put_partials_in(text, partials, f"{template_file} (for {rel_path})")
            except jinja2.TemplateError as problem:
                problems.append(f"{template_file}, for {label}: {problem}")
            except Stop as problem:
                problems.append(str(problem))
    return made


# ==========================================================================
# PEOPLE ASKED — data/asked.csv -> /asked/ and /asked/<slug>/ (step 2.7).
# Shows on: /asked/ (every question, grouped by room) and one page for each
# question. The templates are templates/asked.html and
# templates/asked-index.html.
#
# Each line of data/asked.csv is one question I answered:
#   slug          the page's address: small letters, numbers and "-"
#   question      the question, rewritten with no names and no personal
#                 detail (the most is 80 letters: it is what the one
#                 search box shows)
#   short_answer  the answer in 2 to 5 words
#   sign          yes, no, differ, open, note or none
#   room          riba, save, invest, zakat or help
#   full_answer   up to 120 words, simple English, no ruling of our own;
#                 where scholars differ, both views. A "|" starts a new
#                 paragraph
#   links         our own pages it leans on, like  /zakat/gold/ /zakat-calculator/
#                 (at least one: a Shariah point is only as good as the
#                 page that holds its sources)
#   date          the day I answered, like 2026-12-08
#   video         a YouTube link (optional)
# Every problem in the file is collected and printed with its line number.
# Every page made from a line also keeps a pv-answer block, so the one box
# finds each question (work_out_answers reads it like any other page's).
# ==========================================================================

def read_one_page_label(rel_path):
    """What to call one of our own pages in a link: the question in its
    pv-answer block, else its <title>. None if the page can't be read."""
    path = SITE / rel_path
    if not path.is_file():
        return None
    text, _ = read_page(path)
    block = ANSWER_BLOCK.search(text)
    if block:
        try:
            data = json.loads(block.group(1))
            if isinstance(data, dict) and isinstance(data.get("q"), str) and data["q"].strip():
                return data["q"].strip()
        except json.JSONDecodeError:
            pass
    title = re.search(r"<title>(.*?)</title>", text, re.S)
    return re.sub(r"\s+", " ", title.group(1)).strip() if title else None


def shorten_words(text, most):
    """The text cut at a space to at most `most` letters, with "…" if cut."""
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= most:
        return text
    return text[:most - 1].rsplit(" ", 1)[0].rstrip(",;:. ") + "…"


def read_asked_rows():
    """The rows of data/asked.csv, checked and made ready for the templates:
    a list, newest first. Anything wrong is added to `problems`, with the
    line it is on. (A file with only its header row gives an empty list.)"""
    lines = read_csv_table(ASKED_FILE, ASKED_COLUMNS)
    own_pages = {check_site.page_address(page): page for page in check_site.published_pages()}
    asked_slugs = {row["slug"]: row["question"] for _, row in lines}
    today = datetime.date.today()
    rows, seen = [], set()

    for line, row in lines:
        where = f"{ASKED_FILE}, line {line}"
        before = len(problems)

        # The slug: the page's address.
        slug = row["slug"]
        if not ASKED_SLUG.match(slug):
            problems.append(f'{where}: slug "{slug}" must be small letters, numbers and "-" only, like "epf-interest".')
        elif slug in seen:
            problems.append(f'{where}: slug "{slug}" is there twice. Each question needs its own.')
        seen.add(slug)

        # The question and the short answer: the same limits as the one box.
        question, short = row["question"], row["short_answer"]
        if not question:
            problems.append(f"{where}: the question is empty.")
        elif len(question) > ANSWER_QUESTION_MAX:
            problems.append(f"{where}: the question is {len(question)} letters; the most is {ANSWER_QUESTION_MAX}. Say it shorter.")
        count = len(short.split())
        if not ANSWER_WORDS_MIN <= count <= ANSWER_WORDS_MAX:
            problems.append(f"{where}: short_answer is {count} word{'s' if count != 1 else ''}; it must be "
                            f"{ANSWER_WORDS_MIN} to {ANSWER_WORDS_MAX}.")
        if row["sign"] not in ANSWER_SIGNS:
            problems.append(f'{where}: sign must be one of {", ".join(ANSWER_SIGNS)} (it is "{row["sign"]}").')
        if row["room"] not in ANSWER_ROOMS:
            problems.append(f'{where}: room must be one of {", ".join(ANSWER_ROOMS)} (it is "{row["room"]}").')

        # The full answer: paragraphs split by "|" (or a line break in the cell).
        paragraphs = [part.strip() for part in re.split(r"\||\n", row["full_answer"]) if part.strip()]
        words = sum(len(part.split()) for part in paragraphs)
        if not paragraphs:
            problems.append(f"{where}: full_answer is empty.")
        elif words > ASKED_FULL_ANSWER_MAX:
            problems.append(f"{where}: full_answer is {words} words; the most is {ASKED_FULL_ANSWER_MAX}.")

        # The house rules for the words (CLAUDE.md "Never" 1 and 2).
        shown = " ".join([question, short] + paragraphs)
        for _, match in check_site.find_phrases(shown, check_site.BANNED_NAMES):
            problems.append(f'{where}: it names "{match.group(0)}". Never name a school of thought, council or '
                            f'board: say "a fatwa" or "scholars".')
        for _, match in check_site.find_phrases(shown, check_site.ADVICE_WORDS):
            problems.append(f'{where}: it uses the advice words "{match.group(0)}". We explain, calculate and compare facts.')

        # The links: only our own pages, each one real.
        links = []
        addresses = row["links"].split()
        if not addresses:
            problems.append(f"{where}: links is empty. Name at least one of our pages the answer comes from, "
                            f"like /zakat/gold/ (its Sources part holds the proof).")
        for address in addresses:
            if address.startswith("/asked/") and address.endswith("/") and address[len("/asked/"):-1] in asked_slugs:
                label = asked_slugs[address[len("/asked/"):-1]]
            elif address in own_pages:
                label = read_one_page_label(own_pages[address])
            else:
                label = None
            if label is None:
                problems.append(f"{where}: {address} is not a page of this site. Write the address the way sitemap.xml "
                                f"does, like /zakat/gold/ (with the slashes, no purevesting.com in front).")
            else:
                links.append({"href": address, "label": label})

        # The date.
        try:
            date = datetime.date.fromisoformat(row["date"])
            if date > today + datetime.timedelta(days=1):
                problems.append(f"{where}: the date {row['date']} is in the future.")
        except ValueError:
            date = None
            problems.append(f'{where}: date must be like 2026-12-08 (year-month-day); it is "{row["date"]}".')

        # The video (optional): a YouTube link, shown as a picture that links to it.
        video = None
        if row["video"]:
            found = ASKED_YOUTUBE.match(row["video"])
            if not found:
                problems.append(f"{where}: video must be a YouTube link, like https://www.youtube.com/watch?v=… "
                                f"(or leave it empty).")
            else:
                kind = "shorts/" if "/shorts/" in row["video"] else "watch?v="
                video = {"id": found.group(1), "url": f"https://www.youtube.com/{kind}{found.group(1)}",
                         "picture": f"https://i.ytimg.com/vi/{found.group(1)}/hqdefault.jpg"}

        if len(problems) > before or date is None:
            continue

        room_name, room_url = ROOM_NAMES[row["room"]]
        example = question.upper().startswith(ASKED_EXAMPLE_MARK)
        rows.append({
            "slug": slug,
            "line": line,
            "url": f"/asked/{slug}/",
            "question": question,
            "short_answer": short,
            "sign": row["sign"],
            "room": row["room"],
            "room_name": room_name,
            "room_url": room_url,
            "paragraphs": paragraphs,
            "links": links,
            "date_iso": date.isoformat(),
            "date_text": f"{date.day} {date.strftime('%B')} {date.year}",
            "video": video,
            "example": example,
            # What the search box keeps for this question (the same parts every
            # page keeps). Its one extra search word is "asked", so typing
            # "asked" lists them. The question's own words find it too. It
            # gets no other extra words on purpose: the box ranks a word in a
            # page's "words" above a word in a question, so a question about
            # EPF never ranks above the EPF page itself.
            "pv_answer": {"q": question, "a": short, "sign": row["sign"], "room": row["room"],
                          "words": ["asked"]},
            # What Google and a shared link show.
            "title": shorten_words(question, check_site.TITLE_MAX),
            "description": shorten_words(f"{short}. {paragraphs[0]}" if paragraphs else short, check_site.DESCRIPTION_MAX),
        })

    if any(row["example"] for row in rows):
        notes.append(f"{ASKED_FILE} still has example rows (a question that starts with {ASKED_EXAMPLE_MARK}). "
                     f"Delete those lines, and their folders under asked/, before the site goes live.")
    # Newest first; on the same day, the line lower down the file counts as newer.
    rows.sort(key=lambda row: (row["date_iso"], row["line"]), reverse=True)
    return rows


def asked_rooms(rows):
    """The list page's groups: [{name, url, key, rows}], in the rooms' own
    order (riba, save, invest, zakat, help), leaving out a room with no
    question. Each group's rows stay newest first."""
    groups = []
    for key in ANSWER_ROOMS:
        in_room = [row for row in rows if row["room"] == key]
        if in_room:
            groups.append({"key": key, "name": ROOM_NAMES[key][0], "url": ROOM_NAMES[key][1], "rows": in_room})
    # The dates the list page tells Google. An empty list uses the day the
    # section began, so the page never changes by itself.
    dates = sorted(row["date_iso"] for row in rows)
    return {"rooms": groups,
            "first_date": dates[0] if dates else ASKED_FIRST_DAY,
            "last_date": dates[-1] if dates else ASKED_FIRST_DAY}


# ==========================================================================
# THE HALAL MAP — data/places.csv -> /map/, /map/<state>/<city>/ and
# /map/place/<name>/ (step 3.1).
# Shows on: those pages. The templates are templates/map.html,
# templates/map-city.html, templates/map-place.html, and the parts they
# share, templates/map-parts.html.
#
# What each column means is in README.md, "How to add a place". A "|" in a
# cell starts a new paragraph. The badge is set by scripts/check_places.py.
# ==========================================================================

def map_forms_key():
    """The key of the human check (Cloudflare Turnstile) for the map's two
    forms: the same one the Ask form has, read from ask/index.html. Empty
    while the forms are off."""
    if not MAP_FORMS_ON:
        return ""
    ask_page, _ = read_page(SITE / "ask/index.html")
    found = re.search(r'data-turnstile-key="([^"]+)"', ask_page)
    if not found or "PASTE" in found.group(1):
        problems.append("MAP_FORMS_ON is True, but the Turnstile site key is not in ask/index.html yet "
                        "(TODO.md, item 46). Without it the forms cannot work.")
        return ""
    privacy_page, _ = read_page(SITE / "privacy/index.html")
    if 'id="map-forms"' not in re.sub(r"<!--.*?-->", "", privacy_page, flags=re.S):
        problems.append('MAP_FORMS_ON is True, but the card "The map\'s forms" on privacy/index.html is still '
                        "inside comment marks. Take the two marks away first.")
        return ""
    return found.group(1)


def split_cell(text, mark="|"):
    """"one | two" -> ["one", "two"]."""
    return [part.strip() for part in text.split(mark) if part.strip()]


def make_slug(text):
    """"Andhra Pradesh" -> "andhra-pradesh"."""
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def read_day(text):
    """A date written 2026-12-22, or 22-12-2026 the way Excel in India saves
    it. None if it is neither."""
    text = re.sub(r"^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$",
                  lambda m: f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}", text)
    try:
        return datetime.date.fromisoformat(text)
    except ValueError:
        return None


def day_in_words(day):
    return f"{day.day} {day.strftime('%B')} {day.year}"


def day_short(day):
    return f"{day.day} {day.strftime('%b')} {day.year}"


def two_letters(name):
    """The two letters in the small square on a place's card: the first
    letters of its first two words, or of its one word.
    "Helping Hand Foundation" -> "HH", "FEED" -> "FE"."""
    words = [word for word in re.findall(r"[^\W_]+", re.sub(r"['’]s\b", "", name)) if word.lower() not in ("the", "of", "and", "for")] or [name]
    return (words[0][0] + words[1][0]).upper() if len(words) > 1 else words[0][:1].upper() + words[0][1:2]


def short_area(area):
    """A long list of areas, cut for the card: "A, B, C, D" -> "A, B and 2 more"."""
    parts = split_cell(area, ",")
    return area if len(parts) < 4 else f"{parts[0]}, {parts[1]} and {len(parts) - 2} more"


def maps_link(row):
    """The "Open in Google Maps" link: the exact spot if the sheet has it,
    else a search for the address (or the name) and the city. A government
    scheme with no address is not a spot on a map, so it gets no link."""
    if not row["address"] and not row["latitude"] and (row["type"] == "government" or row["works_in"]):
        return ""
    if row["latitude"]:
        query = f"{row['latitude']},{row['longitude']}"
    else:
        query = f"{row['name']}, {row['address'] or row['area']}, {row['city']}, {row['state']}"
    return "https://www.google.com/maps/search/?" + urlencode({"api": "1", "query": query})


def read_place_sources(cell):
    """"The branches https://… | News report https://… 2026-12-24" ->
    [{label, href, iso, text}], or None when a piece has no words or no link.
    The day at the end may be left out: then the page prints found_on."""
    found = []
    for piece in split_cell(cell):
        match = re.match(r"^(\S.*?)\s+(https?://\S+)(?:\s+(\d{4}-\d{2}-\d{2}))?$", piece)
        day = read_day(match.group(3)) if match and match.group(3) else None
        if not match or (match.group(3) and not day):
            return None
        found.append({"label": match.group(1), "href": match.group(2),
                      "iso": day.isoformat() if day else "", "text": day_in_words(day) if day else ""})
    return found


def read_steps(text):
    """"1) Fill the form.|2) Pay." -> (["Fill the form.", "Pay."], []): numbered
    pieces are steps, the others stay paragraphs."""
    pieces = split_cell(text)
    if len(pieces) > 1 and all(re.match(r"^\d\)\s", piece) for piece in pieces):
        return [piece[2:].strip() for piece in pieces], []
    return [], pieces


@lru_cache(maxsize=1)
def read_place_services():
    """What each place from the database offers: {database_id: [service, …]},
    from data/place-services.csv (step 3.5). No file: nothing."""
    if not (SITE / PLACE_SERVICES_FILE).is_file():
        return {}
    services = {}
    for line, row in read_csv_table(PLACE_SERVICES_FILE, PLACE_SERVICES_COLUMNS):
        wrong = []
        if not row["database_id"] or not row["name"]:
            wrong.append("database_id and name must not be empty.")
        if row["need"] not in ALL_NEEDS:
            wrong.append(f'need must be one of {", ".join(ALL_NEEDS)} (it is "{row["need"]}").')
        if row["link"] and not re.match(r"^https?://\S+$", row["link"]):
            wrong.append("link must start with https:// (or be empty).")
        wrong += wrong_words(" ".join(row[column] for column in PLACE_SERVICES_COLUMNS if column not in ("database_id", "service", "link")))
        problems.extend(f"{PLACE_SERVICES_FILE}, line {line}: {sentence}" for sentence in wrong)
        how_steps, how = read_steps(row["how_to_join"])
        services.setdefault(row["database_id"], []).append({**row, "how_steps": how_steps, "how": how})
    return services


def is_their_site(link, website):
    """Is this link on the place's own website, or a government one? If not
    (a newspaper, a guide), the page may not call it "their website"."""
    host, own = (urlsplit(address).netloc.lower().removeprefix("www.") for address in (link, website))
    return host.endswith((".gov.in", ".nic.in")) or bool(own) and (host == own or host.endswith("." + own))


def wrong_words(shown):
    """What the house rules do not allow in the words of a place, in sentences."""
    return ([f'it names "{match.group(0)}". Say "scholars" instead.'
             for _, match in check_site.find_phrases(shown, check_site.BANNED_NAMES)]
            + [f'it says "{match.group(0)}". The map lists facts: no praise and no promise.'
               for _, match in check_site.find_phrases(shown, check_site.ADVICE_WORDS + PLACE_WORDS_NOT_ALLOWED)])


@lru_cache(maxsize=1)      # read once, though two lines of PAGES_FROM_DATA need it
def read_places():
    """The rows of data/places.csv, checked and made ready for the
    templates, in A to Z order. Anything wrong is added to `problems`."""
    places, seen = [], set()
    today = datetime.date.today()
    for line, row in read_csv_table(PLACES_FILE, PLACES_COLUMNS):
        wrong = []

        everywhere = row["works_in"] == ALL_INDIA
        needed = ("slug", "name", "type", "can_do", "badge", "found_on", "sources") + (() if everywhere else ("state", "city"))
        for column in needed:
            if not row[column]:
                wrong.append(f"{column} is empty.")
        if row["works_in"] and not everywhere:
            wrong.append(f'works_in is "{ALL_INDIA}" or empty (it is "{row["works_in"]}").')
        if row["slug"] and not ASKED_SLUG.match(row["slug"]):
            wrong.append(f'slug "{row["slug"]}" must be small letters, numbers and "-" only.')
        if row["slug"] in seen:
            wrong.append(f'slug "{row["slug"]}" is there twice. Each place needs its own.')
        seen.add(row["slug"])
        if row["type"] not in PLACE_TYPES:
            wrong.append(f'type must be one of {", ".join(PLACE_TYPES)} (it is "{row["type"]}").')
        if row["state"] and row["state"] not in INDIA_STATES:
            wrong.append(f'the state "{row["state"]}" ({row["city"]}) is not one of India\'s states and union '
                         f"territories. Check the spelling.")
        actions = split_cell(row["can_do"].lower(), ";")
        may_do = [need["can_do"] for need in (ALL_NEEDS if everywhere else PLACE_NEEDS).values()]
        for action in actions:
            if action not in may_do:
                wrong.append(f'can_do may hold {", ".join(may_do)}, with ";" between them (it has "{action}").')
        for need in ALL_NEEDS.values():
            line_length = len(row[need["column"]])
            if line_length > CARD_LINE_MAX:
                wrong.append(f'{need["column"]} is {line_length} letters long; the most is {CARD_LINE_MAX}.')
            if line_length and need["can_do"] not in actions:
                wrong.append(f'{need["column"]} has words, but can_do does not say "{need["can_do"]}".')

        # The badge and its dates.
        if row["badge"] not in PLACE_BADGES:
            wrong.append(f'badge must be one of: {" / ".join(PLACE_BADGES)} (it is "{row["badge"]}").')
        days = {}
        for column in ("checked_on", "found_on"):
            days[column] = read_day(row[column]) if row[column] else None
            if row[column] and not days[column]:
                wrong.append(f'{column} must be like 2026-12-22 (it is "{row[column]}").')
            elif days[column] and days[column] > today + datetime.timedelta(days=1):
                wrong.append(f"{column} {row[column]} is in the future.")
        if row["badge"] in (check_places.REGISTERED, check_places.VISITED) and not row["checked_on"]:
            wrong.append(f'the badge "{row["badge"]}" needs its date in checked_on.')

        # The links and the spot on the map.
        if row["website"] and not re.match(r"^https?://\S+$", row["website"]):
            wrong.append("website must start with https:// (or be empty).")
        if bool(row["latitude"]) != bool(row["longitude"]):
            wrong.append("latitude and longitude go together: fill both, or neither.")
        for column in ("latitude", "longitude"):
            if row[column] and not re.match(r"^\d{1,2}\.\d+$", row[column]):
                wrong.append(f'{column} must be a number like 17.3850 (it is "{row[column]}").')
        sources = read_place_sources(row["sources"])
        if sources is None:
            wrong.append('sources must be like: The branches https://… | News report, 18 July 2017 https://… 2026-12-24')

        # The house rules, for every word a visitor will read.
        shown = " ".join([row[c] for c in PLACES_COLUMNS if c not in ("sources", "website", "slug", "email")]
                         + [source["label"] for source in sources or []])
        wrong += wrong_words(shown)
        about_it = " ".join(row[c] for c in PLACES_COLUMNS if c not in ("sources", "website", "slug", "email", "address", "other_offices"))
        if row["type"] == "cooperative" and CALLED_A_BANK.search(about_it):      # (a street may be called Bank Road)
            wrong.append('it says "bank". Never call a cooperative a bank.')

        if wrong:
            problems.extend(f"{PLACES_FILE}, line {line}: {sentence}" for sentence in wrong)
            continue

        badge_key, date_words = PLACE_BADGES[row["badge"]]
        cooperative = row["type"] == "cooperative"
        about = split_cell(row["about"])
        # The day under a card: for a badge, the day of the check; without
        # one, the day the place was found.
        badge_day = days["found_on"] if badge_key == "listed" else days["checked_on"]
        # What a visitor can do there, one entry for each need it fits: the
        # card's line (else the first sentence of "about") and its button.
        needs = [{"key": key, "name": need["name"], "line": row[need["column"]] or (about[0] if about else ""),
                  "button": "How to join" if cooperative else need["button"]}
                 for key, need in ALL_NEEDS.items() if need["can_do"] in actions]
        # Where it is: its city's page, or the page for all of India.
        city = "all over India" if everywhere else row["city"]
        city_page = ALL_INDIA_PAGE if everywhere else f"/map/{make_slug(row['state'])}/{make_slug(row['city'])}/"
        in_words = f"{row['name']}, {city}"
        # What it offers, one by one, and how to join when it is the same for all.
        services = read_place_services().get(row["database_id"], []) if row["database_id"] else []
        services = [{**one, "their_site": is_their_site(one["link"], row["website"])} for one in services]
        join_steps, how_to_join = read_steps(row["how_to_join"])
        joined = row["type"] in ("cooperative", "network")
        other_name = row["official_name"] if row["official_name"] != row["name"] else ""
        places.append({
            "slug": row["slug"], "url": f"/map/place/{row['slug']}/", "name": row["name"],
            # Anything written in "hidden" takes the place off the map (step 3.2).
            "hidden": bool(row["hidden"]),
            "official_name": row["official_name"] or row["name"], "kind": PLACE_TYPES[row["type"]],
            "cooperative": cooperative,
            "needs": needs, "need_keys": [need["key"] for need in needs], "about": about,
            "letters": two_letters(row["name"]), "short_area": short_area(row["area"]),
            "state": row["state"], "city": city, "city_url": city_page, "area": row["area"], "everywhere": everywhere,
            "address": row["address"], "maps_url": maps_link(row),
            "timings": row["timings"], "other_offices": split_cell(row["other_offices"]), "services": services,
            "phones": [{"text": phone, "href": "tel:" + re.sub(r"[^\d+]", "", phone)} for phone in split_cell(row["phone"], ";")],
            "emails": split_cell(row["email"], ";"), "website": row["website"],
            "website_name": re.sub(r"^https?://(?:www\.)?|/$", "", row["website"]),
            "registration_law": row["registration_law"], "registration_number": row["registration_number"],
            # A society is joined; a charity is reached.
            "join_words": "How to join" if joined else "How to reach them", "joined": joined,
            "join_steps": join_steps, "how_to_join": how_to_join, "cost": split_cell(row["cost_in_their_words"]),
            "shariah_check": split_cell(row["shariah_check_as_they_say"]),
            # "Listed" is no badge on the page: only the line with its date shows.
            "badge": "" if badge_key == "listed" else row["badge"], "badge_key": badge_key,
            "badge_date": f"{date_words} {day_short(badge_day)}",
            # What the public lists show: only what was found, never what was not.
            "checked_how": "" if badge_key == "listed" else row["checked_how"],
            "checked_iso": days["checked_on"].isoformat() if days["checked_on"] else "",
            "found_iso": days["found_on"].isoformat(), "found_text": day_in_words(days["found_on"]),
            "changed_iso": max(day for day in days.values() if day).isoformat(),
            "sources": sources,
            # The search box: never the sign of a "yes", because a badge is not a ruling.
            "pv_answer": {"q": shorten_words(in_words, ANSWER_QUESTION_MAX),
                          "a": row["badge"].replace(" ·", ",") if badge_key != "listed" else "See what they do", "sign": "none",
                          "room": "save" if joined else "invest" if "invest" in actions else "zakat",
                          "words": ["halal map"] + ([other_name.lower()] if other_name else [])},
            "title": shorten_words(in_words, check_site.TITLE_MAX),
            "description": shorten_words(f"{row['name']}{', ' if everywhere else ' in '}{city}: what you can do there, "
                                         f"and how to reach them.", check_site.DESCRIPTION_MAX),
        })
    places.sort(key=lambda place: place["name"].lower())
    # The colour behind a place's two letters goes round inside its city, so
    # neighbours differ.
    in_city = {}
    for place in places:
        number = in_city.get(place["city_url"], 0)
        place["tint"] = PLACE_TINTS[number % len(PLACE_TINTS)]
        in_city[place["city_url"]] = number + (0 if place["hidden"] else 1)
    return places


def places_in_words(number):
    """1 -> "1 place", 5 -> "5 places". Nothing for 0: the site never says
    "0 places" (MAS, 24 Dec 2026)."""
    return f"{number} place{'' if number == 1 else 's'}" if number else ""


def need_heading(key, number, total, city):
    """The heading over the cards. The same words as headingFor in
    assets/calc/map.js; tests/map.test.js compares the two."""
    if number:
        return f"{places_in_words(number)} {PLACE_NEEDS[key]['lead']} in {city}"
    return f"Nothing found {PLACE_NEEDS[key]['lead']} in {city} yet" if total else "Nothing found here yet"


def first_need(places):
    """The building that is on when a city opens: FIRST_NEED if the city has
    it, else the need with the most places."""
    numbers = {key: sum(1 for place in places if key in place["need_keys"]) for key in PLACE_NEEDS}
    return FIRST_NEED if numbers[FIRST_NEED] or not places else max(numbers, key=numbers.get)


def read_place_cities():
    """One item for each city in data/places.csv, with the places it shows
    (a hidden place is left out; its city keeps its page)."""
    groups = {}
    for place in read_places():
        if place["everywhere"]:
            continue                       # it is on /map/all-india/ (step 3.5)
        groups.setdefault((place["state"], place["city"]), []).append(place)
    cities = []
    for (state, city), all_places in sorted(groups.items()):
        places = [place for place in all_places if not place["hidden"]]
        # The four buildings: how many places each has here, and the heading.
        needs = []
        for key, need in PLACE_NEEDS.items():
            number = sum(1 for place in places if key in place["need_keys"])
            needs.append({"key": key, "name": need["name"], "number": number, "count": places_in_words(number),
                          "heading": need_heading(key, number, len(places), city)})
        cities.append({
            "state": state, "city": city, "state_slug": make_slug(state), "city_slug": make_slug(city),
            "url": all_places[0]["city_url"], "places": places, "needs": needs, "first_need": first_need(places),
            "first_day": min(place["found_iso"] for place in all_places),
            "changed_iso": max(place["changed_iso"] for place in all_places),
            "pv_answer": {"q": f"Halal money places in {city}",
                          "a": f"{places_in_words(len(places))} listed" if places else "Nothing listed yet", "sign": "none",
                          "room": "save", "words": [city.lower(), state.lower(), "near me", "halal map"]},
        })
    return cities


def all_india_places():
    """The places that work all over India, and are not hidden."""
    return [place for place in read_places() if place["everywhere"] and not place["hidden"]]


def all_india_page():
    """The address of the page "Works all over India", or "" while no place in
    the CSV works everywhere: then there is no such page and no tile."""
    return ALL_INDIA_PAGE if all_india_places() else ""


def read_all_india():
    """One item for each need that has a place working all over India: the
    place is in every group it fits (step 3.5)."""
    groups = []
    for key, need in ALL_NEEDS.items():
        rows = [{"url": place["url"], "name": place["name"], "slug": place["slug"], "cooperative": place["cooperative"],
                 "line": next(one["line"] for one in place["needs"] if one["key"] == key)}
                for place in all_india_places() if key in place["need_keys"]]
        if rows:
            groups.append({"key": key, "name": need["name"], "places": rows})
    return groups


def all_india_extras(groups):
    """What /map/all-india/ needs on top of its groups."""
    places = all_india_places()
    return {"first_day": min(place["found_iso"] for place in places), "changed_iso": max(place["changed_iso"] for place in places),
            "pv_answer": {"q": "What works all over India?", "a": f"{places_in_words(len(places))} listed", "sign": "none",
                          "room": "save", "words": ["halal map", "all india", "any city", "online"]}}


def map_extras(cities):
    """What /map/ needs on top of its cities. It opens on no city: the phone's
    location or the city box chooses one (MAS, 24 Dec 2026). A city whose
    places are all hidden is not on the map."""
    cities = [city for city in cities if city["places"]]
    places = [place for city in cities for place in city["places"]]
    all_places = places + all_india_places()
    city_count = f"{len(cities)} cit{'y' if len(cities) == 1 else 'ies'}"
    return {
        "no_city": {"city": "", "state": "", "places": [], "first_need": FIRST_NEED,
                    "needs": [{"key": key, "name": need["name"], "number": 0, "count": "", "heading": WHICH_CITY}
                              for key, need in PLACE_NEEDS.items()]} if cities else None,
        "shown_cities": sorted(cities, key=lambda city: city["city"].lower()),
        "badge_counts": {key: sum(1 for place in all_places if place["badge_key"] == key) for key, _ in PLACE_BADGES.values()},
        "changed_iso": max([place["changed_iso"] for place in all_places] or [PLACES_FIRST_DAY]),
        "first_day": PLACES_FIRST_DAY,
        "pv_answer": {"q": "Where is halal money help near me?",
                      "a": f"{places_in_words(len(places))}, {city_count}" if places else "Nothing listed yet",
                      "sign": "none", "room": "save",
                      "words": ["halal map", "map", "near me", "cooperative", "interest-free loan"]},
    }


def work_out_cities():
    """The new text of assets/data/map-cities.json, the list the city box on
    the map reads. "cities": one line for each city that has a place, A to Z:
    [its name, its state, its page, how many places, where it is]. "towns":
    the other towns of India, one line for each state: [name, where it is,
    its other name if it has one]. Where it is: latitude, longitude."""
    towns = read_india_cities()
    cities = sorted((city for city in read_place_cities() if city["places"]), key=lambda city: city["city"].lower())
    lines = []
    for city in cities:
        spot = towns.pop((city["city"], city["state"]), None)
        if towns and not spot:
            notes.append(f'{city["city"]} ({city["state"]}) is not in {INDIA_CITIES_FILE}, so the map cannot find it by '
                         f'location. Add a line with its latitude and longitude.')
        lines.append(json.dumps([city["city"], city["state"], city["url"], len(city["places"])] + (spot[:2] if spot else []), ensure_ascii=False))
    by_state = {}
    for (name, state), (latitude, longitude, other_name) in towns.items():
        by_state.setdefault(state, []).append([name, latitude, longitude] + ([other_name] if other_name else []))
    town_lines = [json.dumps(state) + ": " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) for state, rows in sorted(by_state.items())]
    return ('{\n"madeBy": "scripts/build_site.py (the page maker), from data/places.csv and data/india-cities.csv. Never edit this file.",\n'
            '"positions": "GeoNames, geonames.org, CC BY 4.0; names compared with Wikidata",\n"cities": [\n'
            + ",\n".join(lines) + '\n],\n"towns": {\n' + ",\n".join(town_lines) + "\n}\n}\n")


def read_india_cities():
    """{(town, state): [latitude, longitude, other name]} from
    data/india-cities.csv. No file: nothing."""
    if not (SITE / INDIA_CITIES_FILE).is_file():
        return {}
    towns = {}
    for line, row in read_csv_table(INDIA_CITIES_FILE, INDIA_CITIES_COLUMNS):
        try:
            spot = [round(float(row["latitude"]), 2), round(float(row["longitude"]), 2)]
        except ValueError:
            spot = [0, 0]
        # India lies between 6 and 38 degrees north, and 68 and 98 degrees east.
        if not row["name"] or row["state"] not in INDIA_STATES or not (6 < spot[0] < 38 and 68 < spot[1] < 98):
            problems.append(f"{INDIA_CITIES_FILE}, line {line}: it needs a name, a state spelled as in India's list, "
                            f"and a latitude and longitude inside India.")
            continue
        towns[(row["name"], row["state"])] = spot + [row["other_name"]]
    return towns


# ==========================================================================
# THE MISSING LIST — data/missing.csv -> /map/missing/ (step 3.3).
# Shows on: /map/missing/ (one card for each line), and the one search box
# (one answer for each line, which opens that card).
#
# Each line of data/missing.csv is one thing India does not have yet:
#   slug            the card's own address: /map/missing/#slug
#   name, means     what it is, and what that means in simple words
#   question        the question the search box shows (80 letters at most)
#   short_answer    the answer in 2 to 5 words
#   room            riba, save, invest, zakat or help
#   search_words    words people type, with ";" between them
#   true_today      what is true today, in one or two short sentences
#   meanwhile       what the link says, and meanwhile_link, one of our pages
#   checked_on      the day somebody looked, like 2026-12-22
#   source_1, source_1_link      where that is written (needed)
#   source_2, source_2_link      a second one (may stay empty)
# When a thing starts to exist: delete its line, and run the page maker.
# ==========================================================================

def read_missing_rows():
    """The lines of data/missing.csv, checked and made ready for the
    template and for the search box. Anything wrong is added to `problems`,
    with the line it is on."""
    own_pages = {check_site.page_address(page) for page in check_site.published_pages()}
    latest_day = datetime.date.today() + datetime.timedelta(days=1)   # India is ahead of GitHub's clock
    rows, seen = [], set()

    for line, row in read_csv_table(MISSING_FILE, MISSING_COLUMNS):
        where = f"{MISSING_FILE}, line {line}"
        before = len(problems)

        # Nothing may be empty, except the second source.
        for column in MISSING_COLUMNS:
            if not row[column] and not column.startswith("source_2"):
                problems.append(f"{where}: {column} is empty.")
        if len(problems) > before:
            continue

        if not ASKED_SLUG.match(row["slug"]) or row["slug"] in seen:
            problems.append(f'{where}: slug "{row["slug"]}" must be small letters, numbers and "-", and used once.')
        seen.add(row["slug"])
        if len(row["question"]) > ANSWER_QUESTION_MAX:
            problems.append(f"{where}: the question is over {ANSWER_QUESTION_MAX} letters.")
        if not ANSWER_WORDS_MIN <= len(row["short_answer"].split()) <= ANSWER_WORDS_MAX:
            problems.append(f"{where}: short_answer must be {ANSWER_WORDS_MIN} to {ANSWER_WORDS_MAX} words.")
        if row["room"] not in ANSWER_ROOMS:
            problems.append(f'{where}: room must be one of {", ".join(ANSWER_ROOMS)}.')
        if row["meanwhile_link"] not in own_pages:
            problems.append(f'{where}: {row["meanwhile_link"]} is not a page of this site.')

        # Each source needs both its words and its link.
        sources = []
        for number in ("1", "2"):
            words, link = row["source_" + number], row["source_" + number + "_link"]
            if bool(words) != bool(link) or (link and not link.startswith("https://")):
                problems.append(f"{where}: source_{number} needs its words and a link that starts with https://.")
            elif words:
                sources.append({"words": words, "link": link})

        # The house rules for the words (CLAUDE.md "Never" 1 and 2).
        shown = " ".join(row[c] for c in MISSING_COLUMNS if not c.endswith("_link"))
        for _, match in check_site.find_phrases(shown, check_site.BANNED_NAMES + check_site.ADVICE_WORDS):
            problems.append(f'{where}: it says "{match.group(0)}", which the house rules (CLAUDE.md) do not allow.')

        try:
            checked = datetime.date.fromisoformat(row["checked_on"])
            if checked > latest_day:
                problems.append(f"{where}: checked_on is in the future.")
        except ValueError:
            problems.append(f'{where}: checked_on must be like 2026-12-22 (year-month-day).')

        if len(problems) == before:
            rows.append({**row, "sources": sources, "checked_text": day_in_words(checked)})
    return rows


def missing_extras(rows):
    """What the page's template is given on top of the lines: the newest and
    the oldest day anything was checked, and the number of things in words."""
    numbers = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]
    days = sorted(row["checked_on"] for row in rows) or [datetime.date.today().isoformat()]
    return {"how_many": numbers[len(rows)] if len(rows) < len(numbers) else str(len(rows)),
            "oldest_iso": days[0], "newest_iso": days[-1],
            "oldest_text": day_in_words(datetime.date.fromisoformat(days[0]))}


def missing_answers():
    """One answer for the search box from each line of data/missing.csv, in
    the same shape as a page's own pv-answer block. (If a line is wrong, the
    page's own reading of the file has already said so.)"""
    return [{"url": f"{MISSING_PAGE}#{row['slug']}", "q": row["question"], "a": row["short_answer"], "sign": "no",
             "room": row["room"], "words": [w.strip().lower() for w in row["search_words"].split(";") if w.strip()]}
            for row in records_read.get(MISSING_FILE, [])]


# The readers for data files that are not JSON, and what a list page (an
# address with no {slug}) is given on top of `items`.
DATA_READERS = {ASKED_FILE: read_asked_rows, PLACES_FILE: read_places, PLACES_BY_CITY: read_place_cities,
                PLACES_ALL_INDIA: read_all_india,
                MISSING_FILE: read_missing_rows, MEMBERS_SETTINGS: lambda: read_membership()}
LIST_PAGE_EXTRAS = {ASKED_FILE: asked_rooms, PLACES_BY_CITY: map_extras, PLACES_ALL_INDIA: all_india_extras,
                    MISSING_FILE: missing_extras, MEMBERS_SETTINGS: lambda items: items[0]}


# ==========================================================================
# THE SITEMAP — written from the pages that exist.
# Shows on: nothing a visitor sees. Google reads it (/sitemap.xml).
# ==========================================================================

class RobotsReader(HTMLParser):
    """Finds out whether a page says <meta name="robots" content="noindex">."""

    def __init__(self):
        super().__init__()
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            found = dict(attrs)
            if (found.get("name") or "").lower() == "robots" and "noindex" in (found.get("content") or "").lower():
                self.noindex = True


def is_noindex(text):
    reader = RobotsReader()
    reader.feed(text)
    return reader.noindex


def read_old_dates(sitemap_text):
    """The pages now in sitemap.xml, in their order: [(address, date)]."""
    return re.findall(r"<loc>\s*([^<]*?)\s*</loc>\s*<lastmod>\s*([^<]*?)\s*</lastmod>", sitemap_text)


def work_out_sitemap(new_pages, pages_with_new_words, old_sitemap):
    """The new text of sitemap.xml. new_pages: every page's text, as it
    will be. pages_with_new_words: the made pages that are new, or whose
    own words change in this run (a new header or footer is not that).

    Which pages: every page that goes live, except noindex pages, 404.html
    and offline/. Their order: the order sitemap.xml has now; a page that
    is new comes at the end. Each page's date: the one sitemap.xml has now
    (a date changed by hand stays), unless the page is not in sitemap.xml
    yet, or is in pages_with_new_words: then today."""
    today = datetime.date.today().isoformat()
    old = read_old_dates(old_sitemap or "")
    old_dates = dict(old)

    addresses = {}   # address -> the page's file
    for rel_path, text in new_pages.items():
        if rel_path in check_site.NOT_IN_SITEMAP or check_site.is_ignored(rel_path) or is_noindex(text):
            continue
        addresses[check_site.OUR_SITE + check_site.page_address(rel_path)] = rel_path

    order = [address for address, _ in old if address in addresses]
    order = list(dict.fromkeys(order))
    new_ones = sorted((a for a in addresses if a not in order),
                      key=lambda a: (a != check_site.OUR_SITE + "/", a))
    order += new_ones

    lines = ['<?xml version="1.0" encoding="UTF-8"?>', SITEMAP_COMMENT,
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for address in order:
        keep_date = address in old_dates and addresses[address] not in pages_with_new_words
        date = old_dates[address] if keep_date else today
        lines += ["  <url>", f"    <loc>{xml_escape(address)}</loc>", f"    <lastmod>{date}</lastmod>", "  </url>"]
    lines.append("</urlset>")
    return "\n".join(lines), len(order)      # like the file always was: no line break after the last line


# ==========================================================================
# THE ANSWERS FILE — what the one search box looks in (step 2.3).
# Shows on: the answers that drop down from the search box on the home page,
# on /search/ and on /start/-style pages; the file is assets/data/answers.json.
#
# It is made from four things:
#   1. Each page's own short answer: the block <script type="application/json"
#      id="pv-answer"> in the page's <head> (see _template.html).
#   2. Every company in the NEWEST month of data/shariah-history.csv: its
#      name, its NSE symbol, and whether it is on NSE's Shariah list.
#   3. Old company names (data/stock-names.csv), so "Zomato" finds Eternal.
#   4. Extra search words (data/search-words.csv), so "byaj" finds riba.
# Running this twice gives the same file: there is no date or time inside.
# ==========================================================================

ANSWER_BLOCK = re.compile(
    r'<script\s+type="application/json"\s+id="' + ANSWER_BLOCK_ID + r'"\s*>(.*?)</script>', re.S)


def read_answer_block(rel_path, text):
    """The short answer a page keeps in its pv-answer block, as a dict of
    cleaned-up values, or None if the page has no block. Anything wrong
    with the block is added to `problems`, saying which page and what."""
    blocks = ANSWER_BLOCK.findall(text)
    if not blocks:
        if rel_path not in NO_ANSWER_NEEDED:
            problems.append(f'{rel_path} has no short answer for the search box. Add a line like '
                            f'<script type="application/json" id="{ANSWER_BLOCK_ID}">{{"q":"Is EPF halal?",'
                            f'"a":"Scholars differ","sign":"differ","room":"save","words":["pf"]}}</script> '
                            f'just before </head> (_template.html shows it).')
        return None
    if len(blocks) > 1:
        problems.append(f'{rel_path} has {len(blocks)} pv-answer blocks. A page keeps exactly one.')
        return None
    try:
        data = json.loads(blocks[0])
    except json.JSONDecodeError as problem:
        problems.append(f'The pv-answer block of {rel_path} is not valid JSON ({problem.msg}). '
                        f'Look for a missing comma or quote. Inside the words, a quote mark must be written \\".')
        return None
    if not isinstance(data, dict):
        problems.append(f'The pv-answer block of {rel_path} must be written like {{"q":"…","a":"…","sign":"…","room":"…","words":[…]}}.')
        return None

    # Each page's values, checked one by one. `fine` turns False at the first problem found in this block.
    fine = True

    def complain(sentence):
        nonlocal fine
        fine = False
        problems.append(f"The pv-answer block of {rel_path}: {sentence}")

    for key in ("q", "a", "sign", "room", "words"):
        if key not in data:
            complain(f'"{key}" is missing.')
    if not fine:
        return None
    for key in ("q", "a"):
        if not isinstance(data[key], str) or not data[key].strip():
            complain(f'"{key}" must be some words.')
    if not fine:
        return None
    question, answer = data["q"].strip(), data["a"].strip()
    if len(question) > ANSWER_QUESTION_MAX:
        complain(f'"q" is {len(question)} letters; the most is {ANSWER_QUESTION_MAX}. Make it a short question.')
    count = len(answer.split())
    if not ANSWER_WORDS_MIN <= count <= ANSWER_WORDS_MAX:
        complain(f'"a" is {count} word{"s" if count != 1 else ""}; it must be {ANSWER_WORDS_MIN} to {ANSWER_WORDS_MAX}. '
                 f'Copy the short answer from the page\'s own answer card.')
    if data["sign"] not in ANSWER_SIGNS:
        complain(f'"sign" must be one of {", ".join(ANSWER_SIGNS)} (it is "{data["sign"]}").')
    if data["room"] not in ANSWER_ROOMS:
        complain(f'"room" must be one of {", ".join(ANSWER_ROOMS)} (it is "{data["room"]}").')
    words = data["words"]
    if not isinstance(words, list) or not all(isinstance(w, str) and w.strip() for w in words):
        complain('"words" must be a list of words, like ["pf","provident fund"].')
        words = []
    words = [w.strip().lower() for w in words]

    # The house rules, for what the box says (CLAUDE.md "Never" rules 1 and 2). The
    # checker does the same for a page's own text; the box's words need it too.
    shown = " ".join([question, answer] + words)
    for name, match in check_site.find_phrases(shown, check_site.BANNED_NAMES):
        complain(f'it names "{match.group(0)}". Never name a school of thought, council or board: say "a fatwa" or "scholars".')
    for phrase, match in check_site.find_phrases(shown, check_site.ADVICE_WORDS):
        complain(f'it uses the advice words "{match.group(0)}". We explain, calculate and compare facts.')
    if not fine:
        return None
    return {"q": question, "a": answer, "sign": data["sign"], "room": data["room"], "words": words}


def read_csv_table(rel_file, columns):
    """The rows of a small CSV file, as a list of (line number, {column: text}).
    Raises Stop when the file or a column is missing."""
    import csv
    path = SITE / rel_file
    if not path.is_file():
        raise Stop(f"{rel_file} is missing.")
    text, _ = read_page(path)
    # (StringIO, not split lines: a cell inside quote marks may hold a line break.)
    reader = csv.DictReader(io.StringIO(text.lstrip("\ufeff")))
    missing = [c for c in columns if c not in (reader.fieldnames or [])]
    if missing:
        raise Stop(f"{rel_file} must have the columns {', '.join(columns)} on its first line "
                   f"({', '.join(missing)} {'is' if len(missing) == 1 else 'are'} missing).")
    rows = []
    for row in reader:
        if not any((value or "").strip() for value in row.values()):
            continue                      # an empty line
        rows.append((reader.line_num, {c: (row.get(c) or "").strip() for c in columns}))
    return rows


def read_newest_companies():
    """(month, date of the data, companies) from the NEWEST month in
    data/shariah-history.csv. companies is [(name, symbol, on_list)] in the
    file's order; on_list is 1 or 0."""
    rows = read_csv_table(HISTORY_FILE, ["month", "date_of_data", "symbol", "company", "on_list"])
    if not rows:
        raise Stop(f"{HISTORY_FILE} has no rows.")
    newest = max(row["month"] for _, row in rows)
    companies, dates = [], set()
    for line, row in rows:
        if row["month"] != newest:
            continue
        if row["on_list"] not in ("0", "1"):
            raise Stop(f'{HISTORY_FILE}, line {line}: on_list must be 1 or 0 (it is "{row["on_list"]}").')
        dates.add(row["date_of_data"])
        companies.append((row["company"], row["symbol"], int(row["on_list"])))
    return newest, max(dates), companies


def read_list_changes():
    """Every change of NSE's Shariah list from one month to the next in
    data/shariah-history.csv: [[symbol, month, what it is now]]. What it is
    now: 1 = on the list, 0 = not on it, -1 = no longer in the Nifty 500.
    The first month has nothing before it, so it has no changes. /me/ uses
    this to say "Infosys left NSE's Shariah list in November 2026"."""
    months = {}
    for _, row in read_csv_table(HISTORY_FILE, ["month", "date_of_data", "symbol", "company", "on_list"]):
        months.setdefault(row["month"], {})[row["symbol"]] = int(row["on_list"] == "1")
    changes, before = [], None
    for month in sorted(months):
        now = months[month]
        if before is not None:
            for symbol in sorted(set(before) | set(now)):
                if before.get(symbol) != now.get(symbol):
                    changes.append([symbol, month, now.get(symbol, -1)])
        before = now
    return changes


def short_company_name(name):
    """A company's name without its legal ending, for the box: "Infosys
    Ltd." -> "Infosys"."""
    return re.sub(r"\s+(Ltd\.?|Limited)\s*$", "", name, flags=re.I).strip() or name


def work_out_answers(new_pages):
    """The new text of assets/data/answers.json. new_pages: every page's
    text, as it will be. Gives back (text, number of pages, number of
    companies)."""
    month, as_of, companies = read_newest_companies()
    on_list = sum(1 for _, _, flag in companies if flag)
    numbers = {"{in}": str(on_list), "{all}": str(len(companies))}

    # 1. The pages. The order is the pages' order by address, so the file is
    #    the same every time. "{in}" and "{all}" in an answer become today's counts
    #    from the newest month (halal-stocks/ says "{in} of {all} pass").
    pages = []
    for rel_path in sorted(new_pages):
        if rel_path == "_template.html":
            continue                       # the template is not a page
        if rel_path.startswith("map/") and not SHOW_THE_MAP:
            continue                       # the map is hidden for now
        found = read_answer_block(rel_path, new_pages[rel_path])
        if not found or PLACE_IS_HIDDEN in new_pages[rel_path]:
            continue                       # a hidden place is in no answer (step 3.2)
        for placeholder, value in numbers.items():
            found["a"] = found["a"].replace(placeholder, value)
        if "{" in found["a"] or "}" in found["a"]:
            problems.append(f'The pv-answer block of {rel_path}: "a" has a curly bracket that is not {{in}} or {{all}}.')
            continue
        found["url"] = check_site.page_address(rel_path)
        pages.append({"url": found["url"], "q": found["q"], "a": found["a"], "sign": found["sign"],
                      "room": found["room"], "words": found["words"]})

    #    Then one answer for each thing on the missing list (step 3.3).
    if SHOW_THE_MAP:
        pages.extend(missing_answers())

    # 2. The old names of companies (data/stock-names.csv): {symbol: [[old name, note]]}.
    symbols = {symbol for _, symbol, _ in companies}
    old_names = {}
    for line, row in read_csv_table(STOCK_NAMES_FILE, ["old_name", "symbol", "note"]):
        if not row["old_name"] or not row["symbol"]:
            problems.append(f"{STOCK_NAMES_FILE}, line {line}: each line needs an old_name and a symbol.")
        elif row["symbol"] not in symbols:
            notes.append(f"{STOCK_NAMES_FILE}, line {line}: {row['symbol']} is not in the newest month of "
                         f"{HISTORY_FILE}, so \"{row['old_name']}\" is left out of the search box.")
        else:
            old_names.setdefault(row["symbol"], []).append([row["old_name"], row["note"]])

    # 3. The extra search words (data/search-words.csv): {word: what it means}.
    extra = {}
    for line, row in read_csv_table(SEARCH_WORDS_FILE, ["word", "means"]):
        word = row["word"].lower()
        if not word or not row["means"]:
            problems.append(f"{SEARCH_WORDS_FILE}, line {line}: each line needs a word and what it means.")
        elif word in extra:
            problems.append(f'{SEARCH_WORDS_FILE}, line {line}: "{word}" is there twice.')
        else:
            extra[word] = row["means"].lower()

    # 4. The file: one page or one company on each line, so a change
    #    shows up clearly in git.
    def line_of(value):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

    company_lines = []
    for name, symbol, flag in companies:
        entry = [short_company_name(name), symbol, flag]
        if symbol in old_names:
            entry.append(old_names[symbol])
        company_lines.append(line_of(entry))
    text = "\n".join([
        "{",
        '"madeBy": "scripts/build_site.py (the page maker). Change a page\'s pv-answer block or a file in data/, then run it. Never edit this file.",',
        f'"asOf": {line_of(as_of)},',
        '"pages": [',
        ",\n".join(line_of(page) for page in pages),
        "],",
        '"companies": [',
        ",\n".join(company_lines),
        "],",
        f'"changes": {line_of(read_list_changes())},',
        f'"extra": {line_of(extra)}',
        "}",
    ])
    return text, len(pages), len(companies)


# ==========================================================================
# THE LOGIN: OPEN OR CLOSED (step 5.3).
# Shows on: /me/, /privacy/ and every page with a Save button, only while the
# login is open. README.md, "How to open the login".
# ==========================================================================

SWAP = re.compile(r"^<!-- SWAP (\S+) -->\n(.*?)\n<!-- WITH -->\n(.*?)\n<!-- END -->$", re.S | re.M)


def read_login():
    """The switch and the words: (since, swaps). since is '' while the login
    is closed, or the day it opened. swaps is {page: [(closed words, open
    words)]}. A wrong value in the settings goes into the list of problems."""
    path = SITE / LOGIN_SETTINGS
    if not path.is_file():
        return "", {}
    text, _ = read_page(path)
    values = {}
    for name in ("openSince", "projectUrl", "publicKey"):
        found = re.search(rf"^\s*{name}:\s*(['\"])(.*?)\1", text, re.M)
        if not found:
            raise Stop(f"{LOGIN_SETTINGS} has no line that starts with {name}: and has its value between quotes.")
        values[name] = found.group(2).strip()

    # The secret key opens everybody's saved things. It must never be in a file
    # everybody can read, whether the login is open or not.
    if re.search(r"sb_secret_[A-Za-z0-9]{6}|eyJ[A-Za-z0-9_-]{20}", text):
        raise Stop(f"{LOGIN_SETTINGS} holds a SECRET key. Take it out at once, make a new one in Supabase "
                   f"(Settings, API Keys), and put that one in Cloudflare only (TODO.md, item 66).")

    since = values["openSince"]
    if since:
        try:
            datetime.date.fromisoformat(since)
        except ValueError:
            raise Stop(f'{LOGIN_SETTINGS}: openSince must be empty or a day like 2027-01-15; it is "{since}".')
        if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", values["projectUrl"]):
            raise Stop(f"{LOGIN_SETTINGS}: the login can't open yet. projectUrl must look like "
                       f"https://abcdefgh.supabase.co (TODO.md, item 66).")
        if not re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]+", values["publicKey"]):
            raise Stop(f"{LOGIN_SETTINGS}: the login can't open yet. publicKey must start with "
                       f"sb_publishable_ (TODO.md, item 66).")

    return since, read_swaps(LOGIN_WORDS)


def read_swaps(words_file):
    """The two versions of each piece in partials/login.html or
    partials/members.html: {page: [(closed words, open words)]}."""
    if not (SITE / words_file).is_file():
        raise Stop(f"{words_file} is missing. It holds the words of a part that can open and close.")
    words, _ = read_page(SITE / words_file)
    swaps = {}
    for page, closed, opened in SWAP.findall(words):
        if closed in opened or opened in closed:
            raise Stop(f'{words_file}: in a part for {page}, one version holds the other whole, so the page maker '
                       f'could not tell them apart. It starts with "{closed.strip()[:60]}".')
        swaps.setdefault(page, []).append((closed, opened))
    if words.count("<!-- SWAP ") != sum(len(parts) for parts in swaps.values()):
        raise Stop(f"{words_file}: a part is not whole. Each needs the lines SWAP, WITH and END.")
    return swaps


def put_swaps_in(text, rel_path, swaps, is_open, words_file):
    """The page's text with the open or the closed version of each piece."""
    for closed, opened in swaps.get(rel_path, []):
        wanted, other = (opened, closed) if is_open else (closed, opened)
        if wanted not in text and other not in text:
            raise Stop(f'{rel_path} has neither version of the part of {words_file} that starts with '
                       f'"{closed.strip()[:60]}". Put one of the two back in the page.')
        text = text.replace(other, wanted)
    return text


def put_login_in(text, rel_path, login):
    """The page's text as it should be now that the login is open or closed."""
    since, swaps = login
    text = put_swaps_in(text, rel_path, swaps, bool(since), LOGIN_WORDS)

    # The two scripts of the login, right after the script that saves.
    text = text.replace("\n" + LOGIN_SCRIPTS, "")
    if since:
        text = text.replace(SAVING_SCRIPT, SAVING_SCRIPT + "\n" + LOGIN_SCRIPTS)

    # The privacy page prints the day its words changed.
    if since and rel_path == LOGIN_PRIVACY_PAGE:
        text = put_privacy_date(text, rel_path, since)
    return text


def put_privacy_date(text, rel_path, day):
    """Moves "Last updated" on /privacy/ to this day, never back."""
    printed = re.search(r'Last updated <time datetime="([0-9-]+)">', text)
    if not printed:
        raise Stop(f'{rel_path} has no line "Last updated" with a date.')
    if printed.group(1) < day:
        text = re.sub(r'Last updated <time datetime="[^"]*">[^<]*</time>',
                      f'Last updated <time datetime="{day}">{day_in_words(datetime.date.fromisoformat(day))}</time>', text)
        text = re.sub(r'"dateModified": "[^"]*"', f'"dateModified": "{day}"', text)
    return text


# ==========================================================================
# THE MEMBERSHIP: OPEN OR CLOSED (step 5.4).
# Shows on: /members/, /me/, /plan/ and /privacy/, only while it is open.
# README.md, "How to open the membership".
# ==========================================================================

def read_membership():
    """[{"price": "1,200", "link": "https://…"}] while the membership is open,
    and [] while it is closed (both lines empty). Half filled in stops
    everything: a page with no price or no way to pay must never go live."""
    path = SITE / MEMBERS_SETTINGS
    if not path.is_file():
        return []
    text, _ = read_page(path)
    values = {}
    for name in ("price", "link"):
        found = re.search(rf"^\s*{name}:\s*(['\"])(.*?)\1", text, re.M)
        if not found:
            raise Stop(f"{MEMBERS_SETTINGS} has no line that starts with {name}: and has its value between quotes.")
        values[name] = found.group(2)
    if not values["price"] and not values["link"]:
        return []
    if not re.fullmatch(r"[1-9][0-9]{0,5}", values["price"]):
        raise Stop(f'{MEMBERS_SETTINGS}: price must be only a number of rupees, like 365. It is "{values["price"]}".')
    if not re.fullmatch(r"https://[^\s\"<>]+", values["link"]):
        raise Stop(f'{MEMBERS_SETTINGS}: link must be the payment page, starting with https://. It is "{values["link"]}".')
    if not read_login()[0]:
        raise Stop(f"{MEMBERS_SETTINGS}: the membership can't open before the login. Members sign in, so open the "
                   f"login first (TODO.md, item 66).")
    price = values["price"]
    if len(price) > 3:      # Indian commas: 1200 -> 1,200 and 100000 -> 1,00,000
        price = re.sub(r"\B(?=(\d{2})+(?!\d))", ",", price[:-3]) + "," + price[-3:]
    return [{"price": price, "link": values["link"]}]


def put_members_in(text, rel_path, login, membership, swaps, today=None):
    """The page's text with the login and the membership as they should be. The
    members' words sit on top of the login's, so they come off first and go
    back on last."""
    before = text
    if rel_path in swaps:
        for closed, opened in swaps[rel_path]:
            text = text.replace(opened, closed)
    text = put_login_in(text, rel_path, login)
    text = put_swaps_in(text, rel_path, swaps, bool(membership), MEMBERS_WORDS)
    # A change in the members' words is a change of /privacy/ too: today.
    if rel_path == LOGIN_PRIVACY_PAGE and text != before and rel_path in swaps:
        for closed, opened in swaps[rel_path]:
            if (opened in before) != (opened in text):
                return put_privacy_date(text, rel_path, today or datetime.date.today().isoformat())
    return text


# ==========================================================================
# WORKING IT ALL OUT — in memory first. Nothing is written until everything
# is known to be fine.
# Shows on: every page, and sitemap.xml.
# ==========================================================================

def work_out_everything():
    """Works out what every page and sitemap.xml should say, and compares
    it with what is in the folder. Writes nothing. Gives back
    (changes, counts): changes is {file: (new text, its line break)} for
    every file that is different or new; counts is for the report."""
    partials = read_partials()
    made = make_pages_from_data(partials)

    new_pages = {}     # every page: its text as it will be
    changes = {}       # every file that needs writing: (text, line break)
    new_words = set()  # the made pages that are new, or whose own words change
    hand_written = 0
    login = read_login()
    membership = read_membership()
    member_words = read_swaps(MEMBERS_WORDS) if (SITE / MEMBERS_SETTINGS).is_file() else {}

    # The pages written by hand: every page that goes live, and _template.html.
    # The page maker changes only their header, footer and bottom bar, so it
    # never moves their date in sitemap.xml. (The one exception: the login or
    # the membership opens or closes, and with it the words of /me/ and /privacy/.)
    names = set(check_site.published_pages())
    if (SITE / "_template.html").is_file():
        names.add("_template.html")
    for rel_path in sorted(names):
        if rel_path in made:
            continue
        text, line_break = read_page(SITE / rel_path)
        if text.startswith(MADE_BY) and rel_path in TAKEN_AWAY_WHEN_EMPTY:
            changes[rel_path] = (None, line_break)      # None: the file is deleted
            continue
        if text.startswith(MADE_BY):
            notes.append(f"{rel_path} says it was made by the page maker, but nothing in PAGES_FROM_DATA "
                         f"makes it now. It is still live. Delete the file to take it off the site.")
        try:
            new_text = put_members_in(put_partials_in(text, partials, rel_path), rel_path, login, membership, member_words)
        except Stop as problem:
            problems.append(str(problem))
            continue
        if (rel_path in login[1] or rel_path in member_words) and without_shared_parts(new_text) != without_shared_parts(text):
            new_words.add(rel_path)
        hand_written += 1
        new_pages[rel_path] = new_text
        if new_text != text:
            changes[rel_path] = (new_text, line_break)

    # The pages made from data: written whole, but only over a page this
    # script made before, never over one written by hand. A made page gets
    # today's date in sitemap.xml if it is new or its own words change; a
    # new header or footer alone moves no date.
    for rel_path, new_text in made.items():
        path = SITE / rel_path
        line_break = "\n"
        old_text = None
        if path.is_file():
            old_text, line_break = read_page(path)
            if not old_text.startswith(MADE_BY):
                problems.append(f"{rel_path} already exists and was written by hand, so it would be "
                                f"written over. Give the made pages another address.")
                continue
        new_pages[rel_path] = new_text
        if old_text is None or without_shared_parts(old_text) != without_shared_parts(new_text):
            new_words.add(rel_path)
        if old_text != new_text:
            changes[rel_path] = (new_text, line_break)

    # The sitemap. Only a new page, or a made page whose own words change,
    # gets today's date.
    old_sitemap, sitemap_break = None, "\n"
    if (SITE / SITEMAP_FILE).is_file():
        old_sitemap, sitemap_break = read_page(SITE / SITEMAP_FILE)
    new_sitemap, sitemap_pages = work_out_sitemap(new_pages, new_words, old_sitemap)
    if new_sitemap != old_sitemap:
        changes[SITEMAP_FILE] = (new_sitemap, sitemap_break)

    # The answers file the one search box reads (step 2.3).
    old_answers, answers_break = None, "\n"
    if (SITE / ANSWERS_FILE).is_file():
        old_answers, answers_break = read_page(SITE / ANSWERS_FILE)
    new_answers, answer_pages, answer_companies = work_out_answers(new_pages)
    if new_answers != old_answers:
        changes[ANSWERS_FILE] = (new_answers, answers_break)

    # The list of cities the map's city box reads (step 3.6).
    old_cities, cities_break = None, "\n"
    if (SITE / CITIES_FILE).is_file():
        old_cities, cities_break = read_page(SITE / CITIES_FILE)
    new_cities = work_out_cities()
    if new_cities != old_cities:
        changes[CITIES_FILE] = (new_cities, cities_break)

    counts = {
        "hand_written": hand_written,
        "hand_written_changed": sum(1 for f in changes if f in new_pages and f not in made),
        "made": len(made),
        "made_changed": sum(1 for f in changes if f in made),
        "sitemap_pages": sitemap_pages,
        "sitemap_changed": SITEMAP_FILE in changes,
        "answer_pages": answer_pages,
        "answer_companies": answer_companies,
        "answers_changed": ANSWERS_FILE in changes,
    }
    return changes, counts


# ==========================================================================
# RUNNING THE CHECKER — the last thing a normal run does.
# Shows on: nothing a visitor sees.
# ==========================================================================

def run_checker():
    """Runs scripts/check_site.py and gives back its exit code (0 = no ERROR)."""
    checker = Path(__file__).resolve().parent / "check_site.py"
    print("Running the checker (scripts/check_site.py):")
    print()
    sys.stdout.flush()
    return subprocess.run([sys.executable, str(checker)]).returncode


# ==========================================================================
# RUN IT
# ==========================================================================

def main():
    # Windows: never stop on a letter the window can't show.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")

    parser = argparse.ArgumentParser(
        description="Keeps the header, footer and bottom bar the same on every page, "
                    "makes pages from data, and writes sitemap.xml.")
    parser.add_argument("--check", action="store_true",
                        help="change nothing; print a line for each file that would change")
    args = parser.parse_args()

    try:
        changes, counts = work_out_everything()
    except Stop as problem:
        problems.append(str(problem))
        changes, counts = {}, None

    # Something is wrong: say what, and change nothing.
    if problems:
        if args.check:
            for problem in problems:
                print("PROBLEM " + problem)
            return 2
        print("Stopped, nothing changed. Fix these first:")
        for problem in problems:
            print("  " + problem)
        return 1

    # --check: only say what a real run would change.
    if args.check:
        for rel_path in sorted(changes):
            print("WOULD CHANGE " + rel_path)
        return 1 if changes else 0

    # A real run: write what is different, then report.
    for rel_path, (text, line_break) in changes.items():
        if text is None:
            (SITE / rel_path).unlink()
            continue
        write_page(SITE / rel_path, text, line_break)

    print("THE PAGE MAKER")
    print(f"  Header, footer and bottom bar: {counts['hand_written'] + counts['made']} pages looked at, "
          f"{counts['hand_written_changed'] + counts['made_changed']} changed.")
    if PAGES_FROM_DATA:
        print(f"  Pages made from data: {counts['made']} ({counts['made_changed']} new or changed).")
    else:
        print("  Pages made from data: none (the list PAGES_FROM_DATA at the top of this script is empty).")
    print(f"  sitemap.xml: {counts['sitemap_pages']} pages, " + ("rewritten." if counts["sitemap_changed"] else "no change."))
    print(f"  {ANSWERS_FILE}: {counts['answer_pages']} pages and {counts['answer_companies']} companies, "
          + ("rewritten." if counts["answers_changed"] else "no change."))
    for note in notes:
        print("  Note: " + note)
    print()
    if changes:
        print(f"Changed {len(changes)} file{'s' if len(changes) != 1 else ''}:")
        for rel_path in sorted(changes):
            print("  " + rel_path)
    else:
        print("Nothing to change: every file is already as the page maker writes it.")
    print()
    return run_checker()


if __name__ == "__main__":
    sys.exit(main())
