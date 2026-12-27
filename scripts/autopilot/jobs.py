"""
THE LIST OF JOBS (step 1.6) — the one place that names every repeating job.
Shows on: nothing you can see; TODO.md, section 0b, is filled from it.

A new repeating job is added here, gets its own file in
.github/workflows/, and shows up in TODO.md's table by itself. Never put a
repeating job on MAS's own to-do list (CLAUDE.md).

For each job:
  name        what TODO.md's table and the messages call it
  often       how often, in words
  workflow    its timer, in .github/workflows/
  command     what it runs ("" = the timer runs its own steps)
  saves       the only files it may change. Anything else = it stops
  message     the words of the save (the commit) on GitHub
  shows       what the site shows while the job is stuck, for the message
  problem     the title of the message when it is stuck
  days        how many days without working before the watchman tells MAS
"""

PYTHON = "python3"

JOBS = {
    "gold": {
        "name": "The gold and silver rate",
        "often": "Tuesday to Saturday",
        "workflow": "update-prices.yml",
        "command": [PYTHON, "scripts/update_prices.py", "--from-ibja"],
        "saves": ["assets/data/prices.json", "sitemap.xml", "*.html"],
        "message": "Gold and silver rate: IBJA's newest closing rates",
        "shows": "The nisab pages keep the last good rates, with their date.",
        "problem": "The gold and silver rate did not update",
        "days": 7,
    },
    "ramadan": {
        "name": "The Ramadan banner and the app's four shortcuts, on and off",
        "often": "every day",
        "workflow": "season-switch.yml",
        "command": [PYTHON, "scripts/season_switch.py"],
        "saves": ["*.html", "manifest.json"],
        "message": "The Ramadan switch",
        "shows": "The banner stays as it was.",
        "problem": "The Ramadan switch did not run",
        "days": 7,
    },
    "videos": {
        "name": "New YouTube videos",
        "often": "every day",
        "workflow": "new-videos.yml",
        "command": [PYTHON, "scripts/autopilot/videos.py"],
        "saves": ["videos/list.js", "data/autopilot/videos.json"],
        "message": "New videos from the channel",
        "shows": "The site keeps showing the videos it already has.",
        "problem": "New videos could not be added",
        "days": 7,
    },
    "nse": {
        "name": "NSE's Shariah list and every figure from it",
        "often": "looks every day; NSE changes it once a month",
        "workflow": "nse-month.yml",
        "command": [PYTHON, "scripts/autopilot/nse_month.py"],
        "saves": ["data/nse", "data/shariah-history.csv", "screener/outside-nifty500.js",
                  "sitemap.xml", "assets/data/answers.json", "*.html"],
        "message": "NSE's Shariah list: the newest month",
        "shows": "The screener and the figures keep the last good month, with its date.",
        "problem": "NSE's Shariah list did not update",
        "days": 7,
    },
    "funds": {
        "name": "Fund returns, and the SIP calculator's two rates",
        "often": "looks twice a week; changes once a month, when a month-end is 30 days old",
        "workflow": "fund-returns.yml",
        "command": [PYTHON, "scripts/update_funds.py"],
        "saves": ["compare/shariah-mutual-funds/index.html", "sip-calculator/index.html",
                  "data/autopilot/funds.json", "sitemap.xml"],
        "message": "Fund returns: the newest month",
        "shows": "The compare page and the SIP calculator keep the last returns, with their date.",
        "problem": "The fund returns did not update",
        "days": 14,
    },
    "factsheets": {
        "name": "Fund sizes and fees, from each fund house's factsheet",
        "often": "looks every week; reads each fund's factsheet every 3 months",
        "workflow": "fund-factsheets.yml",
        "command": [PYTHON, "scripts/autopilot/fund_factsheets.py"],
        "saves": ["data/funds.csv", "compare/shariah-mutual-funds/index.html", "sip-calculator/index.html",
                  "data/autopilot/funds.json", "sitemap.xml"],
        "message": "Fund sizes and fees: the newest factsheets",
        "shows": "The compare page keeps the last sizes and fees, with their date.",
        "problem": "The fund sizes and fees did not update",
        "days": 21,
    },
    "boycott": {
        "name": "The Stop the genocide list",
        "often": "every week",
        "workflow": "boycott-list.yml",
        "command": [PYTHON, "scripts/autopilot/boycott.py"],
        "saves": ["stop-the-genocide/index.html", "data/autopilot/boycott.json", "sitemap.xml"],
        "message": "The Stop the genocide list: the newest copy",
        "shows": "The page keeps the last copy of the list, with its date.",
        "problem": "The Stop the genocide list did not update",
        "days": 14,
    },
    "facts": {
        "name": "Facts that change: PPF, EPF, post office and RBI rates, RBI's and NSE's rules, new halal products",
        "often": "every day",
        "workflow": "watch-facts.yml",
        "command": [PYTHON, "scripts/autopilot/watch_facts.py"],
        "saves": ["data/autopilot/facts.json", "data/missing.csv", "assets/data/answers.json",
                  "sitemap.xml", "*.html"],
        "message": "The official pages, looked at again",
        "shows": "The pages stay as they are.",
        "problem": "The watch on official pages stopped",
        "days": 7,
    },
    "links": {
        "name": "Broken links, and quotes that changed on their page",
        "often": "every week",
        "workflow": "check-links.yml",
        "command": [PYTHON, "scripts/autopilot/check_links.py"],
        "saves": ["data/autopilot/links.json"],
        "message": "Links looked at again",
        "shows": "The pages stay as they are.",
        "problem": "The check for broken links stopped",
        "days": 14,
    },
    "notifications": {
        "name": "The next phone notifications",
        "often": "looks every week; adds a month at a time",
        "workflow": "next-notifications.yml",
        "command": [PYTHON, "scripts/autopilot/next_notifications.py"],
        "saves": ["worker/notifications.txt"],
        "message": "The next month of notifications",
        "shows": "Notifications already planned still go out.",
        "problem": "The next notifications could not be planned",
        "days": 14,
    },
    "map": {
        "name": "The halal map: is every place still registered?",
        "often": "every 3 months: January, April, July, October",
        "workflow": "check-places.yml",
        "command": "",
        "saves": [],
        "message": "",
        "shows": "The map stays as it was.",
        "problem": "The map's 3-month check did not run",
        "days": 100,
    },
    "watchman": {
        "name": "The watchman: did every job above work?",
        "often": "every day",
        "workflow": "watchman.yml",
        "command": [PYTHON, "scripts/autopilot/watchman.py"],
        "saves": ["TODO.md"],
        "message": "The autopilot's table: when each job last worked",
        "shows": "The other jobs carry on.",
        "problem": "The watchman stopped",
        "days": 7,
    },
}
