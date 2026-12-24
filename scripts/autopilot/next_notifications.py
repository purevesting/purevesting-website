"""
THE NEXT NOTIFICATIONS (step 1.6, 24 Dec 2026)
Shows on: phones with notifications on.

    python3 scripts/autopilot/next_notifications.py

It looks once a week. When fewer than ten days of messages are left in
worker/notifications.txt, it plans the next twelve (four weeks) from
data/notification-pool.txt: Monday, Wednesday and Saturday at 21:30 in
India. The message that went out longest ago comes first; one that never
went out comes before all of them. A day that already has a message is
left alone, so MAS can still write one of his own for any day.
"""

import datetime
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import SITE, LooksWrong, date_words, read, run, today, write  # noqa: E402

LIST, POOL = "worker/notifications.txt", "data/notification-pool.txt"
DAYS = (0, 2, 5)             # Monday, Wednesday, Saturday
TIME = "21:30"
ENOUGH_DAYS = 10             # plan more when less than this is left
HOW_MANY = 12


def blocks(text):
    """The messages of a file, as {"when", "title", "text", "open"}."""
    lines = [line for line in text.splitlines() if not line.startswith("#")]
    found = []
    for part in re.split(r"\n\s*\n", "\n".join(lines)):
        block = {key.lower(): value.strip() for key, value in re.findall(r"^(\w+):\s*(.*)$", part, re.M)}
        if block:
            found.append(block)
    return found


def main():
    text, pool = read(LIST), blocks(read(POOL))
    planned = {}                             # day -> its message
    last_out = {}                            # title -> the last day it goes out
    for block in blocks(text):
        day = datetime.date.fromisoformat(block["when"][:10])
        planned[day] = block
        last_out[block["title"]] = max(day, last_out.get(block["title"], day))
    last = max(planned, default=today())
    if (last - today()).days >= ENOUGH_DAYS:
        print(f"Enough planned: the last message goes out on {date_words(last)}.")
        return

    # Only pages everybody may find: a hidden page (like the map, until MAS
    # says "show the map") is not in the sitemap, so its message waits. (/search/ is left out of the sitemap for Google only.)
    public = read("sitemap.xml")
    pool = [block for block in pool if block["open"] == "/search/" or f"<loc>https://purevesting.com{block['open']}</loc>" in public]
    if len(pool) < HOW_MANY:
        raise LooksWrong(f"Only {len(pool)} messages in data/notification-pool.txt open a public page.")
    # Longest ago first; Python keeps the pool's order among equals.
    pool.sort(key=lambda block: last_out.get(block["title"], datetime.date.min))

    day, new = max(last, today()), []
    for block in pool[:HOW_MANY]:
        day += datetime.timedelta(days=1)
        while day.weekday() not in DAYS or day in planned:
            day += datetime.timedelta(days=1)
        new.append(f"When:  {day.isoformat()} {TIME}\nTitle: {block['title']}\nText:  {block['text']}\nOpen:  {block['open']}\n")
    write(LIST, text.rstrip("\n") + f"\n\n\n# ---- Planned by the autopilot on {date_words(today())}, up to "
                f"{date_words(day)}, from data/notification-pool.txt.\n\n" + "\n".join(new))
    print(f"Planned {len(new)} messages, up to {date_words(day)}.")


if __name__ == "__main__":
    run(main)
