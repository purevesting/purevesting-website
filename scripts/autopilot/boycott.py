"""
THE "STOP THE GENOCIDE" LIST, EVERY WEEK (step 1.6, 24 Dec 2026)
Shows on: /stop-the-genocide/

    python3 scripts/autopilot/boycott.py

Copies the dataset the page is made from (its address is in
scripts/update_boycott.py) and looks at the date of its last change. Not
changed: it stops there, and once a month it moves the page's "checked
again" date. Changed: it writes the list again, unless more than a fifth
of the entries came or went in one go; then MAS is told first.
"""

import datetime
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import update_boycott  # noqa: E402
from common import (LooksWrong, NotToday, date_words, put, read, read_state, run, set_page_date,  # noqa: E402
                    today, write, write_state)

PAGE = "stop-the-genocide/index.html"
MOST_CHANGE = 0.2


def main():
    folder = tempfile.mkdtemp()
    copied = subprocess.run(["git", "clone", "-q", "--depth", "1", update_boycott.REPO, folder])
    if copied.returncode:
        raise NotToday("The dataset did not open on GitHub.")
    newest, changed_on = subprocess.run(["git", "-C", folder, "log", "-1", "--format=%H %cs"], check=True,
                                        capture_output=True, text=True).stdout.split()
    changed_on = datetime.date.fromisoformat(changed_on)

    state, text = read_state("boycott"), read(PAGE)
    dates = (r'dataset last updated\s+<time datetime="([\d-]+)">([\w ]+)</time>, copied here\s+'
             r'<time datetime="([\d-]+)">([\w ]+)</time> and checked again\s+<time datetime="([\d-]+)">([\w ]+)</time>')
    entries, companies, brands = update_boycott.build(folder)
    on_page = text.count('<details class="boycott-entry"')
    if len(entries) < 50 or abs(len(entries) - on_page) > on_page * MOST_CHANGE:
        raise LooksWrong(f"The dataset has {len(entries)} entries now and the page has {on_page}. "
                         f"That is a bigger change than usual.")

    before = text
    update_boycott.write(update_boycott.render(update_boycott.keep_names(entries, text)), len(entries), companies, brands)
    text = read(PAGE)
    now = today()
    if text != before:                       # the list itself changed
        text = put(text, dates, [changed_on.isoformat(), date_words(changed_on)] + [now.isoformat(), date_words(now)] * 2,
                   "the three dates of the list")
        write(PAGE, set_page_date(text, now, "the list's page"))
        print(f"The list changed: it is written again ({len(entries)} entries, was {on_page}).")
    else:
        print(f"The list is unchanged since {date_words(changed_on)}: {len(entries)} entries, {brands} brands.")
        last_look = datetime.date.fromisoformat(state.get("date_on_page", "2026-10-12"))
        if (now - last_look).days < 28:
            return
        text = put(text, r'and checked again\s+<time datetime="([\d-]+)">([\w ]+)</time>', [now.isoformat(), date_words(now)],
                   "the date it was checked again")
        write(PAGE, text)
    write_state("boycott", {"date_on_page": now.isoformat(), "dataset": newest})


if __name__ == "__main__":
    run(main)
