"""
THE IMPORT — brings the researched places from the private database to the
halal map. Since step 3.5 (24 Dec 2026).

    python3 scripts/import_places.py            copies, and shows what is new
    python3 scripts/import_places.py --check    shows what is new, changes nothing

(Run it from the purevesting-website folder. On Windows, if "python3" is not
found, type "python" or "py". Nothing to install.) The database is a second
folder, purevesting-database, beside this one. If yours is somewhere else:
--database PATH. Then run the page maker:

    python3 scripts/build_site.py

WHAT IT COPIES
  Only batches marked "researched" or "checked" in the database's
  data/progress.csv, and from them only an organisation that
    - has confidence "high" or "medium", and
    - says "yes" in "publish" (not "do not publish"), and
    - is nowhere called "may be closed".
  It writes two files here:
    data/places.csv           one line for each city where the place has an
                              office (or one line, if it works all over India)
    data/place-services.csv   one line for each thing it offers: who can join,
                              the fee, the papers, the steps

WHAT IT NEVER COPIES
  private/contacts.csv (it never even opens it: see MAY_READ), notes, trouble
  findings, and low-confidence entries. This website's repo can be read by
  anyone, so tests/import-places.test.js proves it on every run of the tests.

WHAT IT LEAVES ALONE
  - A place that MAS or a chat wrote by hand, with "database_id" empty. When
    the database gets the same place in the same city, its line is taken over:
    the address of its page stays, the facts become the database's.
  - The badge "Visited by Moin", and words in "hidden".
  - A place whose batch is not ready now, for example while it is being
    checked again. Its line stays as it is.
  A place that the database no longer allows is not deleted: "hidden" is
  filled in, and the page maker takes it off the map.

Not published on the site (scripts/ is in .assetsignore).
"""

import argparse
import collections
import csv
import datetime
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

sys.dont_write_bytecode = True      # leave no __pycache__ behind
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_site          # the page maker: the columns and the limits are kept there
import check_places        # the places checker: the badges, and "is it the same name?"
import check_site          # the site checker: the words that may not be on a page

# ==========================================================================
# THE SETTINGS — these rarely change.
# ==========================================================================

SITE = Path(__file__).resolve().parent.parent
DATABASE = SITE.parent / "purevesting-database"

# The only files of the database this script may open. private/ is not here.
MAY_READ = ("progress.csv", "organisations.csv", "branches.csv", "services.csv", "sources.csv")

READY = ("researched", "checked")            # a batch with one of these words is copied
GOOD_CONFIDENCE = ("high", "medium")
NATIONAL = "National lists (all India)"      # the name of batch 0 in progress.csv
ALL_INDIA = "all India"                      # in a service's "area": it works everywhere
# Found by the national list, and no state batch has looked at them since. The
# database does not say this anywhere, so they are named here. They wait for the
# national list AND their own state. (A state batch improved one? Take it out.)
FOUND_BY_NATIONAL = ("bihar-al-khair", "madhya-pradesh-sahulat-bhopal", "delhi-human-welfare-foundation")

# MAS took these off the pages (24 Dec 2026). They stay off on every run, until
# the name is taken out here.
NO_ADDRESS = ("gujarat-wbvf-bharuch",)                  # the page shows no address
NO_PDF_SOURCES = ("gujarat-al-ameen-lokhit-trust",)     # its Sources part has no PDF

# These may be published, but MAS decides first if they belong on the map. They
# are not copied until the name is taken out here (he says yes).
WAITS_FOR_MAS = ("jharkhand-state-livelihood-promotion-society", "goa-education-development-corporation")

# What a service is called in the database -> which of the map's needs it is.
NEED_OF_SERVICE = {
    "save": "save", "borrow": "borrow", "business loan": "borrow", "gold-backed loan": "borrow", "home": "borrow",
    "scholarship": "help", "get zakat help": "help", "other": "help", "give zakat": "give", "investing": "invest",
}

# A word in the database's "type" -> the kind of place on the map. The first
# one that fits is taken.
KIND_OF_TYPE = [
    ("network", "network"), ("cooperative", "cooperative"), ("government", "government"), ("state welfare board", "government"),
    ("trust", "trust"), ("mutual fund", "company"), ("investment company", "company"),
    ("charit", "charity"), ("foundation", "charity"), ("society", "charity"), ("non-profit", "charity"),
]

# Sentences the researcher wrote for us, not for a visitor (CLAUDE.md, "Never"
# rule 10: no lists of what we did not find).
RESEARCHER_TALK = re.compile(
    r"\bwe (read|found|could|did not|have not)\b|\bnot clear\b|\bcould not be read\b|\bconfirm\b|\bsee notes\b"
    r"|^No Shariah (board is named|or halal claim|claim)\b|^No outside check is named\b|\bno Shariah claim on\b"
    r"|\b(was|were) not found\b", re.I)
# "OPEN until 15 January." is good to know, but it is not a step, so a text
# with it gets no numbers.
NOT_A_STEP = re.compile(r"^(NOT )?OPEN\b")
# One city, one page: the name the map uses for a city that has two.
CITY_TODAY = {"Bangalore": "Bengaluru", "Bombay": "Mumbai", "Calcutta": "Kolkata", "Madras": "Chennai", "Calicut": "Kozhikode",
              "Cochin": "Kochi", "Trivandrum": "Thiruvananthapuram", "Mysore": "Mysuru", "Mangalore": "Mangaluru",
              "Poona": "Pune", "Baroda": "Vadodara", "Allahabad": "Prayagraj", "Gurgaon": "Gurugram"}
# On a page about investing, these words read like advice (CLAUDE.md, "Never" rule 2).
INVEST_WORDS = check_site.NOTIFY_ADVICE_WORDS

NOT_PUBLISHED = "Not published, ask them."
HIDDEN_WORDS = "the database no longer lists it"
NAME_NOT_ALLOWED = "its own name has a word the house rules do not allow"
MAS_DECIDES = "waits for a yes from MAS"
OFFICIAL_MATCH = check_places.FROM_THE_RESEARCH     # how "checked_how" begins when the badge comes from here

SERVICES_FILE = build_site.PLACE_SERVICES_FILE
SERVICES_COLUMNS = build_site.PLACE_SERVICES_COLUMNS


class Stop(Exception):
    """Something is wrong that makes it pointless to go on, in plain words."""


# ==========================================================================
# READING THE DATABASE
# ==========================================================================

def read_table(database, name):
    """The lines of one file of the database's data/ folder. Any file that is
    not in MAY_READ is refused."""
    if name not in MAY_READ:
        raise Stop(f"This script may not open {name}.")
    path = database / "data" / name
    if not path.is_file():
        raise Stop(f"{path} is not there. Is the database beside the website folder? "
                   f"If it is somewhere else, add --database and its path.")
    with path.open(encoding="utf-8-sig", newline="") as file:
        return [{column: (value or "").strip() for column, value in row.items() if column} for row in csv.DictReader(file)]


def state_of(organisation_id):
    """"kerala-sanghamam" -> "Kerala", "india-vidyadhan" -> "" (no state)."""
    for state in sorted(build_site.INDIA_STATES, key=len, reverse=True):
        if organisation_id.startswith(build_site.make_slug(state) + "-"):
            return state
    return ""


def batches_of(organisation, services, status_of):
    """The batches this organisation can belong to. All of them must be ready.
    The database does not write the batch beside each organisation, so this is
    on the safe side: in doubt it names both the state and the national list."""
    state = state_of(organisation["id"])
    batches = []
    if not state or organisation["id"] in FOUND_BY_NATIONAL or any(is_all_india(service) for service in services):
        batches.append(NATIONAL)
    if state and status_of.get(state, "not started") != "not started":
        batches.append(state)
    # Its state was never researched, so only the national list can have found it.
    return batches or [NATIONAL]


def is_all_india(service):
    return service["area"].lower() == ALL_INDIA.lower()


# ==========================================================================
# THE WORDS — every text a visitor will read goes through clean().
# ==========================================================================

left_out_words = []      # (organisation, sentence): told at the end of the run


def sentences(text):
    """"Go there. Fill the form." -> ["Go there.", "Fill the form."]."""
    return [part.strip() for part in re.split(r'(?<=[a-z0-9)”"%]\.)\s+(?=["“A-Z₹])', text) if part.strip()]


def clean(text, organisation, investing=False):
    """The text without the sentences the house rules do not allow: a banned
    name, praise, advice, words that are there only to be careful, "bank" about
    a cooperative, and the researcher's own remarks. What is cut is told at
    the end of the run. Nothing is ever put in its place."""
    text = re.sub(r"\s*\([^()]*see notes[^()]*\)", "", text)          # a remark in brackets
    text = re.sub(r"[;,] no (Shariah board|outside check) is named\b[^.;]*", "", text)     # the same, after a ";"
    text = " ".join(text.replace("|", ",").split())                   # "|" has its own meaning in our sheets
    not_allowed = (check_site.BANNED_NAMES + check_site.ADVICE_WORDS + check_site.CAREFUL_WORDS
                   + build_site.PLACE_WORDS_NOT_ALLOWED + (INVEST_WORDS if investing else []))
    kept = []
    for sentence in sentences(text):
        if (RESEARCHER_TALK.search(sentence) or any(check_site.find_phrases(sentence, not_allowed))
                or (kind_of(organisation) == "cooperative" and build_site.CALLED_A_BANK.search(sentence))):
            left_out_words.append((organisation["name"], sentence))
        else:
            kept.append(sentence)
    # The researcher's label in front of a sentence goes, the sentence stays.
    return re.sub(r"(^|(?<=\. ))(?:WARNING|Does not match): (\w)", lambda first: first.group(2).upper(), " ".join(kept))


def steps(text):
    """How to join, step by step: "1) Visit. 2) Pay." or "Visit. Then pay."
    -> "1) Visit.|2) Then pay.". One step alone gets no number."""
    parts = [part.strip() for part in re.split(r"(?:^|\s)\d\)\s", text) if part.strip()]
    if len(parts) < 2:
        parts = sentences(text)
        if any(NOT_A_STEP.search(part) for part in parts):
            return text
    return parts[0] if len(parts) == 1 else "|".join(f"{number}) {part}" for number, part in enumerate(parts, start=1))


def kind_of(organisation):
    kind = organisation["type"].lower()
    return next((ours for word, ours in KIND_OF_TYPE if word in kind), "other")


def card_line(names):
    """The short line on a card: the names of what it offers, as many as fit."""
    for number in range(len(names), 0, -1):
        rest = len(names) - number
        line = ", ".join(names[:number]) + (f" and {rest} more" if rest else "")
        if len(line) <= build_site.CARD_LINE_MAX:
            return line
    return build_site.shorten_words(names[0], build_site.CARD_LINE_MAX)


# ==========================================================================
# IS IT ALLOWED ON THE MAP?
# ==========================================================================

def may_be_closed(row, columns=("notes",)):
    return any("may be closed" in row.get(column, "").lower() for column in columns)


def why_not(organisation):
    """Why an organisation may not be on the map, or "" if it may."""
    if organisation["confidence"] not in GOOD_CONFIDENCE:
        return "low confidence"
    if organisation["publish"] != "yes":
        return "do not publish"
    if may_be_closed(organisation, ("newest_sign_of_life", "why", "publish", "notes")):
        return "may be closed"
    if any(check_site.find_phrases(organisation["name"], check_site.BANNED_NAMES)):
        return NAME_NOT_ALLOWED  # CLAUDE.md, "Never" rule 1: its page could not even say its name
    if organisation["id"] in WAITS_FOR_MAS:
        return MAS_DECIDES
    return ""


def is_closed_now(service, organisation, services):
    """True if the research says that this one service takes nobody now. The
    note itself is never copied: the service is only left out. The note about
    the organisation counts only when this is the one thing it offers: else
    nobody can tell which of its services the note means."""
    words = " ".join([service["service_name"], service["how_to_join"], service["notes"]])
    about_the_place = organisation["notes"] if len(services) == 1 else ""
    return (bool(re.search(r"\bCLOSED\b", words)) or may_be_closed(service)
            or bool(re.search(r"\bCLOSED (now|for now)\b|\b(is|are) CLOSED\b", about_the_place, re.I)))


def has_official_record(organisation, sources):
    """True only if a line from an official list has this very name and this
    very number (with no number: the name and the city). An office's own
    website is not a list, so it never counts."""
    if kind_of(organisation) == "government":
        return None
    own_site = urlsplit(organisation["website"]).netloc
    lines = [source for source in sources
             if source["source_type"] == "official" and "trouble" not in source["column"]
             and urlsplit(source["link"]).netloc != own_site]
    name = check_places.plain_name(organisation["name"])
    proof = organisation["registration_number"] or organisation["home_city"]
    for source in lines:
        words = check_places.plain_name(source["proving_line"])
        if proof and name in words and check_places.plain_number(proof) in check_places.plain_number(source["proving_line"]):
            return source
    return None


# ==========================================================================
# ONE ORGANISATION -> ITS LINES
# ==========================================================================

def offices_by_city(organisation, branches):
    """{(state, city): its offices there}. An office with no address, phone or
    email helps nobody, so it is left out. No office listed: the head office."""
    offices = [branch for branch in branches if not may_be_closed(branch)
               and (branch["full_address"] or branch["office_phone"] or branch["email"])]
    if not offices and organisation["home_city"]:
        offices = [{"state": state_of(organisation["id"]), "city": organisation["home_city"], "area": "", "pin": "",
                    "full_address": organisation["head_office"], "office_phone": "", "email": "", "timings": "",
                    "branch_id": organisation["id"] + "--head-office", "checked_on": ""}]
    cities = collections.OrderedDict()
    for office in offices:
        city = office["city"] or organisation["home_city"]
        if office["state"] and city:
            cities.setdefault((office["state"], CITY_TODAY.get(city, city)), []).append(office)
    for group in cities.values():          # the head office first, the others as they come
        group.sort(key=lambda office: "head-office" not in office["branch_id"])
    return cities


def address_of(office):
    address = office["full_address"]
    return address + (f" - {office['pin']}" if office["pin"] and office["pin"] not in address else "")


def area_of(office):
    """The part of the city, or "" when the database only repeats the city or says "Head office"."""
    area = re.sub(r"\s*head office\s*", "", office["area"], flags=re.I)
    return "" if area.lower() == office["city"].lower() else area


def sources_of(organisation, services, offices, sources):
    """The closed Sources part: the words, the link and the day it was seen.
    Only the pages behind what is really copied: never the page behind a
    trouble finding, a member count or a note."""
    copied = {"name", "other_names", "head_office", "website", "registration_law", "registration_number", "shariah_side"}
    offices_ids = {office["branch_id"] for office in offices}
    names = {service["service_id"]: service["service_name"] for service in services}
    found = collections.OrderedDict()      # link -> [words, day]
    for source in sources:
        columns = {column.strip() for column in source["column"].split(";")}
        if source["row_id"] in names:
            words = names[source["row_id"]]
        elif source["row_id"] in offices_ids:
            words = "Its offices"
        elif source["row_id"] == organisation["id"] and columns & copied and not columns & {"trouble_found", "notes"}:
            words = "About it"
        else:
            continue
        if organisation["id"] in NO_PDF_SOURCES and urlsplit(source["link"]).path.lower().endswith(".pdf"):
            continue
        if source["source_type"] == "news":
            words = "News report"
        elif source["source_type"] == "official":
            words = "Government website" if words == "About it" else words + " (government website)"
        # One page can prove many things. "About it" says the most for the
        # home page; the newest day it was seen is the one to print.
        old = found.get(source["link"])
        if not old:
            found[source["link"]] = [words, source["date_seen"]]
        else:
            old[1] = max(old[1], source["date_seen"])
    order = {"About it": 0, "Government website": 0, "Its offices": 1, "News report": 3}
    lines = sorted(found.items(), key=lambda item: order.get(item[1][0], 2))
    clean_words = lambda words: words if not any(check_site.find_phrases(words, check_site.BANNED_NAMES)) else "What it offers"
    return " | ".join(f"{clean_words(words).replace('|', ',')} {link} {day}" for link, (words, day) in lines if " " not in link)


def lines_of(organisation, services, branches, sources):
    """Everything one organisation gives: (its lines for places.csv, its lines
    for place-services.csv). Every column is named here one by one, so a new
    column in the database never slips in by itself."""
    kind = kind_of(organisation)
    everywhere = any(is_all_india(service) for service in services)
    service_lines = []
    for service in services:
        need = NEED_OF_SERVICE[service["service"]]
        text = lambda column: clean(service[column], organisation, need == "invest")
        fee = text("fee")
        same = service["smallest_amount"] and service["largest_amount"].startswith(service["smallest_amount"])
        service_lines.append({
            "database_id": organisation["id"], "service": service["service_id"].split("--")[-1], "need": need,
            "name": clean(service["service_name"], organisation) or service["service"].capitalize(),
            "who_can_join": text("who_can_use"),
            "where": "" if is_all_india(service) else text("area"),
            "smallest_amount": "" if same else text("smallest_amount"), "largest_amount": text("largest_amount"),
            "fee": NOT_PUBLISHED if fee.lower().startswith("not published") else fee,
            "papers_needed": text("papers_needed"), "how_to_join": steps(text("how_to_join")) if text("how_to_join") else "",
            "link": service["link"] if service["link"].startswith("http") else "",
        })

    # A place you join (a cooperative, a network): the same steps for everything
    # are said once, at the top. Elsewhere they stay beside what you apply for.
    all_steps = {line["how_to_join"] for line in service_lines}
    shared_steps = all_steps.pop() if len(all_steps) == 1 and kind in ("cooperative", "network") else ""
    if shared_steps:
        for line in service_lines:
            line["how_to_join"] = ""

    needs = [key for key in build_site.ALL_NEEDS if any(line["need"] == key for line in service_lines)]
    name = re.sub(r",?\s+(Private |Pvt\.? )?(Ltd|Limited)\.?$", "", clean(organisation["name"], organisation) or organisation["name"])
    record = has_official_record(organisation, sources)
    place = {column: "" for column in build_site.PLACES_COLUMNS}
    place.update({
        "name": name, "official_name": organisation["name"], "type": kind,
        "can_do": "; ".join(build_site.ALL_NEEDS[key]["can_do"] for key in needs),
        "website": organisation["website"] if re.match(r"^https?://\S+$", organisation["website"]) else "",
        "registration_law": clean(organisation["registration_law"], organisation),
        "registration_number": organisation["registration_number"].replace("|", ","),
        "how_to_join": shared_steps, "database_id": organisation["id"],
        "badge": check_places.REGISTERED if record else check_places.LISTED,
        "checked_on": record["date_seen"] if record else "",
        "checked_how": f"{OFFICIAL_MATCH}." if record else "",
    })
    # Their own words about Shariah. If the only money service was left out as
    # closed, those words speak of something that is not on the page.
    # "No Shariah claim" means there is no Shariah check to show: the other
    # sentences speak of something else, so the box stays empty.
    no_claim = re.search(r"\bno Shariah (or halal )?claim\b|\bdo not say (halal|Shariah)\b|\bno statement about Shariah\b", organisation["shariah_side"], re.I)
    if not no_claim and (organisation["money_service_left_out"] is False or set(needs) & {"save", "borrow", "invest"}):
        place["shariah_check_as_they_say"] = clean(organisation["shariah_side"], organisation)
    for key in needs:
        place[build_site.ALL_NEEDS[key]["column"]] = card_line([line["name"] for line in service_lines if line["need"] == key])

    tail = organisation["id"][len(build_site.make_slug(state_of(organisation["id"]) or "india")) + 1:]
    cities = offices_by_city(organisation, branches)
    if everywhere:                         # one line for the whole country, with its head office
        cities = collections.OrderedDict(list(cities.items())[:1] or [(("", ""), [])])
    lines = []
    for (state, city), offices in cities.items():
        first, others = (offices[0], offices[1:]) if offices else (None, [])
        city_slug = build_site.make_slug(city)
        days = [row["checked_on"] for row in services + offices if row["checked_on"]]
        line = {**place, "state": state, "city": city, "works_in": ALL_INDIA if everywhere else "",
                "slug": tail if everywhere or city_slug in tail else f"{tail}-{city_slug}",
                "found_on": min(days) if days else "",
                "sources": sources_of(organisation, services, offices, sources)}
        if first:
            line.update({"area": area_of(first), "address": address_of(first), "phone": first["office_phone"],
                         "email": first["email"], "timings": clean(first["timings"], organisation)})
            line["other_offices"] = "|".join(
                ": ".join(part for part in (area_of(office) or city, address_of(office)) if part)
                + (f" ({office['office_phone']})" if office["office_phone"] else "") for office in others)
        if organisation["id"] in NO_ADDRESS:
            line.update({"area": "", "address": "", "other_offices": ""})
        lines.append(line)
    return lines, service_lines


# ==========================================================================
# WHAT THE DATABASE GIVES TODAY
# ==========================================================================

def read_database(database):
    """Everything that may go on the map today, and why the rest may not:
    a dict with places, services, status, not_ready, refused, closed, waiting."""
    status_of = {row["area"]: row["status"] for row in read_table(database, "progress.csv")}
    by_organisation = collections.defaultdict(lambda: {"branches": [], "services": [], "sources": []})
    for name in ("branches", "services"):
        for row in read_table(database, name + ".csv"):
            by_organisation[row["organisation_id"]][name].append(row)
    for row in read_table(database, "sources.csv"):
        by_organisation[row["row_id"].split("--")[0]]["sources"].append(row)

    result = {"places": [], "services": [], "status": status_of, "not_ready": set(), "refused": {}, "closed": [], "no_city": [],
              "waiting": [], "names": {}}
    for organisation in read_table(database, "organisations.csv"):
        rows = by_organisation[organisation["id"]]
        result["names"][organisation["id"]] = organisation["name"]
        reason = why_not(organisation)
        waiting = [batch for batch in batches_of(organisation, rows["services"], status_of) if status_of.get(batch) not in READY]
        if waiting:
            result["not_ready"].add(organisation["id"])
            if organisation["id"] in FOUND_BY_NATIONAL and not reason:
                result["waiting"].append(f'{organisation["name"]}: waits for {" and ".join(waiting)}')
            continue
        if reason:
            result["refused"][organisation["id"]] = reason
            continue
        unknown = [service["service"] for service in rows["services"] if service["service"] not in NEED_OF_SERVICE]
        if unknown:
            raise Stop(f'{organisation["id"]}: "{unknown[0]}" is a new kind of service. Add it to NEED_OF_SERVICE in this script.')
        closed = [service for service in rows["services"] if is_closed_now(service, organisation, rows["services"])]
        open_now = [service for service in rows["services"] if service not in closed]
        result["closed"] += [(organisation["name"], service["service_name"]) for service in closed]
        # Investing has no building on a city's page: it is only for "all over India".
        if not any(is_all_india(service) for service in open_now):
            open_now = [service for service in open_now if NEED_OF_SERVICE[service["service"]] != "invest"]
        if not open_now:
            result["refused"][organisation["id"]] = "nothing it offers is open now"
            continue
        organisation["money_service_left_out"] = any(NEED_OF_SERVICE[service["service"]] in ("save", "borrow", "invest") for service in closed)
        places, services = lines_of(organisation, open_now, rows["branches"], rows["sources"])
        if not places:
            result["no_city"].append(organisation["name"])
            continue
        result["places"] += places
        result["services"] += services
    return result


# ==========================================================================
# PUTTING IT TOGETHER WITH THE LINES THAT ARE HERE
# ==========================================================================

def find_same_place(old, new_lines):
    """The new line that is the same place as this line of our sheet: the same
    organisation in the same city. None if there is none."""
    if old["database_id"]:
        spot = lambda row: row["works_in"] or (row["state"], row["city"].lower())
        return next((new for new in new_lines if new["database_id"] == old["database_id"] and spot(new) == spot(old)), None)
    # Written by hand: the same name in the same state. The same city is the
    # first choice; else one city can have two names (Hyderabad, Secunderabad).
    names = lambda row: {check_places.plain_name(row[column]) for column in ("name", "official_name") if row[column]}
    same = [new for new in new_lines if names(old) & names(new) and (new["works_in"] or new["state"] == old["state"])]
    return next((new for new in same if new["city"].lower() == old["city"].lower()), same[0] if same else None)


def keep_from_old(old, new):
    """The new line, with what a person or the places checker wrote kept."""
    line = {**new, "slug": old["slug"], "hidden": old["hidden"], "latitude": old["latitude"], "longitude": old["longitude"]}
    if check_places.plain_name(old["official_name"]) == check_places.plain_name(new["official_name"]):
        line["name"] = old["name"]         # a shorter name, written by hand
    if old["hidden"].endswith(HIDDEN_WORDS):
        line["hidden"] = ""                # this script hid it, and the database lists it again
    checker_wrote = old["badge"] and not old["checked_how"].startswith(OFFICIAL_MATCH)
    if old["badge"] == check_places.VISITED or (checker_wrote and new["badge"] == check_places.LISTED):
        line.update({column: old[column] for column in ("badge", "checked_on", "checked_how")})
    return line


def put_together(old_places, old_services, found, today):
    """(the new places, the new services, news). news is a list of (what, name,
    city) for the report."""
    news, places = [], []
    waiting = list(found["places"])
    for old in old_places:
        new = find_same_place(old, waiting)
        if new:
            waiting.remove(new)
            line = keep_from_old(old, new)
            if line != old:
                news.append(("changed", line["name"], line["city"] or "All India"))
            places.append(line)
        elif old["database_id"] and old["database_id"] not in found["not_ready"] and not old["hidden"]:
            places.append({**old, "hidden": f"{today}: {HIDDEN_WORDS}"})
            news.append(("hidden", old["name"], old["city"] or "All India"))
        else:
            places.append(old)             # written by hand, or its batch is not ready now
    slugs = {line["slug"] for line in places}
    for line in waiting:
        if line["slug"] in slugs:          # another state has a place with this name
            line["slug"] = build_site.make_slug(f"{line['slug']} {line['state']}")
        slugs.add(line["slug"])
        places.append(line)
        news.append(("new", line["name"], line["city"] or "All India"))
    used = {line["database_id"] for line in places if line["database_id"]}
    copied = {line["database_id"] for line in found["services"]}
    services = [line for line in old_services if line["database_id"] in used - copied] + found["services"]
    services.sort(key=lambda line: line["database_id"])          # a stable sort: each place keeps its own order
    return places, services, news


# ==========================================================================
# THE REPORT — what is new, and the counts by state.
# ==========================================================================

def print_list(title, lines):
    if lines:
        print(f"\n{title}")
        for line in lines:
            print(f"  {line}")


def print_report(found, places, news):
    ready = [area for area, status in found["status"].items() if status in READY]
    working = [f"{area} ({status})" for area, status in found["status"].items() if status not in READY and status != "not started"]
    print(f"Ready to copy: {', '.join(ready) or 'no batch'}.")
    print(f"Not ready, so not copied: {', '.join(working) or 'none'}.")
    waiting = len(found["status"]) - len(ready) - len(working)
    if waiting:
        print(f"Not started: {waiting} more.")

    for what, title in (("new", "NEW"), ("changed", "CHANGED"), ("hidden", "HIDDEN (the database no longer allows them)")):
        print_list(f"{title}: {sum(1 for item in news if item[0] == what)}",
                   [f"{name}, {city}" for kind, name, city in news if kind == what])
    if not news:
        print("\nNothing is new.")

    reasons = collections.Counter(found["refused"].values())
    print_list("LEFT OUT, from the ready batches:", [f"{number} × {reason}" for reason, number in reasons.items()])
    print_list("LEFT OUT, because of its name (house rule 1):",
               [found["names"][key] for key, reason in found["refused"].items() if reason == NAME_NOT_ALLOWED])
    print_list("WAITS FOR A YES FROM MAS:", [found["names"][key] for key, reason in found["refused"].items() if reason == MAS_DECIDES])
    print_list("LEFT OUT, because this one service is closed now:", [f"{service} ({name})" for name, service in found["closed"]])
    print_list("LEFT OUT, because no city is known:", found["no_city"])
    print_list("NOT YET, because the national list found them:", found["waiting"])
    print_list("WORDS LEFT OUT (the house rules do not allow them on a page):",
               [f"{name}: {sentence}" for name, sentence in dict.fromkeys(left_out_words)])

    # Written by hand on the map, while the database says no: MAS must know.
    by_hand = {check_places.plain_name(place["official_name"] or place["name"]): place["name"]
               for place in places if not place["database_id"] and not place["hidden"]}
    print_list("LOOK AT THESE: written by hand on the map, but the database would not show them:",
               [f"{by_hand[check_places.plain_name(found['names'][key])]}: {reason}" for key, reason in found["refused"].items()
                if check_places.plain_name(found["names"][key]) in by_hand])

    shown = [place for place in places if not place["hidden"]]
    states = collections.Counter("All over India" if place["works_in"] else place["state"] for place in shown)
    print("\nON THE MAP, BY STATE:")
    for state, number in sorted(states.items(), key=lambda item: (-item[1], item[0])):
        cities = sorted({place["city"] for place in shown if place["state"] == state and not place["works_in"]})
        print(f"  {state}: {number}" + (f"  ({', '.join(cities)})" if cities else ""))
    print(f"  Together: {len(shown)}")


# ==========================================================================
# RUN IT
# ==========================================================================

def read_ours(rel_file, columns):
    """Our own sheet: its lines (a column it does not have yet is empty), and
    its line break."""
    path = SITE / rel_file
    if not path.is_file():
        return [], "\n"
    _, rows, line_break = check_places.read_sheet(path)
    return [{column: row.get(column, "") for column in columns} for row in rows], line_break


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")     # Windows: never stop on a letter it can't show
    parser = argparse.ArgumentParser(description="Copies the researched places from the private database to the halal map.")
    parser.add_argument("--check", action="store_true", help="show what is new, but change nothing")
    parser.add_argument("--database", type=Path, default=DATABASE, metavar="PATH", help="the folder purevesting-database")
    args = parser.parse_args()

    old_places, places_break = read_ours(build_site.PLACES_FILE, build_site.PLACES_COLUMNS)
    old_services, services_break = read_ours(SERVICES_FILE, SERVICES_COLUMNS)
    try:
        found = read_database(args.database)
    except Stop as problem:
        print(f"Stopped, nothing changed. {problem}")
        return 1
    places, services, news = put_together(old_places, old_services, found, datetime.date.today().isoformat())
    print_report(found, places, news)

    print()
    if args.check:
        print("--check: nothing was changed.")
        return 0
    check_places.write_sheet(SITE / build_site.PLACES_FILE, build_site.PLACES_COLUMNS, places, places_break)
    check_places.write_sheet(SITE / SERVICES_FILE, SERVICES_COLUMNS, services, services_break)
    print(f"Written: {build_site.PLACES_FILE} and {SERVICES_FILE}. Now run the page maker: python3 scripts/build_site.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
