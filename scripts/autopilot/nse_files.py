"""
READING NSE'S FILES (step 1.6) — used by nse_month.py and
scripts/update_funds.py.
Shows on: nothing you can see.

  read_sectors()    an index's sector file: every sector and company with
                    its weight, and the date of the data
  read_factsheet()  an index's factsheet (a PDF): its date, its number of
                    companies and its total returns over 1 and 5 years
"""

import datetime
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import SITE, LooksWrong, NotToday, download  # noqa: E402

SECTORS = "https://liveindexsa.niftyindices.com/jsonfiles/Sector/SectorialIndexData"
SHARIAH_SECTORS = SECTORS + "NIFTY500%20SHARIAH_Sector.js"
N500_SECTORS = SECTORS + "NIFTY%20500_Sector.js"
FACTSHEETS = {
    "shariah": "https://www.niftyindices.com/Factsheet/Factsheet_Nifty500_Shariah.pdf",
    "n500": "https://www.niftyindices.com/Factsheet/ind_nifty_500.pdf",
}

COPIES = SITE / "data" / "nse"           # one folder per date of NSE's data
N500_SECTORS_NAME = "SectorialIndexDataNIFTY 500_Sector.js"
FACTS_NAME = "index-facts.json"          # the returns and shares of that date


def ask_nse(address, as_bytes=False):
    """Opens one of NSE's files. NSE only answers a visitor who comes from
    its own site, as a browser does (the "Referer")."""
    return download(address, as_bytes=as_bytes, headers={"Referer": "https://www.niftyindices.com/"})


def read_sectors(text, which):
    """(the date, {sector: weight}, {symbol: weight}, {symbol: sector}).
    Stops if the weights don't add up to about 100%."""
    sectors, companies, sector_of, dates = {}, {}, {}, set()
    for name, weight, inside in re.findall(
            r'\{"label":"([^"]+?) [\d.]+%","colour":"[^"]*","weight":([\d.]+),"groups":\[(.*?)\],"id"', text, re.S):
        sectors[name] = float(weight)
        for symbol, share, day in re.findall(
                r'\{"label":"([^"]+?) [\d.]+%","weight":([\d.]+),"id":"\d+","date":"(\d\d-\d\d-\d{4})"\}', inside):
            companies[symbol] = float(share)
            sector_of[symbol] = name
            dates.add(day)
    if not sectors:
        raise NotToday(f"NSE sent something else instead of the {which} file.")
    if len(dates) != 1:
        raise LooksWrong(f"NSE's {which} file has {len(dates)} different dates in it.")
    total, inside_total = sum(sectors.values()), sum(companies.values())
    if abs(total - 100) > 0.5 or abs(inside_total - 100) > 2.5:
        raise LooksWrong(f"The weights in NSE's {which} file add up to {total:.2f}%, not 100%.")
    day = datetime.datetime.strptime(dates.pop(), "%d-%m-%Y").date()
    return day, sectors, companies, sector_of


def read_factsheet(pdf_bytes, which):
    """{"as_of", "companies", "one_year", "five_years", "financial_services"}
    from a factsheet: the returns count dividends, the last one is the
    share of banks, insurers and lenders."""
    if not pdf_bytes.startswith(b"%PDF"):
        raise NotToday(f"NSE sent something else instead of the {which} factsheet.")
    # pdftotext keeps each row of the table on one line, in the right
    # order. GitHub installs it (.github/actions/autopilot-job).
    text = subprocess.run(["pdftotext", "-layout", "-l", "1", "-", "-"], input=pdf_bytes,
                          stdout=subprocess.PIPE, check=True).stdout.decode("utf-8", errors="replace")
    words = re.sub(r"\s+", " ", text)
    day = re.search(r"\b([A-Z][a-z]+ \d{1,2}, 20\d\d)\b", words)
    count = re.search(r"No\. of Constituents\s*(\d+)", words)
    # "Total Return 7.55 -0.18 -0.15 7.55 11.72": quarter so far, year so
    # far, 1 year, 5 years, since the start.
    returns = re.search(r"Total Return((?:\s+-?\d+\.\d+){5})", words)
    finance = re.search(r"Financial Services\s+(\d+\.\d+)", words)
    if not (day and count and returns and finance):
        raise LooksWrong(f"NSE's {which} factsheet looks different this month: the date, the number of "
                         f"companies or the returns were not found in it.")
    numbers = returns.group(1).split()
    return {"as_of": datetime.datetime.strptime(day.group(1), "%B %d, %Y").date().isoformat(),
            "companies": int(count.group(1)), "one_year": numbers[2], "five_years": numbers[3],
            "financial_services": finance.group(1)}


def saved_months():
    """The dates NSE's lists are saved for, oldest first."""
    return sorted(folder.name for folder in COPIES.iterdir()
                  if folder.is_dir() and (folder / "ind_nifty500list.csv").is_file())


def saved_facts(day_iso):
    path = COPIES / day_iso / FACTS_NAME
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else None
