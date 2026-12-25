"""
THE WATCH ON FACTS THAT CHANGE (step 1.6, 24 Dec 2026)
Shows on: nothing you can see, except the "as of" dates it moves on the
PPF and Sukanya pages and in the missing list (/search/ and the answer
pages made from data/missing.csv).

    python3 scripts/autopilot/watch_facts.py

Every day it opens the official pages below and compares what matters
with what it saw last time. Nothing changed: nobody hears anything.
Something really changed: MAS gets a message that says what changed, with
a prompt he can paste. It never changes a rate or a rule on a page: the
words around a rate change with it, and those wait for his "go live".

  savings rates    PPF, Sukanya, post office: India Post's own list
  EPF rate         two finance sites that list it by year (EPFO's own
                   site refuses robots)
  bank rates       RBI's repo rate, and SBI's fixed deposit rate
  RBI's rules      RBI's two news feeds: loan recovery, Islamic banking
  new products     RBI's list of banks, the insurance regulator's two
                   lists, the NPS Trust's list, AMFI's list of funds, and
                   two guides: does something from data/missing.csv exist now?
  NSE's rule book  the part on the Shariah indices
  dates            things that must be done on a day known in advance

A page that has not opened for 7 days: MAS is told once.
What it remembers is in data/autopilot/facts.json.
"""

import csv
import datetime
import hashlib
import io
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (SITE, LooksWrong, NotToday, add_news, date_words, download, page_words, prompt_box, put,  # noqa: E402
                    read, read_state, run, today, write, write_state)

SILENT_DAYS = 7

PPF_PAGE, SSY_PAGE = "instruments/ppf/index.html", "instruments/sukanya-samriddhi/index.html"
SETTINGS = "assets/calc/riba-settings.js"
WAIT = 'Put it on a branch, run the tests and the checker, and wait for my "go live".'

INDIA_POST = "https://www.indiapost.gov.in/banking-services/savings"
EPF_PAGES = ("https://www.bajajfinserv.in/investments/epf-interest-rate",
             "https://www.etmoney.com/learn/income-tax/epf-interest-rate/")
RBI_HOME = "https://www.rbi.org.in/"
SBI_DEPOSITS = "https://sbi.co.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits"
RBI_FEEDS = ("https://www.rbi.org.in/pressreleases_rss.xml", "https://www.rbi.org.in/notifications_rss.xml")
RBI_BANKS = "https://www.rbi.org.in/scripts/banklinks.aspx"
LIFE_INSURERS = "https://irdai.gov.in/en/list-of-life-insurers1"
GENERAL_INSURERS = "https://irdai.gov.in/list-of-general-insurers"
NPS_SCHEMES = "https://npstrust.org.in/msf-asset-allocation"
FUND_LIST = "https://portal.amfiindia.com/spages/NAVAll.txt"
HOME_LOAN_GUIDE = "https://www.halalwallet.in/home-financing"
CARD_GUIDE = "https://islamiccreditcard.com/india.html"
RULE_BOOK = "https://www.niftyindices.com/Methodology/Method_NIFTY_Equity_Indices.pdf"

# Words that would mean a halal product on an official list.
HALAL_WORDS = re.compile(r"\b(?:islam\w*|shari\w*|halal|takaful|ethical)\b", re.I)

# RBI titles that can change /your-rights/, /halal-bank-india/ or
# /is-it-registered/.
RBI_TITLES = re.compile(r"recovery agent|recovery of loans|loan recovery|responsible (?:business|lending) conduct|"
                        r"fair practices code|islamic|interest[- ]free|shari\w*|digital lending", re.I)

# Things known in advance: (from this day on, the title, the words, the prompt).
DATES = [
    ("2027-01-01", "Today RBI's new loan recovery rules start",
     "RBI's amendment directions of 6 August 2026 start on 1 January 2027. /your-rights/ still says \"Starts 1 Jan 2027\".",
     "Rewrite /your-rights/ in the present tense: drop the \"In force now\" and \"Starts 1 Jan 2027\" markers, say \"from 1 "
     "January 2027\" only where it still helps, and check each rule against RBI's own pages first."),
    ("2030-10-01", "The Ramadan banner needs new dates",
     "The banner's dates end with Ramadan 2031.",
     "Add the next five Ramadans to SEASONS in scripts/season_switch.py (expected dates for India), and to its tests."),
]


# ==========================================================================
# WHAT IT READS — each part gives back a small value to compare
# ==========================================================================

def savings_rates():
    """{"ppf": 7.1, …} from India Post's list of savings schemes."""
    words = page_words(download(INDIA_POST))
    names = {"savings_account": "SB", "recurring_deposit": "RD", "ppf": "PPF", "sukanya": "SSA", "nsc": "NSC"}
    rates = {}
    for name, short in names.items():
        found = re.search(rf"\({short}\)\s*Rate of Interest:?\s*(\d+(?:\.\d+)?)\s*%", words)
        if found:
            rates[name] = float(found.group(1))
    missing = [name for name in ("recurring_deposit", "ppf", "sukanya", "nsc") if name not in rates]
    if missing:
        raise LooksWrong(f"India Post's page looks different: the rate of {', '.join(missing)} was not found on it.")
    return rates


def epf_rate():
    """["2025-26", 8.25]: the newest year both sites agree on."""
    seen = []
    for address in EPF_PAGES:
        try:
            words = page_words(download(address, tries=2))
        except NotToday as reason:
            print(reason)
            continue
        years = re.findall(r"\b(20\d\d)\s?[-–]\s?(?:20)?(\d\d)\b\s*:?\s*(\d\.\d{1,2})\s?%", words)
        if years:
            start, end, rate = max(years)
            seen.append([f"{start}-{end}", float(rate)])
    if not seen:
        raise NotToday("Neither of the two pages with the EPF rate could be read.")
    return min(seen)                         # the older one, until both have the new year


def bank_rates():
    words = page_words(download(RBI_HOME))
    repo = re.search(r"Policy Repo Rate\s*:\s*(\d+\.\d+)\s*%", words)
    if not repo:
        raise LooksWrong("RBI's home page looks different: the repo rate was not found on it.")
    words = page_words(download(SBI_DEPOSITS))
    one_year = re.search(r"1 Year to less than 2 years\s+(\d+\.\d+)", words, re.I)
    if not one_year:
        raise LooksWrong("SBI's page looks different: its one-year deposit rate was not found on it.")
    return {"repo": float(repo.group(1)), "sbi_one_year": float(one_year.group(1))}


def rbi_news():
    """RBI's newest titles that touch our pages: {link: title}."""
    found = {}
    for address in RBI_FEEDS:
        feed = download(address)
        for title, link in re.findall(r"<item>.*?<title>(.*?)</title>.*?<link>(.*?)</link>", feed, re.S):
            title = page_words(re.sub(r"<!\[CDATA\[|\]\]>", "", title))
            if RBI_TITLES.search(title):
                found[link.replace("&amp;", "&").strip()] = title
    return found


def halal_names(words, around=45):
    """Each halal word on an official list, with the words next to it."""
    return sorted({re.sub(r"\s+", " ", words[max(0, m.start() - around): m.end() + around]).strip()
                   for m in HALAL_WORDS.finditer(words)})


def new_products():
    """{what is missing today: what the official lists say about it}."""
    banks = page_words(download(RBI_BANKS))
    if "State Bank of India" not in banks:
        raise LooksWrong("RBI's list of banks looks different: State Bank of India is not on it.")
    insurers = page_words(download(LIFE_INSURERS)) + " " + page_words(download(GENERAL_INSURERS))
    if "HDFC Life" not in insurers:
        raise LooksWrong("The insurance regulator's list looks different: HDFC Life is not on it.")
    pension, page = "", 0
    while page < 10:
        words = page_words(download(f"{NPS_SCHEMES}?page={page}"))
        part = words.partition("Scheme Name")[2].partition("Fixed Income Instruments include")[0]
        if not re.search(r"\d+(?:\.\d+)? Cr\b", part) or part in pension:
            break
        pension, page = pension + " " + part, page + 1
    if not pension:
        raise LooksWrong("The NPS Trust's list looks different: no schemes were found on it.")
    funds = set()
    for line in download(FUND_LIST).splitlines():
        columns = line.split(";")
        if len(columns) > 4 and HALAL_WORDS.search(columns[3]):
            funds.add(re.split(r"\s*-|\s+(?:direct|regular)\b", columns[3], flags=re.I)[0].strip().title())
    if not funds:
        raise LooksWrong("AMFI's list of funds looks different: not one Shariah or ethical fund is on it.")
    home = page_words(download(HOME_LOAN_GUIDE))
    card = page_words(download(CARD_GUIDE))
    return {
        "islamic-bank": halal_names(banks), "takaful": halal_names(insurers), "shariah-pension": halal_names(pension),
        "shariah-debt-fund": sorted(funds),
        "halal-home-loan": ["still none"] if "There is no Islamic home financing in India" in home else ["the guide's words changed"],
        "halal-credit-card": ["still none"] if "No Indian bank" in card else ["the guide's words changed"],
    }


def rule_book():
    """A fingerprint of the Shariah part of NSE's rule book, and its limits."""
    pdf = download(RULE_BOOK, as_bytes=True, headers={"Referer": "https://www.niftyindices.com/"})
    text = subprocess.run(["pdftotext", "-q", "-", "-"], input=pdf, stdout=subprocess.PIPE).stdout.decode("utf-8", errors="replace")
    words = re.sub(r"\s+", " ", text)
    start = words.rfind("What is a Shariah Index?")
    part = words[start: start + 9000]
    end = re.search(r" 3[5-9]\. [A-Z]", part)
    part = part[: end.start()] if end else part
    limits = re.findall(r"less than or equal to (\d+(?:\.\d+)?)\s?%", part)
    if start == -1 or not limits:
        raise LooksWrong("The Shariah part of NSE's rule book was not found.")
    part = re.sub(r"\b\d{1,3}\b(?= Nifty)|[A-Z][a-z]+ 20\d\d", "", part)     # page numbers and the edition's month
    return {"limits": limits, "fingerprint": hashlib.sha256(part.encode()).hexdigest()[:16]}


# ==========================================================================
# WHAT A CHANGE MEANS
# ==========================================================================

def tell(title, what, prompt):
    add_news(title, f"**What happened.** {what}\n\n{prompt_box(prompt)}")


def site_rates():
    """The rates on our own pages, to compare with the official ones."""
    settings = read(SETTINGS)

    def setting(name):
        return float(re.search(rf"\b{name}:\s*([\d.]+)", settings).group(1))
    return {
        "ppf": float(re.search(r'You get <span class="num">([\d.]+)%', read(PPF_PAGE)).group(1)),
        "sukanya": float(re.search(r'<h3><span class="num">([\d.]+)%</span> a year', read(SSY_PAGE)).group(1)),
        "riba_ppf": setting("ppf"), "riba_sukanya": setting("sukanyaSamriddhi"),
        "nsc": setting("postOffice"), "recurring_deposit": setting("recurringDeposit"), "epf": setting("epf"),
    }


def compare_savings(official, state):
    ours = site_rates()
    pairs = [("PPF", official["ppf"], ours["ppf"], "/instruments/ppf/"),
             ("Sukanya Samriddhi", official["sukanya"], ours["sukanya"], "/instruments/sukanya-samriddhi/"),
             ("PPF", official["ppf"], ours["riba_ppf"], "the Riba Check (ppf in riba-settings.js)"),
             ("Sukanya Samriddhi", official["sukanya"], ours["riba_sukanya"], "the Riba Check (sukanyaSamriddhi)"),
             ("Post office (NSC)", official["nsc"], ours["nsc"], "the Riba Check (postOffice)"),
             ("Recurring deposit", official["recurring_deposit"], ours["recurring_deposit"], "the Riba Check (recurringDeposit)")]
    different = [f"- {name}: {now}% now, {page} says {was}%" for name, now, was, page in pairs if now != was]
    if different and state.get("told") != official:
        listed = "\n".join(different)
        tell(f"The government changed a savings rate ({date_words(today())})",
             f"India Post's list has new rates:\n\n{listed}\n\nThe pages still show the old ones.",
             f"The small savings rates changed. India Post's list ({INDIA_POST}):\n{listed}\nCheck them on that page, then change "
             f"each page listed. In assets/calc/riba-settings.js also change ratesAsOf, and work out the test link's figures "
             f"again (README.md, \"The test link\"). {WAIT}")
        state["told"] = official
    if not different:
        state.pop("told", None)
        move_rate_dates()


def move_rate_dates():
    """The rate is the same as India Post's: once a quarter, from the 15th
    of its first month, the date in the sources moves to today."""
    now = today()
    quarter = datetime.date(now.year, (now.month - 1) // 3 * 3 + 1, 15)
    for page in (PPF_PAGE, SSY_PAGE):
        text = read(page)
        old = re.search(r'<time datetime="([\d-]+)" data-rate-checked>', text)
        if old and now >= quarter > datetime.date.fromisoformat(old.group(1)):
            write(page, put(text, r'<time datetime="([\d-]+)" data-rate-checked>([\w ]+)</time>',
                            [now.isoformat(), date_words(now)], f"the date of the rate on {page}"))
            print(f"The rate is unchanged: the date on {page} is today.")


def compare_epf(value, state):
    ours = site_rates()["epf"]
    if value[1] != ours and state.get("told") != value:
        tell(f"The EPF rate changed: {value[1]}% for {value[0]}",
             f"Two finance sites list {value[1]}% for {value[0]}. The Riba Check still counts with {ours}%.",
             f"The EPF rate for {value[0]} seems to be {value[1]}% (the site has {ours}%). Check it in a government press "
             f"release, then change epf and ratesAsOf in assets/calc/riba-settings.js, and work out the test link's figures "
             f"again (README.md, \"The test link\"). {WAIT}")
        state["told"] = value


def compare_banks(value, state):
    before = state.setdefault("told", value)
    repo, deposit = value["repo"] - before["repo"], value["sbi_one_year"] - before["sbi_one_year"]
    if abs(repo) >= 0.25 or abs(deposit) >= 0.5:
        moved = (f"- RBI's repo rate: {before['repo']}% before, {value['repo']}% now\n"
                 f"- SBI's one-year fixed deposit: {before['sbi_one_year']}% before, {value['sbi_one_year']}% now")
        tell(f"Bank rates moved ({date_words(today())})",
             f"{moved}\n\nBanks follow this with their loan and deposit rates. The typical rates on the loan calculator and in "
             f"the Riba Check may be old now.",
             f"Bank rates moved:\n{moved}\nLook up what big Indian banks charge and pay today. Do the typical rates on "
             f"/loan-calculator/ (TYPICAL, and \"Read more\") and in assets/calc/riba-settings.js still look typical? Change the "
             f"ones that don't, with ratesAsOf and the test link's figures. {WAIT}")
        state["told"] = value


def compare_rbi(value, state):
    seen = state.setdefault("seen", None)
    if seen is not None:
        for link, title in value.items():
            if link not in seen:
                tell(f"RBI published something our pages may need: {title[:90]}", f"RBI put this on its site:\n\n- [{title}]({link})",
                     f"RBI published \"{title}\": {link}\nRead it. Does it change a rule on /your-rights/, /halal-bank-india/ or "
                     f"/is-it-registered/? Tell me yes or no in one line. If yes, change the page: a rule goes on it only if it "
                     f"can be read on RBI's own pages, with its RBI date. {WAIT}")
    state["seen"] = sorted(set(seen or []) | set(value))[-200:]


def compare_products(value, state):
    before = state.setdefault("told", value)
    questions = {row["slug"]: row for row in csv.DictReader(io.StringIO(read("data/missing.csv")))}
    changed = [slug for slug in value if value[slug] != before.get(slug)]
    for slug in changed:
        new = [name for name in value[slug] if name not in before.get(slug, [])]
        if new:
            name = questions.get(slug, {}).get("name", slug)
            listed = "\n".join(f"- {item}" for item in new[:10])
            tell(f"Does this exist now? {name}", f"The site says \"not yet\" for: {name}. A list we watch has something new:\n\n{listed}",
                 f"The site says there is no \"{name}\" in India yet (data/missing.csv, {slug}). A list we watch now has:\n{listed}\n"
                 f"Open the sources in that row and search the web once. If one really exists, delete its line, change the pages "
                 f"that say \"not yet\" (for the pension also /instruments/nps/, for a fund also /compare/shariah-mutual-funds/), "
                 f"and draft a line for the email list. If not, tell me in one line why. {WAIT}")
    state["told"] = value
    if changed:
        return
    # Nothing new on any list. Once every 3 months the "looked at" date
    # in the missing list moves to today.
    text = read("data/missing.csv")
    dates = {row["checked_on"] for row in questions.values()}
    if (today() - datetime.date.fromisoformat(min(dates))).days >= 90:
        now = today()
        for old in dates:
            text = text.replace(f",{old},", f",{now.isoformat()},")
        text = re.sub(r"(list of every fund, )\d{1,2} \w+ \d{4}", rf"\g<1>{date_words(now)}", text)
        write("data/missing.csv", text)
        subprocess.run([sys.executable, str(SITE / "scripts" / "build_site.py")], stdout=subprocess.DEVNULL)
        print("Nothing new exists: the missing list's date is today.")


def compare_rule_book(value, state):
    before = state.setdefault("told", value)
    if value != before:
        limits = "" if value["limits"] == before["limits"] else (f" The limits it lists were {', '.join(before['limits'])}% and "
                                                                 f"are now {', '.join(value['limits'])}%.")
        tell(f"NSE changed its Shariah rules ({date_words(today())})",
             f"The part on Shariah indices in NSE's rule book has different words now.{limits}",
             f"NSE changed the section on Shariah indices in its rule book: {RULE_BOOK}\n{limits.strip()}\nCompare it with "
             f"/methodology/ (the limits 25%, 2.5% and 90%, the steps, the edition in the sources), /check-a-stock/ with "
             f"assets/calc/screen.js and assets/share-card.js (the same limits) and /halal-stocks/. Tell me what "
             f"changed, in simple words, then change the pages. {WAIT}")
        state["told"] = value


def tell_dates(state):
    told = state.setdefault("told", [])
    for day, title, words, prompt in DATES:
        if today().isoformat() >= day and title not in told:
            tell(title, words, f"{prompt} {WAIT}")
            told.append(title)


WATCHED = {
    "savings rates": (savings_rates, compare_savings),
    "EPF rate": (epf_rate, compare_epf),
    "bank rates": (bank_rates, compare_banks),
    "RBI's rules": (rbi_news, compare_rbi),
    "new halal products": (new_products, compare_products),
    "NSE's rule book": (rule_book, compare_rule_book),
}


# ==========================================================================
# RUN IT
# ==========================================================================

def main():
    state, now = read_state("facts"), today()
    opened = 0
    for name, (look, compare) in WATCHED.items():
        part = state.setdefault(name, {})
        try:
            value = look()
        except NotToday as reason:
            print(f"{name}: {reason}")
            last = datetime.date.fromisoformat(part.setdefault("opened", now.isoformat()))
            if (now - last).days >= SILENT_DAYS and not part.get("silent_told"):
                tell(f"An official page has not opened for {SILENT_DAYS} days: {name}",
                     f"The autopilot could not read this since {date_words(last)}: {reason}",
                     f"The autopilot (scripts/autopilot/watch_facts.py, \"{name}\") cannot open its page since {date_words(last)}: "
                     f"{reason}\nFind the page's new address, or another official page with the same facts. {WAIT}")
                part["silent_told"] = True
            continue
        except LooksWrong as reason:
            # The page has a new shape. MAS is told once; the other parts go on.
            print(f"{name}: {reason}")
            if not part.get("strange_told"):
                tell(f"An official page looks different: {name}", f"{reason} The autopilot can't read it until this is fixed.",
                     f"The autopilot (scripts/autopilot/watch_facts.py, \"{name}\") can't read its page any more: {reason}\n"
                     f"Open the page, fix the script, and check that the facts on our pages are still right. {WAIT}")
                part["strange_told"] = True
            continue
        opened += 1
        part.pop("silent_told", None)
        part.pop("strange_told", None)
        # The day it last opened. Written every second day, so a quiet
        # week does not fill the history of the site with saves.
        if (now - datetime.date.fromisoformat(part.get("opened", "2000-01-01"))).days >= 2:
            part["opened"] = now.isoformat()
        compare(value, part)
        part["value"] = value
        print(f"{name}: looked at. {value if len(str(value)) < 400 else str(value)[:400] + '…'}")
    tell_dates(state.setdefault("dates", {}))
    write_state("facts", state)
    if not opened:
        raise NotToday("Not one of the official pages opened.")


if __name__ == "__main__":
    run(main)
