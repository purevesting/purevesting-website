"""
THE FUND NUMBERS (step 4.2, 25 Dec 2026)
Shows on: /compare/shariah-mutual-funds/ (the fund cards, the fees, the two
indices) and /sip-calculator/ (the two index returns on its buttons).

    python3 scripts/update_funds.py

What it does, in five steps:
  1. Reads data/funds.csv: the six funds, their size and their fee.
  2. Gets each fund's price history. The price of one unit is called the
     NAV. AMFI, the funds' own association, publishes it every working day;
     mfapi.in hands out the same numbers, free.
  3. Works out the growth a year over 1, 3 and 5 years. Every fund ends on
     the SAME day: the one scripts/dates.py gives, never newer than 30 days.
     A fund younger than a period shows "—".
  4. Rewrites the fund cards on the page, between the lines FUND CARDS START
     and FUND CARDS END, and the other fund numbers around them.
  5. Prints a table of what it wrote, then runs the page maker, which runs
     the checker.

Something missing or strange? It stops and changes nothing, so the page
keeps the last good numbers with their old date.

GitHub runs it by itself (the autopilot's job "funds"). Sizes and fees come
into data/funds.csv from scripts/autopilot/fund_factsheets.py.
README.md, "How the fund numbers are made". Not published on the site.
"""

import csv
import datetime
import json
import re
import subprocess
import sys
import time
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
sys.path[:0] = [str(SCRIPTS), str(SCRIPTS / "autopilot")]
from common import (MONTHS, SITE, LooksWrong, NotToday, date_words, download, put, read, read_state,  # noqa: E402
                    run, set_page_date, today, write, write_state)
from dates import month_end_to_show  # noqa: E402
from nse_files import COPIES, FACTSHEETS, saved_facts  # noqa: E402

SHEET = SITE / "data" / "funds.csv"
COMPARE = "compare/shariah-mutual-funds/index.html"
SIP = "sip-calculator/index.html"
CARDS_START = "<!-- FUND CARDS START -->\n"
CARDS_END = "        <!-- FUND CARDS END -->"
PERIODS = (1, 3, 5)

# A return that moves more than this from one month to the next is held back.
MOST_RETURN_CHANGE = 30


# ==========================================================================
# 1. THE SHEET — data/funds.csv
# ==========================================================================

def read_sheet():
    """The rows of data/funds.csv, the largest fund first. The numbers stay
    as they are written there."""
    with open(SHEET, encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    for row in rows:
        if not (float(row["size_crore"]) > 0 and 0.05 <= float(row["yearly_fee"]) <= 2.5):
            raise LooksWrong(f"The size or the fee of {row['name']} in data/funds.csv can't be right.")
        if row["checked"] not in ("Halal", "Not halal") or (row["checked"] == "Not halal") != bool(row["why"]):
            raise LooksWrong(f"{row['name']} in data/funds.csv must be Halal, or Not halal with the reason in 'why'.")
    return sorted(rows, key=lambda row: -float(row["size_crore"]))


# ==========================================================================
# 2. THE PRICES
# ==========================================================================

def nav_history(code):
    """{day: NAV as AMFI wrote it}, for one fund."""
    for attempt in range(3):                 # the answer is sometimes cut off
        try:
            answer = json.loads(download(f"https://api.mfapi.in/mf/{code}"))
            history = {datetime.datetime.strptime(row["date"], "%d-%m-%Y").date(): row["nav"] for row in answer["data"]}
            if history:
                return history
        except (ValueError, KeyError):
            time.sleep(5)
    raise NotToday(f"mfapi.in did not send the whole history of fund {code}.")


def nav_on(history, day):
    """(day, NAV) on a day, or on the last working day before it. None when
    the fund did not exist yet."""
    for back in range(8):
        there = day - datetime.timedelta(days=back)
        if there in history and float(history[there]) > 0:
            return there, history[there]
    return None


def years_before(month_end, years):
    """The last day of the same month, some years earlier."""
    first_of_next = datetime.date(month_end.year - years + month_end.month // 12, month_end.month % 12 + 1, 1)
    return first_of_next - datetime.timedelta(days=1)


# ==========================================================================
# 3. THE RETURNS
# ==========================================================================

def yearly_growth(start_day, start_nav, end_day, end_nav):
    """The growth a year, in percent: from the price on the start day to
    the price on the end day, as a yearly rate. The fund houses' own pages
    count the days in the same way."""
    years = (end_day - start_day).days / 365
    return round(((float(end_nav) / float(start_nav)) ** (1 / years) - 1) * 100, 2)


def fund_returns(name, history, end):
    """({1: -8.08, 3: …, 5: None if too young}, the prices used)."""
    now = nav_on(history, end)
    if not now:
        raise NotToday(f"There is no price for {name} near {date_words(end)} yet.")
    returns, used = {}, [now]
    for years in PERIODS:
        then = nav_on(history, years_before(end, years))
        returns[years] = yearly_growth(*then, *now) if then else None
        if then:
            used.append(then)
        elif min(history) < years_before(end, years):
            raise LooksWrong(f"{name} has no price near {date_words(years_before(end, years))}, and it existed then.")
    return returns, used


def check_against_last(returns, last):
    """Stops if a return jumped, or went missing, since the last month."""
    for name, numbers in returns.items():
        for years, now in numbers.items():
            was = last.get(name, {}).get(str(years))
            if was is not None and now is None:
                raise LooksWrong(f"{name} had a {years}-year return last month and has none now.")
            if None not in (now, was) and abs(now - was) > MOST_RETURN_CHANGE:
                raise LooksWrong(f"The {years}-year return of {name} jumped from {was}% to {now}%.")


def index_facts(end):
    """The two indices' returns at the end of that month. nse_month.py keeps
    them in data/nse/<date>/index-facts.json."""
    for folder in sorted(COPIES.glob(f"{end:%Y-%m}-*"), reverse=True):
        facts = saved_facts(folder.name)
        if facts:
            return facts
    raise NotToday(f"NSE's index returns of {MONTHS[end.month - 1]} {end.year} are not saved yet (nse_month.py saves them).")


def finance_facts():
    """The newest saved month that has the share of banks and lenders."""
    for folder in sorted(COPIES.glob("20*"), reverse=True):
        facts = saved_facts(folder.name)
        if facts and "financial_services" in facts["n500"]:
            return facts
    raise LooksWrong("No month in data/nse/ has the share of banks and lenders.")


# ==========================================================================
# 4. THE COMPARE PAGE
# ==========================================================================

def commas(number):
    """1,23,456 — Indian commas."""
    digits = str(round(number))
    head, tail = digits[:-3], digits[-3:]
    while len(head) > 2:
        tail, head = head[-2:] + "," + tail, head[:-2]
    return f"{head},{tail}" if head else tail


def signed(number):
    """3.80, or −7.67 with a real minus sign."""
    return f"{number:.2f}".replace("-", "−")


def tidy(number):
    """62.50 becomes 62.5."""
    return f"{number:.2f}".rstrip("0").rstrip(".")


def scale_for(numbers, smallest):
    """The end of the scale: big enough for every bar, the same for all."""
    most = max(abs(number) for number in numbers)
    return next(size for size in (10, 15, 20, 25, 30, 40, 50, 75, 100, 200) if size >= smallest and size >= most)


def bar(number, scale):
    """Where a bar starts and ends: 50 is zero, a loss goes to the left."""
    at = tidy(50 + number / scale * 50)
    return (at, "50", True) if number < 0 else ("50", at, False)


def return_cell(years, number, scale):
    """One return of one fund: the number and its bar, or "—"."""
    words = f"{years} year{'s' if years > 1 else ''}"
    if number is None:
        inside = ('<span class="return-none"><span aria-hidden="true">—</span>'
                  '<span class="visually-hidden">the fund is younger than that</span></span>')
    else:
        start, end, left = bar(number, scale)
        # Every bar has the same colour: a return is never green or red.
        inside = (f'<span class="return-value num">{signed(number)}%</span><span class="return-track">'
                  f'<span class="bar{" bar-left" if left else ""}" style="--from: {start}; --to: {end}"></span></span>')
    return f'          <div class="fund-return years-{years}"><span class="visually-hidden">{words}: </span>{inside}</div>\n'


def fund_card(row, returns, scale):
    """One fund's card: name, Halal or Not halal (with the reason), size,
    kind, three returns."""
    halal = row["checked"] == "Halal"
    chip = ('<span class="chip chip-pass">&#10003; Halal</span>' if halal else
            '<span class="chip chip-not-halal">&#10007; Not halal</span>')
    why = "" if halal else f'            <p class="fund-why">{row["why"]}</p>\n'
    return (f'        <li class="fund-line source-panel-here" data-src="src-returns">\n'
            f'          <div>\n'
            f'            <h4>{row["name"]}</h4>\n'
            f'            <div class="fund-about"><span data-src="src-size"><span class="num">₹{commas(float(row["size_crore"]))}</span>'
            f'&nbsp;cr</span> <span>{row["kind"]}</span> <span class="fund-board" data-src="src-boards">{chip}</span></div>\n{why}'
            f'          </div>\n'
            + "".join(return_cell(years, returns[years], scale) for years in PERIODS) +
            '        </li>\n')


def fund_group(rows, title, extra, returns, scale):
    """A heading with the count, then the funds under it."""
    return (f'        <h3 class="fund-group{extra}">{title}: {len(rows)} funds</h3>\n'
            f'        <ul class="fund-list">\n'
            + "".join(fund_card(row, returns[row["name"]], scale) for row in rows) +
            '        </ul>\n')


def fund_cards(sheet, returns, navs):
    """Everything between the two FUND CARDS lines."""
    scale = scale_for([number for numbers in returns.values() for number in numbers.values() if number is not None], 15)
    prices = "".join(f"             {row['name']} ({row['amfi_code']}): "
                     + " | ".join(f"{trim(nav)} ({day:%d-%m-%Y})" for day, nav in navs[row["name"]]) + "\n" for row in sheet)
    return (f'        <!-- Written by scripts/update_funds.py: change data/funds.csv or the script, never these lines.\n'
            f'             The bars: −{scale}% at the left end, 0 in the middle, +{scale}% at the right, for every fund.\n'
            f'             The prices used (Direct plan, Growth; AMFI\'s number of the fund in brackets), newest first:\n'
            f'{prices}        -->\n'
            + fund_group([row for row in sheet if row["checked"] == "Halal"], "&#10003; Halal", "", returns, scale)
            + fund_group([row for row in sheet if row["checked"] != "Halal"], "&#10007; Not halal", " fund-group-not", returns, scale))


def index_row(name, number, scale, second):
    """One bar of the chart with the two indices."""
    start, end, left = bar(number, scale)
    kinds = "bar-row" + (" bar-row-left" if left else "") + (" bar-b" if second else "")
    return (f'          <div class="{kinds}" style="--from: {start}; --to: {end}">\n'
            f'            <span class="bar-label">{name}</span>\n'
            f'            <span class="bar-value num">{signed(number)}%</span>\n'
            f'            <span class="bar-track"><span class="bar"></span></span>\n          </div>\n')


def index_sentence(one, five):
    """The sentence above the chart. `one` and `five` are (Nifty 500, the
    Shariah index), over 1 and over 5 years."""
    def place(pair):
        if pair[1] == pair[0]:
            return '<span class="mark">level</span> with'
        return '<span class="mark">ahead</span> of' if pair[1] > pair[0] else '<span class="mark">behind</span>'

    if place(one) == place(five):
        return f"Over both 1 year and 5 years, NSE's Nifty500 Shariah index is\n         {place(one)} the Nifty 500."
    return (f"Over 1 year, NSE's Nifty500 Shariah index is\n         {place(one)} the Nifty 500. "
            f"Over 5 years, it is {place(five)} it.")


def size_source(sheet):
    """The source of the sizes and the fees. A size that is older than the
    others says so."""
    newest, fee_day = max(row["size_date"] for row in sheet), max(row["fee_date"] for row in sheet)
    links = ",\n".join(
        f'              <a href="{row["factsheet_link"]}">{row["name"]}</a>'
        + (f' ({date_words(datetime.date.fromisoformat(row["size_date"]))})' if row["size_date"] != newest else "")
        for row in sheet)
    older = [f"{row['name']}: {date_words(datetime.date.fromisoformat(row['fee_date']))}" for row in sheet if row["fee_date"] != fee_day]
    return (f'            <li id="src-size">Fund size: all plans together, from each\n'
            f'              fund house\'s factsheet — as of\n'
            f'              <time datetime="{newest}">{date_words(datetime.date.fromisoformat(newest))}</time>:\n{links}.\n'
            f'              Yearly fee: the base expense ratio, before taxes and\n'
            f'              trading costs (Direct plan),\n'
            f'              <a href="https://www.amfiindia.com/ter-of-mf-schemes">AMFI</a>, as of\n'
            f'              <time datetime="{fee_day}">{date_words(datetime.date.fromisoformat(fee_day))}</time>'
            f'{" (" + ", ".join(older) + ")" if older else ""}.</li>\n')


def index_links(facts):
    """Where the index returns were read: one link, or NSE's two factsheets."""
    if "link" in facts:
        return f'<a href="{facts["link"]}">NSE\'s Index Dashboard</a>'
    return (f'<a href="{FACTSHEETS["n500"]}">Nifty 500 factsheet</a>\n              and\n'
            f'              <a href="{FACTSHEETS["shariah"]}">Nifty500 Shariah factsheet</a>')


def index_source(facts, finance, end):
    """The source of the two indices and of the banks' share."""
    finance_day = datetime.date.fromisoformat(finance["as_of"])
    return (f'            <li id="src-index">The two indices (total return, which counts\n'
            f'              dividends):\n              {index_links(facts)},\n'
            f'              NSE Indices — as of\n'
            f'              <time datetime="{end.isoformat()}">{date_words(end)}</time>.\n'
            f'              Financial services\' share — {finance["n500"]["financial_services"]}% of the Nifty\n'
            f'              500 and {finance["shariah"]["financial_services"]}% of the Shariah index:\n'
            f'              {index_links(finance)}, as of\n'
            f'              <time datetime="{finance_day.isoformat()}">{date_words(finance_day)}</time>.</li>\n')


def compare_page(text, sheet, returns, navs, end, facts, finance):
    """The compare page with its new numbers."""
    # The cards.
    text = put(text, re.escape(CARDS_START) + r"(.*?)" + re.escape(CARDS_END), fund_cards(sheet, returns, navs), "the fund cards")
    text = put(text, r"Largest first\. Returns to ([\w ]+);", date_words(end), "the date above the cards")
    text = put(text, r"compares the fund's price on\s+([\w ]+?) with", date_words(end), "the date in the method")

    # The fees.
    fees = [f"{float(row['yearly_fee']):.2f}" for row in sheet]
    text = put(text, r'What does each fund cost\?</span>\s*<span class="fold-answer">([\d.]+)% to ([\d.]+)% a year',
               [min(fees), max(fees)], "the lowest and highest fee")
    text = put(text, r'<ul class="cost-list">\n(.*?)          </ul>',
               "".join(f'            <li>{row["name"]}{"" if row["checked"] == "Halal" else " (not halal)"} <span class="num">{fee}%</span></li>\n' for row, fee in zip(sheet, fees)),
               "the list of fees")

    # The two indices: (Nifty 500, the Shariah index).
    one, five = [tuple(float(facts[which][period]) for which in ("n500", "shariah")) for period in ("one_year", "five_years")]
    scale = scale_for([*one, *five], 10)
    chart = ('          <p class="bars-title">1 year</p>\n'
             + index_row("Nifty 500", one[0], scale, False) + index_row("Nifty500 Shariah", one[1], scale, True)
             + '          <p class="bars-title">5 years, per year</p>\n'
             + index_row("Nifty 500", five[0], scale, False) + index_row("Nifty500 Shariah", five[1], scale, True))
    text = put(text, r'<div class="bars bars-zero" data-src="src-index">\n(.*?)        </div>\n      </div>', chart, "the index chart")
    text = put(text, r'<h2 id="index-returns">[^<]*</h2>\n      <p>(.*?)</p>', index_sentence(one, five), "the sentence above the index chart")
    text = put(text, r"<p class=\"meta\">To ([\w ]+), counting dividends", date_words(end), "the date under the index chart")
    if float(finance["shariah"]["financial_services"]) > 1:
        raise LooksWrong("The compare page says the Shariah index has almost no banks, and that is no longer so.")
    text = put(text, r"insurers and lenders make up about (\d+)% of the Nifty 500",
               f"{float(finance['n500']['financial_services']):.0f}", "the banks' share")

    # The sources.
    text = put(text, r'<li id="src-returns">.*?as of\s+<time datetime="([\d-]+)">([\w ]+)</time>\. Each\s+fund\'s NAV on '
                     r"([\w ]+?) is compared with its NAV on\s+([\w ]+?) (\d{4}), (\d{4}) and (\d{4}) \(or",
               [end.isoformat(), date_words(end), date_words(end), f"{end.day} {MONTHS[end.month - 1]}",
                end.year - 1, end.year - 3, end.year - 5], "the source of the returns")
    text = put(text, r'\n(            <li id="src-size">.*?</li>\n)', size_source(sheet), "the source of the sizes and fees")
    text = put(text, r'\n(            <li id="src-index">.*?</li>\n)', index_source(facts, finance, end), "the source of the indices")
    return text


# ==========================================================================
# THE SIP CALCULATOR — the same sums as the script on its page
# ==========================================================================

def sip_value(amount, yearly, years):
    month = yearly / 1200
    months = years * 12
    if month == 0:
        return amount * months
    return amount * ((1 + month) ** months - 1) / month * (1 + month)


def sip_page(text, facts, end):
    """The SIP calculator with the two indices' 5-year returns: its two
    buttons, and the answer written out for the first one."""
    shariah, n500 = f"{float(facts['shariah']['five_years']):.2f}", f"{float(facts['n500']['five_years']):.2f}"
    if not (0 < float(shariah) < 30 and 0 < float(n500) < 30):
        raise LooksWrong(f"The two index returns for the SIP calculator are {shariah}% and {n500}%, which its page is not made for.")
    amount, years, rate = 5000, 10, float(shariah)
    values = [sip_value(amount, rate, year) for year in range(1, years + 1)]
    total, put_in = values[-1], amount * 12 * years

    def height(number):
        return tidy(int(number / total * 1000 + 0.5) / 10)

    text = put(text, r"starting numbers \(₹5,000 a month, ([\d.]+)%, 10 years\)", shariah, "the note above the calculator")
    text = put(text, r'data-rate="([\d.]+)"[^>]*><span class="num">([\d.]+)%</span> Nifty500 Shariah', [shariah, shariah], "the first button")
    text = put(text, r'data-rate="([\d.]+)"[^>]*><span class="num">([\d.]+)%</span> Nifty 500<', [n500, n500], "the second button")
    text = put(text, r'id="return-box" type="number" value="([\d.]+)"', shariah, "the return box")
    text = put(text, r'id="return-slider" type="range" value="([\d.]+)"', tidy(round(rate * 2) / 2), "the return slider")
    text = put(text, r'id="answer-total" data-src="none">₹([\d,]+)<', commas(total), "the answer")
    text = put(text, r'id="answer-words">about ₹([\d.]+) lakh', f"{total / 1e5:.1f}", "the answer in words")
    text = put(text, r'id="answer-put-in" data-src="none">₹([\d,]+)<', commas(put_in), "what you put in")
    text = put(text, r'id="answer-growth" data-src="none">₹([\d,]+)<', commas(total - put_in), "the growth")
    columns = "".join(
        f'            <span class="growth-year"><span class="growth-gain" style="--h: {height(value - amount * 12 * year)}">'
        f'</span><span class="growth-put" style="--h: {height(amount * 12 * year)}"></span></span>\n'
        for year, value in enumerate(values, start=1))
    text = put(text, r'id="sip-chart" aria-hidden="true">\n(.*?)          </div>', columns, "the chart")
    rows = "".join(f'                <tr><td>Year {year}</td><td class="num">₹{commas(amount * 12 * year)}</td>'
                   f'<td class="num">₹{commas(value)}</td></tr>\n' for year, value in enumerate(values, start=1))
    text = put(text, r'<tbody id="year-rows">\n(.*?)              </tbody>', rows, "the year-by-year table")
    text = put(text, r'<li id="src-sip-rates">.*?dividends counted —\s+(<a .*?</a>),\s+NSE Indices — as of '
                     r'<time datetime="([\d-]+)">([\w ]+)</time>',
               [index_links(facts), end.isoformat(), date_words(end)], "the source")
    return text


# ==========================================================================
# 5. RUN IT
# ==========================================================================

def trim(nav):
    """137.7300 becomes 137.73."""
    return nav.rstrip("0").rstrip(".") if "." in nav else nav


def print_table(sheet, returns, facts, end):
    """A small table, to compare one fund with its fund house's page."""
    def cell(number):
        return "—" if number is None else f"{float(number):.2f}%"

    print(f"\nReturns a year, Direct plan, to {date_words(end)}:\n")
    print(f"  {'Fund':<40}{'1 year':>9}{'3 years':>9}{'5 years':>9}{'Size':>12}{'Fee':>8}")
    for row in sheet:
        print(f"  {row['name']:<40}" + "".join(f"{cell(returns[row['name']][years]):>9}" for years in PERIODS)
              + f"{'₹' + commas(float(row['size_crore'])) + ' cr':>12}{cell(row['yearly_fee']):>8}")
    for name, which in (("Index: Nifty 500", "n500"), ("Index: Nifty500 Shariah", "shariah")):
        print(f"  {name:<40}{cell(facts[which]['one_year']):>9}{'':>9}{cell(facts[which]['five_years']):>9}")
    print()


def main():
    end, sheet = month_end_to_show(today()), read_sheet()
    facts, finance = index_facts(end), finance_facts()
    returns, navs = {}, {}
    for row in sheet:
        returns[row["name"]], navs[row["name"]] = fund_returns(row["name"], nav_history(row["amfi_code"]), end)
        time.sleep(1)                        # mfapi.in is free: ask it slowly
    check_against_last(returns, read_state("funds").get("returns", {}))

    # Both pages are worked out before either is saved.
    pages = {COMPARE: compare_page(read(COMPARE), sheet, returns, navs, end, facts, finance), SIP: sip_page(read(SIP), facts, end)}
    changed = [page for page, text in pages.items() if text != read(page)]
    for page in changed:                     # a new number: a new "Last updated" date
        write(page, set_page_date(pages[page], today(), page))
        address = "https://purevesting.com/" + page.removesuffix("index.html")
        write("sitemap.xml", put(read("sitemap.xml"), rf"<loc>{re.escape(address)}</loc>\s*<lastmod>([\d-]+)</lastmod>",
                                 today().isoformat(), f"the date of {page} in the sitemap"))
    write_state("funds", {"returns_to": end.isoformat(),
                          "returns": {name: {str(years): number for years, number in numbers.items()} for name, numbers in returns.items()}})

    print_table(sheet, returns, facts, end)
    print("Changed: " + (", ".join(changed) if changed else "nothing, the pages already have these numbers") + ".\n", flush=True)
    if subprocess.run([sys.executable, str(SCRIPTS / "build_site.py")], cwd=SITE).returncode:
        raise LooksWrong("The page maker or the checker found a mistake on the pages (see above).")


if __name__ == "__main__":
    run(main)
