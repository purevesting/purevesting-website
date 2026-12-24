"""
THE SIX FUNDS, EVERY QUARTER (step 1.6, 24 Dec 2026)
Shows on: /compare/shariah-mutual-funds/ (returns, sizes, fees, the two
indices) and /sip-calculator/ (the two index returns on its buttons).

    python3 scripts/autopilot/fund_quarter.py
    python3 scripts/autopilot/fund_quarter.py --again   does the last quarter again

It looks every week. It works only on a quarter that ended at least 30
days ago (CLAUDE.md, rule 3), so it does the October to December quarter
from 30 January. On every other week it changes nothing.

Where each number comes from:
  returns   each fund's NAV (the price of one unit) on the quarter's last
            day, against its NAV one, three and five years before. AMFI's
            NAVs, through mfapi.in. Direct plan, Growth.
  sizes     AMFI's average size for the quarter, all plans of the fund added
  fees      AMFI's list of expense ratios, Direct plan, the quarter's last day
  indices   NSE's factsheets, kept by nse_month.py in data/nse/
"""

import datetime
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (LooksWrong, NotToday, date_words, download, put, read, read_state, run,  # noqa: E402
                    set_page_date, today, write, write_state, MONTHS)
from nse_files import COPIES, saved_facts  # noqa: E402

COMPARE = "compare/shariah-mutual-funds/index.html"
SIP = "sip-calculator/index.html"
WAIT_DAYS = 30

# The six funds: name on the page, AMFI's number of the plan the returns
# use, words its name always has on AMFI's lists, AMFI's number of the
# fund house, and its short name and "launched" words for the note.
FUNDS = [
    ("Tata Ethical Fund", 119172, ("tata", "ethical"), 25, "Tata Ethical", ""),
    ("Taurus Ethical Fund", 118876, ("taurus", "ethical"), 26, "Taurus Ethical", ""),
    ("Quantum Ethical Fund", 153094, ("quantum", "ethical"), 41, "Quantum Ethical", "launched 20 Dec 2024"),
    ("UTI Nifty500 Shariah Index Fund", 154197, ("uti", "shariah"), 28, "UTI Nifty500 Shariah", "launched 23 Feb 2026"),
    ("Nippon India ETF Nifty 50 Shariah BeES", 140094, ("nippon", "shariah"), 21, "Nippon ETF", ""),
    ("The Wealth Company Ethical Fund", 153895, ("wealth company", "ethical"), 83, "Wealth Company Ethical",
     "first NAV 17 Oct 2025"),
]
PERIODS = (1, 3, 5)

# What is normal from one quarter to the next.
MOST_RETURN_CHANGE = 30      # a fund's return moves by 30 points at most
MOST_SIZE_CHANGE = 0.5       # a fund grows or shrinks by half at most
MOST_FEE_CHANGE = 0.4        # its fee moves by 0.4 points at most


# ==========================================================================
# WHICH QUARTER
# ==========================================================================

def last_day(year, month):
    first_of_next = datetime.date(year + month // 12, month % 12 + 1, 1)
    return first_of_next - datetime.timedelta(days=1)


def quarter_to_show(now):
    """The last day of the newest quarter that ended 30 or more days ago."""
    ends = [last_day(year, month) for year in (now.year - 1, now.year) for month in (3, 6, 9, 12)]
    return max(end for end in ends if (now - end).days >= WAIT_DAYS)


def years_before(day, years):
    return last_day(day.year - years, day.month)


# ==========================================================================
# THE NUMBERS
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
    """The NAV on a day, or on the last working day before it: (day, NAV),
    or None when the fund did not exist yet."""
    for back in range(8):
        there = day - datetime.timedelta(days=back)
        if there in history and float(history[there]) > 0:
            return there, history[there]
    return None


def fund_returns(name, history, end):
    """({1: 3.21, 3: …, 5: None if too new}, the NAVs used)."""
    now = nav_on(history, end)
    if not now:
        raise NotToday(f"There is no NAV for {name} near {date_words(end)} yet.")
    returns, used = {}, [now]
    for years in PERIODS:
        then = nav_on(history, years_before(end, years))
        returns[years] = round(((float(now[1]) / float(then[1])) ** (1 / years) - 1) * 100, 2) if then else None
        if then:
            used.append(then)
        elif min(history) < years_before(end, years):
            raise LooksWrong(f"{name} has no NAV near {date_words(years_before(end, years))}, and it existed then.")
    return returns, used


def fund_sizes(end):
    """{name: crores}, AMFI's average for the quarter."""
    wanted = f"{MONTHS[end.month - 3]} - {MONTHS[end.month - 1]} {end.year}".lower()
    offered = []
    for period in (1, 2, 3, 4):              # 1 is the newest quarter AMFI has
        answer = json.loads(download("https://www.amfiindia.com/api/average-aum-schemewise?strType=Categorywise"
                                     f"&fyId=1&periodId={period}&MF_ID=0"))
        offered.append(answer.get("selectedPeriod") or "")
        if re.sub(r"\s+", " ", offered[-1]).lower() == wanted:
            break
        time.sleep(2)
    else:
        raise NotToday(f"AMFI has no fund sizes for {wanted} yet (it has {', '.join(offered)}).")
    sizes = {}
    for name, _, words, *_ in FUNDS:
        lakhs = sum(scheme["AverageAumForTheMonth"]["ExcludingFundOfFundsDomesticButIncludingFundOfFundsOverseas"]
                    for group in answer["data"] for scheme in group.get("schemes", [])
                    if all(word in scheme["SchemeNAVName"].lower() for word in words))
        if not lakhs:
            raise LooksWrong(f"{name} is not on AMFI's list of fund sizes.")
        sizes[name] = round(lakhs / 100)
    return sizes


def fund_fees(end):
    """{name: the fee}, on the last day AMFI has in the quarter's last month."""
    fees = {}
    for name, _, words, house, *_ in FUNDS:
        rows, page = [], 1
        while True:
            answer = json.loads(download(
                f"https://www.amfiindia.com/api/populate-te-rdata-revised?MF_ID={house}&Month={end:%m-%Y}"
                f"&strCat=-1&strType=-1&page={page}&pageSize=100", tries=4))
            batch = answer.get("data") or []
            rows += [row for row in batch if all(word in row["Scheme_Name"].lower() for word in words)]
            page += 1
            if len(batch) < 100 or page > 120:
                break
            time.sleep(0.7)                  # AMFI stops answering if asked too fast
        if not rows:
            raise LooksWrong(f"{name} is not on AMFI's list of expense ratios for {end:%m-%Y}.")
        fees[name] = round(float(max(rows, key=lambda row: row["TER_Date"])["D_BER"]), 2)
    return fees


def index_facts(end):
    """The two indices' returns on the last working day of the quarter."""
    for folder in sorted(COPIES.glob(f"{end:%Y-%m}-*"), reverse=True):
        facts = saved_facts(folder.name)
        if facts:
            return facts
    raise NotToday(f"NSE's factsheets of {MONTHS[end.month - 1]} {end.year} are not saved yet (nse_month.py saves them).")


def check_against_last(new, last):
    """Stops if a number jumped more than it normally does."""
    for name, fund in new["funds"].items():
        old = last.get("funds", {}).get(name)
        if not 0.05 <= fund["fee"] <= 2.5:
            raise LooksWrong(f"The fee of {name} is {fund['fee']}% a year, which can't be right.")
        if not old:
            continue
        for years in map(str, PERIODS):
            now, was = fund["returns"][years], old["returns"][years]
            if was is not None and now is None:
                raise LooksWrong(f"{name} had a {years}-year return last quarter and has none now.")
            if None not in (now, was) and abs(now - was) > MOST_RETURN_CHANGE:
                raise LooksWrong(f"The {years}-year return of {name} jumped from {was}% to {now}%.")
        if not 1 - MOST_SIZE_CHANGE <= fund["size"] / old["size"] <= 1 + MOST_SIZE_CHANGE:
            raise LooksWrong(f"The size of {name} jumped from ₹{old['size']} crore to ₹{fund['size']} crore.")
        if abs(fund["fee"] - old["fee"]) > MOST_FEE_CHANGE:
            raise LooksWrong(f"The fee of {name} jumped from {old['fee']}% to {fund['fee']}% a year.")


# ==========================================================================
# THE COMPARE PAGE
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
    return f"{number:.2f}".rstrip("0").rstrip(".")


def scale_for(numbers, smallest):
    """The end of the scale: big enough for every bar, the same for all."""
    most = max(abs(number) for number in numbers)
    return next(size for size in (10, 15, 20, 25, 30, 40, 50, 75, 100, 200) if size >= smallest and size >= most)


def bar(number, scale):
    """Where a bar starts and ends: 50 is zero, a loss goes to the left."""
    at = tidy(50 + number / scale * 50)
    return (at, "50", True) if number < 0 else ("50", at, False)


def fund_line(text, name, fund, scale):
    """One fund's line in the list, with its new numbers."""
    found = re.search(r'        <li class="fund-line[^>]*>\s*<div>\s*<h3>' + re.escape(name) + r"</h3>.*?</li>\n", text, re.S)
    if not found:
        raise LooksWrong(f"The line of {name} was not found on the compare page.")
    line = put(found.group(0), r'<span class="num">₹([\d,]+)</span>&nbsp;cr', commas(fund["size"]), f"the size of {name}")
    for years in PERIODS:
        number, words = fund["returns"][str(years)], f"{years} year{'s' if years > 1 else ''}"
        if number is None:
            inside = '<span class="return-none">Too new</span>'
        else:
            start, end, left = bar(number, scale)
            inside = (f'<span class="return-value num">{signed(number)}%</span><span class="return-track">'
                      f'<span class="bar{" bar-left" if left else ""}" style="--from: {start}; --to: {end}"></span></span>')
        line = put(line, rf'(<div class="fund-return years-{years}">.*?</div>)',
                   f'<div class="fund-return years-{years}"><span class="visually-hidden">{words}: </span>{inside}</div>',
                   f"the {words} of {name}")
    return found.group(0), line


def index_row(name, number, scale, second):
    start, end, left = bar(number, scale)
    kinds = "bar-row" + (" bar-row-left" if left else "") + (" bar-b" if second else "")
    return (f'          <div class="{kinds}" style="--from: {start}; --to: {end}">\n'
            f'            <span class="bar-label">{name}</span>\n'
            f'            <span class="bar-value num">{signed(number)}%</span>\n'
            f'            <span class="bar-track"><span class="bar"></span></span>\n          </div>\n')


def compare_page(text, new, end, facts, navs):
    iso, words = end.isoformat(), date_words(end)
    funds = new["funds"]
    returns = [number for fund in funds.values() for number in fund["returns"].values() if number is not None]
    scale = scale_for(returns, 15)

    # The list: each line with its numbers, the largest fund first.
    pairs = {name: fund_line(text, name, fund, scale) for name, fund in funds.items()}
    ranked = sorted(funds, key=lambda name: -funds[name]["size"])
    text = put(text, r'<ul class="fund-list">\n(.*?)        </ul>', "".join(pairs[name][1] for name in ranked), "the list of funds")
    text = put(text, r"one scale for every fund \(−(\d+)% at the left end, 0 in the middle,\s+\+(\d+)% at the right",
               [scale, scale], "the note on the bars' scale")
    text = put(text, r"A bar's --from and --to: 50 ± \(return ÷ (\d+) × 50\)", scale, "the note on the bars")
    text = put(text, r"Largest first\. Returns to ([\w ]+);", words, "the date above the list")

    # The note on how it was worked out, with the NAVs.
    lines = []
    for name, code, _, _, short, launched in FUNDS:
        used = navs[name]
        shown = [trim(used[0][1])] + [f"{trim(nav)} ({day:%d-%m-%Y})" for day, nav in used[1:]]
        lines.append(f"           {short} ({code}): " + " | ".join(shown) + (f" — {launched}" if launched else ""))
    text = put(text, r"Return = \(NAV on (\d+ \w+ \d{4}) / NAV on the start date\)",
               f"{end.day} {end:%b %Y}", "the note on the returns")
    text = put(text, r"NAVs used \(Direct Growth; AMFI scheme code in brackets\):\n(.*?)\n           The autopilot updates",
               "\n".join(lines), "the NAVs in the note")

    # The fees.
    fees = {name: f"{fund['fee']:.2f}" for name, fund in funds.items()}
    text = put(text, r'What does each fund cost\?</span>\s*<span class="fold-answer">([\d.]+)% to ([\d.]+)% a year',
               [min(fees.values()), max(fees.values())], "the lowest and highest fee")
    for name, fee in fees.items():
        text = put(text, rf'<li>{re.escape(name)} <span class="num">([\d.]+)%', fee, f"the fee of {name}")

    # The two indices.
    one, five = [(float(facts[which]["one_year"]), float(facts[which]["five_years"])) for which in ("n500", "shariah")]
    if not (five[0] < one[0] and five[1] < one[1]):
        raise LooksWrong("The compare page says NSE's Shariah index is behind the Nifty 500 over both 1 year and 5 "
                         f"years. That is no longer so ({five[0]}% against {one[0]}%, and {five[1]}% against "
                         f"{one[1]}%). The sentence needs new words, so the whole quarter waits for them.")
    index_scale = scale_for([*one, *five], 10)
    chart = ('          <p class="bars-title">1 year</p>\n'
             + index_row("Nifty 500", one[0], index_scale, False) + index_row("Nifty500 Shariah", five[0], index_scale, True)
             + '          <p class="bars-title">5 years, per year</p>\n'
             + index_row("Nifty 500", one[1], index_scale, False) + index_row("Nifty500 Shariah", five[1], index_scale, True))
    text = put(text, r'<div class="bars bars-zero" data-src="src-index">\n(.*?)        </div>\n      </div>', chart, "the index chart")
    text = put(text, r"Scale: −(\d+)% to \+(\d+)%; a bar's --from and --to\s+are 50 ± \(return ÷ (\d+) × 50\)",
               [index_scale] * 3, "the note on the index chart")
    index_day = datetime.date.fromisoformat(facts["as_of"])
    text = put(text, r"<p class=\"meta\">To ([\w ]+), counting dividends", date_words(index_day), "the date under the index chart")
    finance = facts["n500"]["financial_services"], facts["shariah"]["financial_services"]
    if float(finance[1]) > 1:
        raise LooksWrong("The compare page says the Shariah index has almost no banks, and that is no longer so.")
    text = put(text, r"insurers and lenders make up about (\d+)% of the Nifty 500", f"{float(finance[0]):.0f}", "the banks' share")

    # The sources.
    text = put(text, r'<li id="src-returns">.*?as of\s+<time datetime="([\d-]+)">([\w ]+)</time>\. Each\s+fund\'s NAV on '
                     r"([\w ]+?) is compared with its NAV on\s+([\w ]+?) (\d{4}), (\d{4}) and (\d{4}) \(or",
               [iso, words, words, f"{end.day} {MONTHS[end.month - 1]}", end.year - 1, end.year - 3, end.year - 5],
               "the source of the returns")
    text = put(text, r'<li id="src-size">.*?<time datetime="([\d-]+)">([A-Z]\w+–[A-Z]\w+ \d{4})</time>.*?'
                     r'<time datetime="([\d-]+)">([\w ]+)</time>\.</li>',
               [iso, f"{MONTHS[end.month - 3]}–{MONTHS[end.month - 1]} {end.year}", iso, words], "the source of the sizes and fees")
    text = put(text, r"financial services' share — ([\d.]+)% of the Nifty\s+500 and ([\d.]+)% of the Shariah index:.*?as of\s+"
                     r'<time datetime="([\d-]+)">([\w ]+)</time>',
               [*finance, index_day.isoformat(), date_words(index_day)], "the source of the indices")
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


def sip_page(text, facts):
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
    day = datetime.date.fromisoformat(facts["as_of"])
    text = put(text, r'<li id="src-sip-rates">.*?as of <time datetime="([\d-]+)">([\w ]+)</time>',
               [day.isoformat(), date_words(day)], "the source")
    return text


# ==========================================================================
# RUN IT
# ==========================================================================

def trim(nav):
    """137.7300 becomes 137.73."""
    return nav.rstrip("0").rstrip(".") if "." in nav else nav


def main():
    end, last = quarter_to_show(today()), read_state("funds")
    if last.get("quarter_end") == end.isoformat() and "--again" not in sys.argv:
        print(f"Nothing to do: the pages have the quarter to {date_words(end)}. The next one can show from 30 days "
              f"after it ends.")
        return
    facts = index_facts(end)
    funds, navs = {}, {}
    for name, code, *_ in FUNDS:
        returns, navs[name] = fund_returns(name, nav_history(code), end)
        funds[name] = {"returns": {str(years): number for years, number in returns.items()}}
        time.sleep(1)
    sizes, fees = fund_sizes(end), fund_fees(end)
    for name in funds:
        funds[name].update(size=sizes[name], fee=fees[name])
    new = {"quarter_end": end.isoformat(), "funds": funds}
    check_against_last(new, last)

    pages = {COMPARE: compare_page(read(COMPARE), new, end, facts, navs), SIP: sip_page(read(SIP), facts)}
    for page, text in pages.items():
        if text != read(page):               # a new number: a new "Last updated" date
            write(page, set_page_date(text, today(), page))
    write_state("funds", new)
    print(f"NEW QUARTER: to {date_words(end)}.")
    for name, fund in sorted(funds.items(), key=lambda item: -item[1]["size"]):
        shown = ", ".join("too new" if number is None else f"{number:.2f}%" for number in fund["returns"].values())
        print(f"  {name}: ₹{commas(fund['size'])} crore; {shown}; fee {fund['fee']:.2f}%")


if __name__ == "__main__":
    run(main)
