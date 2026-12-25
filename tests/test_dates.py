"""
TESTS FOR THE 30-DAY RULE — scripts/dates.py (step 4.2)
Run them alone with:   python3 tests/test_dates.py
"node --test tests/" runs them too (tests/dates.test.js).
Not published (tests/ is in .assetsignore).
"""

import datetime
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from dates import month_end_to_show  # noqa: E402

# (today, the month-end the site may show)
CASES = [
    ("2026-11-16", "2026-09-30"),
    ("2026-11-29", "2026-09-30"),      # 31 October is only 29 days old
    ("2026-11-30", "2026-10-31"),      # now it is 30 days old
    ("2027-01-01", "2026-11-30"),
    ("2027-03-29", "2027-01-31"),      # after a short February
    ("2027-03-30", "2027-02-28"),
    ("2028-03-30", "2028-02-29"),      # a leap year
]


class TheThirtyDayRule(unittest.TestCase):

    def test_the_dates_in_the_list(self):
        for today, wanted in CASES:
            with self.subTest(today=today):
                shown = month_end_to_show(datetime.date.fromisoformat(today))
                print(f"  today {today}  ->  shows {shown}")
                self.assertEqual(shown.isoformat(), wanted)

    def test_every_day_for_five_years(self):
        day = datetime.date(2026, 1, 1)
        while day.year < 2031:
            shown = month_end_to_show(day)
            next_month_end = month_end_to_show(shown + datetime.timedelta(days=61))
            self.assertEqual((shown + datetime.timedelta(days=1)).day, 1, "it is the last day of a month")
            self.assertGreaterEqual((day - shown).days, 30, "it is at least 30 days old")
            self.assertLess((day - next_month_end).days, 30, "the next month-end is not old enough yet")
            day += datetime.timedelta(days=1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
