"""
BROKEN LINKS (step 1.6, 24 Dec 2026)
Shows on: nothing you can see. It opens every link to another website on
every page, and every video, once a week.

    python3 scripts/autopilot/check_links.py            all links
    python3 scripts/autopilot/check_links.py --only rbi  links with "rbi" in them

  broken       the website says "there is no such page" (404 or 410), twice
               in the same run. MAS is told the same day.
  went quiet   it used to open here, and has not opened for 4 weeks.
               MAS is told once.
  robots       the website answers, but refuses robots (403), or never
               opened from GitHub's computers. Not a broken link; the list
               is printed, and nobody is told.

It also looks for the words we quote. Every quote of 30 letters or more
that it once found on a page we link to must still be there, word for
word: a fatwa that moved or changed, or one of RBI's rules. Gone in two
looks in a row: MAS is told.

What it remembers is in data/autopilot/links.json.
"""

import collections
import concurrent.futures
import datetime
import html
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (BROWSER, SITE, add_done, add_news, date_words, page_words, prompt_box, read_state,  # noqa: E402
                    run, today, write_state)

QUIET_WEEKS = 4
NOT_LOOKED_AT = ("example.com", "wa.me")       # an example, and WhatsApp's own app link
TITLE = "Broken links on the site"
QUOTE_TITLE = "Words we quote are gone from their page"


# ==========================================================================
# THE LINKS AND THE QUOTES ON OUR PAGES
# ==========================================================================

def our_pages():
    for path in sorted(SITE.rglob("*.html")):
        rel = path.relative_to(SITE).as_posix()
        if not rel.startswith((".", "node_modules/", "partials/", "templates/", "tests/", "stop-the-genocide/")):
            yield rel, re.sub(r"<!--.*?-->", "", path.read_text(encoding="utf-8"), flags=re.S)


def plain(words):
    """Words made comparable: small letters, plain quote marks, one space."""
    words = html.unescape(words).lower()
    for fancy, simple in (("“", '"'), ("”", '"'), ("’", "'"), ("‘", "'"), ("–", "-"), ("—", "-"), ("\u00a0", " ")):
        words = words.replace(fancy, simple)
    return re.sub(r"\s+", " ", words)


def collect():
    """{link: the pages it is on}, and {page: the quotes on it}."""
    links, quotes = collections.defaultdict(set), {}
    for page, text in our_pages():
        for link in re.findall(r'<a\b[^>]*?\bhref="(https?://[^"]+)"', text):
            link = html.unescape(link)
            host = urllib.parse.urlparse(link).netloc
            if host.endswith("purevesting.com") or host in NOT_LOOKED_AT:
                continue
            links[link].add(page)
        found = re.findall(r'"([^"]{30,400})"|“([^”]{30,400})”', page_words(text))
        quotes[page] = [plain(one or two).strip(" .,;") for one, two in found]
    for line in (SITE / "videos" / "list.js").read_text(encoding="utf-8").split("`")[1].splitlines():
        if line.startswith("http"):
            links[line.split("|")[0].strip()].add("videos/list.js")
    return links, quotes


# ==========================================================================
# OPENING THEM
# ==========================================================================

def look(link):
    """("ok", its words), ("gone", why), ("robots", why) or ("silent", why)."""
    address = link.split("#")[0]
    if re.search(r"youtu\.be/|youtube\.com/(watch|shorts)", address):   # is the video still public?
        address = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(address, safe="")
    for attempt in range(2):
        try:
            request = urllib.request.Request(urllib.parse.quote(address, safe=":/?&=%#+,;@!$'()*~"), headers=BROWSER)
            with urllib.request.urlopen(request, timeout=30) as answer:
                body = answer.read(6_000_000)
            if body.startswith(b"%PDF"):
                read = subprocess.run(["pdftotext", "-q", "-", "-"], input=body, stdout=subprocess.PIPE)
                return "ok", plain(read.stdout.decode("utf-8", errors="replace"))
            return "ok", plain(page_words(body.decode("utf-8", errors="replace")))
        except urllib.error.HTTPError as error:
            result = ("gone" if error.code in (404, 410) else "robots", f"it answers {error.code}")
        except (OSError, ValueError, subprocess.SubprocessError) as error:
            result = ("silent", str(getattr(error, "reason", error))[:90])
        except Exception as error:                          # a broken answer from the website
            result = ("silent", type(error).__name__)
        if attempt == 0:
            time.sleep(12 if result[0] == "gone" else 3)
    return result


def look_at_one_website(links):
    """One website's links, one after another, so it is not rushed."""
    answers = {}
    for link in links:
        answers[link] = look(link)
        time.sleep(0.6)
    return answers


# ==========================================================================
# RUN IT
# ==========================================================================

def main():
    links, quotes = collect()
    if "--only" in sys.argv:
        word = sys.argv[sys.argv.index("--only") + 1]
        links = {link: pages for link, pages in links.items() if word in link}
    by_website = collections.defaultdict(list)
    for link in sorted(links):
        by_website[urllib.parse.urlparse(link).netloc].append(link)
    answers = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for part in pool.map(look_at_one_website, by_website.values()):
            answers.update(part)

    now, state = today(), read_state("links")
    old_links, old_quotes = state.get("links", {}), state.get("quotes", {})
    new_links, broken, quiet = {}, [], []
    for link, (result, words) in sorted(answers.items()):
        before = old_links.get(link, {})
        row = {"last_opened": before.get("last_opened")}
        if result == "ok":
            row["last_opened"] = now.isoformat()
        else:
            row["now"], row["told"] = result, before.get("told", False)
            if result == "gone":
                broken.append((link, words, row))
            elif row["last_opened"] and (now - datetime.date.fromisoformat(row["last_opened"])).days >= QUIET_WEEKS * 7:
                quiet.append((link, words, row))
            print(f"{result:7} {link}  ({words})")
        new_links[link] = row

    # The quotes: which page we link to has the words?
    new_quotes, lost = {}, []
    for page, texts in quotes.items():
        for quote in texts:
            key = f"{page} | {quote}"
            where = next((link for link, pages in links.items() if page in pages
                          and answers[link][0] == "ok" and quote in answers[link][1]), None)
            if where:
                new_quotes[key] = {"link": where, "missed": 0}
            elif key in old_quotes:
                row = dict(old_quotes[key])
                if answers.get(row["link"], ("",))[0] == "ok":     # the page opened, without the words
                    row["missed"] += 1
                    if row["missed"] == 2:
                        lost.append((page, quote, row["link"]))
                new_quotes[key] = row

    fresh = [item for item in broken + quiet if not item[2]["told"]]
    if fresh:
        for item in fresh:
            item[2]["told"] = True
        listed = "\n".join(f"- {link}\n  on: {', '.join(sorted(links[link]))} ({words})" for link, words, _ in fresh)
        add_news(f"{TITLE}: {len(fresh)} new ({date_words(now)})",
                 f"**What happened.** These links on purevesting.com no longer open:\n\n{listed}\n\n"
                 + prompt_box(f"These links on the site are broken:\n{listed}\nFor each one, find the page's new address on the "
                              f"same website. If the page is gone, find another official source for the same fact. If there is "
                              f"none, tell me which sentence loses its source. Never change a fact or the words of a fatwa. "
                              f"Put it on a branch, run the tests and the checker, and wait for my \"go live\"."))
    if not broken and not quiet and "--only" not in sys.argv:
        add_done(TITLE, "Every link opens again. Nothing to do.")
    if lost:
        listed = "\n".join(f"- on /{page.removesuffix('index.html')}: \"{quote}\"\n  it was on: {link}" for page, quote, link in lost)
        add_news(f"{QUOTE_TITLE} ({date_words(now)})",
                 f"**What happened.** We quote these words, and the page they came from no longer has them:\n\n{listed}\n\n"
                 + prompt_box(f"We quote these words, and they are gone from the page we link to:\n{listed}\nOpen each page and "
                              f"read it. A ruling that moved gets its new link; the quote stays word for word. A ruling that is "
                              f"lost is taken off our page. If the rule itself changed, tell me what changed first. Put it on a "
                              f"branch and wait for my \"go live\"."))

    if "--only" not in sys.argv:
        write_state("links", {"looked_on": now.isoformat(), "links": new_links, "quotes": new_quotes})
    count = collections.Counter(result for result, _ in answers.values())
    print(f"\n{len(answers)} links: {count['ok']} open, {count['gone']} broken, {count['robots']} refuse robots, "
          f"{count['silent']} did not answer. {len(new_quotes)} quotes found word for word on their pages.")


if __name__ == "__main__":
    run(main)
