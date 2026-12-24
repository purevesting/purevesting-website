"""
THE AUTOPILOT'S SHARED TOOLS (step 1.6, 24 Dec 2026)
Shows on: nothing you can see. Every job in this folder uses them.

  download()        opens a web address, and tries again if it fails
  NotToday          "the website did not open": wait, try again tomorrow
  LooksWrong        "this does not look right": publish nothing, tell MAS
  put()             changes one number in a page's text, and stops if the
                    place it belongs to is not there exactly as expected
  set_page_date()   "Last updated" and "dateModified" of a page
  add_news()        something to tell MAS once the run is over
  add_done()        a message that can be closed: it is fine again
  open_issue(), close_issue()   the messages on GitHub

Plain Python only. Not published on the site (scripts/ is in .assetsignore).
"""

import datetime
import html
import http.client
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent.parent
STATE = SITE / "data" / "autopilot"        # what the watchers remember

# A script that ends with this number says "not today, but nothing is wrong".
NOT_TODAY = 75

BROWSER = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/130.0 Safari/537.36",
    "Accept-Language": "en-IN,en;q=0.9",
}

MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]

NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
                "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
                "sixteen", "seventeen", "eighteen", "nineteen", "twenty"]


# ==========================================================================
# THE TWO WAYS A JOB CAN STOP
# ==========================================================================

class NotToday(Exception):
    """The website did not open, or it has not published yet. Nothing is
    wrong with our site. The job tries again tomorrow; the watchman tells
    MAS if this goes on for 7 days."""


class LooksWrong(Exception):
    """Something does not look right. Nothing is published and MAS is told
    today. The words are shown to him, so write them in simple English."""


def run(job):
    """Runs a job's main() and turns the two ways of stopping into the
    number run.py understands. The last line it prints is the reason."""
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    try:
        job()
    except NotToday as reason:
        print(f"NOT TODAY: {reason}")
        sys.exit(NOT_TODAY)
    except LooksWrong as reason:
        print(f"STOPPED: {reason}")
        sys.exit(1)


# ==========================================================================
# READING A WEBSITE
# ==========================================================================

def download(address, tries=3, wait=6, as_bytes=False, headers=None, data=None):
    """What is at a web address, as text (or bytes). Tries again after a
    pause. Raises NotToday if it never opens."""
    problem = None
    for attempt in range(tries):
        if attempt:
            time.sleep(wait * attempt)
        try:
            request = urllib.request.Request(address, headers={**BROWSER, **(headers or {})}, data=data)
            with urllib.request.urlopen(request, timeout=45) as answer:
                body = answer.read()
            return body if as_bytes else body.decode("utf-8-sig", errors="replace")
        except urllib.error.HTTPError as error:
            problem = f"it answered {error.code}"
            if error.code == 429:              # "too many questions": wait longer
                time.sleep(20)
        except (OSError, http.client.HTTPException) as error:
            problem = str(getattr(error, "reason", error))
    raise NotToday(f"{address} did not open ({problem}).")


def page_words(page):
    """The words of a web page, without its code, on one line."""
    page = re.sub(r"<!--.*?-->", " ", page, flags=re.S)
    page = re.sub(r"<(script|style|noscript)\b.*?</\1\s*>", " ", page, flags=re.S | re.I)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", page))).strip()


# ==========================================================================
# DATES AND WORDS
# ==========================================================================

def today():
    """Today in India. AUTOPILOT_TODAY=2027-01-31 pretends it is another
    day, for a test."""
    pretend = os.environ.get("AUTOPILOT_TODAY")
    if pretend:
        return datetime.date.fromisoformat(pretend)
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)).date()


def date_words(day):
    """The way the site writes a date: "30 November 2026"."""
    return f"{day.day} {MONTHS[day.month - 1]} {day.year}"


def month_words(day):
    return f"{MONTHS[day.month - 1]} {day.year}"


def number_word(number):
    return NUMBER_WORDS[number] if number < len(NUMBER_WORDS) else str(number)


# ==========================================================================
# CHANGING A PAGE
# ==========================================================================

def read(rel_path):
    with open(SITE / rel_path, encoding="utf-8", newline="") as file:
        return file.read()


def write(rel_path, text):
    path = SITE / rel_path
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as file:
        file.write(text)


def put(text, pattern, new, where, times=1):
    """Changes the numbers in one place of a page. `pattern` has the words
    around each number, and each number in its own (brackets); `new` lists
    what goes into the brackets, in order. If the place is not found
    exactly `times` times, somebody reworded the page: it stops, so a
    number can never land in the wrong sentence."""
    new = [new] if isinstance(new, (str, int, float)) else list(new)

    def swap(found):
        whole, pieces, at = found.group(0), [], 0
        for number, value in enumerate(new, start=1):
            pieces += [whole[at: found.start(number) - found.start()], str(value)]
            at = found.end(number) - found.start()
        return "".join(pieces) + whole[at:]

    text, count = re.subn(pattern, swap, text, flags=re.S)
    if count != times:
        raise LooksWrong(f"The place for {where} was not found on the page as expected "
                         f"(found {count}, expected {times}). The page's words have changed since "
                         f"the autopilot was written.")
    return text


def set_page_date(text, day, where):
    """The page's "Last updated" line (if it has one) and its hidden
    "dateModified"."""
    text = put(text, r'"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"', day.isoformat(), f"the date of {where}")
    return re.sub(r'(Last updated\s*<time datetime=")[^"]*(">)[^<]*(</time>)',
                  lambda m: m.group(1) + day.isoformat() + m.group(2) + date_words(day) + m.group(3), text)


# ==========================================================================
# WHAT A JOB REMEMBERS — small files in data/autopilot/
# ==========================================================================

def read_state(name):
    path = STATE / f"{name}.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


def write_state(name, state):
    STATE.mkdir(parents=True, exist_ok=True)
    (STATE / f"{name}.json").write_text(json.dumps(state, indent=1, ensure_ascii=False, sort_keys=True) + "\n",
                                        encoding="utf-8")


# ==========================================================================
# TELLING MAS — an issue on GitHub, which GitHub sends him as an email
# ==========================================================================

def add_news(title, words):
    """Something to tell MAS. run.py opens it as an issue after the job's
    changes are saved. Without run.py (by hand) it is only printed."""
    print(f"\nTO TELL MAS — {title}\n{words}\n")
    basket = os.environ.get("AUTOPILOT_NEWS")
    if basket:
        with open(basket, "a", encoding="utf-8") as file:
            file.write(json.dumps({"title": title, "words": words}, ensure_ascii=False) + "\n")


def add_done(title_starts_with, words):
    """Closes every open message whose title starts like this: the thing
    it was about is fine again."""
    basket = os.environ.get("AUTOPILOT_NEWS")
    if basket:
        with open(basket, "a", encoding="utf-8") as file:
            file.write(json.dumps({"done": title_starts_with, "words": words}, ensure_ascii=False) + "\n")


def prompt_box(prompt):
    """A prompt in a grey box with GitHub's copy button."""
    return ("**What to do.** Open a new Claude Code chat for purevesting-website, copy the text in this "
            f"box, paste it and send it:\n\n```text\n{prompt.strip()}\n```")


def github(method, path, data=None):
    """One question to GitHub (its REST API), with the run's own key."""
    repo = os.environ["GITHUB_REPOSITORY"]
    request = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/{path}", method=method,
        data=None if data is None else json.dumps(data).encode(),
        headers={"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json",
                 "User-Agent": "purevesting-autopilot", "X-GitHub-Api-Version": "2022-11-28"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=40) as answer:
                body = answer.read()
                return json.loads(body) if body else None
        except urllib.error.HTTPError as error:
            if error.code < 500 or attempt == 2:
                raise
        except OSError:
            if attempt == 2:
                raise
        time.sleep(5 * (attempt + 1))


def open_issues():
    """Every open issue of the repo."""
    found, page = [], 1
    while True:
        issues = github("GET", f"issues?state=open&per_page=100&page={page}")
        found += [issue for issue in issues if "pull_request" not in issue]
        if len(issues) < 100:
            return found
        page += 1


def find_issue(title):
    """The open issue with exactly this title, or None."""
    return next((issue for issue in open_issues() if issue["title"] == title), None)


def open_issue(title, words):
    """Opens an issue for MAS, unless one with this title is open. It is
    assigned to the owner of the repo, so GitHub always emails him."""
    already = find_issue(title)
    if already:
        print(f"Issue #{already['number']} is already open: {title}")
        return already
    issue = github("POST", "issues", {"title": title, "body": words})
    try:
        github("POST", f"issues/{issue['number']}/assignees",
               {"assignees": [os.environ.get("GITHUB_REPOSITORY_OWNER", "")]})
    except urllib.error.HTTPError:
        print("Note: the issue could not be assigned to the owner of the repo.")
    print(f"Opened issue #{issue['number']}: {title}")
    return issue


def close_issue(title, words, starts_with=False):
    """Closes the open issue with this title (or every issue that starts
    with it), and says why."""
    for issue in open_issues():
        if issue["title"] == title or (starts_with and issue["title"].startswith(title)):
            github("POST", f"issues/{issue['number']}/comments", {"body": words})
            github("PATCH", f"issues/{issue['number']}", {"state": "closed", "state_reason": "completed"})
            print(f"Closed issue #{issue['number']}: {issue['title']}")
