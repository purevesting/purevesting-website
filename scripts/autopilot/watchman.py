"""
THE WATCHMAN (step 1.6, 24 Dec 2026)
Shows on: the table in TODO.md, section 0b.

    python3 scripts/autopilot/watchman.py

Every day it asks GitHub when each job of jobs.py last worked.
  - Too long ago (7 days for most), or its timer is switched off: MAS gets
    a message.
  - The numbers themselves are too old (the gold rate 7 days, NSE's list
    45 days, the fund returns 80), although the job says it works:
    MAS gets a message too.
  - Cloudflare's helper (notifications, questions) does not answer: the same.
  - It writes "last time it worked" into TODO.md's table. That daily save
    also keeps the timers alive: GitHub switches them off when nothing is
    saved for 60 days.

Who watches the watchman? The gold rate's job looks at it (run.py), and
Cloudflare's helper looks at the gold rate from outside (worker/watch.js).
"""

import datetime
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (NotToday, close_issue, date_words, download, github, open_issue, prompt_box, put, read, read_state, run, today,  # noqa: E402
                    write)
from jobs import JOBS  # noqa: E402
from nse_files import saved_months  # noqa: E402

# The autopilot's first day: before it, no run had a step "It worked".
START = datetime.date(2026, 12, 24)

# An address the helper answers, with no secret in it.
HELPER = "https://purevesting.com/api/push/key"

# How old the newest numbers may be, in days.
GOLD_DAYS, NSE_DAYS, FUND_DAYS = 7, 45, 80

# The jobs Cloudflare's helper does. It has no list of runs GitHub can read.
CLOUDFLARE_JOBS = [
    ("Sending the notifications", "every minute it looks for one that is due"),
    ("Map suggestions and reports, as one email", "the 1st of the month, only if there are any"),
    ("Deleting old questions", "the 1st of the month"),
    ("Is the autopilot alive? Did every question and notification go out?", "every day"),
    ("Keeping the accounts' database awake", "every day, once it is set up (item 66)"),
    ("Emails to members when a company they saved changes", "nine times a day, once the membership is open"),
]


def india_day(github_time):
    moment = datetime.datetime.fromisoformat(github_time.replace("Z", "+00:00"))
    return (moment + datetime.timedelta(hours=5, minutes=30)).date()


def last_worked(workflow):
    """The day a timer's job last really worked, or None. A run counts when
    its step "It worked" ran: a run on a day the website was down does not."""
    branch = os.environ.get("GITHUB_REF_NAME", "main")
    runs = github("GET", f"actions/workflows/{workflow}/runs?status=success&branch={branch}&per_page=20")
    for one in runs["workflow_runs"]:
        steps = [step for job in github("GET", f"actions/runs/{one['id']}/jobs")["jobs"] for step in job["steps"]]
        mark = [step for step in steps if step["name"] == "It worked"]
        if mark and mark[0]["conclusion"] == "success":
            return india_day(one["run_started_at"])
    return None


def tell(job, what):
    """The same title as the job's own message, so that it closes by itself
    when the job works again, and so that MAS never gets two."""
    prompt = (f"The autopilot job \"{job['name']}\" (.github/workflows/{job['workflow']}) needs help: {what}\n"
              f"Read CLAUDE.md, then README.md (\"The autopilot\"). Look at its last runs on GitHub, find the cause and fix it on a "
              f"branch. Run the job, the tests and the checker, show me the result, and wait for my \"go live\".")
    open_issue(job["problem"], f"**What happened.** {what}\n\n**What the site shows now.** {job['shows']}\n\n{prompt_box(prompt)}\n")


def look_at(name):
    """Looks at one job. Gives back the day it last worked."""
    job = JOBS[name]
    timer = github("GET", f"actions/workflows/{job['workflow']}")
    worked = last_worked(job["workflow"])
    quiet_since = worked or max(india_day(timer["created_at"]), START)
    days = (today() - quiet_since).days
    if timer["state"] != "active":
        tell(job, f"GitHub has switched off the timer of this job: {job['name']}. To switch it on: open "
                  f"{timer['html_url']}, and tap **Enable workflow**.")
    elif days > job["days"]:
        tell(job, f"This job has not worked for {days} days: {job['name']}. The last time was {date_words(quiet_since)}."
             if worked else f"This job has not worked once since it was made on {date_words(quiet_since)}: {job['name']}.")
    return worked


def look_at_the_numbers():
    """The numbers on the site, whatever the jobs say about themselves."""
    now = today()
    gold = datetime.date.fromisoformat(json.loads(read("assets/data/prices.json"))["as_of"])
    nse = datetime.date.fromisoformat(saved_months()[-1])
    funds = read_state("funds").get("returns_to")
    if (now - gold).days > GOLD_DAYS:
        tell(JOBS["gold"], f"The gold and silver rate on the site is from {date_words(gold)}, {(now - gold).days} days ago.")
    if (now - nse).days > NSE_DAYS:
        tell(JOBS["nse"], f"NSE's list on the site is from {date_words(nse)}, {(now - nse).days} days ago. NSE has not put up a "
                          f"new month, or the job can't see it.")
    if funds and (now - datetime.date.fromisoformat(funds)).days > FUND_DAYS:
        tell(JOBS["funds"], f"The fund returns on the site are from {date_words(datetime.date.fromisoformat(funds))}, and the "
                            f"next month should be there by now.")


def look_at_the_helper():
    """Whether Cloudflare's helper answers. Gives back today, or None."""
    title = "The website's helper at Cloudflare does not answer"
    try:
        download(HELPER)
    except NotToday as reason:
        prompt = (f"The helper of purevesting.com does not answer: {reason}\nRead README.md (\"The helper\"), find out why, fix "
                  f"it on a branch, and wait for my \"go live\".")
        open_issue(title, f"**What happened.** {reason} It sends the notifications and takes the questions from /ask/.\n\n"
                          f"{prompt_box(prompt)}\n")
        return None
    close_issue(title, f"It answers again since {date_words(today())}. Nothing to do.")
    return today()


def table(worked, helper):
    """The table for TODO.md, as text."""
    rows = ["| Job | How often | Who does it | Last time it worked |", "|---|---|---|---|"]
    for name, job in JOBS.items():
        when = date_words(worked[name]) if worked.get(name) else "not yet"
        rows.append(f"| {job['name']} | {job['often']} | GitHub, `{job['workflow']}` | {when} |")
    answered = f"the helper answered on {date_words(helper)}" if helper else "the helper did not answer"
    for job, often in CLOUDFLARE_JOBS:
        rows.append(f"| {job} | {often} | Cloudflare's helper, `worker/` | {answered} |")
    return "\n".join(rows) + "\n"


def main():
    worked = {name: look_at(name) for name in JOBS if name != "watchman"}
    worked["watchman"] = today()
    for name, day in worked.items():
        print(f"{JOBS[name]['name']}: {'last worked ' + date_words(day) if day else 'not run yet'}")
    look_at_the_numbers()
    write("TODO.md", put(read("TODO.md"), r"<!-- AUTOPILOT TABLE START -->\n(.*?)<!-- AUTOPILOT TABLE END -->",
                         table(worked, look_at_the_helper()), "the autopilot's table in TODO.md"))


if __name__ == "__main__":
    run(main)
