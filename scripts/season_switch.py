"""
THE RAMADAN SWITCH, BY ITSELF — step 1.4 (MAS, 30 Nov 2026: "I don't
want to come again").

    python3 scripts/season_switch.py            decides by today's date
    python3 scripts/season_switch.py --on       switches on now
    python3 scripts/season_switch.py --off      switches off now
    python3 scripts/season_switch.py --today 2027-01-25   as if it were that day

(Run it from the purevesting-website folder.) GitHub runs it every
morning (.github/workflows/season-switch.yml), so nobody has to.

WHAT IT SWITCHES. Each block below sits between a START and an END
comment line on its page. "Off" means the block is inside comment marks:
a line "<!--" just under the START line and a line "-->" just above the
END line. "On" means those two lines are gone. The script only adds or
removes those two lines: it never changes a word of the block. If a
block is already as wanted, it is left alone, so running it twice
changes nothing.

THE APP'S FOUR SHORTCUTS (step 6.1). A long press on the app's icon offers
four pages. SHORTCUTS below holds two lists: one for Ramadan (zakat first)
and one for the rest of the year. The script writes the right one into
manifest.json.

WHEN. SEASONS below: for each Ramadan, the day to switch on (about two
weeks before it starts) and the day to switch off (two days after the
expected Eid, because India often sees the moon a day later). The dates
are expected dates; a day early or late doesn't matter for a banner.
After the last line, add the next years' dates (ask the website chat).

It uses plain Python only: nothing to install. Not published on the
site (scripts/ is in .assetsignore).
"""

import argparse
import datetime
import json
import re
import sys
from pathlib import Path

# ==========================================================================
# THE SETTINGS
# ==========================================================================

# For each Ramadan: (switch on, switch off), as year-month-day.
# Expected first day of Ramadan and Eid in India, in the comment.
SEASONS = [
    ("2027-01-25", "2027-03-12"),   # Ramadan from about 8 Feb 2027, Eid about 10 Mar 2027
    ("2028-01-14", "2028-03-01"),   # Ramadan from about 28 Jan 2028, Eid about 27 Feb 2028
    ("2029-01-02", "2029-02-17"),   # Ramadan from about 16 Jan 2029, Eid about 15 Feb 2029
    ("2029-12-23", "2030-02-07"),   # Ramadan from about 6 Jan 2030, Eid about 5 Feb 2030
    ("2030-12-12", "2031-01-27"),   # Ramadan from about 26 Dec 2030, Eid about 25 Jan 2031
]

# The blocks the switch turns on and off: (page, the name in its marker
# lines). "SEASON BANNER" means the lines <!-- SEASON BANNER START -->
# and <!-- SEASON BANNER END -->.
BLOCKS = [
    ("index.html", "SEASON BANNER"),
    ("index.html", "SEASON TILE"),
    ("tools/index.html", "SEASON BANNER"),
    ("learn/index.html", "SEASON BANNER"),
    # The /join/ line "Join and get the zakat checklist." joins the
    # switch only once the Beehiiv welcome email links the checklist
    # (TODO.md, section 0, item 38). Then take the # off the next line.
    # ("join/index.html", "SEASON JOIN LINE"),
]

# The folder of the site: the folder above scripts/.
# The app's four shortcuts: (the long name, the short name, the page).
SHORTCUTS = {
    "ramadan": [
        ("How much zakat do I owe? The zakat calculator", "Zakat calculator", "/zakat-calculator/"),
        ("Do I have to pay zakat? Nisab today", "Nisab today", "/zakat/nisab-today/"),
        ("How much bank interest should I give away?", "Interest to give away", "/interest-to-give-away/"),
        ("Is my stock halal? The stock screener", "Stock screener", "/screener/"),
    ],
    "all year": [
        ("Is my stock halal? The stock screener", "Stock screener", "/screener/"),
        ("How much zakat do I owe? The zakat calculator", "Zakat calculator", "/zakat-calculator/"),
        ("What does my loan really cost? The loan calculator", "Loan calculator", "/loan-calculator/"),
        ("SIP calculator", "SIP calculator", "/sip-calculator/"),
    ],
}

SITE = Path(__file__).resolve().parent.parent

# India's time, so "today" is India's today (GitHub's clock is UTC).
INDIA = datetime.timezone(datetime.timedelta(hours=5, minutes=30))


# ==========================================================================
# THE WORK
# ==========================================================================

def wanted_on(today):
    """True if `today` (a date) falls in a season: from its "on" day up to
    the day before its "off" day."""
    for on_day, off_day in SEASONS:
        if datetime.date.fromisoformat(on_day) <= today < datetime.date.fromisoformat(off_day):
            return True
    return False


def switch_block(text, name, on):
    """Gives back the page's text with one block switched on or off.
    Stops with a plain message if the marker lines are missing."""
    lines = text.split("\n")
    start_mark = "<!-- " + name + " START -->"
    end_mark = "<!-- " + name + " END -->"
    starts = [i for i, line in enumerate(lines) if line.strip() == start_mark]
    ends = [i for i, line in enumerate(lines) if line.strip() == end_mark]
    if len(starts) != 1 or len(ends) != 1 or ends[0] <= starts[0]:
        raise SystemExit("Could not find one '" + start_mark + "' line and one '" + end_mark + "' line after it.")
    start, end = starts[0], ends[0]
    is_off = (end - start >= 3 and lines[start + 1].strip() == "<!--" and lines[end - 1].strip() == "-->")
    if on and is_off:
        del lines[end - 1]
        del lines[start + 1]
    elif not on and not is_off:
        indent = lines[start][: len(lines[start]) - len(lines[start].lstrip())]
        lines.insert(end, indent + "-->")
        lines.insert(start + 1, indent + "<!--")
    return "\n".join(lines)


def put_shortcuts(text, on):
    """manifest.json's text with the four shortcuts of the season."""
    entries = [
        '    {\n'
        f'      "name": {json.dumps(name, ensure_ascii=False)},\n'
        f'      "short_name": {json.dumps(short, ensure_ascii=False)},\n'
        f'      "url": "{page}",\n'
        '      "icons": [{ "src": "/favicon-192.png", "sizes": "192x192", "type": "image/png" }]\n'
        '    }'
        for name, short, page in SHORTCUTS["ramadan" if on else "all year"]]
    new_list = '  "shortcuts": [\n' + ",\n".join(entries) + '\n  ]'
    new_text, found = re.subn(r'  "shortcuts": \[\n.*?\n  \]', lambda _: new_list, text, count=1, flags=re.S)
    if not found:
        raise SystemExit('Could not find the "shortcuts" list in manifest.json.')
    json.loads(new_text)      # stops here if the file would be broken
    return new_text


def switch_all(on, site=SITE):
    """Switches every block on or off. Gives back the pages it changed."""
    changed = []
    for page, name in BLOCKS:
        path = Path(site) / page
        before = path.read_text(encoding="utf-8")
        after = switch_block(before, name, on)
        if after != before:
            path.write_text(after, encoding="utf-8")
            if page not in changed:
                changed.append(page)

    manifest = Path(site) / "manifest.json"
    before = manifest.read_text(encoding="utf-8")
    after = put_shortcuts(before, on)
    if after != before:
        manifest.write_text(after, encoding="utf-8")
        changed.append("manifest.json")
    return changed


def main():
    parser = argparse.ArgumentParser(description="Switch the Ramadan banner and tile on or off.")
    parser.add_argument("--on", action="store_true", help="switch on now")
    parser.add_argument("--off", action="store_true", help="switch off now")
    parser.add_argument("--today", help="decide as if today were this date (year-month-day)")
    parser.add_argument("--site", default=str(SITE), help="the site folder (for the tests)")
    args = parser.parse_args()

    if args.on and args.off:
        raise SystemExit("Choose --on or --off, not both.")
    if args.on or args.off:
        on = args.on
        why = "asked by hand"
    else:
        today = (datetime.date.fromisoformat(args.today) if args.today
                 else datetime.datetime.now(INDIA).date())
        on = wanted_on(today)
        why = "today is " + today.isoformat()

    changed = switch_all(on, args.site)
    state = "ON" if on else "OFF"
    if changed:
        print("Ramadan switch: " + state + " (" + why + "). Changed: " + ", ".join(changed))
    else:
        print("Ramadan switch: already " + state + " (" + why + "). Nothing changed.")


if __name__ == "__main__":
    sys.exit(main())
