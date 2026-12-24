"""
NEW YOUTUBE VIDEOS, BY THEMSELVES (step 1.6, 24 Dec 2026)
Shows on: /videos/ and the home page's "My videos", through videos/list.js.

    python3 scripts/autopilot/videos.py                 reads the channel's feed
    python3 scripts/autopilot/videos.py --feed file.xml  reads a saved copy

  1. Reads the channel's public feed: its 15 newest videos.
  2. Takes the ones that are newer than the newest video on the site and
     not on the list yet (a line hidden with # counts as on the list).
  3. Tidies the title (no hashtags, no emojis), picks the room from the
     words in the title, and puts the line at the top of videos/list.js.

A title with a word this site never uses (a name of a school or council,
or an advice word) is not added: MAS gets the ready line in a message.
To take a video off the site, put a # in front of its line; the autopilot
will not bring it back.
"""

import re
import sys
import xml.etree.ElementTree as ElementTree
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import check_site  # noqa: E402
from common import (LooksWrong, NotToday, add_news, download, prompt_box, read,  # noqa: E402
                    read_state, run, write, write_state)

FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=UCY_rjMlDGOAXyhC-aC_aQCA"
LIST = "videos/list.js"

NAMES = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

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


def read_feed(text):
    """The feed's videos, newest first: (id, link, title, day and time)."""
    try:
        entries = ElementTree.fromstring(text).findall("atom:entry", NAMES)
    except ElementTree.ParseError:
        raise NotToday("YouTube's feed came back broken.")
    videos = []
    for entry in entries:
        link = entry.find("atom:link[@rel='alternate']", NAMES).get("href")
        videos.append((entry.findtext("yt:videoId", "", NAMES), link,
                       entry.findtext("atom:title", "", NAMES), entry.findtext("atom:published", "", NAMES)))
    return sorted(videos, key=lambda video: video[3], reverse=True)


def main():
    saved = sys.argv[sys.argv.index("--feed") + 1] if "--feed" in sys.argv else None
    videos = read_feed(Path(saved).read_text(encoding="utf-8") if saved else download(FEED, tries=4, wait=20))
    if not videos:
        raise NotToday("YouTube's feed came back empty.")

    text = read(LIST)
    body = re.search(r"window\.PV_VIDEOS = `\n(.*?)`", text, re.S)
    if not body:
        raise LooksWrong("The list in videos/list.js does not look as expected.")
    listed = {video_id(line) for line in body.group(1).splitlines()} - {None}
    held = read_state("videos").get("held_back", [])

    # Only videos newer than the newest one on the site: an old video that
    # was left out stays out.
    newest_on_site = max((when for number, _, _, when in videos if number in listed), default="")
    new = [video for video in videos
           if video[0] not in listed and video[0] not in held and video[3] > newest_on_site]

    lines, held_now = [], []
    for number, link, title, when in new:
        name, bad = tidy(title), words_not_ours(title)
        if "/watch" in link:
            link = f"https://youtu.be/{number}"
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
            print(f"New: {line}   (posted {when[:10]})")

    if lines:
        write(LIST, text[:body.start(1)] + "\n".join(lines) + "\n" + text[body.start(1):])
    if held_now:
        write_state("videos", {"held_back": held + held_now})
    if not new:
        print(f"No new video. The newest on the channel is \"{videos[0][2]}\" ({videos[0][3][:10]}).")


if __name__ == "__main__":
    run(main)
