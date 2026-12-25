"""
NSE'S SHARIAH LIST AND EVERY FIGURE FROM IT (step 1.6, 24 Dec 2026)
Shows on: /screener/, /halal-stocks/, /methodology/, the home page and the
search box.

    python3 scripts/autopilot/nse_month.py

It looks every day. NSE puts up a new month once a month, usually in the
first week. On every other day it changes nothing.

When there is a new month:
  1. Downloads NSE's four files: the Nifty 500 list, the two sector files
     (who is in each index, with weights, and the date), and the list of
     every company on NSE.
  2. Checks them against last month: the number of companies, how many
     pass, how many changed, what the weights add up to. Anything strange:
     it stops and MAS is told.
  3. Works out the figures and puts them on /halal-stocks/, /methodology/
     and the home page. Every place is found by the words around it; if
     the words were changed, it stops.
  4. Runs scripts/update_screener.py on the saved files: the screener, the
     squares, the history file, the outside list, the page maker.
  5. Tells MAS if a company got a new name, so its old name can be added
     to the search.

On any day it also saves the two indices' returns from NSE's factsheets,
once per month, in data/nse/<date>/index-facts.json. The funds' job
(scripts/update_funds.py) reads them from there: NSE keeps only the newest
factsheet on its site.
"""

import csv
import datetime
import io
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import update_screener as screener  # noqa: E402
from common import (SITE, LooksWrong, NotToday, add_news, date_words, month_words, number_word,  # noqa: E402
                    prompt_box, put, read, run, set_page_date, today, write)
from nse_files import (COPIES, FACTS_NAME, FACTSHEETS, N500_SECTORS, N500_SECTORS_NAME, SHARIAH_SECTORS,  # noqa: E402
                       ask_nse, read_factsheet, read_sectors, saved_facts, saved_months)

# What is normal from one month to the next.
MOST_COMPANIES_APART = 6        # the Nifty 500 has 500 to 503 companies
MOST_PASS_CHANGE = 0.12         # the number that pass moves by 12% at most
MOST_CHANGED = 60               # companies that joined or left the Shariah list

# The same list on NSE's own archive, for a day niftyindices.com is down.
N500_SECOND_ADDRESS = "https://nsearchives.nseindia.com/content/indices/ind_nifty500list.csv"

# How the site writes NSE's sector names. A name that is not here gets
# small letters after the first word.
SECTOR_WORDS = {
    "Fast Moving Consumer Goods": "Fast-moving consumer goods",
    "Oil Gas & Consumable Fuels": "Oil, gas and consumable fuels",
}
FINANCE, POWER, IT = "Financial Services", "Power", "Information Technology"

# Short names of the big IT companies, as the page writes them.
SHORT_NAMES = {"INFY": "Infosys", "TCS": "TCS", "HCLTECH": "HCL Technologies", "TECHM": "Tech Mahindra",
               "WIPRO": "Wipro", "LTM": "LTM", "LTIM": "LTIMindtree", "PERSISTENT": "Persistent Systems",
               "COFORGE": "Coforge"}


# ==========================================================================
# 1 AND 2 — NSE'S FILES, READ AND CHECKED
# ==========================================================================

def symbols_of(csv_text):
    return {row["Symbol"].strip(): row for row in csv.DictReader(io.StringIO(csv_text))}


def todays_list():
    """NSE's list of the Nifty 500, from the first of NSE's two addresses
    that opens."""
    for address in (screener.N500_URL, N500_SECOND_ADDRESS):
        try:
            text = ask_nse(address)
        except NotToday as reason:
            print(reason)
            continue
        if text.startswith("Company Name") and text.count("\n") > 450:
            return text
    raise NotToday("NSE's list of the Nifty 500 did not open at either of its two addresses.")


def list_of_that_day(csv_text, wanted, last_csv_text, all_nse_text, sector_of):
    """NSE's list of the Nifty 500 has no date: it is today's list. The
    sector file has the companies on the month's last day. This keeps
    exactly those: a company that left since comes back from last month's
    list (or from NSE's list of every company), and one that joined since
    waits for next month."""
    now, before = symbols_of(csv_text), symbols_of(last_csv_text)
    everyone = {row[0].strip(): row for row in csv.reader(io.StringIO(all_nse_text)) if row}
    columns = next(csv.reader(io.StringIO(csv_text)))
    rows = []
    for symbol in wanted:
        row = now.get(symbol) or before.get(symbol)
        if not row and symbol in everyone:
            listed = everyone[symbol]            # symbol, name, series, …, ISIN, face value
            row = {"Company Name": re.sub(r"\bLimited$", "Ltd.", listed[1].strip()), "Industry": sector_of[symbol],
                   "Symbol": symbol, "Series": listed[2].strip(), "ISIN Code": listed[6].strip()}
        if not row:
            raise LooksWrong(f"NSE's sector file has a company ({symbol}) that is on none of NSE's lists.")
        rows.append(row)
    out = io.StringIO()
    writer = csv.DictWriter(out, columns, lineterminator="\n", extrasaction="ignore")
    writer.writeheader()
    writer.writerows(sorted(rows, key=lambda row: row["Company Name"].strip().lower()))
    return out.getvalue()


def check_against_last(day, last_day, n500, shariah, old_n500, old_shariah):
    """Stops if the new month looks strange next to the last one."""
    if day > today():
        raise LooksWrong(f"NSE's data is dated {date_words(day)}, in the future.")
    if (day + datetime.timedelta(days=5)).month == day.month:
        raise LooksWrong(f"NSE's data is dated {date_words(day)}, which is not the end of a month.")
    if abs(len(n500) - len(old_n500)) > MOST_COMPANIES_APART:
        raise LooksWrong(f"The Nifty 500 has {len(n500)} companies now and had {len(old_n500)} last time.")
    if abs(len(shariah) - len(old_shariah)) > len(old_shariah) * MOST_PASS_CHANGE:
        raise LooksWrong(f"{len(shariah)} companies pass now and {len(old_shariah)} passed last time "
                         f"({date_words(last_day)}). That is a bigger change than usual.")
    changed = set(shariah) ^ set(old_shariah)
    if len(changed) > MOST_CHANGED:
        raise LooksWrong(f"{len(changed)} companies joined or left the Shariah list in one go.")
    outside = set(shariah) - set(n500)
    if outside:
        raise LooksWrong(f"Shariah companies that are not in the Nifty 500: {', '.join(sorted(outside))}.")


# ==========================================================================
# 3 — THE FIGURES ON THE PAGES
# ==========================================================================

def sector_words(name):
    return SECTOR_WORDS.get(name, name[0] + name[1:].lower().replace("&", "and"))


def joined(names):
    return ", ".join(names[:-1]) + " and " + names[-1]


def work_out(day, n500_sectors, n500, shariah_sectors, shariah, sector_of, names):
    """Every figure the pages need, from the weights of one day. Stops if
    a sentence on a page would no longer be true."""
    count, companies = len(shariah), len(n500)
    if "INFY" not in shariah or "INFY" not in n500:
        raise LooksWrong("Infosys is not in both indices, and the share of the market's value is worked out from it.")
    by_count = count / companies * 100
    by_value = n500["INFY"] / shariah["INFY"] * 100
    fin_all, fin_shariah = n500_sectors.get(FINANCE, 0), shariah_sectors.get(FINANCE, 0)
    power = shariah_sectors.get(POWER, 0)

    # The sentences these figures sit in.
    if by_value >= by_count:
        raise LooksWrong("The page says \"less of the value passes\", and this month more of it does.")
    if max(n500_sectors, key=n500_sectors.get) != FINANCE:
        raise LooksWrong("The page says banks, insurers and lenders are the Nifty 500's biggest sector, and "
                         "this month they are not.")
    if fin_shariah > 1 or power > 1:
        raise LooksWrong("The page says financial services all but disappear and power barely appears. "
                         f"This month they are {fin_shariah:.2f}% and {power:.2f}%.")

    ranked = sorted((name for name in shariah_sectors if name not in (FINANCE, POWER)),
                    key=lambda name: -shariah_sectors[name])
    five, others = ranked[:5], ranked[5:]
    bars = [(sector_words(name), shariah_sectors[name]) for name in five]
    bars.append((f"The other {number_word(len(others))} sectors combined",
                 sum(shariah_sectors[name] for name in others)))
    bars += [("Financial services", fin_shariah), ("Power", power)]

    top_ten = sorted(shariah, key=lambda symbol: -shariah[symbol])[:10]
    it = [symbol for symbol in top_ten if sector_of[symbol] == IT]
    if len(it) < 2:
        raise LooksWrong("The page speaks of several IT companies in the index's top ten, and there are fewer than two.")
    return {
        "day": day, "count": count, "companies": companies,
        "by_count": f"{by_count:.1f}", "by_value": f"{by_value:.1f}",
        "infy_all": f"{n500['INFY']:.2f}", "infy_shariah": f"{shariah['INFY']:.2f}",
        "fin_all": f"{fin_all:.2f}", "fin_shariah": f"{fin_shariah:.2f}", "power": f"{power:.2f}",
        "squares": round(by_value / 100 * companies),
        "bars": bars, "total": f"{sum(shariah_sectors.values()):.2f}",
        "it_names": [SHORT_NAMES.get(symbol, re.sub(r"\s+(Ltd\.?|Limited)$", "", names[symbol])) for symbol in it],
        "it_share": f"{sum(shariah[symbol] for symbol in it):.2f}",
    }


def halal_stocks_page(text, f):
    """/halal-stocks/ with this month's figures."""
    day, where = f["day"], "/halal-stocks/"
    short_day = f"{day.day} {day.strftime('%b %Y')}"
    n, m = f["count"], f["companies"]
    text = put(text, r"(\d+) of the (\d+) companies in the Nifty 500 pass NSE's Shariah screen \((\d+ \w+ \d{4})\)",
               [n, m, short_day], f"the description of {where}", times=2)
    text = put(text, r"are halal\? (\d+) of the Nifty 500 pass", n, f"the title of {where} in WhatsApp")
    text = put(text, r"(\d+) of the (\d+) companies in the Nifty 500 pass NSE's Shariah screen, as of ([\w ]+?): "
                     r"about (\d+)% of the companies, and about (\d+)% of",
               [n, m, date_words(day), f"{float(f['by_count']):.0f}", f"{float(f['by_value']):.0f}"],
               f"the shared answer of {where}")
    text = put(text, r"Shariah screen <small>As of ([\w ]+)</small>", date_words(day), f"the date under the answer of {where}")
    text = put(text, r'data-count>([\d.]+)%</span>\s*<span class="stat-words">of the companies pass', f["by_count"],
               "the share of the companies")
    text = put(text, r'data-count>([\d.]+)%</span>\s*<span class="stat-words">of the market value passes', f["by_value"],
               "the share of the market value")
    for name, share in (("In the Nifty 500", f["fin_all"]), ("In the Shariah index", f["fin_shariah"])):
        text = put(text, rf'<span>{name}</span> <span class="num">([\d.]+)%</span></p>\s*'
                         rf'<div class="street-line" style="--to: ([\d.]+)"', [share, share], f"the street \"{name}\"")
    text = put(text, r"<p>The (\d+) are the companies NSE's screen", n, "the number in \"It is one screen's list\"")
    text = put(text, r"All (\d+), each halal or not halal", m, "the screener tile")
    text = put(text, r'<time datetime="([\d-]+)">([\w ]+)</time>\. ([\d.]+)% is\s+(\d+) ÷ (\d+)\. The market-value',
               [day.isoformat(), date_words(day), f["by_count"], n, m], f"the date in the sources of {where}")
    text = put(text, r"which is ([\d.]+)% of the Nifty 500 and ([\d.]+)% of the Shariah index:",
               [f["infy_all"], f["infy_shariah"]], "Infosys's two weights")
    text = put(text, r"so ([\d.]+) ÷ ([\d.]+) is the Shariah index's share", [f["infy_all"], f["infy_shariah"]],
               "Infosys's two weights, divided")
    ratio = float(f["infy_all"]) / float(f["infy_shariah"])
    text = put(text, r"pass are about ([\d.]+)% of the\s+Nifty 500's value \(Infosys is ([\d.]+)% of the Nifty 500 and "
                     r"([\d.]+)% of the\s+Shariah index, (\d+ \w+ \d+); ([\d.]+) / ([\d.]+) = ([\d.]+)\)\. ([\d.]+)% of "
                     r"(\d+) squares\s+is (\d+), so the switch greys out (\d+) of the (\d+) filled",
               [f["by_value"], f["infy_all"], f["infy_shariah"], short_day, f["infy_all"], f["infy_shariah"],
                f"{ratio:.3f}", f["by_value"], m, f["squares"], n - f["squares"], n], "the note above the squares' switch")
    text = put(text, r"var VALUE_SQUARES = (\d+);", f["squares"], "the number of squares by value")
    return set_page_date(text, today(), where)


def methodology_page(text, f):
    """/methodology/ with this month's figures."""
    day, where = f["day"], "/methodology/"
    text = put(text, r"Of the (\d+) companies in the Nifty 500 at the end of ([A-Z][a-z]+ \d{4}),\s+(\d+) pass",
               [f["companies"], month_words(day), f["count"]], f"the count on {where}")
    # The bars, written again: the five biggest sectors, the rest
    # together, then financial services and power.
    biggest = max(share for _, share in f["bars"])
    text = put(text, r"share against the biggest row \(([\d.]+)%\)", f"{biggest:.2f}", "the note above the sector bars")
    bars = "\n".join(
        f'        <div class="bar-row" style="--to: {share / biggest * 100:.1f}">\n'
        f'          <span class="bar-label">{name}</span>\n'
        f'          <span class="bar-value num">{share:.2f}%</span>\n'
        f'          <span class="bar-track"><span class="bar"></span></span>\n'
        f'        </div>' for name, share in f["bars"])
    text = put(text, r'<p class="bars-title">Share of the Shariah index</p>\n((?:        <div class="bar-row".*?\n        </div>\n)+)'
                     r"      </div>", bars + "\n", "the sector bars")
    text = put(text, r'all but disappear</span>\s*<span class="fold-answer">([\d.]+)% of the index', f["fin_shariah"],
               "the line on financial services")
    text = put(text, r'<p>Financial services are <span class="num">([\d.]+)%', f["fin_shariah"], "the text on financial services")
    text = put(text, r'barely appears</span>\s*<span class="fold-answer">([\d.]+)% of the index', f["power"], "the line on power")
    text = put(text, r'<p>Power is <span class="num">([\d.]+)%', f["power"], "the text on power")
    how_many = number_word(len(f["it_names"]))
    text = put(text, r'<span class="fold-answer">(\w+) IT companies: ([\d.]+)% of the index',
               [how_many.capitalize(), f["it_share"]], "the line on the IT companies")
    text = put(text, r"<p>The (\w+) IT companies in the index's top ten — ([^—<]+) — make up\s+<span class=\"num\">([\d.]+)%",
               [how_many, joined(f["it_names"]), f["it_share"]], "the text on the IT companies")
    text = put(text, r'<li id="src-market">The (\d+) and the sector weights:.*?the (\d+): <a.*?as of\s+'
                     r'<time datetime="([\d-]+)">([\w ]+)</time>\. Weights\s+are as printed; together they come to ([\d.]+)%',
               [f["count"], f["companies"], day.isoformat(), date_words(day), f["total"]], f"the sources of {where}")
    return set_page_date(text, today(), where)


def home_page(text, f):
    """The home page's two places the screener update does not touch."""
    text = put(text, r"borrowing in India: (\d+) of the Nifty 500 pass", f["count"], "the home page's description in WhatsApp")
    text = put(text, r'<li id="src-grid">The (\d+) and the (\d+):.*?as of <time datetime="([\d-]+)">([\w ]+)</time>',
               [f["count"], f["companies"], f["day"].isoformat(), date_words(f["day"])], "the home page's sources")
    return text                          # the home page shows no date of its own


PAGES = {
    "halal-stocks/index.html": halal_stocks_page,
    "methodology/index.html": methodology_page,
    "index.html": home_page,
    "screener/index.html": lambda text, f: set_page_date(text, today(), "/screener/"),
}


# ==========================================================================
# 5 — A COMPANY WITH A NEW NAME
# ==========================================================================

def tell_new_names(old_csv, new_csv):
    """The same company (the same ISIN number) under a new name or symbol."""
    old = {row["ISIN Code"].strip(): row for row in symbols_of(old_csv).values()}
    lines = []
    for row in symbols_of(new_csv).values():
        was = old.get(row["ISIN Code"].strip())
        if was and (was["Company Name"].strip() != row["Company Name"].strip() or was["Symbol"].strip() != row["Symbol"].strip()):
            lines.append(f"- {was['Company Name'].strip()} ({was['Symbol'].strip()}) is now "
                         f"{row['Company Name'].strip()} ({row['Symbol'].strip()})")
    if lines:
        listed = "\n".join(lines)
        add_news(f"NSE renamed a company ({month_words(today())})",
                 f"**What happened.** NSE changed a company's name:\n\n{listed}\n\nThe screener already shows the new "
                 f"name. People who type the old one don't find it yet.\n\n"
                 + prompt_box("NSE renamed these companies:\n" + listed + "\nAdd each old name to ALSO and OLD_NAMES in "
                              "screener/index.html and to data/stock-names.csv, run the page maker, the tests and the "
                              "checker, and wait for my \"go live\"."))


# ==========================================================================
# THE TWO INDICES' RETURNS, KEPT FOR THE QUARTERLY JOB
# ==========================================================================

def keep_index_facts():
    """Saves the returns from NSE's two factsheets, once per month."""
    try:
        sheets = {which: read_factsheet(ask_nse(address, as_bytes=True), which) for which, address in FACTSHEETS.items()}
    except NotToday as reason:
        print(f"{reason} The two factsheets are looked at again tomorrow.")
        return
    days = {sheet["as_of"] for sheet in sheets.values()}
    if len(days) != 1:
        print("NSE has put up only one of the two new factsheets so far. Looking again tomorrow.")
        return
    day = days.pop()
    if saved_facts(day):
        return
    facts = {"as_of": day, "source": "NSE Indices, the two factsheets (total return)", **sheets}
    folder = COPIES / day
    folder.mkdir(parents=True, exist_ok=True)
    (folder / FACTS_NAME).write_text(json.dumps(facts, indent=1) + "\n", encoding="utf-8")
    print(f"Saved the two indices' returns of {day}.")


# ==========================================================================
# RUN IT
# ==========================================================================

def main():
    last = saved_months()[-1]
    last_day = datetime.date.fromisoformat(last)
    shariah_text = ask_nse(SHARIAH_SECTORS)
    day, shariah_sectors, shariah, sector_of = read_sectors(shariah_text, "Shariah index")
    if day <= last_day:
        print(f"No new month yet: NSE's list is still the one of {date_words(day)}.")
        keep_index_facts()
        return

    n500_sectors_text = ask_nse(N500_SECTORS)
    n500_day, n500_sectors, n500, n500_sector_of = read_sectors(n500_sectors_text, "Nifty 500")
    if n500_day != day:
        print(f"NSE has the Shariah list of {date_words(day)}, and the Nifty 500 of {date_words(n500_day)}. "
              f"Waiting until both are there.")
        return

    last_folder = COPIES / last
    old_csv = (last_folder / screener.N500_COPY_NAME).read_text(encoding="utf-8")
    old_shariah = read_sectors((last_folder / screener.SHARIAH_COPY_NAME).read_text(encoding="utf-8"), "last month's")[2]
    all_nse_text = ask_nse(screener.ALL_NSE_URL)
    if not all_nse_text.startswith("SYMBOL,"):
        raise NotToday("NSE sent something else instead of its list of every company.")
    csv_text = list_of_that_day(todays_list(), n500, old_csv, all_nse_text, n500_sector_of)
    check_against_last(day, last_day, n500, shariah, symbols_of(old_csv), old_shariah)

    names = {symbol: row["Company Name"].strip() for symbol, row in symbols_of(csv_text).items()}
    figures = work_out(day, n500_sectors, n500, shariah_sectors, shariah, sector_of, names)
    new_pages = {page: rewrite(read(page), figures) for page, rewrite in PAGES.items()}

    # Everything fits: now write.
    folder = COPIES / day.isoformat()
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in ((screener.N500_COPY_NAME, csv_text), (screener.SHARIAH_COPY_NAME, shariah_text),
                       (screener.ALL_NSE_COPY_NAME, all_nse_text), (N500_SECTORS_NAME, n500_sectors_text)):
        (folder / name).write_text(text, encoding="utf-8")
    for page, text in new_pages.items():
        write(page, text)
    done = subprocess.run([sys.executable, str(SITE / "scripts" / "update_screener.py"), "--from-folder", str(folder)])
    if done.returncode:
        raise LooksWrong("The screener update stopped on NSE's new files.")
    keep_index_facts()
    tell_new_names(old_csv, csv_text)

    joined_now, left_now = sorted(set(shariah) - set(old_shariah)), sorted(set(old_shariah) - set(shariah))
    print(f"\nNEW MONTH: {date_words(day)}. {figures['count']} of {figures['companies']} pass "
          f"({figures['by_count']}%), {figures['by_value']}% by value. "
          f"Joined: {', '.join(joined_now) or 'none'}. Left: {', '.join(left_now) or 'none'}.")


if __name__ == "__main__":
    run(main)
