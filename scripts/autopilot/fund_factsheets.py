"""
THE FUNDS' SIZES AND FEES, EVERY 3 MONTHS (step 4.2, 25 Dec 2026)
Shows on: /compare/shariah-mutual-funds/ (the size on each card, the fees).

    python3 scripts/autopilot/fund_factsheets.py
    python3 scripts/autopilot/fund_factsheets.py --now   reads all six again

A factsheet is the paper a fund house puts out every month about its funds.
Every week this looks whether a fund's size in data/funds.csv is more than
100 days old. If so, it opens the fund house's newest factsheet and writes
into data/funds.csv: the size, the fee printed there, their date, and the
link. Then it runs scripts/update_funds.py, so the page has them too.

Two fees, and why. Some factsheets print the base fee, others the total
with taxes and trading costs, so they can't be compared. The column
yearly_fee, which the page shows, is the base fee for all six, from AMFI's
list. The column factsheet_fee is what the factsheet prints.

Each fund is on its own. One factsheet that can't be read, or a number that
jumped, never stops the others: that fund keeps its last good numbers with
their old date, and MAS is told.
"""

import csv
import datetime
import html
import io
import json
import re
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import update_funds  # noqa: E402
from common import (LooksWrong, NotToday, add_done, add_news, date_words, download, prompt_box, read, run,  # noqa: E402
                    today, write)

SHEET = "data/funds.csv"
OLD_AFTER = 100              # days: then it is time for a new factsheet
TELL_AFTER = 130             # days: if it still can't be opened by then, tell MAS
MOST_SIZE_CHANGE = 0.5       # a fund grows or shrinks by half at most
MOST_FEE_CHANGE = 0.4        # its fee moves by 0.4 points at most

# Where each fund house lists its factsheets, and how its paper looks.
#   list    the web page with the links ({year} = the house's own number for
#           a year, read from that page's list of years)
#   link    what the address of a factsheet has in it (the newest comes first)
#   page    words that are only on this fund's page of the factsheet
#   size    the words around the size, in crores
#   day     the words around the date of the size
#   fee     the words around the fee of the Direct plan
#   counts  what that fee is: "the base fee" or "the total fee"
#   house   AMFI's number of the fund house, and the fund's words on its list
LONG_DAY = r"([A-Z][a-z]+ \d{1,2}, ?20\d\d)"                 # November 30, 2026
SHORT_DAY = r"(\d{1,2}(?:st|nd|rd|th) [A-Z][a-z]+ ?[,‘’']? ?\d{2,4})"     # 30th November, 2026 or 30th Nov‘26
HOUSES = {
    "Tata Ethical Fund": {
        "list": "https://www.tatamutualfund.com/information-documents/factsheets",
        "link": r"TataMF[^\"'<>]*actsheet[^\"'<>]*\.pdf",
        "page": r"^\s*Tata Ethical Fund\s.*?\bAUM as on",
        "size": r"\bAUM as on [^₹]*₹\s*([\d,]+\.\d+)\s*Cr", "day": r"\bAUM as on " + LONG_DAY,
        "fee": r"Direct plan : BER\s+(\d\.\d+)%", "counts": "the base fee", "house": (25, "tata", "ethical")},
    "Taurus Ethical Fund": {
        "list": "https://www.taurusmutualfund.com/factsheet?field_factsheet_item_target_id={year}",
        "link": r"Taurus_Times[^\"'<>]*\.pdf",
        "page": r"^\s*TAURUS ETHICAL FUND\s.*?Month End AUM",
        "size": r"Month End AUM\s*:\s*\S\s*([\d,]+\.\d+)\s*Cr", "day": r"\(as on " + SHORT_DAY,
        "fee": r"Direct Plan\s*:\s*(\d\.\d+)%", "counts": "the base fee", "house": (26, "taurus", "ethical")},
    "Quantum Ethical Fund": {
        "list": "https://www.quantumamc.com/factsheets/combined/-1/0/0",
        "link": r"FileCDN/FactSheet/[^\"'<>]*\.pdf",
        "page": r"^\s*Quantum Ethical Fund\s.*?\bAUM \(",
        "size": r"\bAUM \([^)]*\)\s*\S\s*([\d,]+\.\d+)\s*Cr", "day": r"\bAUM \(" + LONG_DAY,
        "fee": r"Direct Plan: BER / TER\s+(\d\.\d+)%", "counts": "the base fee", "house": (41, "quantum", "ethical")},
    "UTI Nifty500 Shariah Index Fund": {
        "list": "https://www.utimf.com/mutual-funds/uti-nifty500-shariah-index-fund",
        "link": r"single_page_fact_sheet/[^\"'<>]*\.pdf",
        "page": r"UTI NIFTY500 SHARIAH INDEX FUND\s.*?Closing AUM",
        "size": r"Closing AUM\s*:\s*\S\s*([\d,]+\.\d+)\s*Cr", "day": r"Fund AUM/Folio as on " + SHORT_DAY,
        "fee": r"Total Expense Ratio.*?\n\s*Direct\s*:\s*(\d\.\d+)", "counts": "the total fee", "house": (28, "uti", "shariah")},
    "Nippon India ETF Nifty 50 Shariah BeES": {
        "list": "https://mf.nipponindiaim.com/investor-service/downloads/factsheet-portfolio-and-other-disclosures",
        "link": r"FactSheetsDocuments/Nippon-FS-[^\"'<>]*\.pdf",
        "page": r"^\s*Nippon India ETF Nifty 50 Shariah BeES\s.*?\n\s*AUM:",
        "size": r"\n\s*AUM:\s*₹\s*([\d,]+\.\d+)\s*Cr", "day": r"Date as on " + LONG_DAY,
        # The fund's own page has the month's average; the table at the end
        # has the fee of the last day.
        "fee_page": r"Nippon India ETF Nifty 50 Shariah BeES\s+\d\d-[A-Z][a-z]{2}-\d\d",
        "fee": r"Nippon India ETF Nifty 50 Shariah BeES\s+\d\d-[A-Z][a-z]{2}-\d\d\s+[\d.]+%\s+(\d\.\d+)%",
        "counts": "the total fee", "house": (21, "nippon", "shariah")},
    "The Wealth Company Ethical Fund": {
        "list": "https://www.wealthcompanyamc.in/literature-forms/scheme-documents/factsheets/",
        "link": r"uploads/[^\"'<>/]*[Ff]actsheet[^\"'<>/]*\.pdf",
        "page": r"^\s*The Wealth Company Ethical Fund\s.*?\bAUM as on",
        "size": r"\bAUM as on [^`₹]*[`₹]\s*([\d,]+\.\d+)\s*Cr", "day": r"\bAUM as on " + SHORT_DAY,
        "fee": r"Total Expense Ratio.*?\n\s*Direct\s+(\d\.\d+)%", "counts": "the total fee",
        "house": (83, "wealth company", "ethical")},
}


# ==========================================================================
# READING A FACTSHEET
# ==========================================================================

def factsheet_links(paper):
    """The addresses of the two newest factsheets, the newest first."""
    address = paper["list"]
    if "{year}" in address:                  # the list of years: the newest first
        years = re.findall(r'<option\s+value="(\d+)"[^>]*>20\d\d</option>', download(address.split("?")[0]))
        if not years:
            raise LooksWrong("its list of factsheets has no years any more")
        lists = [address.format(year=year) for year in years[:2]]
    else:
        lists = [address]
    links = []
    for page_address in lists:
        page = html.unescape(download(page_address)).replace("\\u002F", "/").replace("\\/", "/")
        for found in re.findall(r"[\"'(]\s*([^\"'<>]*" + paper["link"] + ")", page):
            link = urllib.parse.quote(urllib.parse.urljoin(page_address, found.strip()), safe=":/%?=&+")
            if link not in links:
                links.append(link)
    if not links:
        raise LooksWrong("its list of factsheets has no link to a factsheet any more")
    return links[:2]


def pdf_words(address):
    body = download(address, as_bytes=True)
    if not body.startswith(b"%PDF"):
        raise NotToday(f"{address} is not a PDF today.")
    return subprocess.run(["pdftotext", "-q", "-layout", "-", "-"], input=body, stdout=subprocess.PIPE,
                          check=True).stdout.decode("utf-8", errors="replace")


def day_from(words):
    """November 30, 2026 · 30th November, 2026 · 30th Nov‘26 → a date."""
    parts = re.findall(r"[A-Za-z]{3,}|\d+", re.sub(r"(\d)(st|nd|rd|th)\b", r"\1", words))
    month = next(part for part in parts if part.isalpha())[:3]
    day, year = [part for part in parts if part.isdigit()]
    return datetime.datetime.strptime(f"{day} {month} {year[-2:]}", "%d %b %y").date()


def read_paper(text, paper):
    """(size, day, fee) from the words of a factsheet. None when this
    fund's page has no words that can be read (it is a picture)."""
    pages = text.split("\f")
    page = next((page for page in pages if re.search(paper["page"], page, re.S)), None)
    if page is None:
        return None
    fee_page = page if "fee_page" not in paper else next((page for page in pages if re.search(paper["fee_page"], page)), "")
    size, day, fee = re.search(paper["size"], page), re.search(paper["day"], page), re.search(paper["fee"], fee_page, re.S)
    if not (size and day and fee):
        missing = [what for what, found in (("size", size), ("date", day), ("fee", fee)) if not found]
        raise LooksWrong(f"its factsheet looks different: the {' and the '.join(missing)} was not found in it")
    return float(size.group(1).replace(",", "")), day_from(day.group(1)), float(fee.group(1))


def base_fee(paper, month):
    """The base fee of the Direct plan, on the last day AMFI has in that
    month."""
    house, *words = paper["house"]
    rows, number = [], 1
    while number <= 120:
        answer = json.loads(download("https://www.amfiindia.com/api/populate-te-rdata-revised"
                                     f"?MF_ID={house}&Month={month:%m-%Y}&strCat=-1&strType=-1&page={number}&pageSize=100", tries=4))
        batch = answer.get("data") or []
        rows += [row for row in batch if all(word in row["Scheme_Name"].lower() for word in words)]
        if len(batch) < 100:
            break
        number += 1
        time.sleep(0.7)                      # AMFI stops answering if asked too fast
    if not rows:
        raise LooksWrong(f"it is not on AMFI's list of fees for {month:%m-%Y}")
    return float(max(rows, key=lambda row: row["TER_Date"])["D_BER"])


def new_numbers(row, paper):
    """The row of data/funds.csv with the newest numbers, checked."""
    readable = None
    for link in factsheet_links(paper):
        readable = read_paper(pdf_words(link), paper)
        if readable:
            break
    if not readable:
        raise LooksWrong("its page in the last two factsheets is a picture, so no number could be read")
    size, day, fee = readable
    if day <= datetime.date.fromisoformat(row["size_date"]):
        raise NotToday(f"the newest factsheet that can be read is of {date_words(day)}, and we have that or newer")
    yearly = base_fee(paper, day)
    if not 1 - MOST_SIZE_CHANGE <= size / float(row["size_crore"]) <= 1 + MOST_SIZE_CHANGE:
        raise LooksWrong(f"its size jumped from ₹{row['size_crore']} crore to ₹{size} crore")
    for old, new in ((row["yearly_fee"], yearly), (row["factsheet_fee"], fee)):
        if abs(new - float(old)) > MOST_FEE_CHANGE or not 0.05 <= new <= 2.5:
            raise LooksWrong(f"its fee jumped from {old}% to {new}% a year")
    return {**row, "size_crore": f"{size:.2f}", "size_date": day.isoformat(), "yearly_fee": f"{yearly:.2f}",
            "fee_date": day.isoformat(), "factsheet_fee": f"{fee:.2f}", "factsheet_fee_counts": paper["counts"],
            "factsheet_link": link}


# ==========================================================================
# RUN IT
# ==========================================================================

def tell(name, reason, row):
    prompt = (f"The autopilot could not read the size and the fee of {name}: {reason}.\n"
              f"Read CLAUDE.md, then README.md (\"How the fund numbers are made\"). Open the fund house's newest factsheet, show me "
              f"the size, the fee and their date, put them in data/funds.csv on a branch, fix scripts/autopilot/fund_factsheets.py "
              f"if the factsheet has a new shape, run scripts/update_funds.py and the tests, and wait for my \"go live\".")
    add_news(f"The size and fee of {name} could not be read",
             f"**What happened.** On {date_words(today())}, {name}: {reason}.\n\n"
             f"**What the site shows now.** The last good size and fee, of "
             f"{date_words(datetime.date.fromisoformat(row['size_date']))}.\n\n{prompt_box(prompt)}\n")


def main():
    rows = list(csv.DictReader(io.StringIO(read(SHEET))))
    fresh = 0
    for place, row in enumerate(rows):
        name, age = row["name"], (today() - datetime.date.fromisoformat(row["size_date"])).days
        if age <= OLD_AFTER and "--now" not in sys.argv:
            print(f"{name}: {age} days old, nothing to do before day {OLD_AFTER + 1}.")
            continue
        try:
            rows[place] = new_numbers(row, HOUSES[name])
        except NotToday as reason:
            print(f"{name}: not today. {reason}")
            if age > TELL_AFTER:
                tell(name, str(reason).rstrip("."), row)
        except LooksWrong as reason:
            print(f"{name}: {reason}.")
            tell(name, reason, row)
        else:
            fresh += 1
            new = rows[place]
            print(f"{name}: ₹{new['size_crore']} crore, fee {new['yearly_fee']}% (its factsheet: {new['factsheet_fee']}%, "
                  f"{new['factsheet_fee_counts']}), {new['size_date']}.")
            add_done(f"The size and fee of {name} could not be read", f"It was read on {date_words(today())}. Nothing to do.")
    if not fresh:
        return
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    write(SHEET, out.getvalue())
    update_funds.main()                      # puts them on the page


if __name__ == "__main__":
    run(main)
