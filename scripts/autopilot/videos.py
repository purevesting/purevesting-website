"""
NEW YOUTUBE VIDEOS, BY THEMSELVES (step 1.6, 24 Dec 2026)
Shows on: /videos/ and the home page's "My videos", through videos/list.js.

    python3 scripts/autopilot/videos.py

  1. Opens two pages of the channel, "Videos" and "Shorts". Each lists the
     newest first. (Not the channel's feed: YouTube asks robots not to read
     that one, and it is often down.)
  2. On each page, takes the videos that stand above the first one the
     site already has (a line hidden with # counts as on the list).
  3. Tidies the title (no hashtags, no emojis), picks the room from the
     words in the title, and puts the line at the top of videos/list.js.

A title with a word this site never uses (a name of a school or council,
or an advice word) is not added: MAS gets the ready line in a message.
To take a video off the site, put a # in front of its line; the autopilot
will not bring it back.
"""

import datetime
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import check_site  # noqa: E402
from common import (LooksWrong, NotToday, add_news, date_words, download, prompt_box, read,  # noqa: E402
                    read_state, run, today, write, write_state)

CHANNEL = "https://www.youtube.com/channel/UCY_rjMlDGOAXyhC-aC_aQCA"
# "4d ago", "3w ago", "2mo ago", "1y ago"; also "3 weeks ago".
AGO = re.compile(r"(\d+) ?(mo|h|d|w|y|m)\w* ago")
MOST_NEW = 12                    # more new videos than this at once looks wrong
LIST = "videos/list.js"

# The room of a video: the first line with a word that is in the title.
ROOMS = [
    ("zakat", r"zakat|nisab|sadaqah?|ushr|fitra?h?"),
    ("save", r"fds?|rds?|fixed deposit|gold|silver|sona|nps|ppf|epf|pf|sukanya|post office|salary|saving|savings"
             r"|insurance|takaful|emergency fund|dhanteras|bachat"),
    ("invest", r"stocks?|shares?|sips?|mutual funds?|invest\w*|nifty|sensex|trading|traders?|intraday|f&o|zerodha"
               r"|groww|demat|portfolio|etfs?|ipos?|crypto|bitcoin|real estate|sgb|reits?|smallcase"),
    ("riba", r"riba|interest|byaj|sood|loans?|emi|credit card|home loan|bnpl|karz|qarz|debt|banks?|banking"),
]


def video_id(link):
    found = re.search(r"(?:youtu\.be/|/shorts/|[?&]v=|/live/)([\w-]{11})", link)
    return found.group(1) if found else None


def tidy(title):
    """A title for the list: one line, no hashtags, no emojis, and none of
    the two marks the list uses itself (| and `)."""
    title = re.sub(r"(^|\s)#\w+", " ", title)
    title = title.replace("`", "'").replace("|", "–").replace("\\", " ").replace("${", "$ {")
    title = "".join(letter for letter in title if ord(letter) < 0x2190 or 0x20A0 <= ord(letter) <= 0x20BF)
    title = re.sub(r"\s+([:,?!])", r"\1", re.sub(r"\s+", " ", title))
    return title.strip(" –-")


def room_of(title):
    for room, words in ROOMS:
        if re.search(rf"(?<!\w)(?:{words})(?!\w)", title, re.I):
            return room
    return ""


def words_not_ours(title):
    """Words this site never uses, found in a title."""
    found = []
    for wording in list(check_site.BANNED_NAMES) + list(check_site.ADVICE_WORDS):
        wording = wording if isinstance(wording, str) else wording[0]
        if re.search(rf"(?<!\w){re.escape(wording)}(?!\w)", title, re.I):
            found.append(wording)
    return found


def find_all(tree, name):
    """Every part called `name` in YouTube's data, in the page's order."""
    if isinstance(tree, dict):
        for key, value in tree.items():
            if key == name:
                yield value
            else:
                yield from find_all(value, name)
    elif isinstance(tree, list):
        for value in tree:
            yield from find_all(value, name)


def read_channel_page(page):
    """The videos on a page of the channel, newest first: [(id, title, how
    long ago, like "3w ago", or "" for a Short)]."""
    data = re.search(r"var ytInitialData = (\{.*?\});</script>", page, re.S)
    if not data:
        raise NotToday("YouTube answered with a different page.")
    tree, found = json.loads(data.group(1)), []
    for card in find_all(tree, "lockupViewModel"):                # a long video
        title = card.get("metadata", {}).get("lockupMetadataViewModel", {}).get("title", {}).get("content", "")
        if card.get("contentType", "").endswith("VIDEO"):
            ago = [words for words in find_all(card.get("metadata", {}), "content") if AGO.fullmatch(str(words))]
            found.append((card.get("contentId", ""), title, ago[0] if ago else ""))
    for card in find_all(tree, "shortsLockupViewModel"):          # a Short
        found.append((card.get("entityId", "").removeprefix("shorts-shelf-item-"),
                      card.get("overlayMetadata", {}).get("primaryText", {}).get("content", ""), ""))
    if not found or not all(re.fullmatch(r"[\w-]{11}", number) and title for number, title, _ in found):
        raise LooksWrong("YouTube's channel page has a new shape: its videos could not be read.")
    return found


def newer_than_ours(found, listed):
    """The videos above the first one that is already on the site."""
    new = []
    for video in found:
        if video[0] in listed:
            return new
        new.append(video)
    raise LooksWrong("None of the videos on the channel's page is on the site, so the new ones can't be told from the old ones.")


def posted_on(number, ago):
    """About which day a video was posted, only to put the newest at the
    top. A long video says "3w ago" on the channel's page. A Short says
    the day on its own page. Neither? Then today."""
    words = AGO.fullmatch(ago)
    if words:
        days = {"d": 1, "w": 7, "mo": 30, "y": 365}.get(words.group(2), 0)
        return today() - datetime.timedelta(days=int(words.group(1)) * days)
    if not ago:
        try:
            day = re.search(r'"publishDate":\{"simpleText":"([\w ,]{10,14})"',
                            download(f"https://www.youtube.com/shorts/{number}", tries=1))
            if day:
                words = day.group(1).replace(",", "").split()      # "27 Nov 2026" or "Nov 27, 2026"
                number_of_day, month = sorted(words[:2])
                return datetime.datetime.strptime(f"{number_of_day} {month} {words[2]}", "%d %b %Y").date()
        except (NotToday, ValueError):
            pass                             # only the order depends on it
    return today()


def main():
    text = read(LIST)
    body = re.search(r"window\.PV_VIDEOS = `\n(.*?)`", text, re.S)
    if not body:
        raise LooksWrong("The list in videos/list.js does not look as expected.")
    listed = {video_id(line) for line in body.group(1).splitlines()} - {None}
    held = read_state("videos").get("held_back", [])

    new = []                                 # (day, id, link, title)
    for name, start in (("videos", "https://youtu.be/"), ("shorts", "https://www.youtube.com/shorts/")):
        found = read_channel_page(download(f"{CHANNEL}/{name}"))
        print(f"On the channel's page \"{name}\", the newest is \"{found[0][1]}\".")
        for number, title, ago in newer_than_ours(found, listed):
            if number not in held:
                new.append((posted_on(number, ago), number, start + number, title))
    if len(new) > MOST_NEW:
        raise LooksWrong(f"{len(new)} new videos at once. That is more than usual.")
    new.sort(key=lambda video: video[0], reverse=True)

    lines, held_now = [], []
    for when, number, link, title in new:
        name, bad = tidy(title), words_not_ours(title)
        room = room_of(name)
        line = f"{link} | {name}" + (f" | {room}" if room else "")
        if bad or not name:
            held_now.append(number)
            add_news(f"A new video was not added: \"{title}\"",
                     f"**What happened.** You posted a new video. Its title has a word the site never uses: "
                     f"{', '.join(bad) or 'no plain words at all'}. So it was not added to purevesting.com.\n\n"
                     + prompt_box(f"Add my new video to the top of videos/list.js, with a title that follows the "
                                  f"writing rules in CLAUDE.md. The line so far:\n{line}\nShow me the new title and "
                                  f"wait for my \"go live\"."))
        else:
            lines.append(line)
            print(f"New: {line}   (posted about {date_words(when)})")

    if lines:
        write(LIST, text[:body.start(1)] + "\n".join(lines) + "\n" + text[body.start(1):])
    if held_now:
        write_state("videos", {"held_back": held + held_now})
    if not new:
        print("No new video.")


if __name__ == "__main__":
    run(main)
