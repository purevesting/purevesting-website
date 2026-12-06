"""
THE PAGE MAKER — step 2.2 (MAS, 6 Dec 2026)

    python3 scripts/build_site.py             puts the shared parts into every page
    python3 scripts/build_site.py --check     changes nothing; says which pages are out of date

(Run it from the purevesting-website folder. On Windows, if it says
Python isn't found, type `python` or `py` instead of `python3`.)

WHAT IT DOES. Three parts of the site are the same on every page:

    the header       the logo, the menu and the Join button
    the footer       the four rooms, the links, the one disclaimer line
    the bottom bar   the five tabs a phone shows at the bottom

Each part is typed ONCE, in a small file in the partials/ folder:

    partials/header.html     partials/footer.html     partials/bottom-bar.html

This script copies each file into every page. A page says where the part
goes with a pair of marker lines (each on a line of its own, at the very
start of the line):

    <!-- HEADER START -->
    ... the script puts the partial here ...
    <!-- HEADER END -->

The marker names are HEADER, FOOTER and BOTTOM BAR. Everything outside the
markers is left exactly as it is. Everything between them is replaced, so
NEVER edit a header, footer or bottom bar inside a page: the next run
would put the partial back. Edit the partial, then run this script.

TO CHANGE THE MENU (or the footer, or the bottom bar):
    1. Edit the partial in partials/.
    2. Run   python3 scripts/build_site.py
    3. Run   python3 scripts/check_site.py   (it must say 0 ERROR).

A NEW PAGE gets its markers from _template.html (README.md, "How to add a
page"): copy the template and the markers come with it.

IT NEVER HALF-WORKS. It first works out every page in memory. If any page
has a problem (a marker missing or doubled), it says which and writes
nothing at all. Running it twice changes nothing the second time. If a
page uses Windows line endings, its new lines use them too.

WHICH FILES. Every .html file in the site folder, except og-template.html
(it makes the link pictures and is not a page) and the folders that hold
no pages: assets, data, partials, plan, scripts, templates, tests, worker.

It uses plain Python only: nothing to install. Not published on the site
(scripts/ and partials/ are in .assetsignore).
"""

import argparse
import os
import sys
from pathlib import Path

# ==========================================================================
# THE SETTINGS
# ==========================================================================

SITE = Path(__file__).resolve().parent.parent      # the purevesting-website folder

# The three shared parts: the name in the marker lines, the partial file,
# and one piece of text the partial must contain (so an empty or wrong
# file can never be copied into every page by mistake).
PARTS = [
    ("HEADER",     "partials/header.html",     '<header class="site-header">'),
    ("FOOTER",     "partials/footer.html",     '<footer class="site-footer">'),
    ("BOTTOM BAR", "partials/bottom-bar.html", 'class="bottom-bar"'),
]

# Folders at the top of the site that hold no pages.
FOLDERS_WITHOUT_PAGES = {"assets", "data", "partials", "plan", "scripts", "templates", "tests", "worker"}

# Folders that are never looked into, wherever they are.
FOLDERS_NEVER_LOOKED_INTO = {".git", ".github", ".vscode", "node_modules"}

# .html files that are not pages of the site.
FILES_THAT_ARE_NOT_PAGES = {"og-template.html"}


# ==========================================================================
# FINDING THE PAGES
# ==========================================================================

def find_pages(site):
    """Every page of the site, as paths like 'zakat/index.html', in order."""
    pages = []
    for folder, subfolders, files in os.walk(site):
        at_the_top = Path(folder) == site
        subfolders[:] = sorted(
            name for name in subfolders
            if name not in FOLDERS_NEVER_LOOKED_INTO
            and not (at_the_top and name in FOLDERS_WITHOUT_PAGES)
        )
        for name in sorted(files):
            if not name.endswith(".html"):
                continue
            relative = (Path(folder) / name).relative_to(site).as_posix()
            if relative not in FILES_THAT_ARE_NOT_PAGES:
                pages.append(relative)
    return sorted(pages)


# ==========================================================================
# READING THE PARTIALS
# ==========================================================================

class Problem(Exception):
    """Something is wrong with a partial or a page. The message says what."""


def read_partials(site):
    """The three partials, as {marker name: text}."""
    partials = {}
    for name, file_name, must_contain in PARTS:
        path = site / file_name
        if not path.is_file():
            raise Problem(f"{file_name} is missing, so there is nothing to copy into the pages.")
        with open(path, encoding="utf-8", newline="") as file:
            text = file.read().replace("\r\n", "\n").strip("\n")
        if must_contain not in text:
            raise Problem(f"{file_name} does not contain {must_contain} — is it the right file?")
        partials[name] = text
    return partials


# ==========================================================================
# PUTTING A PARTIAL INTO A PAGE
# ==========================================================================

def put_in(page_text, name, partial_text):
    """The page with the lines between its <!-- NAME START --> and
    <!-- NAME END --> replaced by the partial."""
    start_line = f"<!-- {name} START -->"
    end_line = f"<!-- {name} END -->"
    starts = page_text.count(start_line)
    ends = page_text.count(end_line)
    if starts != 1 or ends != 1:
        raise Problem(
            f"it needs exactly one {start_line} and one {end_line} (it has {starts} "
            f"and {ends}). Copy the pair from _template.html.")
    start = page_text.index(start_line)
    end = page_text.index(end_line)
    if end < start:
        raise Problem(f"{end_line} comes before {start_line}.")

    # The page's own line endings: Windows pages get Windows lines.
    line_end = "\r\n" if "\r\n" in page_text else "\n"
    inside = partial_text.replace("\n", line_end)
    return page_text[: start + len(start_line)] + line_end + inside + line_end + page_text[end:]


def make_page(page_text, partials):
    """The page with all three parts put in, and the names of the parts
    that changed."""
    changed = []
    for name, _file_name, _must_contain in PARTS:
        new_text = put_in(page_text, name, partials[name])
        if new_text != page_text:
            changed.append(name.lower())
        page_text = new_text
    return page_text, changed


# ==========================================================================
# RUNNING IT
# ==========================================================================

def main():
    parser = argparse.ArgumentParser(description="Put the header, footer and bottom bar into every page.")
    parser.add_argument("--check", action="store_true",
                        help="change nothing; say which pages are out of date")
    parser.add_argument("--site", default=str(SITE), help="the site folder (for the tests)")
    arguments = parser.parse_args()
    site = Path(arguments.site).resolve()

    try:
        partials = read_partials(site)
    except Problem as problem:
        print(f"ERROR  {problem}")
        print("Nothing was written.")
        return 2

    # Work out every page first; only then write anything.
    new_pages = {}        # page → its new text (only the pages that change)
    problems = []
    pages = find_pages(site)
    for page in pages:
        with open(site / page, encoding="utf-8", newline="") as file:
            old_text = file.read()
        try:
            new_text, changed = make_page(old_text, partials)
        except Problem as problem:
            problems.append(f"ERROR  {page}: {problem}")
            continue
        if new_text != old_text:
            new_pages[page] = (new_text, changed)

    if problems:
        print("\n".join(problems))
        print("Nothing was written.")
        return 2

    if not new_pages:
        print(f"All {len(pages)} pages already match the partials. Nothing to change.")
        return 0

    for page, (_new_text, changed) in new_pages.items():
        label = "OUT OF DATE" if arguments.check else "changed"
        print(f"{label:<11}  {page}  ({', '.join(changed)})")

    if arguments.check:
        print(f"{len(new_pages)} of {len(pages)} pages are out of date.")
        print("Run:  python3 scripts/build_site.py")
        return 1

    for page, (new_text, _changed) in new_pages.items():
        with open(site / page, "w", encoding="utf-8", newline="") as file:
            file.write(new_text)
    print(f"Changed {len(new_pages)} of {len(pages)} pages. Now run:  python3 scripts/check_site.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
