"""
WHICH DATE MAY A RETURN END ON? (step 4.2, 25 Dec 2026)
Shows on: /compare/shariah-mutual-funds/ and /sip-calculator/, through
scripts/update_funds.py.

The house rule (CLAUDE.md, "Never" rule 3): a price or a return is never
newer than 30 days. So every return on the site ends on the last day of a
month, and that day is at least 30 days old.

    today 29 November 2026  →  30 September 2026  (31 October is 29 days old)
    today 30 November 2026  →  31 October 2026    (now it is 30 days old)

Tests: tests/test_dates.py. Not published (scripts/ is in .assetsignore).
"""

import datetime

WAIT_DAYS = 30


def month_end_to_show(today):
    """The latest month-end that is at least 30 days before `today`."""
    # Go back 30 days: no later day may be shown.
    newest_allowed = today - datetime.timedelta(days=WAIT_DAYS)
    # If the next day is the 1st, that day is itself a month-end.
    next_day = newest_allowed + datetime.timedelta(days=1)
    # The day before the 1st of a month is the end of the month before it.
    return next_day.replace(day=1) - datetime.timedelta(days=1)
