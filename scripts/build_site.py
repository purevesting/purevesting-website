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
     pages. The list is at the top of this file (PAGES_FROM_DATA).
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

JINJA2. Only pages made from data need it (nothing else does). Install it
once, on Windows:    py -m pip install -r requirements.txt
(On Mac or Linux:    python3 -m pip install -r requirements.txt)

Not published on the site (scripts/ is in .assetsignore).
"""

import argparse
import datetime
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape

# The checker already knows which pages go live (it reads .assetsignore),
# so the page maker asks it, and both always agree. (Python would save a
# copy of check_site.py in a scripts/__pycache__ folder that nobody needs;
# the first line stops that.)
sys.dont_write_bytecode = True
import check_site


# ==========================================================================
# THE LIST — pages made from data. Add one line for each template.
# Each line says: this template + this data file -> these pages.
# It is empty for now.
# ==========================================================================

PAGES_FROM_DATA = [
    # EXAMPLE. The line below is a comment, so it does nothing. Take the
    # "#" off to use it:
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
NO_ANSWER_NEEDED = ("404.html", "offline/index.html", "search/index.html", "start/index.html", "result/index.html")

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
# Shows on: any page in the list at the top (none yet).
# ==========================================================================

def read_records(data_file):
    """The items in a data file: a JSON list, one item for each page."""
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
    return jinja2.Environment(
        loader=jinja2.FileSystemLoader(str(SITE)),
        autoescape=jinja2.select_autoescape(),     # a "&" in the data becomes &amp;
        undefined=jinja2.StrictUndefined,          # a name missing in the data is an error, not a blank
        keep_trailing_newline=True,
    ), jinja2


def make_pages_from_data(partials):
    """Every page in PAGES_FROM_DATA, ready: {page: its text}."""
    made = {}
    if not PAGES_FROM_DATA:
        return made
    environment, jinja2 = jinja_environment()
    for template_file, data_file, where in PAGES_FROM_DATA:
        records = read_records(data_file)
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
    reader = csv.DictReader(text.lstrip("﻿").split("\n"))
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
        found = read_answer_block(rel_path, new_pages[rel_path])
        if not found:
            continue
        for placeholder, value in numbers.items():
            found["a"] = found["a"].replace(placeholder, value)
        if "{" in found["a"] or "}" in found["a"]:
            problems.append(f'The pv-answer block of {rel_path}: "a" has a curly bracket that is not {{in}} or {{all}}.')
            continue
        found["url"] = check_site.page_address(rel_path)
        pages.append({"url": found["url"], "q": found["q"], "a": found["a"], "sign": found["sign"],
                      "room": found["room"], "words": found["words"]})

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
        f'"extra": {line_of(extra)}',
        "}",
    ])
    return text, len(pages), len(companies)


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

    # The pages written by hand: every page that goes live, and _template.html.
    # The page maker changes only their header, footer and bottom bar, so it
    # never moves their date in sitemap.xml.
    names = set(check_site.published_pages())
    if (SITE / "_template.html").is_file():
        names.add("_template.html")
    for rel_path in sorted(names):
        if rel_path in made:
            continue
        text, line_break = read_page(SITE / rel_path)
        if text.startswith(MADE_BY):
            notes.append(f"{rel_path} says it was made by the page maker, but nothing in PAGES_FROM_DATA "
                         f"makes it now. It is still live. Delete the file to take it off the site.")
        try:
            new_text = put_partials_in(text, partials, rel_path)
        except Stop as problem:
            problems.append(str(problem))
            continue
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
