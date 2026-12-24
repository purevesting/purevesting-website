"""
THE PLACES CHECKER — looks up each place on the halal map in the official
public lists, and sets its badge in data/places.csv. Since step 3.1
(22 Dec 2026).

    python3 scripts/check_places.py            looks, then writes the badges
    python3 scripts/check_places.py --check    looks, and changes nothing
    python3 scripts/check_places.py --recheck REPORT.json
                                               the 3-month run that GitHub does by
                                               itself (step 3.2); see "THE
                                               3-MONTH RE-CHECK" below

(Run it from the purevesting-website folder. On Windows, if "python3" is
not found, type "python" or "py" instead of "python3". It needs the
internet, and nothing to install.) Then run the page maker:

    python3 scripts/build_site.py

WHAT IT DOES
  1. It reads data/places.csv, one line for each place.
  2. It asks the official lists that fit each kind of place.
  3. It sets the badge:
       "Registered · checked online"   an official record has the same name
                                       AND the same registration number. (If
                                       the sheet has no number: the same name
                                       and the place's own city.)
       "Listed"                        no such record was found, or the
                                       list would not open. (The page shows
                                       only where and when we found it.)
       "Visited by Moin"               it never sets this one and never
                                       changes it. Only MAS types it.
  4. It writes the day it looked (checked_on) and what it found
     (checked_how) beside the badge.
     A government office, and a badge that came with the research
     (step 3.5), are left as they are.
  5. (Step 3.2) If a place HAD the badge "Registered" and the list no longer
     shows it, it also fills in "hidden". The page maker then takes the place
     off the map. Only a person empties "hidden" again.

WHICH LISTS IT CAN REALLY READ (tested on 22 Dec 2026)
  Yes:   the company register, through the government's open data website,
         data.gov.in. It holds companies only: no trust and no cooperative.
  Tries: the National Cooperative Database (cooperatives.gov.in). It never
         opened in our tests, so this part has only been tried on a made-up
         page. It may open from a computer in India.
  No:    see LISTS_WE_CANNOT_READ below. Each has its reason. Some ask you
         to type letters from a picture (a "captcha"), which is there to
         keep programs out. This script respects that.

When a list does not open, a badge that a place already has is kept.
Not published on the site (scripts/ is in .assetsignore).
"""

import argparse
import csv
import datetime
import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

# ==========================================================================
# THE SETTINGS — these rarely change.
# ==========================================================================

SITE = Path(__file__).resolve().parent.parent
PLACES_FILE = SITE / "data" / "places.csv"

REGISTERED = "Registered · checked online"
LISTED = "Listed"
VISITED = "Visited by Moin"          # only MAS types this one
# How "checked_how" begins when the badge came with the research, from
# scripts/import_places.py (step 3.5). That record was read by hand, often on
# a list this script cannot open, so this script leaves such a badge alone.
FROM_THE_RESEARCH = "Its name and number match an official record"

# The company register: a table on data.gov.in, from the Ministry of
# Corporate Affairs. The key is the sample key data.gov.in prints for
# everyone. It is not a secret, and gives 10 rows at a time, which is enough.
COMPANY_LIST = "the government's company register"
COMPANY_ADDRESS = "https://api.data.gov.in/resource/4dbe5667-7b6b-41d7-82af-211562424d9a"
COMPANY_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b"
# A company that is surely in the register. If the register does not show
# it, the register is not working, and "nothing found" would mean nothing.
KNOWN_COMPANY_NUMBER = "L22210MH1995PLC084781"

# The cooperative database. {state} is the government's number for the
# state (its "LGD code").
COOPERATIVE_LIST = "the National Cooperative Database"
COOPERATIVE_ADDRESSES = [
    "https://www.cooperatives.gov.in/multi-state-cooperatives-list?state={state}&page={page}",
    "https://www.cooperatives.gov.in/cooperatives-list?functional_status=1&type=state_wise&state={state}&location=1&page={page}",
]
STATE_NUMBERS = {
    "Jammu and Kashmir": "1", "Himachal Pradesh": "2", "Punjab": "3", "Chandigarh": "4", "Uttarakhand": "5", "Haryana": "6",
    "Delhi": "7", "Rajasthan": "8", "Uttar Pradesh": "9", "Bihar": "10", "Sikkim": "11", "Arunachal Pradesh": "12",
    "Nagaland": "13", "Manipur": "14", "Mizoram": "15", "Tripura": "16", "Meghalaya": "17", "Assam": "18", "West Bengal": "19",
    "Jharkhand": "20", "Odisha": "21", "Chhattisgarh": "22", "Madhya Pradesh": "23", "Gujarat": "24", "Maharashtra": "27",
    "Andhra Pradesh": "28", "Karnataka": "29", "Goa": "30", "Lakshadweep": "31", "Kerala": "32", "Tamil Nadu": "33",
    "Puducherry": "34", "Andaman and Nicobar Islands": "35", "Telangana": "36", "Ladakh": "37",
    "Dadra and Nagar Haveli and Daman and Diu": "38",
}
MINUTES_FOR_COOPERATIVES = 10        # it is a long list: stop after this long

SECONDS_TO_WAIT = 25                 # for one page to open
SECONDS_BETWEEN_PAGES = 1            # be gentle with a government website

# The lists no program can read, and why. Printed at the end of every run.
LISTS_WE_CANNOT_READ = [
    ("NGO Darpan (trusts and charities)", "asks for a captcha"),
    ("The Reserve Bank's list of finance companies", "asks for letters from a picture"),
    ("Income Tax list of 12A and 80G charities", "refuses programs"),
    ("The Home Ministry's FCRA list (charities that take money from abroad)", "did not answer"),
    ("The Central Registrar's list of multi-state cooperatives", "did not answer"),
    ("Telangana's cooperative and trust registration websites", "did not open safely, or not at all"),
    ("The company register's own website, mca.gov.in", "refuses programs; data.gov.in has the same list"),
]


class ListDidNotOpen(Exception):
    """An official list could not be read. The words say why."""


# ==========================================================================
# IS IT THE SAME PLACE? — small functions that only compare words.
# (Tested in tests/check-places.test.js.)
# ==========================================================================

def plain_name(name):
    """A name in one plain form, so small differences in writing do not
    matter: "Seva Co-operative Society Ltd." -> "SEVA COOPERATIVE SOCIETY LIMITED"."""
    text = name.upper().replace("&", " AND ")
    text = re.sub(r"\bCO[\s-]+OP", "COOP", text)
    text = re.sub(r"[^A-Z0-9]+", " ", text)
    text = re.sub(r"\bLTD\b", "LIMITED", text)
    text = re.sub(r"\bPVT\b", "PRIVATE", text)
    return " ".join(text.split())


def plain_number(number):
    """A registration number with only its letters and digits:
    "MSCS/CR/335/2010" -> "MSCSCR3352010"."""
    return re.sub(r"[^A-Z0-9]", "", number.upper())


def is_same_place(place, record):
    """True if an official record is surely this place. The name must be
    the same. Then the number must be the same too; if our sheet has no
    number, the record's address must be in the place's city. A record the
    register calls closed or struck off never counts."""
    if plain_name(place["official_name"] or place["name"]) != plain_name(record["name"]):
        return False
    if record["status"] and record["status"].strip().lower() not in ("active", "functional"):
        return False
    if place["registration_number"]:
        return plain_number(place["registration_number"]) == plain_number(record["number"])
    city = plain_name(place["city"])
    return bool(city) and f" {city} " in f" {plain_name(record['address'])} "


# ==========================================================================
# OPENING A PAGE ON THE INTERNET.
# ==========================================================================

def open_page(address):
    """The text of a page, or ListDidNotOpen."""
    request = urllib.request.Request(address, headers={"User-Agent": "Mozilla/5.0 (places checker)"})
    for wait in (20, 60, None):
        try:
            with urllib.request.urlopen(request, timeout=SECONDS_TO_WAIT) as answer:
                return answer.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as problem:
            if problem.code != 429 or wait is None:
                raise ListDidNotOpen(problem.reason or "no answer")
            time.sleep(wait)                   # "too many questions": wait, then ask again
        except (urllib.error.URLError, OSError) as problem:
            raise ListDidNotOpen(str(getattr(problem, "reason", problem)) or "no answer")


# ==========================================================================
# LIST 1 — THE COMPANY REGISTER.
# ==========================================================================

class CompanyRegister:
    title = COMPANY_LIST

    def ask(self, column, value):
        """The companies where this column is exactly this value."""
        question = urllib.parse.urlencode({
            "api-key": COMPANY_KEY, "format": "json", "limit": 10, f"filters[{column}]": value})
        try:
            rows = json.loads(open_page(COMPANY_ADDRESS + "?" + question))["records"]
            return [{"name": row["CompanyName"], "number": row["CIN"], "status": row["CompanyStatus"],
                     "address": row["Registered_Office_Address"] or ""} for row in rows]
        except (ValueError, KeyError, TypeError):
            raise ListDidNotOpen("it answered with something that is not a list")

    def open(self):
        if not self.ask("CIN", KNOWN_COMPANY_NUMBER):
            raise ListDidNotOpen("it opened, but did not show a company that is surely in it")

    def find(self, place):
        return self.ask("CompanyName", plain_name(place["official_name"] or place["name"]))


# ==========================================================================
# LIST 2 — THE COOPERATIVE DATABASE. It never opened in our tests, so what
# its pages look like is a careful guess: a table with one society on each
# row. A wrong guess can only mean "not found". It can never give a badge,
# because the exact name and the exact number must sit on the same row.
# ==========================================================================

class TableReader(HTMLParser):
    """Collects the words of every table row: [[cell, cell, …], …]."""

    def __init__(self):
        super().__init__()
        self.rows, self.in_cell = [], False

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.rows.append([])
        elif tag == "td" and self.rows:
            self.rows[-1].append("")
            self.in_cell = True

    def handle_endtag(self, tag):
        if tag in ("td", "tr"):
            self.in_cell = False

    def handle_data(self, words):
        if self.in_cell:
            self.rows[-1][-1] += words


def read_table_rows(page):
    reader = TableReader()
    reader.feed(page)
    rows = [[" ".join(cell.split()) for cell in row] for row in reader.rows]
    return [row for row in rows if any(row)]


class CooperativeDatabase:
    title = COOPERATIVE_LIST

    def __init__(self):
        self.rows_of_state = {}

    def open(self):
        pass       # each state's list is opened when a place needs it

    def read_state(self, state):
        """Every row of a state's lists, page by page, read once."""
        if state in self.rows_of_state:
            saved = self.rows_of_state[state]
            if isinstance(saved, ListDidNotOpen):
                raise saved
            return saved
        try:
            if state not in STATE_NUMBERS:
                raise ListDidNotOpen(f"add the number of {state} to STATE_NUMBERS in this script")
            rows, stop_at = [], time.monotonic() + MINUTES_FOR_COOPERATIVES * 60
            for address in COOPERATIVE_ADDRESSES:
                page, last = 1, None
                while True:
                    if time.monotonic() > stop_at:
                        raise ListDidNotOpen(f"it is too long to read in {MINUTES_FOR_COOPERATIVES} minutes")
                    found = read_table_rows(open_page(address.format(state=STATE_NUMBERS[state], page=page)))
                    if page == 1 and not found:
                        raise ListDidNotOpen("it opened, but showed no table")
                    if not found or found == last:      # past the last page
                        break
                    rows += found
                    page, last = page + 1, found
                    time.sleep(SECONDS_BETWEEN_PAGES)
            self.rows_of_state[state] = rows
            return rows
        except ListDidNotOpen as problem:
            self.rows_of_state[state] = problem
            raise

    def find(self, place):
        """The rows with this place's name in one cell. Each other cell is
        offered as the number, so the number must match a WHOLE cell."""
        name = plain_name(place["official_name"] or place["name"])
        records = []
        for row in self.read_state(place["state"]):
            if name in [plain_name(cell) for cell in row]:
                records += [{"name": name, "number": cell, "status": "", "address": " ".join(row)} for cell in row]
        return records


# Which list fits which kind of place. A charity can be a company too (many
# foundations are), so every kind except a cooperative is looked up there.
# A government office is in neither. A badge that came with the research is
# looked after there, not here.
def lists_for(place, companies, cooperatives):
    if place["type"] == "government" or place["checked_how"].startswith(FROM_THE_RESEARCH):
        return []
    return [cooperatives] if place["type"] == "cooperative" else [companies]


# ==========================================================================
# THE BADGE.
# ==========================================================================

def check_one_place(place, lists, today, keep_if_shut=False):
    """What the sheet should say for this place: {badge, checked_on,
    checked_how}, or None to leave its line exactly as it is. With
    keep_if_shut, a list that did not open changes nothing at all."""
    if place["badge"] == VISITED or not lists:
        return None
    opened, closed = [], []
    for official_list in lists:
        try:
            for record in official_list.find(place):
                if is_same_place(place, record):
                    return {"badge": REGISTERED, "checked_on": today,
                            "checked_how": f"Its name and registration match {official_list.title}."
                            if place["registration_number"] else
                            f"Its name and city match {official_list.title}."}
            opened.append(official_list.title)
        except ListDidNotOpen:
            closed.append(official_list.title)
    if closed and (keep_if_shut or place["badge"] == REGISTERED):
        return None                       # a list that is shut proves nothing
    parts = [f"We found no matching record in {title}." for title in opened]
    parts += [f"We tried {title}, but it did not open." for title in closed]
    if opened and place["type"] in ("trust", "charity"):
        parts.append("That list has companies only. The public lists of trusts do not let a program look inside.")
    return {"badge": LISTED, "checked_on": today, "checked_how": " ".join(parts)}


# ==========================================================================
# THE 3-MONTH RE-CHECK (step 3.2). GitHub runs it by itself
# (.github/workflows/check-places.yml) and reads the report it writes.
# ==========================================================================

def put_result_in(row, result, today):
    """Writes the answer into the place's line. Gives back what changed:
    {place, what, detail} with "hidden" or "badge", or None."""
    before = row["badge"]
    row.update(result)
    if before == REGISTERED and row["badge"] == LISTED:
        if not row["hidden"]:
            row["hidden"] = f"{today}: the official list no longer shows it"
        return {"place": row["slug"], "what": "hidden", "detail": "the official list no longer shows it"}
    if before != row["badge"]:
        return {"place": row["slug"], "what": "badge", "detail": row["badge"]}
    return None


def make_report(news, left_alone, today, last_try=True):
    """What GitHub needs: "news" for the monthly email, and the title and the
    words of the note to MAS. No title means there is nothing to tell him.
    A list that did not open is told only on the last of the five days."""
    left_alone = left_alone if last_try else []
    hidden = [item["place"] for item in news if item["what"] == "hidden"]
    badges = [f'{item["place"]}: {item["detail"]}' for item in news if item["what"] == "badge"]
    parts = []
    if hidden:
        parts.append("**Hidden from the map.** The official list no longer shows them:\n"
                     + "\n".join(f"- {place}" for place in hidden)
                     )
    if badges:
        parts.append("**The badge changed:**\n" + "\n".join(f"- {line}" for line in badges))
    if left_alone:
        parts.append("**Not looked up this time**, because the official list did not open. Nothing changed for them:\n"
                     + "\n".join(f"- {place}" for place in left_alone))
    title = ""
    if parts:
        listed = ", ".join(hidden + left_alone)
        if listed:
            parts.append("**What to do.** Open a new Claude Code chat for purevesting-website, copy this, paste it and send it:\n\n"
                         "```text\nLook these places of the halal map up in the official lists yourself: " + listed + ".\n"
                         "The 3-month check could not find or open them. README.md, \"A place that is hidden\", says how to show one "
                         "again. Put changes on a branch and wait for my \"go live\".\n```")
        title = f"The map's 3-month check, {today}: {len(hidden)} hidden, {len(badges)} changed badge, {len(left_alone)} not looked up"
    return {"news": news, "title": title, "words": "\n\n".join(parts)}


# ==========================================================================
# THE SHEET — reading it, and writing it back with every column kept.
# ==========================================================================

def read_sheet(path):
    raw = path.read_bytes().decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw.replace("\r\n", "\n")))
    rows = [{column: (value or "").strip() for column, value in row.items() if column}
            for row in reader if any(isinstance(v, str) and v.strip() for v in row.values())]
    return reader.fieldnames or [], rows, "\r\n" if "\r\n" in raw else "\n"


def write_sheet(path, columns, rows, line_break):
    text = io.StringIO()
    writer = csv.DictWriter(text, columns, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    path.write_bytes(text.getvalue().replace("\n", line_break).encode("utf-8"))


# ==========================================================================
# RUN IT
# ==========================================================================

class ShutList:
    """Stands in for a list that did not open at the start."""
    def __init__(self, title, reason):
        self.title, self.reason = title, reason

    def find(self, place):
        raise ListDidNotOpen(self.reason)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")     # Windows: never stop on a letter it can't show
    parser = argparse.ArgumentParser(description="Looks up each place in the official public lists and sets its badge.")
    parser.add_argument("--check", action="store_true", help="look, but change nothing")
    parser.add_argument("--last-try", action="store_true", help="the last of the five days: also tell MAS which lists stayed shut")
    parser.add_argument("--recheck", metavar="REPORT", help="the 3-month run: also write what changed to this file")
    args = parser.parse_args()

    columns, rows, line_break = read_sheet(PLACES_FILE)
    needed = ["name", "official_name", "type", "state", "city", "registration_number", "badge", "checked_on", "checked_how",
              "slug", "hidden"]
    missing = [column for column in needed if column not in columns]
    if missing:
        print(f"Stopped, nothing changed. data/places.csv has no column {', '.join(missing)}.")
        return 1

    companies, cooperatives = CompanyRegister(), CooperativeDatabase()
    try:
        companies.open()
        print(f"Opened: {companies.title}.")
    except ListDidNotOpen as problem:
        print(f"Did not open: {companies.title} ({problem}).")
        companies = ShutList(companies.title, str(problem))

    today = datetime.date.today().isoformat()
    news, left_alone = [], []
    print()
    for row in rows:
        if args.recheck and today[:7] + "-05" <= row["checked_on"] < today:
            print(f"{row['name']}: already looked up this month.")
            continue
        lists = lists_for(row, companies, cooperatives)
        result = check_one_place(row, lists, today, keep_if_shut=bool(args.recheck))
        if result is None:
            print(f"{row['name']}: {row['badge']}. Left as it is.")
            if row["badge"] != VISITED and lists:
                left_alone.append(row["slug"])
            continue
        change = put_result_in(row, result, today)
        print(f"{row['name']}: {row['badge']}. {row['checked_how']}")
        if change:
            news.append(change)
        if change and change["what"] == "hidden":
            print("  LOOK AT THIS ONE: it was registered before, and is not found now. It is hidden from the map.")

    for state, saved in cooperatives.rows_of_state.items():
        print()
        if isinstance(saved, ListDidNotOpen):
            print(f"Did not open: {cooperatives.title}, {state} ({saved}).")
        else:
            print(f"Opened: {cooperatives.title}, {state}: {len(saved)} rows.")
    print("\nLists this script cannot read:")
    for name, reason in LISTS_WE_CANNOT_READ:
        print(f"  {name}: {reason}.")

    print()
    if args.check:
        print("--check: nothing was changed.")
        return 0
    write_sheet(PLACES_FILE, columns, rows, line_break)
    if args.recheck:
        Path(args.recheck).write_text(json.dumps(make_report(news, left_alone, today, args.last_try), ensure_ascii=False), encoding="utf-8")
    print("Written: data/places.csv. Now run the page maker: python3 scripts/build_site.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
