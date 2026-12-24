# Purevesting website — open items

## Website plan — the steps

Set by MAS on 17 November 2026. One step at a time, each on its own
branch named after it (step-0-1, step-0-2…); a step goes live only when
MAS says "go live" (CLAUDE.md, "How to hand over").

- [x] **0.1 House rules and the checker** — done 17 Nov 2026, on branch
      step-0-1: CLAUDE.md, scripts/check_site.py, .assetsignore, the
      README guide, this list. Nothing a visitor sees changed.
- [x] **0.2 Red-team fixes** — done 17 Nov 2026, on branch step-0-2:
      the screener never says "Not halal" ("✗ Not on NSE's Shariah list",
      with a source line under the answer and in the home page's search
      box); no menu, footer or home page link to /stop-the-genocide/ (the
      page stays, with one new sentence near the top); UTI's fund card;
      the new /official/ page, linked from every footer. Live 17 Nov.
      **Changed back the same day by MAS (branch step-0-2-fix):** the
      screener says "✗ Not halal" again, now in red (a Nifty 500 company
      outside the Shariah index was screened and failed; "? Don't know
      yet" stays for companies never screened) — the source line stays;
      the boycott page's menu, home and footer links are back; UTI's card
      says "Shariah board ✓ Yes" again; /official/ no longer has the
      "No WhatsApp or Telegram tip groups" card. Open points: section 0,
      items 17 to 21.
- [x] **0.3 The join page** — done 17 Nov 2026, on branch
      claude/purevesting-join-page-xnidiy: the new page /join/, the one
      place to join the email list — the heading, one line, Beehiiv's
      sign-up box (the same code as /newsletter/) and two small grey
      lines; on a 360px phone the heading and the box show without
      scrolling. On every page the Subscribe pill (and its copy in the
      computer menu) now says "Join", and the footer's "Subscribe free"
      says "Join free"; both go to /join/, and so does the home page's
      newsletter button. Under "Still have a doubt? Ask me", on the nine
      pages that end with it: "Get one answer like this every week. Join
      free →". /newsletter/ stays as it was; /privacy/ now says the
      Beehiiv box is on both pages. A WhatsApp Channel button waits
      inside comment marks. Open points: section 0, items 22 to 24 (and
      20 and 21).
- [x] **0.4 Monthly update and history** — done 17 Nov 2026, on branch
      step-0-4: NSE's figures for 30 October 2026 on the home page,
      /screener/, /halal-stocks/ and /methodology/ — 204 of 501 pass, the
      same count as in September and as in both NSE factsheets, but six
      companies left the Shariah index and six joined, and the weights
      changed (31.1% of the market value, was 31.4%). ICICI Prudential
      Life Insurance is now ICICI Life Insurance: its old names are in the
      screener's ALSO and OLD_NAMES lists. `scripts/update_screener.py`
      now also writes `data/shariah-history.csv` (one row per Nifty 500
      company per month, starting with October 2026) and, on days NSE's
      site blocks it, reads NSE's two files from a folder
      (`--from-folder`). Since 18 Nov 2026 it also keeps NSE's two files
      in git, in `data/nse/<date of the data>/`. Seven new videos at the top of `videos/list.js`.
      Open points: section 0, items 25 and 26.
- [x] **Extra, 19 Nov 2026: the screener names every company on NSE**
      — MAS asked (his example: "Dreamfolks" got a bare "Don't know
      yet"). Done on branch main-cnkumz; live once MAS says "go live". A
      search for a company outside the Nifty 500 now names it: "? Don't
      know yet — Dreamfolks Services Limited, DREAMFOLKS. On NSE, but not
      in the Nifty 500, so not screened here yet…", with NSE's list and
      its date. The list is `screener/outside-nifty500.js`: the 2,135
      companies on NSE's list (EQUITY_L.csv) that are not in the Nifty
      500. The page loads it only when a search has no exact Nifty 500
      match; a company outside the Nifty 500 scores 10 less, so a Nifty
      500 company wins a close call ("apollo"), but an exact name wins
      over part of a Nifty 500 name ("Birla Corporation" no longer shows
      Birlasoft). A name found nowhere says "We couldn't find this name
      in NSE's list of companies (date)". If the list can't load, the
      search answers as before. `scripts/update_screener.py` downloads
      EQUITY_L.csv as a third file, writes the list, and keeps the file
      in `data/nse/`. Checked: all 2,135 companies, typed by exact name
      and by symbol: 4,265 of 4,270 searches find the company (before:
      none); the 501 Nifty 500 companies answer exactly as before.
      Open points: section 0, item 27.
- [x] **1.1 Rates and Nisab today** — done 21 Nov 2026, on branch
      ccr-7dda71ab-1mp5sr (the branch this session was given): the new
      page /zakat/nisab-today/, "What is the nisab today?" — the nisab by
      silver, big, and by gold, with the date of the rates and IBJA as the
      source; the gold-only line; how it is worked out, as a drawing;
      "Silver or gold?"; a box for your own jeweller's rate, with the
      fatwa's line on which rate; a tile to the zakat calculator (to
      /tools/ until step 1.2); Sources, closed. First figures: IBJA's
      closing rates of 20 Nov 2026, gold 999 ₹12,389.30 and silver 999
      ₹152.528 a gram, so ₹93,402 by silver and ₹10,83,816 by gold.
      Linked from /tools/ (no menu change). `assets/data/prices.json`
      holds the rates and `scripts/update_prices.py` rewrites it and every
      nisab figure. MAS asked for no hand job (21 Nov), so GitHub runs it
      by itself every morning after a working day
      (`.github/workflows/update-prices.yml`, section 0b), with IBJA's own
      22K, 18K and 14K rates too. `assets/calc/nisab.js` has
      the maths, with 20 tests in `tests/` (`node --test tests/`; the small
      `tests/index.js` makes that command work on Node 22). site.css: the
      gold colours, the `--space` gaps and `--tap-main`, and section 33.
      sw.js fetches the rates fresh whenever the phone is online. The
      checker bans five more names. `.assetsignore` now keeps only the top
      `data/` folder off the site (it kept `assets/data/` off too), and
      `.github/` off too. Live 21 Nov 2026 (MAS: "go live"). Open points:
      section 0, items 28 to 30 and 32.
- [x] **1.2 Zakat calculator** — done 21 Nov 2026, on branch
      claude/trusting-allen-v3xxpz (the branch this session was given):
      the new page /zakat-calculator/, "How much zakat do I owe?", for
      one person at a time. On a phone's first screen: three boxes (cash
      and bank; gold in grams or tola, 24K/22K/18K/14K; what you must
      pay now) and the answer under them. "Add more" opens six groups,
      one at a time on a phone ("1 of 6"), all open on a computer, with
      a thin "Your zakat so far" bar at the bottom. The nine questions
      of the zakat rules (Part 3, section 7), each shown once its box
      has a number, in the rules' own words; "Not sure" shows the lowest
      and the highest, never an average. The answer: the amount (it
      counts up once) or the two numbers with the scales and "Ask a
      scholar you trust"; the parts as a bar and as text; the nisab with
      its date and source, or the gold-only words of Fix 1; the zakat
      date; "Scholars differ on n of your answers"; Save · Share · What
      next; print; "Remind me next year"; "Purevesting never collects
      zakat"; the call block inside comment marks. Six questions and
      answers, structured data (a web application and the six
      questions), "Read more" with the method, Sources. The maths:
      `assets/calc/zakat.js`, with 43 tests in `tests/zakat.test.js`
      (cases A to R without K, the seven families, the loans, "Not
      sure", the page); `node --test tests/`: 63 of 63 pass. The screen
      code: `assets/tools/zakat-page.js`. site.css: section 34, "Tools:
      shared blocks". In the Tools menu on every page; a tile on /tools/;
      the tile on /zakat/nisab-today/ now leads to it; sitemap; link
      picture `assets/og/zakat-calculator.png`; sw.js (v3) keeps it for
      use with no internet. The daily rate job rewrites its nisab figures
      too. Live 21 Nov 2026 (MAS: "go live"). Open points: section 0,
      items 33 to 35, and fable-website-new-version-check.md, section 1a
      (what to try once on a real phone; what was not asked for).
- [x] **Extra, 26 Nov 2026: the links page** — MAS asked. Done on
      branch claude/modest-franklin-0u1ha3 (the branch this session was
      given); live once MAS says "go live". The new page /links/
      (purevesting.com/links lands there too), for the Instagram bio,
      YouTube, WhatsApp and the QR code on the visiting card: the logo,
      "Purevesting", the footer's one line, then one big button each —
      Website (solid green), YouTube (@purevesting), Instagram,
      Newsletter (to /join/), Email (salam@, with the address written
      out). Everything on the first screen of a 360px phone; no
      JavaScript. Ready inside comment marks: the zakat calculator, the
      riba audit and the halal finance course. "link-new" makes a new
      thing stand out with a "New" label. site.css section 35; the
      footer's sign-up hides on this page (section 8). Sitemap; README.
      Not in the menu, not in sw.js. The same day MAS asked for it to be
      "beautiful, appealing but still minimalistic": a soft sky-blue glow
      behind the top, the logo in a white circle, the green dot after the
      name, and the buttons rising in one after another (none of it when
      a phone asks for less motion). Live 26 Nov 2026 (MAS: "go live").
      Open points: section 0, item 36.
- [x] **1.3 Zakat answers and interest tool** — done 30 Nov 2026, on
      branch claude/bold-planck-lweder (the branch this session was
      given). Live 30 Nov 2026 (MAS: "go live"). Five new pages:
      /zakat/, "Zakat and giving" (seven tiles and "Where should I give?":
      three steps to check a trust is registered, "Purevesting never
      collects zakat"; 2.3 phone screens); three answer pages in the
      answer-page pattern (README.md): /zakat/gold/,
      /zakat/shares-mutual-funds/, /zakat/pf-ppf-nps/, each with its
      answer drawn on the first screen of a 360px phone, the fatwas as
      short cards quoting the ruling, two cards of the same size where
      scholars differ (worn jewellery; gold kept for a gold loan; shares
      kept for years; NPS's two nearest rules), each followed by "Ask a
      scholar you trust"; and the tool /interest-to-give-away/ (rows and
      total on the first screen; a statement drawn; where the money goes,
      two views; "not zakat and not sadaqah"; Save · Share · What next).
      Every ruling was opened and read on 30 Nov 2026; three from one
      website could not be opened and are not used (section 0, item 37).
      The maths: `assets/calc/interest.js`, with 6 tests in
      `tests/interest.test.js` (412 + 398 + 455 + 431 = 1,696);
      `node --test tests/`: 69 of 69 pass. The screen code:
      `assets/tools/interest-page.js`. site.css: section 36. The zakat
      calculator's "What next" now leads to the interest tool and its
      "Read more" links the three answer pages. "Interest to give away"
      in the Tools menu on every page; a tile on /tools/; a "Zakat" group
      on /learn/; sitemap; five link pictures in `assets/og/`; sw.js (v4)
      keeps the tool for use with no internet. Checker: 0 ERROR. Open
      points: section 0, item 37.
- [x] **1.4 Ramadan switch** — done 30 Nov 2026, on branch
      claude/vibrant-turing-hti8g3 (the branch this session was given);
      live once MAS says "go live". Small changes switched on and off each
      year (how: README.md, "The Ramadan switch"; the yearly job: section
      0b, "By itself"). A season banner — "Ramadan: work out your zakat
      →", a thin gold strip under the header, closed with ✕ (the phone
      remembers for about half a year) — on the home page, /tools/ and
      /learn/, between `<!-- SEASON BANNER START -->` and
      `<!-- SEASON BANNER END -->`; and on the home page the season tile,
      "How much zakat do I owe?", first and the whole row wide, between
      `<!-- SEASON TILE START -->` and `<!-- SEASON TILE END -->`. Both are
      **switched off** (inside comment marks) until about two weeks before
      Ramadan. With them on, a 360px phone's first screen shows the
      banner and the zakat tile (tile at 696–774 px of 800; the top
      tightens only while the banner shows). The app's four long-press
      shortcuts: Stock screener · Zakat calculator · Loan calculator · SIP
      calculator (manifest.json; all year). The zakat calculator's Share
      now opens a share picture (`assets/share-card.js`, section 7): "I
      worked out my zakat. Have you?", the logo, a few squares,
      purevesting.com/zakat, in 1200×630, 1080×1080 and 1080×1920; no
      amount unless "Show my amount" is on (off every time the page
      opens; Save never keeps it); "Send the link only" stays. New page
      /zakat/checklist/, "Zakat checklist": one sheet per person, what to
      gather, the nine questions where scholars differ (the calculator's
      own choices), the three steps; prints on one A4 page (checked as a
      PDF); a tile on /zakat/, sitemap. /join/: "Join and get the zakat
      checklist." waits inside comment marks. site.css: section 37.
      Tests: `tests/share-card.test.js` (7 tests); `node --test tests/`:
      76 of 76 pass. Checker: 0 ERROR (with the banner on and off). sw.js
      unchanged (its PRECACHE list did not change). The same day MAS
      asked for no hand job: `scripts/season_switch.py`, run every
      morning by `.github/workflows/season-switch.yml`, switches the
      banner and tile on and off by itself (Ramadan 2027 to 2031), with
      3 tests in `tests/season-switch.test.js` (79 of 79 pass). Live 30
      Nov 2026 (MAS: "go live"). Open points: section 0, item 38.
- [x] **1.5 The launch check** — done 30 Nov 2026, on branch
      claude/sleepy-einstein-aaxhff (the branch this session was given,
      built on step 1.4's branch). Live 30 Nov 2026 (MAS: "go live"). (The
      plan first called it "Scholar's edits and launch"; the step MAS
      gave was the nine-point launch check, so no scholar's edits were
      made.) All nine checks ✓ (README.md, "The launch check"):
      tests 79 of 79 pass (with step 1.4's season-switch tests), checker 0 ERROR (4 WARN, item 16); the
      calculator, the interest tool and Nisab today work in flight mode
      after one visit to the home page; the zakat calculator's three
      boxes and its big amount on a 360px first screen; nothing moves
      with "reduce motion" on (all 38 pages); every figure with its
      source and date, prices.json from 27 Nov 2026 (3 days old); the
      eight zakat pages' titles under 60 letters, descriptions under
      160; each has a link picture (1200 × 630, under 100 KB, served to
      WhatsApp by the live site); all in sitemap.xml with today's date;
      no published file names a madrasa, school of thought, council,
      mufti or standards body. Three fixes for the check: (1) sw.js
      (v5) now also saves Nisab today and the two small ₹ fonts on the
      first visit — before, Nisab today worked offline only if it had
      been opened; (2) on a phone the zakat calculator's heading is a
      little smaller and its boxes a little closer (site.css, section 33,
      part 7), so the big amount ends at 717 px, not 764 — on screen even
      with the browser's address bar showing; (3) the methodology page's
      code used a standards body's short name as an id and in two
      comments; it now says "intl" (visitors never saw it). sitemap:
      Nisab today dated 30 Nov. What is left for MAS: section 0, item 39.
      **Phase 1 finished on 30 November 2026.**
- [x] **2.1 The page maker** — done 6 Dec 2026, on branch
      claude/friendly-galileo-q553f8 (the branch this session was given,
      not step-2-1); live once MAS says "go live". The header and the
      footer were copied by hand into every page. Now each has ONE copy,
      `partials/header.html` and `partials/footer.html`, and the new page
      maker, `scripts/build_site.py`, copies them into every page,
      between the marker comments HEADER START / HEADER END and FOOTER
      START / FOOTER END (four lines added to each of the 37 pages,
      404.html and _template.html; nothing else in them changed). It
      also makes pages from data (the list `PAGES_FROM_DATA` at its top
      is empty, with one example in a comment; templates go in
      `templates/`; Jinja2 is needed only then, `requirements.txt`),
      rewrites `sitemap.xml` from the pages that exist, and ends by
      running the checker. A second run changes no file. The checker has
      a new ERROR: "You forgot to run the page maker". `update_screener.py`
      and `update_prices.py` run the page maker at their end.
      **Nothing a visitor sees changed:** all 41 HTML files in the folder
      are byte for byte the same as before once the four marker lines are
      ignored; 30 of 30 screenshot pairs are pixel for pixel the same
      (home, screener, EPF, zakat calculator and ask, at 360, 390 and
      1280 px, the first screen and the whole page); tests 79 of 79
      pass; checker 0 ERROR (4 WARN, item 16). Also tested in copies of
      the site: a changed footer word is on all 39 pages and nowhere
      else; changed back, every file is byte for byte as before; made
      pages (new, changed, removed from the data, one clashing with a
      page written by hand); a page with Windows line breaks; a missing
      marker line (it stops and changes nothing). **My assumption, dates
      in sitemap.xml:** a page's date moves only when the page is new or
      its own words change; a new header or footer moves no date (in
      steps 0.2, 0.3 and 1.3 the header or footer changed on every page,
      and only the few pages whose own words changed got a new date; see
      item 37, (h)). Open points: section 0, item 40.
- [x] **2.2 Rooms, menu and bottom bar** — done 6 Dec 2026, on branch
      claude/trusting-einstein-iy6y8m (the branch this session was given);
      live once MAS says "go live". Built on step 2.1: the page maker now
      copies three parts, not two. The bottom bar is the third: one new
      line in the list `SHARED_PARTS` at the top of
      `scripts/build_site.py`, and a third pair of marker lines in every
      page.
      **The rooms.** /riba/, /save/ and /invest/ are new pages; /zakat/
      now has the same shape. Each has: the room's name with one simple
      line; "Start with these 3" (numbered tiles; /riba/ has two and says
      "2" until step 2.5); "Everything in this room" (a tile for every
      page of the room: 2, 6, 6 and 8 tiles); the Ask line and the Join
      line. Counted without the footer, which is the same on every page,
      they are 1.3, 1.8, 1.8 and 2.4 screens of a 360 × 800 phone (with
      the footer: 2.5, 2.9, 3.0 and 3.6; see item 42, D6). On /zakat/,
      "Where should I give?" is now a closed part: open, the page was
      over three screens.
      **The room link.** On 20 pages the small blue line above the H1 is
      a link to the page's room (the interest tool goes to /riba/, the
      purification calculator to /invest/). No page had that line, so it
      was added; its tap area is 44px tall, and it is hidden on paper.
      **The menu.** On a computer (736px and wider): Loans & riba · Save &
      bank · Invest · Zakat · Tools · Learn on one line, then Join; each
      word opens its list when the pointer rests on it. On a phone the
      header is only the logo and Join.
      **The bottom bar** (phones only): Home · Search · Tools · Learn ·
      Ask; 56px; 24px line icons (Lucide); the tab of the page you are on
      is green; it steps aside while the keyboard is open. The zakat
      calculator's running total and the offline note sit above it.
      **The footer:** the four rooms first. **/tools/ and /learn/:** four
      small chips, one for each room.
      **The files.** site.css sections 38 and 39 (39 in all); site.js part
      8; sw.js v6 (the four room pages are saved for offline); sitemap.xml
      (three new pages; /zakat/, /tools/ and /learn/ re-dated); three link
      pictures, `assets/og/riba.jpg`, `save.jpg` and `invest.jpg`;
      `tests/build-site.test.js` (10 tests); README.md ("The look", "The
      page maker", the file tables, the building blocks).
      **What changed in the pages.** Outside the header, the footer and
      the bottom bar, 15 of the 38 older pages are byte for byte as
      they were; 20 have only added lines (the room link and its
      comment); /tools/ and /learn/ have the four chips added; /zakat/ has
      the new shape and a new date. Nothing was taken out of any other
      page. No figure and no source was changed; on /zakat/ the three
      steps under "Where should I give?" and "Purevesting never collects
      zakat" are word for word as before.
      **Checked.** `node --test tests/`: 89 of 89 pass (79, and 10 for the
      page maker with its third part, the menu, the bar and the footer).
      The checker: 0 ERROR, the same 4 WARN (item 16). `build_site.py
      --check`: nothing waiting; a second run changes no file. All 41
      pages at 360, 390 and 1280px: nothing slides sideways, the bar shows
      on phones only and the menu on computers only, tap areas 44px or
      more. The bar: five tabs, the right one green, hidden while typing,
      and right at the 735 / 736px edge. The menu: one line at every width
      from 736 to 1440px. The calculators' first screens still hold (the
      big answers end above the bar: the lowest, the purification
      calculator, at 740 of 744px). Print: the zakat checklist is still
      one A4 page; the bar, the room link and the chips do not print.
      Open points: section 0, item 42.
- [x] **2.3 New home and the one box** — done 6 Dec 2026, on branch
      claude/quirky-hypatia-tmxl7p (the branch this session was given);
      live once MAS says "go live". Built on steps 2.1 and 2.2.
      **The one box.** A round white bar, 56px tall. On the home page and
      on the new /search/. Its grey hint changes every 3 seconds ("Is
      Infosys halal?", "EPF", "home loan", "zakat on gold"), stops when
      tapped, and does not move for a phone set to less motion. On the
      first tap it loads `assets/data/answers.json`; up to six answers
      drop down (sign, the question or company, a short answer, the
      room). Arrow keys and Enter work; Escape closes. A company says
      "Halal — on NSE's Shariah list" or "Not on NSE's Shariah list" and
      opens the screener; a word with no answer says "We don't have this
      yet. Ask me →" and opens /ask/ with the typed words in the question
      box. Without JavaScript the box sends the words to /search/.
      **The answers.** Every hand-written page has one hidden line in its
      head, `pv-answer` (the question, 2 to 5 words copied from the
      page's own answer card, a sign, a room and the other words people
      type). 39 pages. The page maker reads them and writes
      `assets/data/answers.json`, with the 501 companies of the newest
      month, old names from the new `data/stock-names.csv` (30 lines:
      Zomato→Eternal and so on) and extra words from the new
      `data/search-words.csv` (byaj, sood, karz, zakaat, pf, sona, bima…).
      A page with no `pv-answer` stops the page maker.
      **The pages.** The new home page: the headline and its line, the
      box, four room tiles (2 × 2), "New here? Start with 3 steps", the
      honest strip and the 500 squares, videos, Ask me, Join. The old
      stock-only search card and question tiles are gone. On a 360px
      phone the headline, the box and all four tiles fill the first
      screen. /search/ (new, noindex), /start/ (new: for the Instagram
      bio). The home page's SearchAction (JSON-LD) points at /search/?q=.
      The bottom bar's Search tab opens /search/.
      **The files.** `assets/tools/answer-box.js`; `site.js` part 9;
      site.css sections 40 to 43 (43 in all); `sw.js` v7 (answers fresh
      when online, last copy offline; /search/, /start/ and the box saved);
      `sitemap.xml` (/start/ added; /search/ left out, it is noindex);
      `tests/answer-box.test.js` (new) and more tests in
      `tests/build-site.test.js`; README.md ("How the one box works").
      **Kept as they were:** every update-script marker on the home page
      (GRID START/END, `data-screener-in`/`-all`, the dates, the SEASON
      BANNER and SEASON TILE lines); the update scripts were run on a copy
      and still work. No fact, figure or fatwa word was changed.
      Open points: section 0, item 43.
- [x] **2.4 What people do instead** — done 6 Dec 2026, on branch
      claude/dreamy-wozniak-8g7opm (the branch this session was given,
      built on main with steps 2.1, 2.2 and 2.3). Live 6 Dec 2026 (MAS: "go
      live"; one commit on main, a squash of the branch). The rule "after
      every 'no', a way forward": a block "What people do instead" sits
      right under the answer card on eight pages:
      /instruments/epf/, /ppf/, /nps/, /sukanya-samriddhi/,
      /digital-gold/, /compare/shariah-mutual-funds/, /loan-calculator/
      and /screener/ (the screener shows it only when the answer is "✗
      Not halal"). 15 cards in all, one to three a page: an icon, three
      to five words, one link, a green edge. Every link goes to our own
      pages; no card names a fund, a company or a product. The block is
      site.css section 44 (README.md: "Building blocks", and "Added by
      MAS for step 2.4"). sitemap.xml: the eight pages dated 6 Dec. The
      pages' own "Last updated" dates did not move (no fact changed).
      Steps 2.2 and 2.3 were merged in (this is why the block is
      section 44, not 38). The page maker finds nothing to change.
      Checker 0 ERROR (the same 4 WARN, item 16); tests 127 of 127 pass.
      What is left for MAS: section 0, item 41.
- [x] **2.5 The debt planner and "Your rights"** — done 6 Dec 2026, on
      branch claude/tender-archimedes-t2yoc9 (the branch this session was
      given, built on main with steps 2.1 to 2.4). Live 6 Dec 2026 (MAS:
      "go live"; one commit on main, a squash of the branch). Two new
      pages:
      **/debt-planner/**, "When will I be debt-free?": one row per loan or
      card (a name, what is still owed, the yearly rate, the monthly
      payment) and "Extra I can pay each month"; the answer is "Debt-free
      in [month year]" and how much less interest than paying only the
      monthly payments, then "Close them in this order" (highest rate
      first, the month each loan closes), a row of squares, Save · Share ·
      What next and "Print my plan". Red only for the interest amounts and
      for "At this payment this loan never ends." The sum is in
      `assets/calc/debt.js` (tested in `tests/debt.test.js`: MAS's three
      loans give 22 months, ₹55,857 interest and months 9, 21, 22 with
      ₹5,000 extra; 37 months and ₹1,08,638 on their own payments; 15
      months sooner and ₹52,781 less), the screen code in
      `assets/tools/debt-page.js`. **/your-rights/**, "What may a loan
      recovery agent do?": the answer first, then one card per rule (what
      an agent may do, what an agent may not, loan apps, "Nobody can
      waive your loan for a fee"), each with the lenders it covers and
      RBI's source and date, and "If a rule is broken" (the lender's
      complaint desk, then RBI's complaint system). Every rule was read on
      RBI's own pages; two of them start only on 1 January 2027 and are
      marked so. **Where they are linked:** both in the "Loans & riba" list
      of the menu (`partials/header.html`; the planner also in the Tools
      list), a third "start" tile and two "Everything in this room" tiles
      on /riba/, a tile on /tools/, and the planner as the second card of
      "What people do instead" on /loan-calculator/ ("Plan all your loans
      together"). Both pages have the room link "Loans & riba" above the
      heading and a `pv-answer` line, so the one box finds them (type
      "debt" or "recovery agent"); both are in sitemap.xml (the page maker
      wrote it). Also: two link pictures in `assets/og/`, the planner's
      share picture (`assets/share-card.js`, never an amount), site.css
      section 45, and `sw.js` v8, so the planner works in flight mode
      after one visit. Checks: tests 171 of 171 pass (44 of them new);
      checker 0 ERROR (the same 4 WARN, item 16); the page maker finds
      nothing to change; no sideways scrolling at 360 px on any of the 45
      pages, and at 390 and 1280 px on the two new ones; on a 360 × 640
      phone the first row, the extra box and the answer with its "less
      interest" line sit above the bottom bar; the "never ends" warning
      is red; the planner works with the internet off. What is left for
      MAS: section 0, item 44.
- [x] **Extra, 8 Dec 2026: the Riba Check result page** — MAS asked. Done
      on branch claude/blissful-lamport-heebeu (the branch this session was
      given, built on main with steps 2.1 to 2.5). **Not live yet:** it goes
      live when MAS says "go live". The new page **/result/** is where a
      person lands after paying ₹49 for the Riba Check and filling in the
      Tally form: Tally puts their answers in the link; the page reads
      them, works out their riba on the phone and shows it. First a 7-second
      "analysing" screen with five ticking steps (skipped when the phone
      asks for less motion); then "[Name], here is your Riba Check": the riba
      they pay and receive in a year, the total and its share of their
      salary, EMI pressure with a green, amber or red bar, the five areas
      (Loans, Savings, Investments, Insurance, Salary) with a light each,
      "Where scholars differ" (EPF, NPS, policies, chit fund: shown apart,
      never in the total), one big number (the interest saved by putting
      half the free money on the costliest loan first, or, with no loans,
      the riba to give away), "3 steps you can take today", "Download my
      report (PDF)" (one clean A4 page, made on the phone), and the full
      plan (deep green with gold: two prices, ₹149 and ₹499) and "Your ₹49
      is adjusted — use code RIBA49 within 7 days." With no answers in the
      link it shows a friendly message and a button to purevesting.com.
      **Nothing is saved or sent anywhere:** the answers are only read from
      the address, shown as plain text, and kept in no cookie or storage;
      `sw.js` never saves /result/ (it would have kept the answers in the
      app's saved pages); the page is noindex, not in `sitemap.xml`, and
      tells other sites only "purevesting.com". **The files:**
      `result/index.html`, `assets/riba-check.css`, `assets/calc/riba-settings.js`
      (every rate, the plan link and the coupon: the one file MAS edits),
      `assets/calc/riba-check.js` (the sums), `assets/tools/riba-words.js`
      (every sentence), `assets/tools/riba-check-page.js` (the screen code),
      `assets/tools/riba-check-pdf.js` (the PDF), `tests/riba-check.test.js`,
      `tests/riba-check-page.test.js`, `tests/riba-test-link.js`. **Changed:**
      `sw.js` (skips /result/; VERSION stays `v8`, its saved list is the
      same), `scripts/build_site.py` (/result/ needs no search answer),
      `assets/site.css` (two comments in section 2: where red and amber are
      also used), README.md ("How the Riba Check result page works", the file
      tables, the colours line), this file. Checks: tests 280 of 280 pass (109
      of them new); checker 0 ERROR (the same 4 WARN, item 16); the page
      maker finds nothing to change (sitemap.xml unchanged: 42 pages); the
      made-up person "Asha" gives the figures in README.md, checked against a
      second, separate calculation in Python; no sideways scrolling at 360,
      390 and 1280 px; no request to any other website, no cookie and no
      storage; the PDF downloads, is one A4 page, and opens. What is left for
      MAS: section 0, item 45.
- [x] **Extra, 10 Dec 2026: the full-plan pitch on /result/** — MAS asked.
      Done on branch claude/blissful-lamport-heebeu, **not live** until MAS
      says "go live". A teaser under the total ("You could be loan-free by
      ●●●●●●● 20●●", dots only: the real date is never written on the page);
      a deep green and gold plan section right after "Interest you could
      save" (headline from the person's own numbers, what is inside, a
      blurred peek, ₹149 plan and ₹499 plan + 30-minute call, the RIBA49
      line); a phone-only "Get my full plan →" bar after the two riba cards
      and hidden near the plan; a different pitch for people with no loans;
      a full-plan box at the end of the PDF with a tappable link. Prices and
      links are in `assets/calc/riba-settings.js` (links still /ask/).
      Files: `result/index.html`, `assets/riba-check.css`,
      `assets/tools/riba-words.js`, `assets/tools/riba-check-page.js`,
      `assets/tools/riba-check-pdf.js`, `assets/calc/riba-settings.js`,
      `assets/site.css` (comments: where `--forest` and `--amber` are now
      used), tests, README.md, this file. What is left for MAS: the Topmate
      links (item 45, B).
- [x] **Extra, 11 Dec 2026: the full plan, /plan/ (₹149 "Loan & Riba Free
      Plan")** — MAS asked. On the branch claude/blissful-lamport-heebeu,
      **not live** until MAS says "go live". The result page now shows
      ~~₹149~~ − ₹49 already paid = "You pay ₹100", opens Topmate in a new
      tab, has "Copy my result link" and the plan code box; the Plan + Call
      box is hidden (`showCallOption: false`), not deleted. The result PDF
      has "Open my result again" on every page. /plan/ opens with a right
      code (`planCodes`) and shows: loan-free date, order to close loans,
      timeline chart, interest saved, purification, zakat estimate, clean
      savings, 3 dated steps, and a 2 to 3 page PDF with the name. Checked
      with Asha, heavy loans, savings only and no money left, against a
      separate Python calculation (all figures match). Files:
      `plan/index.html`, `assets/riba-plan.css`, `assets/calc/riba-plan.js`,
      `assets/tools/riba-plan-words.js`, `assets/tools/riba-plan-page.js`,
      `assets/tools/riba-plan-pdf.js`, `tests/riba-plan.test.js`, and
      changes to the result page's files, `riba-settings.js`, `sw.js`,
      `scripts/build_site.py`, `assets/site.css` (comments), README.md
      ("How the full plan works"), this file. What is left for MAS: section
      0, item 45, part G.
- [x] **2.6 Check-up page — DROPPED by MAS on 23 Dec 2026.** The Riba Check
      (/riba-check/, ₹49, live) took its place. Never build /check-up/ or
      mention a "check-up" on the site. The old branch
      claude/tender-archimedes-t2yoc9 is abandoned: do not merge it. The two
      "call" blocks it waited for (debt planner, zakat calculator) were
      removed from the pages.
- [x] **2.7 Ask with automatic reply** — done 8 Dec 2026, on branch
      claude/quirky-wozniak-qyghc6 (the branch this session was given).
      **Not live yet:** it goes live when MAS says "go live", and it
      needs his six jobs first (section 0, item 46). The site's first
      helper: a small Cloudflare Worker, `worker/index.js`, that only
      answers addresses starting with `/api/` (`wrangler.jsonc`), so every
      page stays a plain file and still loads if the helper is off.
      **/api/ask** takes the Ask form (question up to 3,000 letters, first
      name, email, one of eight topics, "I am…", city, the two ticks),
      checks Cloudflare Turnstile and one question a minute from one
      address, saves it in a D1 table `questions`, and sends two emails
      through Resend: the question to salam@ (topic in the subject) and
      the automatic reply, whose words are in `worker/auto-reply.txt`.
      Any failure shows a plain message and salam@. **/api/count** adds
      one to a counter by day (a name from a fixed list and the page's
      address: no person, no cookie). **/api/export?key=…** gives the
      questions as CSV (`&table=counts` for the counts). A monthly Cron
      Trigger deletes questions older than 11 months (so none is kept
      longer than the 12 months /privacy/ says). `/ask/` posts to the
      helper (eight topic chips; the two ticks went in step 2.9; "Sent. Look for my reply in
      your inbox.") and keeps the Web3Forms form for when JavaScript is off;
      `assets/site.js` part 10 sends the five counts it may send;
      `sw.js` v9 never saves an `/api/` address. **People asked:**
      `data/asked.csv` (two example rows, marked "EXAMPLE — delete") makes
      `/asked/` and `/asked/<slug>/` through `templates/asked.html` and
      `templates/asked-index.html`; every row is also in `answers.json`; a
      tile on /learn/. `/privacy/` says what the Ask form keeps, where,
      who sends the email, the 12 months and how to ask for deletion.
      README.md has "The helper" and "People asked". Both GitHub workflows
      now install Python and Jinja2, because the checker asks the page
      maker. Checks: tests 232 of 232 pass (61 of them new: 35 for the helper, 26 for People asked); checker 0 ERROR (the same 4 WARN,
      item 16); the page maker finds nothing to change; no sideways
      scrolling at 360, 390 and 1280 px on /ask/, /asked/, an answer page,
      /learn/ and /privacy/. **Not tested here:** the real Cloudflare
      deploy, Resend, Turnstile and the "reply within a minute" (they need
      your accounts: that is what item 46 is for). What is left for MAS:
      section 0, item 46.
- [x] **2.8 Trust pages** — done 8 Dec 2026, on branch
      claude/admiring-gates-okel99 (the branch this session was given; one
      commit, merged to main on 9 Dec 2026 with main's step 2.7 and Riba Check). Two things.
      **/how-we-work/**, "How Purevesting works": the answer in three short
      lines, then cards on a blue band, each an icon, a line of five to
      eight words and two short lines: every number has a source and a date
      (with "Try it on Nisab today") · where scholars differ, we show both
      views, and give no ruling of our own · we never hold your money, and
      give no buy or sell advice · mistakes are fixed in public (link to
      /corrections/). Then "Is it really us?" (a tile to /official/) and the
      Ask line. Four cards show. "How we earn" and "Who checks us" wait inside
      comment marks: "nothing yet" stopped being true once the Riba Check
      (₹49) existed, so MAS chose on 9 Dec to leave the money card out until
      he has checked its words (item 47).
      **/about/, "My own road"**: built under the first part (three blank
      lines for MAS's words, and the bar "My loans: [..]% paid" with the
      month it was last updated, no rupee amount), but switched off inside
      comment marks: only MAS can write why he started and give his number,
      and nothing may be made up (item 47). **Also:** the footer of every
      page has "How we work" (after About); /official/ ends with a tile to
      it; the link picture `assets/og/how-we-work.png`; a `pv-answer` line,
      so the one box finds it ("how we work", "who pays you"); sitemap.xml;
      README.md (a new section, "How /how-we-work/ and "My own road" are
      kept true", and the building blocks). Not changed: the menu, /learn/,
      `sw.js` (still v8). Checks: tests 171 of 171 pass; checker 0 ERROR
      (the same 4 WARN, item 16); the page maker finds nothing to change; no
      sideways scrolling at 360, 390 and 1280 px, on /how-we-work/ and on
      /about/ with the new part switched on (tried on a scratch copy);
      /how-we-work/ is 2.3 screens of a 360 × 800 phone without the footer
      (3.5 with it); every tap area is 44 px or more. **Phase 2 finished on 23 December 2026.**
      (MAS dropped step 2.6, the check-up page: the Riba Check replaced
      it.) What is left for MAS: section 0, item 47.

- [x] **2.9 Bare minimum caution** — done 23 Dec 2026, on branch
      claude/adoring-brown-ql8cy1 (the branch this session was given). Live
      since 23 Dec 2026. Every tick, question, note
      and promise that was there only to be careful is deleted, on every
      page, in the tools' words, in the hidden parts and in the automatic
      reply. The Ask form has no ticks: one line under the button, "I may
      answer it on the site, without your name." /privacy/ is one short card
      for each thing; /disclaimer/ is five lines. A place page shows only
      what we found, and a "Listed" place has one small line, "From public
      pages, as of" and the date. The rule is CLAUDE.md, "Never" rule 10, and
      README.md's writing rules; the checker stops the words
      (`CAREFUL_WORDS`), with tests in `tests/careful-words.test.js`.
      Nothing to do in Cloudflare: a database made before this step still
      works. What is left for MAS: section 0, item 54.

- [x] **3.2 Visitors help keep the map right** — done 23 Dec 2026, on
      branch claude/exciting-hamilton-kl4f46, live since 23 Dec 2026, with the two
      forms HIDDEN until the setup is done (section 0, item 46, job 7).
      Until then a link to /ask/ stands in their place. **Built:** "Suggest
      a place" (/map/ and the city pages) and "Report a problem" (every
      place page); 2 reports hide a place at once; the column `hidden` in
      `data/places.csv` hides one for good; the 3-month check on a GitHub
      timer (`.github/workflows/check-places.yml`); the monthly email; the
      words for /privacy/ (they wait with the forms). **Not built:** the
      autopilot (step 1.6). Until then the research of suggestions is a
      repeating job (section 0b, "Every month"). README.md, "Suggestions, reports
      and hidden places".

- [x] **Extra, 9 Dec 2026: install popup and notifications** — done 9 Dec
      2026, on branch claude/pwa-install-notifications-qbiglk (not merged:
      waits for MAS's "go live"). **Install card:** on Android a real
      Install button, on iPhone the steps (Share, then Add to Home Screen).
      It shows only after 2 pages and 12 seconds, never on the form pages,
      can be closed, and then waits 14 days (45 if closed twice).
      **Notifications:** a soft card of our own first, then the phone's
      own box; on iPhone only inside the installed app. One switch on
      /app/ turns them off. **Sending:** write messages in
      worker/notifications.txt; a timer in the helper sends them (35 phones
      a minute on the free plan). Advice: at most one a day; start with
      three a week at 21:30. **Checks:** 420 tests pass, checker 0 ERROR,
      real-browser push test passes. **Not tested here:** real delivery
      through Google, Apple and Mozilla (item 48). What is left for MAS:
      item 48.
- [x] **3.1 The halal map** — built 22 Dec 2026, on branch
      claude/gifted-hawking-2chpoe; live since 23 Dec 2026, but HIDDEN
      (see "Show the map", section 0a):
      `data/places.csv` (five places in Hyderabad),
      `scripts/check_places.py` (sets the badges), and /map/, a page for
      each city and one for each place, made by the page maker. README.md, "The halal map". All five places are
      "Listed": the lists of trusts and cooperatives do
      not open for a program. Open points: section 0, item 49.
- [x] **3.3 India as squares, and the missing list** — built 22 Dec 2026,
      on branch claude/great-lamport-t7apn4, live since 23 Dec 2026, but HIDDEN
      (see "Show the map", section 0a). /map/ shows one square for each state, a
      "Type your city" box, the chips and every state A to Z (it works
      without JavaScript). /map/missing/ is made from `data/missing.csv`,
      with six answers for the search box, off for now. README.md, "The
      missing list". Open points: section 0, item 50. **The squares and the
      A-to-Z list were taken away in step 3.6.**

- [x] **3.4 Three answer pages that make the map safe to use** — done 22
      Dec 2026, on branch claude/serene-maxwell-qy44hv (the branch this
      session was given), live since 23 Dec 2026. New: /halal-bank-india/
      ("No. Not yet."), /save/how-a-cooperative-works/ (a drawing, five
      questions, two views on the service charge) and /is-it-registered/
      (seven warning signs, how to check, 1930 if you already paid). All
      three are in the search box, on /save/ and in the Save & bank menu
      list, with a link picture each. Every place page has "Before you
      join": two tiles, to how a cooperative works and to "Is it real?"
      (`templates/map-place.html`). The links to /map/ and /map/missing/
      are switched off while the map is hidden: they wait in "Show the
      map", section 0a, step 6. What is left for MAS: section 0, item 51.

- [x] **3.6 A new look for the map** — built 24 Dec 2026, on branch
      claude/intelligent-turing-rktphj; live since 24 Dec 2026 (MAS said "go
      live"), but HIDDEN. /map/, the city pages and the place pages follow MAS's own
      design: four buildings to tap, the "Your city" box, white cards. The
      state squares and the A-to-Z list are gone, and nothing says "0
      places". Tested with 500 make-believe places in 100 cities. The map
      stays hidden (section 0a). `data/places.csv` has four new columns, the
      short lines on the cards. README.md, "The look of the map". Left out of
      the design on purpose: the cream page (DESIGN.md: white), "Not checked
      yet" and "Check a place yourself" (CLAUDE.md, rule 10). **Same day,
      MAS:** the buildings took too much of a phone's screen. They now stand
      small in one row there. What is left for MAS: section 0, item 49.

---

**Writing rules: see the top of README.md (set by MAS, 6 November 2026).**
They replace any older rule in this file that says otherwise. Each old
rule they replace is marked **REPLACED 6 Nov** below.

**Phase 1 closed on 12 October 2026.** What that session built is in
section 0c ("Built 12 Oct"); what it noticed but left alone is in
section 0d.

Everything the site still needs. Add to this file whenever something gets
parked. Delete a line when it's actually done.

Last updated: 24 December 2026, step 3.6 of the plan above: a new look for
the map. Before that, 23 December 2026, step 2.9: bare minimum
caution (live; section 0, item 54). Before that, the same day, the
five loans and banking pages in the new look (site.css section 54; live).
Before that, the same day, the seven savings pages in the new look
(site.css section 53; live).
Before that, the same day, the five stock and fund pages in the new look
(site.css section 52; live).
Before that, the same day, the seven zakat pages in the new look
(site.css section 49; live).
Before that, the same day, the new look: the shared fixes in
site.css and the new home page (live; notes in section 0, item 53). Before that, the same day, step 3.2 of the plan above: the map's two
forms (hidden until item 46, job 7), hidden places and the 3-month check
(what is left for MAS: section 0, items 46 and 52). Before that, the same
day, step 3.4 of the plan above: the three
answer pages /halal-bank-india/, /save/how-a-cooperative-works/ and
/is-it-registered/ (what is left for MAS: section 0, item 51). Before that, 8 December 2026, step 2.8 of the plan above: the trust page
/how-we-work/, "My own road" built (switched off) on /about/, and "How we
work" in every footer (what is left for MAS: section 0, item 47). Before that, 8 December 2026, an extra step after 2.5: the Riba Check
result page at /result/ (not live until MAS says "go live"), with its sums
in `assets/calc/riba-check.js`, its rates in `assets/calc/riba-settings.js`,
its tests, and `sw.js` told never to save it (what is left for MAS: section
0, item 45). Before that, 8 December 2026, step 2.7 of the plan above: the site's first
helper (the Ask form's automatic reply, the counting, the export, the monthly
clean-up) and "People asked" at /asked/, made from `data/asked.csv` (what
is left for MAS: section 0, item 46). Before that, 6 December 2026, step 2.5 of the plan above: the debt planner
at /debt-planner/ and the answer page /your-rights/, with the planner's
maths in `assets/calc/debt.js` and its tests (site.css section 45; what is
left for MAS: section 0, item 44). Before that, the same day, step 2.4 of
the plan above: "What people do
instead" under the answer on eight pages (site.css section 44; what is
left for MAS: section 0, item 41). Before that, the same day, step 2.3 of
the plan above, the new
home page and the one box that answers any money question: the box,
/search/, /start/, one hidden answer line in every page, the answers
file the page maker writes (what is left for MAS: section 0, item 43).
Before that, the same day, step 2.2 of the plan above, the four
rooms: the new pages /riba/, /save/ and /invest/, /zakat/ in the same
shape, the new menu, the bottom bar for phones and the room link above
the heading of 20 pages (what is left for MAS: section 0, item 42).
Before that, the same day, step 2.1 of the plan above, the page
maker: one copy of the header and one of the footer (`partials/`),
`scripts/build_site.py` to copy them into every page, make pages from data
and write `sitemap.xml`, and a new checker ERROR if you forget to run it
(what is left for MAS: section 0, item 40). Before that, 30 November 2026,
step 1.5 of the plan above, the launch
check — all nine checks ✓, and **phase 1 finished on 30 November 2026**
(what is left for MAS: section 0, item 39). Earlier the same day, step
1.4 of the plan above: the Ramadan
switch — the season banner and the home page's zakat tile (both off until
about two weeks before Ramadan), the app's four shortcuts, the zakat share
picture, the printable /zakat/checklist/, and the Ramadan line on /join/
(what is left for MAS: section 0, item 38). Earlier the same day, step 1.3 of the plan above, live the
same day: the zakat room's front page /zakat/, three zakat answer pages, and the tool
/interest-to-give-away/ with its maths in `assets/calc/interest.js` and
its tests (what is left for MAS: section 0, item 37). Before that, 26
November 2026, an extra step: the links page /links/,
live the same day (what is left for MAS: section 0, item 36). Before that, 21 November
2026, step 1.2 of the plan above: the zakat
calculator at /zakat-calculator/, its maths in `assets/calc/zakat.js`
with its tests, and the shared tool blocks in site.css section 34 (what
is left for MAS: section 0, items 33 to 35). Earlier the same day, step
1.1 of the plan above: the gold and
silver rates in `assets/data/prices.json`, updated by themselves every
morning after a working day (section 0b, "By itself"), the nisab maths in
`assets/calc/nisab.js` with its tests, and the new page
/zakat/nisab-today/ (what is left for MAS: section 0, items 28 to 32).
Before that, 19 November 2026, an extra step after 0.4: the screener's
search now names every company on NSE (what is left for MAS: section 0,
item 27). Before that, 17 November 2026, step 0.4 of the plan above: the monthly
update to NSE's figures for 30 October 2026, the new history file
data/shariah-history.csv, `--from-folder` for the days NSE's site blocks
the screener update, and seven new videos (what is left for MAS:
section 0, items 25 and 26). Before that, step 0.3: the join
page /join/, with every Subscribe button now "Join" and going there
(what is left for MAS: section 0, items 22 to 24). Before that, the
step 0.2 fixes MAS asked for (red
"✗ Not halal" back, the boycott page's links back, UTI's tick back, the
WhatsApp/Telegram card off /official/; item 21: send the Telegram link).
Before that, step 0.2 of the plan above: the
red-team fixes — the screener never says "Not halal", the boycott page
unlinked from the menu, footer and home page, UTI's fund card, the new
/official/ page (what is left for MAS: section 0, items 17 to 20, and
section 1, the UTI item). Earlier the same day, step 0.1: the house
rules in CLAUDE.md, the checker scripts/check_site.py, how to switch on
preview links for branches (section 0, item 15) and four long page titles
to decide (item 16). Before that, on 8 November 2026: part 4 of 4, the
last: the five
instrument pages with the answer drawn, how each works as a drawing, the
fatwas as cards; /instruments/ as one-line cards; the hub, people and
legal pages much shorter; the ₹ sign in our fonts; the calculators'
whole answer on a small phone's first screen; the video's new title; the
steps for an automatic reply on /ask/ (section 0, item 14); clear code
and a README guide; see section 0h. On 7 November: part 3 of 4, fewer
words, more graphics — the screener's big answer, the long lists behind
one button, the fund cards, the two-step drawing, the calculators on one
screen, a video near the top where one fits (section 0g). Before that, on
6 November: part 2 of 4, the look — sky blue, drawings, light motion,
two fonts, the new menu, footer and home page (the look's rules are in
README.md under the writing rules; section 0f); and part 1 of 4, the cuts —
every page rewritten to MAS's writing rules (section 0e). Before that,
12 October 2026 (phase 1 closed: privacy, disclaimer and "page not
found" pages, /tools/ and /learn/, one menu for every screen, the
screener first, sourced SIP start, the boycott list trimmed to names,
reasons and sources, two missing sources — steps 1 to 7)

---

## 0. What's left for MAS (5 Oct)

Only things that need MAS himself: a setting only he can reach, or a
decision only he can make.

- [x] ~~**Create the site's email address.**~~ DONE by MAS: he made
      **salam@purevesting.com** in Zoho Mail (not hello@, as first planned).
      Every page now uses salam@ (2 Oct).
- [x] ~~**1. Test both forms on purevesting.com/ask/.**~~ DONE by MAS,
      5 Oct. One small setting to check if it isn't done yet: in the
      Web3Forms dashboard, set how long it keeps copies of messages to the
      shortest option.
- [x] ~~**2. Test the newsletter sign-up on purevesting.com/newsletter/.**~~
      DONE by MAS, 5 Oct. Already decided: double opt-in off (MAS, 1 Oct).
      Beehiiv's second script, "attribution tracking", was left out on
      purpose: the site adds no tracking scripts.
- [x] ~~**3. Check the link preview.**~~ DONE by MAS, 5 Oct. Every page now
      has its own preview image (5 Oct batch), so test one inner page the
      same way once that batch is live: paste
      https://purevesting.com/instruments/epf/?v=3 into a WhatsApp chat
      with yourself — the `?v=3` stops WhatsApp reusing an old preview.
- [ ] **4. Fix the purevesting.in redirect — it still answers 302 (checked
      2 Oct, after the 301 rule showed "Active").** Cloudflare runs Redirect
      Rules before Page Rules and Bulk Redirects, and the first Redirect Rule
      that matches wins. So if the 301 rule were catching visits to
      purevesting.in, visitors would get a 301. They don't, so something is in
      its way. Check in this order:
      1. In Cloudflare, pick **purevesting.in** (not purevesting.com) from
         the list of sites → Rules → Overview. Is the 301 rule listed there?
         A rule saved under purevesting.com never sees visits to the .in
         address. If that's where it is, make it again under purevesting.in
         and delete the one under .com.
      2. On that same Overview page: is there more than one redirect rule?
         The one higher in the list wins. If an older 302 rule sits above the
         new one, delete the old one.
      3. Open the 301 rule and set it exactly like Cloudflare's own example
         for moving a whole domain: Request URL `http*://purevesting.in/*`;
         Target URL `https://purevesting.com/${2}`; Status code 301;
         "Preserve query string" ticked. The `http*` catches both http:// and
         https:// visits. Save, then Deploy.
      4. www.purevesting.in didn't respond at all when checked (2 Oct, twice).
         Add a second rule the same way, with Request URL
         `http*://www.purevesting.in/*` and the same Target URL.
      5. Then tell the website chat "check the .in redirect". A browser
         doesn't show 301 or 302, but Claude can check it from outside.
- [x] ~~**5. Search Console: request indexing of the home page**~~ DONE by
      MAS, 5 Oct. Once the 5 Oct batch is live, request indexing once more
      for the home page and for the new /about/ page, so Google reads the
      new site name, logo and description sooner — section 5.
- [ ] **6. Bing Webmaster Tools — from about 7 October**, once Search Console
      has run for a week — section 5.
- The flagship-videos item is now a monthly job — see the next section
  (MAS, 5 Oct).
- [ ] **7. Use the same one-line description everywhere.** Google's AI
      answers describe Purevesting from the site AND from Instagram and
      YouTube. The site now says, in its About page, footer and structured
      data: "Purevesting is a startup building India's one-stop destination
      for halal finance." Put that same sentence (or one very close to it),
      plus a link to https://purevesting.com, in the Instagram bio, the
      YouTube channel description and the channel's links. Also add the
      relevant purevesting.com page link to each video's description — links
      from YouTube are the easiest way for Google to connect the two.
      (6 Nov: the footer and the About page now go on "…halal finance:
      investing, saving and borrowing", because Purevesting covers all of
      finance, not only investing. The bios can say the same.)
- [ ] **8. Purevesting GPT: send the link.** Google's AI answer lists
      "Purevesting GPT" (it read that on Instagram), but the site never
      mentions it. If it is live, send the link in the website chat and it
      gets a line on the About page (or a page of its own). If it is no
      longer live, take it off the Instagram bio, or Google will keep
      describing a tool nobody can find.
- [ ] **9. Google still shows a globe instead of the logo — wait, then
      check.** The site's side is correct (a 192×192 PNG listed first, plus
      favicon.ico with 16/32/48 sizes, all added 1 Oct), and since 5 Oct
      the home page also tells Google the site's name and logo. Google
      refreshes icons on its own schedule — usually days to a few weeks
      after it recrawls the home page. If it is still a globe after about
      two weeks: in Cloudflare, check Security → Bots, and make sure
      nothing there blocks Google's crawlers (Google fetches the icon with
      its own crawler, not a browser).
- [ ] **10. Install the app on your own phone (after the 6 Oct batch is
      live).** On Android: open purevesting.com/app in Chrome and tap
      Install. On an iPhone: open it in Safari, Share, Add to Home Screen.
      Open it from the home screen, open two or three pages, turn on
      airplane mode and open them again — they should still work, with a
      "You're offline" note at the bottom. Then tell people about it: say
      "purevesting.com/app" in videos and put it in the Instagram bio.
- [ ] **11. Ask Tech for Palestine before the boycott list gets big
      attention.** The /stop-the-genocide/ list is copied from their open
      dataset on GitHub (it credits them and links back), but the dataset has
      no licence file, so permission isn't written down anywhere. Open an
      issue on their GitHub repository, or email them, saying Purevesting
      shows their list with credit and asking if that's fine. If they say no,
      tell the website chat and the list comes down.
- [ ] **12. A lawyer's look at /stop-the-genocide/.** The page only repeats
      what the dataset says, in the dataset's words, with its sources ("listed
      by Tech for Palestine because…"), never a Purevesting verdict of its
      own. Even so, naming companies carries some risk: ask a lawyer to read
      the page once. **Since 6 Nov** each entry says "Why it's listed:"
      instead of "Listed by Tech for Palestine for:", and the "we add no
      judgement of our own" note is gone (README rule 4). The page still
      says at the top that the list comes from an open boycott dataset, and
      its Sources part names and links Tech for Palestine. Show the lawyer
      this version. **Since 17 Nov (step 0.2)** it says near the top: "A brand on this list can
      still pass a Shariah screen for its shares. These are two different
      questions."
- [ ] **13. boycottisrael.org — send the right link.** That address is
      parked (checked 6 Oct: it forwards to a "domain for sale" style page),
      so the page doesn't link it. If MAS meant a different site, send its
      exact address and it can be added under "More lists and research".
- [ ] **14. Switch on the automatic reply for /ask/ (added 8 Nov, part 4).**
      MAS asked that someone who sends a question gets an automatic email
      back. The simplest way is Web3Forms' own **Autoresponder**: the forms
      on /ask/ already go through Web3Forms, and they already have the box
      it needs (named `email`), so **nothing on the site has to change**.
      But it is a paid feature: it needs the Pro plan (checked 8 Nov: about
      US$149 a year, shown as $12 a month paid yearly — check the price on
      web3forms.com/pricing before paying). Steps:
      1. Go to **app.web3forms.com** and log in with salam@purevesting.com.
      2. Upgrade to a plan whose list includes **Autoresponder** (Pro or
         higher; the free plan doesn't have it).
      3. Open the form whose access key starts **c8aa73dd** (the one /ask/
         uses) → **Settings** → **Autoresponder** → switch it on.
      4. Fill in: **From Name**: Purevesting. **Subject**: Got your message
         — Purevesting. **Intro text** (change any words you like):
         "Assalamu alaikum, and thank you for writing to Purevesting. Your
         message has reached me, and I read every one. If you left your
         email for a reply, I'll write back from salam@purevesting.com.
         Good questions may be answered in a video, the newsletter or on
         the site, but never with your name. — Moin Ali Syed".
         **Show a copy of their message**: Yes. **Logo**:
         https://purevesting.com/assets/img/logo-512.png
      5. Save. Test it on the live site (it doesn't work on a test copy):
         send a question on purevesting.com/ask/ with a personal email
         address (not salam@), and look in that inbox, and in spam.
      6. Then tell the website chat **"the auto-reply is on"**: it adds one
         sentence to /privacy/#forms (Web3Forms then also sends you one
         email) and changes the line under the email box to say you'll get
         a short note that it arrived.
      Good to know: the feedback form uses the same key, so people who
      send feedback get the note too — the wording above fits both. Only
      people who type an email address get it (the box is optional).
      Not used, and why: **Zoho Mail's out-of-office reply** answers the
      sender of each email, and Web3Forms' emails come from Web3Forms'
      address, not the asker's — so the reply would never reach them.
      **FormSubmit** (formsubmit.co) has a free auto-reply, but not for
      messages sent without leaving the page, and it makes every visitor
      pass a "not a robot" page on its site first; the forms would need
      rewiring. Say "use FormSubmit instead" if the price matters more.
- [ ] **15. Switch on preview links for branches in Cloudflare (added
      17 Nov, step 0.1).** Each step of the plan is now built on its own
      branch (step-0-2, step-0-3…) and goes live only when you say "go
      live". With this switched on, Cloudflare also builds each branch
      and gives it its own link, so you can try a step on your phone
      before it goes live. The live site doesn't change. It is free:
      Cloudflare's Free plan includes 3,000 build minutes a month.
      Checked against Cloudflare's help pages on 17 Nov 2026
      (developers.cloudflare.com/workers/ci-cd/builds/build-branches/ and
      developers.cloudflare.com/workers/versions-and-deployments/version-urls/).
      Cloudflare's screens are changing just now, so where the names
      differ, the older name is given in brackets.
      1. Go to **dash.cloudflare.com** and log in. In the menu on the
         left, open **Workers & Pages** (it may sit under **Compute**)
         and click **purevesting-website**.
      2. Click **Settings**, then **Build**. Under **Branch control**,
         leave the production branch as **main**, tick **Enable Preview
         Builds** (older: "Builds for non-production branches") and
         **Save**.
      3. Switch on the links themselves. Still in purevesting-website,
         click the **Domains** tab; under **Worker URL**, switch
         **Preview** on. (Older: **Settings** → **Domains & Routes** →
         **Version URLs**, once called "Preview URLs" → **Enable**.)
         Leave the **workers.dev** line as it is.
      4. If a banner says **Set up Worker Previews**, don't press it for
         now: that switch can't be undone, and Cloudflare's guide for it
         asks for a newer Wrangler (Cloudflare's publishing tool) written
         in a package.json file, which the site doesn't have. If you
         want it one day, tell the website chat "get ready for Worker
         Previews" and it becomes a step of its own.
      5. That's all. From the next branch the website chat pushes, each
         build gets a link ending in **.workers.dev**. To find it: in
         purevesting-website, open **Deployments** (newer screens also
         have a **Previews** list) and click the newest build; the link
         is also near the end of its build log. Step 0.1 changes nothing
         a visitor sees, so the first link worth opening is step 0.2's.
      Good to know: anyone who has a preview link can open it, so don't
      post one anywhere. If a branch's build fails, or the switch in
      point 3 is off again after the next push to main, copy what
      Cloudflare shows into the website chat.
- [ ] **16. Four page titles are a little long — decide (found by the
      checker, 17 Nov, step 0.1; not changed).** Google shows about 60
      letters of a title and cuts the rest off with "…". These four are
      61 to 63:
      - `instruments/epf/` (63): "Is EPF halal? What scholars actually
        say, and where they differ"
      - `instruments/` (61): "Is it halal? Indian financial instruments,
        checked one by one"
      - `newsletter/` (61): "HalalEdge: a free weekly newsletter on halal
        finance in India"
      - `sip-calculator/` (63): "SIP calculator with lump sum — free, year
        by year | Purevesting"
      Tell the website chat the new words for any you want shorter, or
      "leave the titles": a title only a few letters too long loses just
      its last word or two.
- [ ] **17. Tap the cybercrime.gov.in link on /official/ once (added
      17 Nov, step 0.2).** The website chat could not open
      cybercrime.gov.in on 17 Nov (the site refused the connection), so
      that link and the 1930 number are exactly as you gave them, not
      checked. After "go live", open purevesting.com/official/ on your
      phone and tap "cybercrime.gov.in": it should open the government's
      site for reporting cyber crime. The SEBI link was checked on 17 Nov:
      it opens SEBI's "Recognised Intermediaries" page, which lists every
      registered investment adviser, research analyst, broker and more.
- [ ] **18. HalalEdge is not on /official/'s list — decide (added 17 Nov,
      step 0.2).** The page names four official places, as you set them:
      purevesting.com, the YouTube channel, Instagram @purevesting and
      salam@purevesting.com. The newsletter's emails come through Beehiiv,
      and /about/ lists "HalalEdge on Beehiiv" as one of Purevesting's
      places. Say "add HalalEdge to /official/" or "leave it at four".
- [ ] **19. The corrections log for step 0.2 — decide (added 17 Nov).**
      CLAUDE.md says fact fixes are logged in /corrections/. Step 0.2
      changed two things a reader could call facts: the screener's "Not
      halal" said "Not on NSE's Shariah list" for a few hours, and UTI's
      card lost its "Shariah board ✓ Yes" — both were changed back the
      same day (step-0-2-fix). So probably nothing to log; say "log them"
      or "no log needed".
- [ ] **20. /official/ and /join/ have no link picture of their own yet
      (added 17 Nov, steps 0.2 and 0.3).** WhatsApp shows the site's
      default picture for them. If you want their own, ask the website
      chat for them (made from og-template.html, as for every other
      page).
- [ ] **21. Send the Telegram link (added 17 Nov, after step 0.2).**
      Purevesting has a Telegram (and plans a WhatsApp), but /official/
      says our only official places are four: purevesting.com, YouTube,
      Instagram and salam@purevesting.com. So right now it would make the
      real Telegram look fake. Send its link in the website chat and it
      goes on /official/ (and the footer and /about/, if you want); the
      WhatsApp one once it exists. **Since step 0.3:** /join/ has a
      WhatsApp Channel button waiting inside comment marks. When the
      Channel exists, paste its link there and remove the marks (the
      note in join/index.html shows where), or send the link in the
      website chat. Add it to /official/ at the same time, or the Channel
      will look fake there.
- [ ] **22. Say "purevesting.com/join" in the newsletter Short (added
      17 Nov, step 0.3).** /join/ is the one place to join the email
      list.
- [ ] **23. Put purevesting.com/join in every pinned comment, in the
      YouTube description's first line and in the Instagram bio (added
      17 Nov, step 0.3).** For every new video too (section 0b, "New
      video?").
- [ ] **24. Write the two lines on /join/ in your own words (added
      17 Nov, step 0.3).** Now they say: the heading "Halal money, made
      simple. One email a week." and, under it, "The moment you join, my
      welcome email sends you my free guide." The second line should say
      which guide your welcome email sends: the website chat doesn't
      know it. Send the new words in the website chat, or change them
      yourself in join/index.html, where each has a "MAS: say this your
      way" note above it.
- [ ] **25. The home page's three videos — decide (added 17 Nov, step
      0.4).** Seven new videos went to the top of `videos/list.js`, newest
      first, so the home page now shows the three newest Shorts ("Pakistan
      khatam ho gya…", "Banking Islam ne di…", "Halal investing me returns
      kam milte hai?"), and the long video "One Number Can Make a Halal
      Stock Haram" is no longer among them (it is still on /videos/,
      /screener/ and /methodology/). To bring it back to the home page,
      move its line to the top of the list, or say "put One Number back
      on the home page". Or say "newest first is fine".
- [ ] **26. Start the history one month earlier? — decide (added 17 Nov,
      step 0.4).** `data/shariah-history.csv` starts with October 2026.
      September 2026 (the list the site showed until 17 Nov) can be added
      from the site's own history in git, so the file would show the six
      companies that left the Shariah index and the six that joined. Say
      "add September to the history" or "start from October". Months
      before September can't be added: the site has no list for them.
- [ ] **27. "Dummy HEG Ltd." in the screener — decide (added 19 Nov
      2026).** NSE's own two files for 30 Oct 2026 list "Dummy HEG Ltd."
      (symbol DUMMYHEG, ISIN DUM545A01024) in the Nifty 500 and in the
      Shariah index (weight 0.07%). It is not a company you can buy
      shares in: it looks like the stand-in NSE puts in its indices when
      a company splits off a business, until the new company is listed.
      Its ISIN is HEG's (INE545A01024, now "HEG Advanced Materials Ltd.",
      HEGAM) with DUM in front. So the screener shows "Dummy HEG Ltd.
      ✓ Halal", and the counts "204 of 501" include it: the 501st line
      is this stand-in (not a company with two kinds of shares, as the
      website chat first said on 18 Nov). Say "leave it as NSE has it"
      or "skip stand-ins" (the update would skip any symbol starting with
      DUMMY, and the counts would become 203 of 500). Nothing is changed
      yet: it is a fact on the site (CLAUDE.md, "Never" rule 8).
- [ ] **28. Check the first gold and silver rates (added 21 Nov, step
      1.1).** The page uses IBJA's closing (PM) rates of Friday 20 Nov 2026
      (IBJA publishes nothing on Saturdays): gold 999 ₹1,23,893 for 10 g
      (₹12,389.30 a gram) and silver 999 ₹1,52,528 for 1 kg (₹152.528 a
      gram). They are much lower than the 9 Nov rates in the zakat
      research (₹14,102 and ₹181.863): IBJA's own closing rates fell on
      every working day after 11 Nov, gold from 1,40,603 to 1,23,893 for
      10 g, silver from 1,85,900 to 1,52,528 for 1 kg. Open
      ibjarates.com → "Previous Dates Rate" → the PM table → the row
      20/11/2026, and check the two numbers. The morning (AM) rates that
      day were 1,23,584 and 1,50,650. Say "PM is right" or "use AM".
- [ ] **29. "Silver or gold?": the reason for gold — decide (added 21 Nov,
      step 1.1).** The card's words are yours, exactly (the task said so):
      "Some scholars use gold, because silver has lost much of its value."
      But the gold fatwa in the zakat research gives a different reason:
      scholars agree on the weight of the gold minimum, and differ on the
      weight of the silver one. (Two of its sources are copies of that one
      fatwa; the third uses gold and gives no reason.) Sources on the page
      describe it as it is. Say "keep the words", or send new ones — for
      example "Some scholars use gold, because they agree on its weight,
      but differ on silver's." Not changed: CLAUDE.md, "Never" rule 8.
- [ ] **30. Nisab today in the menu — decide when (added 21 Nov, step
      1.1).** The page is linked from /tools/ only, as the step asked. Say
      when it goes in the menu (with the zakat calculator in step 1.2, or
      in Ramadan, step 1.4), and under which word (Tools?). Step 1.2 put
      only "Zakat calculator" in the Tools menu, as asked; the calculator
      links to Nisab today under "What next".
- [x] ~~**31. Two choices for the zakat calculator, step 1.2.**~~ DECIDED
      21 Nov: MAS said "choose whichever suits best". Chosen: IBJA's own
      published rates for 22K (916), 18K (750) and 14K (585). The
      automatic update keeps them in prices.json, and
      `Nisab.goldRateFromPrices` uses them; only without them is it 22,
      18 or 14 parts of 24. Why: the zakat research prefers IBJA's own
      22K rate when it is there (Fix 8), it is the real gold in Indian
      hallmarked jewellery (14K = 58.5%), and it costs MAS nothing. The
      research's test cases (22K = ₹12,833.33 at ₹14,000) still hold: they
      give no IBJA rate, so 22/24 is used.
- [ ] **32. The first saved automatic update — just watch your email
      (added 21 Nov, step 1.1).** After "go live" (21 Nov) the website chat
      ran the job once by hand on GitHub: green. It read IBJA from GitHub,
      the checker and the 20 tests passed, and with no new rates it saved
      nothing. Not proven yet: the first push of new rates, Tuesday 24 Nov
      (Monday's rates). If an issue "The gold and silver rate did not
      update" appears (you get an email), tell the website chat. The
      usual fixes: Settings → Actions → General → "Workflow permissions"
      → "Read and write permissions" → Save; or, if main is protected
      (Settings → Branches), allow GitHub Actions to push. Then check
      once that the page's "As of" date moved to 23 November 2026.
      Note: IBJA's home page says that using its rates for "valuation and
      pricing activities and in transactions & financial products" should
      go through its paid API. The site reads the public page once a day
      for an educational figure; if IBJA ever objects or blocks it, the
      issue appears and the API is the way out.
- [ ] **33. Check the zakat calculator on your phone (added 21 Nov,
      step 1.2).** Your zakat rules (4.10) ask for three checks by hand.
      Open purevesting.com/zakat-calculator. Type the cash and the gold
      in the quick boxes, then tap "Add more" → Next (group 2, "Gold and
      silver") and type 14000 in "Gold 24K" and 180 in "Silver 999" (the
      rules' test rates; they stay while you change the other boxes).
      (a) Sana 2b: Cash and bank 5,000; Gold 70 g, 22K; in group 2, "Of
      this gold, how many grams are jewellery a woman wears regularly":
      60 → Lowest ₹3,333 · Highest ₹22,583.
      (b) Fatima: Cash and bank 2,36,000; Gold 30 g, 22K; in group 2,
      worn 30 and Silver 700 g, 925; in group 3, "Fixed and recurring
      deposits…" 5,00,000 → ₹21,314 to ₹30,939.
      (c) Ayesha: Cash and bank 30,000; Gold 40 g, 22K; in group 2, worn
      40 → ₹0 to ₹13,583.
      (Checked by the website chat on 21 Nov: all three match.) Empty the
      boxes by hand between checks ("Clear my numbers" also puts IBJA's
      rates back). Then: tap Save, close the browser, open the page
      again: the numbers are still there. And once, in flight mode: the
      page still opens and works.
- [ ] **34. What I decided where the rules say nothing — say "fine",
      or change it (added 21 Nov, step 1.2).** None of these is a ruling;
      each is how a box works.
      (a) Cash at home and bank accounts share one box, the quick box
      "Cash and bank balance" (its helper line in the full calculator
      names both, and the bank-interest note), so nothing is typed twice.
      (b) Silver jewellery a woman wears regularly has its own grams box
      and follows the same jewellery question, as family 2c of the rules
      needs.
      (c) A long loan with no EMI (paid back in one go, like most gold
      loans) counts all of it as due within 12 months; a line under the
      loan says so.
      (d) Committee (BC) money still to pay: two boxes, "Still to pay"
      and "You pay each month"; taken off like a loan with no interest
      (the rules: "like a long loan").
      (e) Builder instalments: one box, the part due in the next 12
      months, whatever the loan answer (as the rules' box list has it).
      (f) The plot: until "Why did you buy this plot?" is answered, it is
      not counted.
      (g) Long-term shares, "a part": until a % is typed, the full value
      stays.
      (h) With the gold minimum chosen and a metal reaching its own
      weight (the weight guard), debts come off the other wealth first,
      then off the metals. The rules don't say; a test shows it.
      (i) Only silver counted: the answer says "You entered only silver.
      When silver is all you own, zakat starts at 612.36 g of silver."
      My words: the rules have words only for gold.
      (j) The starting karat is 22K and the starting silver purity 925
      (a second row starts at 24K, or 999).
      (k) Question 1 (silver or gold) sits in the answer card, under
      "Nisab today", so the first screen keeps its three boxes.
      (l) The words of the six questions and answers, of "Read more" and
      of the helper lines without visitor words in the rules are mine,
      made from the rules (no rulings in them).
- [ ] **35. Two things waiting (added 21 Nov, step 1.2).** (a) **REMOVED 23 Dec 2026: the check-up was dropped and the block is gone.** ~~The
      "check it with me on a call" block is in the page, inside comment
      marks: remove them only when the zakat check-up is live and the
      lawyer has said yes.~~ (b) ~~Step 1.3: "Interest to give away", under
      "What next", goes to /tools/ until the interest page exists.~~ DONE
      in step 1.3: it goes to /interest-to-give-away/.
- [ ] **36. The links page: put it to work (added 26 Nov, links page).**
      It is live (26 Nov):
      1. Open **purevesting.com/links** on your phone and tap each of the
         five buttons once. YouTube and Instagram should open in their
         apps; Email should open your mail app.
      2. **Instagram bio:** Instagram app → your profile → **Edit
         profile** → **Links** → **Add external link** → URL
         `https://purevesting.com/links` → Title `Purevesting` → Done.
         Put it first, above any other link.
      3. **YouTube:** YouTube Studio → **Customisation** → **Basic info**
         → **Links** → **Add link** → Title `All links`, URL
         `https://purevesting.com/links` → **Publish**. Also paste it in
         the channel description and at the end of video descriptions.
      4. **WhatsApp:** paste `purevesting.com/links` in your WhatsApp
         Business profile (Settings → Business tools → Profile →
         Website) and in your WhatsApp Channel's description.
      5. **The visiting card's QR code:** make it for
         `https://purevesting.com/links` exactly (with https://). Make a
         **static** QR code, not a "dynamic" one: a dynamic code sends
         every scan through the maker's own website first, can count
         people, and stops working if that service closes or asks for
         money. Before you print, scan it with two phones. Print it at
         least 2 cm wide, black on white, with a white edge around it.
      6. **Switch on the zakat calculator button if you like:** it is
         already live, so in `links/index.html` just delete the two
         comment-mark lines (`<!--` and `-->`) around its block.
      7. **Riba audit and course:** when each is live, send the website
         chat its link and its short line, or paste them yourself into
         its block (where it says PASTE…) and delete its comment marks.
         Say "make it New" to give it the "New" label at the top.
      Good to know: the YouTube button uses the address you gave,
      youtube.com/@purevesting. The footer and /official/ still use the
      channel's long address (youtube.com/channel/UCY_…). Both open the
      same channel; say "use @purevesting everywhere" to change them.
      The page has no link picture of its own yet (a WhatsApp preview
      shows the site's default one); ask for one if you want it.

- [ ] **37. Step 1.3: look, read, decide (added 30 Nov, step 1.3).**
      1. **Look on your phone** (once it is live, or on the preview link):
         purevesting.com/zakat/, then each tile. On
         /interest-to-give-away/ type 412, 398, 455, tap "Add another
         line", type 431: the total must say ₹1,696. Tap Save, close the
         browser, open the page again: the four lines are still there.
         Then once in flight mode: the page still opens and works.
      2. **Read the rulings** behind each page: every link is in the
         page's closed Sources part, and the hand-over message of step
         1.3 lists them all.
      3. **Three rulings could not be opened, so they are not used**: the
         UK fatwa site behind the zakat rules' [S23] (EMI interest),
         [S83] (pension pots) and [S85] (crypto and ETFs) refused
         automatic visits. The zakat calculator still links [S23] and
         [S85] (unchanged). For gold ETFs the gold page uses a zakat
         guide instead (it says "a zakat guide", not "a fatwa").
      4. **Two things in the rulings to know about (not changed):**
         (a) The fatwa on gold kept with a bank for a loan ([S78]) says in
         English that zakat is due, but the Arabic text it quotes says no
         zakat on pledged property. The gold page quotes the Arabic text,
         as "a classical text, quoted in a fatwa from India", for the
         second view; the first view uses two other rulings.
         (b) The answer on digital gold ([S88]) also says that investing in
         "sovereign bonds" is not permissible. The gold page does not say
         this; say if the SGB card should.
      5. **What I decided where nothing said — say "fine", or change it.**
         (a) Sign "!" (good to know) for "Counted", "Every year", "Full
         value"; "?" for SGB, digital gold and NPS (no fatwa found).
         (b) A country is named on two cards ("a fatwa from Singapore",
         "a fatwa from Egypt"), as the EPF page does for Sri Lanka and the
         UK; never who gave it.
         (c) The gold page's "Whose gold is it?" card (each person counts
         their own) and its "Read more" on lent gold, jewellers' schemes and
         diamonds come from the rules' Part 2, section C and Fix 2.
         (d) Mutual funds and SIPs: the pages say the calculator counts
         them like shares (no separate ruling on funds was found).
         (e) "Where should I give?": the three steps use two Income Tax
         Department pages (Verify PAN Status; the 80G certificate, Form
         10BE). Step 3 also says to ask who receives the zakat.
         (f) /zakat/ is not in the menu: it is linked from /learn/, and
         every new page's breadcrumb (for Google) goes through it. Say if
         you want it in the menu.
         (g) The statement drawing's four amounts are the test's (412,
         398, 455, 431), marked as an example.
         (h) In `sitemap.xml` only the pages whose words changed got
         today's date (the five new ones, the zakat calculator, /tools/,
         /learn/), not the pages where only the menu changed.

- [ ] **38. Step 1.4: look, then switch on before Ramadan (added 30 Nov,
      step 1.4).**
      1. **Look on your phone** (once it is live, or on the preview link):
         on /zakat-calculator/ type 2,00,000 in "Cash and bank balance",
         tap Share. The picture shows no amount. Turn on "Show my amount":
         ₹5,000 appears. Try the three sizes, then "Share the picture"
         (on a computer it says "Download the picture"). Open the page
         again: the switch is off again.
      2. **Print /zakat/checklist/** once on paper ("Print this sheet"):
         it should fill one A4 page.
      3. **The Beehiiv welcome email**: before you switch on the /join/
         line "Join and get the zakat checklist.", add a link to
         purevesting.com/zakat/checklist/ in the welcome email (Beehiiv →
         Automations, or Settings → Welcome email), so joining really
         sends it.
      4. **Nothing to do on 25 January 2027**: GitHub switches the
         banner and the tile on by itself, and off after Eid (section 0b,
         "By itself"). You get an email only if it fails.
      5. **What I decided where nothing said — say "fine", or change it.**
         (a) Everything Ramadan is **off** for now: the banner, the season
         tile and the /join/ line. Switched on in December it would look
         early. (b) The season tile is added first, as a gold tile the
         whole row wide, so the other six stay in even rows; nothing is
         removed. (c) While the banner shows, a phone's top gaps are a
         little smaller (site.css, section 37), so the banner and the
         tile both fit on a 360px phone's first screen; a computer is
         unchanged. (d) A closed banner stays closed on that phone for
         180 days, so next Ramadan it shows again by itself. (e) The four
         app shortcuts stay all year (a manifest can't hold comment
         marks; the zakat calculator is useful all year). Say if you want
         the old four back after Eid. (f) The picture's three sizes are
         called "Wide · WhatsApp", "Square · Instagram" and "Tall ·
         Status"; "Send the link only" shares the link as before. With
         "Not sure" answers, "Show my amount" shows both numbers
         ("₹1,800 to ₹2,500"). (g) The checklist uses the zakat room's
         link picture (`assets/og/zakat.png`); ask the website chat if
         you want its own. (h) The checklist has no nisab figure (it
         changes every day): step 3 points to Nisab today. (i) The
         checklist is not in sw.js's list, so it is saved for offline
         use only once opened, like any page.

- [ ] **39. After the launch check: three jobs (added 30 Nov, step 1.5).**
      **A. Send the sitemap to Google again** (once step 1.5 is live).
      1. Open **search.google.com/search-console** and sign in with the
         Google account that owns purevesting.com.
      2. Top left, in the property box, pick **purevesting.com**.
      3. Left menu: **Indexing** → **Sitemaps**.
      4. Under "Add a new sitemap", type **sitemap.xml** after the
         address shown, and tap **Submit**.
      5. It says "Sitemap submitted successfully". Tap **Got it**. In
         the list below, "sitemap.xml" shows today's date under "Last
         read" within a day or two, and "Success" under "Status".
      **B. Test the calculator on one Android phone and one iPhone.**
      Do the same on both: Chrome on the Android phone, Safari on the
      iPhone.
      1. With internet on, open **purevesting.com** (the home page) once
         and wait until it has fully loaded. Close the tab.
      2. Turn on **flight mode** (Android: swipe down from the top, tap
         the plane. iPhone: swipe down from the top-right corner, tap
         the plane).
      3. Open the browser again and type **purevesting.com/zakat-calculator**.
         The page opens. In "Cash and bank balance" type **500000**. Under
         the boxes: "Your zakat ₹12,500". Without scrolling, you see the
         three boxes and the ₹12,500.
      4. Tap the **Gold** box and check that the number keypad opens (with
         a dot). Type **10**, keep **22K**: the answer grows.
      5. Type **purevesting.com/interest-to-give-away**. Type **412** in
         Line 1 and **398** in Line 2: the total says **₹810**.
      6. Type **purevesting.com/zakat/nisab-today**: the nisab shows, with
         "As of" and a date.
      7. Turn flight mode **off**. On the zakat calculator, tap **Share**:
         the share sheet opens, with no amount in the picture.
      8. Turn on less motion (iPhone: Settings → Accessibility → Motion →
         **Reduce Motion**. Android: Settings → Accessibility → **Remove
         animations**). Open purevesting.com: nothing fades or
         slides in, everything is simply there. Turn it back off if you
         like.
      If any step fails, tell the website chat which phone and which
      step.
      **C. Gold and silver rates every day in Ramadan.** Nothing to run on
      your computer: GitHub runs `scripts/update_prices.py` by itself
      every morning after a working day (Tuesday to Saturday, 8:47 in
      India; IBJA publishes nothing on weekends and holidays, so there is
      nothing new on those days). In Ramadan, each morning:
      1. Open **purevesting.com/zakat/nisab-today** and look at "As of":
         it should be the last working day.
      2. If it is older, open **github.com/purevesting/purevesting-website**
         → the **Actions** tab at the top → in the left list, **Gold and
         silver rate** → on the right, **Run workflow** → keep "Branch:
         main" → the green **Run workflow** button.
      3. Wait about two minutes and refresh. A green tick means the new
         rates are saved and go live by themselves within a minute or
         two. A red cross: GitHub also opens an issue, "The gold and
         silver rate did not update", and emails you; ask the website
         chat to fix it. The page keeps the last rates, with their date,
         meanwhile.

- [ ] **40. The page maker: try it once (added 6 Dec, step 2.1).**
      **A. Try it on your computer (5 minutes, nothing can break).** Do
      this after you say "go live" for step 2.1. First get the newest
      files: in VS Code, click the **Source Control** icon on the left
      (the one with the branching lines), click the **⋯** at the top of
      that panel, then **Pull**.
      1. Click **Terminal** → **New Terminal**. Type
         `python3 scripts/build_site.py` and press Enter. (If it says
         Python is not found, type `py scripts\build_site.py` instead.)
         You see "Nothing to change: every file is already as the page
         maker writes it". Then the checker's list follows. Its last
         lines say "0 ERROR, 4 WARN" and "No ERROR." (The 4 WARN are the
         four long page titles, item 16: nothing to do.)
      2. In the left list open **partials** → **footer.html**. Change one
         word: for example "Read the disclaimer" → "Read the
         disclaimers". Press **Ctrl+S** to save.
      3. Run the same command again. You see "Changed 42 files" (one for
         each page of the site; 42 today). Open
         **about** → **index.html**, press **Ctrl+F**, type
         "disclaimers": the new word is in the footer. It is on every
         page. (`sitemap.xml` is not in the list: no page's own words
         changed, so no date moved.)
      4. Change the word back, press **Ctrl+S**, and run the command a
         third time. Click the **Source Control** icon: it shows no
         changed file. The pages are exactly as they were.
      **B. Jinja2: install it only when the first page is made from
      data.** Nothing needs it today. Jinja2 is the one extra helper the
      page maker uses to fill a template. When you ask the website chat
      for the first page made from data, install it once. On Windows, in
      the terminal, type `py -m pip install -r requirements.txt` and press
      Enter. At the same time ask the website chat to add the step
      `pip install -r requirements.txt` to `.github/workflows/update-prices.yml`
      and `season-switch.yml` (GitHub's computer does not have Jinja2
      either), before the step that runs the script or the checker.
      **C. What I decided where nothing said: say "fine", or change it.**
      (a) **Dates in `sitemap.xml`:** a page's date moves only when the
      page is new or, for a page made from data, its own words change. A
      new header or footer moves no date. The old comment in the sitemap
      said the date is the page's "Last updated" date. In steps 0.2, 0.3
      and 1.3 the header or footer changed on every page, and only the
      pages whose own words changed got a new date (item 37, (h)). A date
      you change by hand is kept: when you change the words of a page,
      change its date in `sitemap.xml` as before. (b) **The branch** is
      `claude/friendly-galileo-q553f8`, the one this session was given,
      not `step-2-1`. (c) **One new line in `.assetsignore`**
      (`requirements.txt`), so the site does not publish that file; your
      list did not name it. (d) **Data files are JSON only:** a list, one
      item for each page. (e) **If an item leaves the data, its page
      stays** and the page maker says so: it never deletes a file.
      (f) **Two old comments now say the wrong thing; I did not change
      them,** because that would change the HTML of all 39 pages: the
      banner above each header and footer ("identical in every page.
      Never edit this per page": it should say "edit the partial, then run
      the page maker"), and the menu comment inside
      `partials/header.html` ("add one line to the right list — on every
      page": it should say "once, here"). Say if you want them fixed.
      (Step 2.2 fixed the second one: the menu comment inside
      `partials/header.html` now says "once, here", because the menu
      changed. The banners are as they were.)

- [ ] **41. Step 2.4: look, read the cards, decide (added 6 Dec, step
      2.4).**
      1. **Built on top of steps 2.1, 2.2 and 2.3.** When I first
         looked, only 2.1 was in main. You said 2.2 and 2.3 were
         pushed, and they were. I merged all three into this step (a
         merge, not a rewrite: nothing was forced). So my part of
         `assets/site.css` is **section 44** (2.2 and 2.3 took 38 to
         43). The pages have the new menu, the bottom bar and the
         hidden answer line; the block sits under the answer card as
         before. On a 360px phone the bottom bar covers the lowest
         56px: on NPS, the loan calculator and the screener the
         block's heading shows on the first screen and its cards on
         the second.
      2. **Look on your phone** (it is live now). On each page the
         block "What people do instead" is on the first or second
         screen:
         - purevesting.com/instruments/epf/ , /ppf/ , /nps/ ,
           /sukanya-samriddhi/ , /digital-gold/ and
           /compare/shariah-mutual-funds/ : right under the answer.
         - purevesting.com/loan-calculator/ : under the answer (the red
           and grey bar). Scroll a little.
         - purevesting.com/screener/ : type **ABB**. The red "✗ Not
           halal" answer shows the block. Tap "See the halal
           companies": the long list opens with "Halal" on. Now type
           **ACC** (a halal one): no block.
      3. **Read the cards.** The hand-over message of step 2.4 lists
         every card's words, page by page, with your words beside mine.
      4. **What I decided where nothing said — say "fine", or change
         it.**
         (a) **"Run the page maker":** I ran `python3
         scripts/build_site.py` after merging 2.1 to 2.3 into this
         step: "Nothing to change", and the eight dates I set in
         `sitemap.xml` stayed (a date changed by hand stays). I also
         ran the screener's monthly script on a copy of the merged
         site: the new block stays as it is.
         (b) **"Not on NSE's Shariah list"** is what the one box (home
         page and /search/) says for a company that is not on the
         list. Tapping it opens /screener/ with that company, where
         the answer is the red "✗ Not halal", and there the block
         shows (I tested: type ABB in the one box, tap the answer).
         The block is on the screener, as your list says; the one
         box's own answer shows no cards. Say if you want them there
         too. A company that is on NSE but not in the Nifty 500 ("?
         Don't know yet") gets no block: that answer is not a "no".
         (c) **Card words I changed** (more than five words, or they
         sounded like a promise, or said more than the page does):
         "See what a monthly SIP grows to" → "Try the SIP calculator";
         "Find the interest the bank gave you" → "Interest the bank
         gave you"; "See the companies on the list" → "See the halal
         companies"; "See how a fund is checked" → "How a Shariah
         screen works" (the methodology page is about stocks, not
         funds); "No Shariah pension scheme exists yet" → "No
         Shariah-screened NPS scheme yet" (the words the NPS page
         itself uses). The gold page's three cards are the page's own
         three items, made shorter.
         (d) The three zakat answer pages (/zakat/gold/,
         /zakat/shares-mutual-funds/, /zakat/pf-ppf-nps/) were not in
         your list, so they have no block. Say if you want one there.
         (e) On the loan calculator there is one card now. The debt
         planner card comes in step 2.5, in the same block.
         (f) The digital gold page's three "what people do" items are
         now the three cards under the answer. Each card links to its
         longer card lower down on the same page, which stays where it
         was (I only gave those three cards names, so the links can
         reach them).
      5. **Two old headings use words the house rules call advice
         words: noticed, not changed.** "Buy physical gold instead"
         (digital gold page) and "Stop or avoid VPF" (EPF page). The
         task was the cards, so I left the page's own words as they
         are. Say if you want them reworded.

- [ ] **42. Step 2.2: look on a real phone, then say "go live" (added 6
      Dec, step 2.2).**
      **A. Look at it on your phone.** The work is on the branch
      claude/trusting-einstein-iy6y8m (item 15 says how to see a branch
      before it is live). Then:
      1. Open **/riba/**: the name "Loans & riba", one line, two numbered
         tiles, then "Everything in this room".
      2. At the bottom of every page: five tabs, **Home · Search · Tools ·
         Learn · Ask**. The tab of the page you are on is green.
      3. Tap the search box on **/screener/**: the keyboard opens and the
         bar goes away. Close the keyboard: the bar comes back.
      4. Tap **Tools**, then one of the four chips at the top: any room is
         two taps from any page.
      5. On a computer, at full width: the menu shows six words on one
         line, then Join. Rest the pointer on a word: its list opens.
      **B. Say "go live"** in the website chat. It merges the branch into
      main as ONE commit, "Step 2.2" (a squash merge: the branch itself
      has several commits, see D1), and Cloudflare publishes the site
      within a minute or two. Nothing else to click.
      **C. When it is live, send the sitemap to Google again** (the same
      five clicks as item 39, A). It now has /riba/, /save/ and /invest/.
      **D. Things the website chat decided for you. Say if you want any of
      them the other way:**
      1. **Your page maker has a third part.** The bottom bar is copied
         into every page like the header and the footer. For that,
         `scripts/build_site.py` got one new line in its list
         `SHARED_PARTS`, and new words in its comments and in what it
         prints ("Header, footer and bottom bar"); every page got a third
         pair of marker lines, BOTTOM BAR START and BOTTOM BAR END, just
         before `</body>`. In item 40, C(f): the menu comment inside
         `partials/header.html` is now fixed (the menu changed, so it was
         rewritten: it says "once, here"). The banners above each header
         and footer are as they were. **The branch has several commits,
         not one:** the first two were made before your step 2.1 was in
         my copy of the site, so they carry a small page maker of my
         own; the next one (a merge) replaces it with yours; the last
         ones only fix words. History already on GitHub is not
         rewritten, so the "go live" merge puts them all into main as
         one.
      2. **"Stop the genocide" stays in the footer**, between "Install the
         app" and "Privacy". You put it back on 17 Nov (step 0.2), and the
         footer list in the task did not name it. To take it out, say so.
      3. **Search opens the stock screener** until step 2.3 builds
         /search/. (Done in step 2.3: the Search tab now opens /search/.)
      4. **/riba/ says "Start with these 2"** until step 2.5 adds the third
         question. Then add its tile and change "2" to "3" (a comment on
         the page says where).
      5. **"Where should I give?" on /zakat/ is closed** until tapped. Open,
         it made the page over three screens.
      6. **How I counted "three screens".** The way the README counted
         /zakat/ in step 1.3: without the footer, which is the same on
         every page. Your /zakat/ then was 2.3 screens of a 360 × 800
         phone (3.4 with the footer), and the README says "under three
         phone screens". Counted the same way, /riba/ is 1.3, /save/ 1.8,
         /invest/ 1.8 and the new /zakat/ 2.4 screens. With the footer
         they are 2.5, 2.9, 3.0 and 3.6.
      7. **The room link was added** to 20 pages, because none of them had
         a small blue line above the heading.
      8. **On a phone the header is slimmer** (49px, was 101px): the logo
         and Join. That makes room for the room link and the bar.
      9. **The bar's safe area.** The bar is 56px plus the phone's own safe
         area (the strip some phones keep at the bottom). A page only
         gives a safe area to the bar when its viewport line has
         `viewport-fit=cover`, and none has. So today the bar is exactly
         56px, fully on screen. Adding it to every page is a small step of
         its own: say so if you want it.
      10. **Only five places light a tab.** The green tab is the one for
         the page you are on: Home (/), Search (the screener), Tools,
         Learn and Ask, and any page inside the Tools or Learn folders. A
         room page, a calculator or an answer page lights none, so the bar
         shows no green there. If you want, say for example "Tools green
         on every tool page": it is a small change in `assets/site.js`,
         part 8.
      11. **Dates in `sitemap.xml`.** The 20 pages that only got the small
         room link keep their date: I counted the link as navigation, not
         as the page's own words (item 40, C(a)). /zakat/ (the new shape),
         /tools/ and /learn/ (the four chips) have a new date, 6 Dec, and
         so do the three new pages.

- [ ] **43. Step 2.3: look on a real phone, then say "go live" (added 6
      Dec, step 2.3).**
      **A. Look at it on your phone.** The work is on the branch
      claude/quirky-hypatia-tmxl7p (item 15 says how to see a branch
      before it is live). Then:
      1. Open the **home page**. The first screen shows the headline, the
         round box and the four room tiles. Nothing slides sideways.
      2. Tap the box and type **zomato**: "Zomato is now Eternal", with a
         green ✓. Try **infosys**, **pf**, **byaj**, **zakaat**, **home
         loan** and **nisab**: each should show a right answer.
      3. Type a word nobody has, like **xyzzy**: "We don't have this yet.
         Ask me →". Tap it: /ask/ opens with your words in the question
         box.
      4. Tap **Search** in the bottom bar: /search/ opens. Open
         /search/?q=zakat: all the answers, grouped by room.
      5. Open **/start/** (the page for your Instagram bio): the logo, one
         line, big buttons, then your newest video.
      **B. Check the answers.** The one line each page shows in the box was
      copied from that page's own answer card. Read them once, in the
      table in the website chat's hand-over (or search for `pv-answer` in
      a page's `<head>`; the file `assets/data/answers.json` lists all
      of them). If one is wrong, say so: it is a wrong fact, and
      it goes in /corrections/.
      **C. Say "go live"** in the website chat. It merges the branch into
      main, and Cloudflare publishes the site within a minute or two.
      Nothing else to click.
      **D. When it is live, send the sitemap to Google again** (item 39,
      A). It now has /start/.
      **E. Add the link to your Instagram bio:** purevesting.com/start/
      (Instagram → Edit profile → Links → Add link).
      **F. Things the website chat decided for you. Say if you want any of
      them the other way:**
      1. **The season tile** (Ramadan) now sits under the four room tiles,
         not first, so Ramadan never pushes the rooms off the first
         screen. All its marker lines are unchanged.
      2. **The answers file is rebuilt by the page maker.** The monthly
         screener update re-runs it, so a new month's companies are in the
         box at once. If you edit a page's `pv-answer`, run
         `python3 scripts/build_site.py` (README.md, "How the one box
         works").
      3. **The honest strip's link** goes to /corrections/. The other two
         lines ("Every number has a source and a date", "We never hold
         your money") are plain text.
      4. **The box and the screener use different words for a company
         that is not on the list.** The box says "✗ Not on NSE's Shariah
         list" (your 2.3 brief); the screener says "✗ Not halal" in red
         (your change of 17 Nov, step 0.2-fix). Both say "✓ Halal" for a
         company that is on the list (the box adds "on NSE's Shariah
         list"). **Tell the website chat which words you want, in both
         places.** A company's source line ("Companies: NSE's Nifty500
         Shariah index, as of 30 October 2026") is under the box's answers.
      5. **Old names** (data/stock-names.csv) are the same 30 old names
         the screener already knows (in `screener/index.html`), each with
         the symbol the screener gives it; every symbol is among the 501
         companies. Add a line when NSE renames a company.
      6. **Search words** (data/search-words.csv) are exactly your 12. To
         add one, README.md says how. **"bima" finds nothing yet:** no page
         is about insurance, so the box offers "Ask me". It will find the
         page when one exists with the word "insurance".
      7. **Each page's short answer** was copied from its own answer card
         (the first words of the card, or the card's label and answer).
         Three are judgement calls: PPF says "The interest: Riba" (the
         card's one-word answer is too short on its own); digital gold says
         "Raises Shariah concerns"; the shares page says "Yes. How much
         depends" (the start of the card's line). The tool and hub
         pages (sign "none") say what the page does ("Your real loan
         cost"). Change any of them in the page's `pv-answer` line.
      8. **Branch name:** CLAUDE.md asks for a branch named after the step
         (step-2-3). This session was given claude/quirky-hypatia-tmxl7p, so
         the work is there.
      9. **The disclaimer page's answer** is "Education, not advice", so it
         shows in search results. Say if that counts as repeating the "not
         advice" line (CLAUDE.md, rule 7).

- [ ] **44. Step 2.5: look, read, decide (added 6 Dec, step 2.5).**
      **A. Look at the planner.** It is live: open
      purevesting.com/debt-planner/ (a branch preview is not needed any
      more).
      1. Open **/debt-planner/**. In Loan 1 pick **Credit card**, type
         **60000**, **42**, **3000**. Tap **Add another loan**, pick
         **Personal loan**: **200000**, **16**, **7000**. Tap it again,
         pick **Bike or car loan**: **80000**, **11**, **3500**. In
         "Extra I can pay each month" type **5000**.
      2. You see "Debt-free in October 2028" (that is what it says if you
         look in December 2026; the month moves with today's date), then
         "₹52,781 less interest" and "15 months sooner than paying only
         each loan's own payment". The order: Credit card (month 9),
         Personal loan (month 21), Bike or car loan (month 22). The last
         line says: "Interest still to pay: ₹55,857. With own payments
         only: ₹1,08,638."
      3. Now change the card's "Still owed" to **100000**. A red line
         shows under the card's boxes: "At this payment this loan never
         ends. The interest alone is ₹3,500 a month." The plan still ends
         (the last cards say month 26), because your ₹5,000 extra and the
         other loans' payments go to the card. The answer says so:
         "Paying only each loan's own payment, this does not end. This
         plan ends it by moving money between the loans."
      4. To see a plan that really never ends: open /debt-planner/ again
         (if your old numbers come back, tap **Clear my numbers**), type
         only one loan, **Credit card**, **100000**, **42**, **3000**, and
         leave the extra box empty. The answer says "This does not end",
         then "Do this instead: pay more than the interest on your Credit
         card, which is ₹3,500 a month. The extra box can do it." The red
         line shows under the card's boxes.
      5. Tap **Share**: the picture says "I made my plan to be debt-free"
         and shows no amount.
      6. On the home page tap the box and type **debt**: the planner
         comes first. Type **recovery agent**: /your-rights/.
      **B. Read /your-rights/ once, slowly.** Every rule comes from RBI's
      own pages, with RBI's date, and the Sources part (closed, at the
      bottom) has the links. Tell the website chat anything that reads
      wrong. It explains legal rules, so you may like a lawyer you trust
      to read it. Please also tap each RBI link in
      Sources once: the build machine could not open two of them
      (sachet.rbi.org.in and cms.rbi.org.in). Both addresses are written
      exactly as RBI's own pages give them.
      **C. Two things to decide.**
      1. **REMOVED 23 Dec 2026 (the check-up was dropped; the block is gone from the page).** ~~**The "go through it with me on a call" block** on the planner is
         switched off, inside comment marks, until the check-up page is
         live. Easiest: ask the website chat "switch on the call block".
         By hand: on github.com open **debt-planner/index.html** → the
         pencil → find "MAS: remove the comment marks" → delete that whole
         line and, a few lines below, the line that says only `-->` → in
         the block, change the button's address `/ask/` to the check-up
         page's address → **Commit changes**. "A family that has already
         missed payments never pays for a check-up." stays in the block.~~
      2. **/your-rights/ is not on /learn/.** It is in the "Loans & riba"
         list of the menu, on /riba/ and linked from the planner's "What
         next". Say if you want a card on /learn/ too.
      **D. Words I chose — say if you want any the other way.**
      (a) The brief's line "The loan with the highest rate costs you the
      most each month." is not true in rupees for your own example (the
      personal loan's ₹2,667 is more than the card's ₹2,100), so the page
      says "On the loan with the highest rate, each rupee you owe costs
      you the most every month." (b) RBI's list of lending apps is not an
      approval and RBI says it does not check it, so the page says "run
      by a lender RBI regulates" and links RBI's list. (c) RBI calls two
      kinds of lender "co-operative banks"; the house rule says never call
      a co-operative a bank, so the page says "co-operative lenders that
      RBI regulates". (d) Month 1 is the next month. The row of squares has
      one square a month up to 10 years, then one a year; the printed plan
      has tick boxes for 30 years, then "and so on". (e) Red is also used
      for "less interest" and "interest still to pay", because they are
      interest amounts. (f) A loan with no name is "Loan 1", "Loan 2"…
      (g) The call block's button points to /ask/ until the check-up page
      exists. (h) On /loan-calculator/ the planner is the second card of
      "What people do instead" (step 2.4 left room for it), not a separate
      "Do this instead" box. (i) The planner's words in the one box are
      "debt", "pay off loans", "credit card debt", "qarz" and a few more;
      it does not use "loan" or "home loan", so those still find the loan
      calculator first. (j) The planner's short answer in the box is "Your
      debt-free month" (a tool says what it works out); /your-rights/
      says "Contact you, politely", the first words of its answer card.
      (k) On a 360 × 640 phone the planner's gaps are a little tighter
      (site.css, section 45, part 7) so that the "less interest" line
      stays above the bottom bar.
      **E. Branch name:** CLAUDE.md asks for a branch named after the step
      (step-2-5). This session was given claude/tender-archimedes-t2yoc9,
      so the work was there. It is now one commit on main.
      **F. Send the sitemap to Google again** (item 39, A). It now has
      /debt-planner/ and /your-rights/.

- [ ] **45. The Riba Check result page: connect, look, decide (added 8
      Dec, the Riba Check).**
      **A. It is not live yet.** The work is on the branch
      claude/blissful-lamport-heebeu. Say "go live" and it goes to main;
      Cloudflare publishes it a minute later. CLAUDE.md asks for a branch
      named after the step; this session was given that name, so the work
      is there.
      **B. Plan link: done (20 Dec).** `planLink` is the Topmate plan
      link with RIBA49 already applied. `checkLink` (the ₹49 Riba Check)
      is the button on the new /riba-check/ page (20 Dec). The Plan + Call
      is now ₹300 for a 20-minute call, still hidden: when its Topmate
      product is ready, put its link in `callLink` and set
      `showCallOption: true`.
      **G. The full plan, ₹149 (added 11 Dec).** In Topmate:
      1. Make the "Loan & Riba Free Plan" service at ₹149, and a discount
         code **RIBA49** for ₹49 off, valid 7 days.
      2. In the service's "message after booking" (the confirmation note),
         paste this, with this week's code:
         "JazakAllah khair! Your plan code is NOOR1211. Go back to your Riba
         Check result page (the same link, or tap "Open my result again" in
         your PDF), scroll to "Already paid? Open your plan", type the code
         and tap "Open my plan". Lost your link? Write to
         salam@purevesting.com or WhatsApp 9440013753."
      3. Copy the service's link and put it in `planLink` (part B).
      4. The code NOOR1211 stays fixed (decided 20 Dec): no weekly change.
      5. To show the Plan + Call box again: `showCallOption: true`.
      **H. Send people straight to /plan/ (added 20 Dec, not live until
      "go live").** In Topmate, set the redirect after payment (or the link
      in the message after booking) to **https://purevesting.com/plan/**.
      On the same phone they used for their result, they only type the
      code. On another phone, /plan/ asks them to paste their result link.
      **C. Connect Tally.**
      1. Open your Riba Check form in Tally → its settings → **Redirect on
         completion**.
      2. Paste the **`#` link** from README.md (section "How the Riba Check
         result page works" → "What to paste in Tally"). It has all 57
         names (the form changed on 10 Dec: each loan is now four numbers:
         amount, EMI, years, start year), each with an empty `=`.
      3. After each `=`, type `@` and pick the question that holds that
         answer. README.md has a table of what each name holds. If the
         form has no such question, leave that `=` empty: the page counts
         it as nothing. A question nobody ticked comes through empty: also
         nothing. `cc_pay` and `mf_sh` must hold exactly the choice words
         listed in the README table.
      4. Your "monthly expenses" question should say **"not counting
         EMIs"**: the page takes the EMIs off itself, so an expense answer
         that already holds them counts them twice.
      5. Make one test submission with Asha's numbers (README.md) and
         check you land on the result page with her figures. If Tally
         sends you to the page but it says "We could not find your
         answers", Tally dropped the part after `#`: use the **`?` link**
         instead (same place in README.md). Both work the same; only
         the `#` one keeps the answers out of Cloudflare's address log.
         I could not test Tally from here.
      **D. Look at the page on your phone.** Open the test link (README.md,
      "The test link"). You should see: "Asha, here is your Riba Check", ₹1,52,177
      riba paid and ₹26,645 received in a year, ₹1,78,822 in all (24.8% of her
      yearly salary), EMI pressure 33% (medium), "Riba found in 3 of 5
      areas", "Where scholars differ" with the EPF, three policies and the
      chit fund, and "Interest you could save ₹10,20,425" (these drift a little each month:
      the page counts EMIs paid up to today). Tap **Download my
      report (PDF)**: one A4 page should be saved. Open the page in a
      private tab with no link: you get the friendly message.
      **E. Words and choices I made — say if you want any the other way.**
      (a) **Lights.** Red, amber and green are a coloured dot with a word
      beside it ("Riba found", "Scholars differ", "Clean"), not emoji
      (CLAUDE.md and README.md say no emoji). Red is now also used for the
      riba you pay, the "Riba found" light and the heavy end of the EMI
      pressure bar; amber for "Scholars differ", the riba you receive and the
      middle of the pressure bar. I wrote both into site.css (section 2)
      and README.md. The riba you receive is amber, not red, so no return
      is ever coloured red. (b) There are no rate boxes any more: the page
      works the rate out from amount, EMI and years, and uses the usual rate
      when the numbers do not fit. An empty "interest paid on savings" also
      means the usual rate. The start year is taken as June of that year;
      a missing, future or long-ago-ended start is taken as half way; an
      amount under ₹1,000 is read as lakhs; an education EMI of 0 means
      the yearly rate on the amount. (c) The
      brief said "Buy now pay later"; the house rule bans the word "buy",
      so the page says "Pay later (BNPL)". (d) A credit card is never counted in the
      EMI pressure. "Full bill every month" shows the card as clean. (e) **Your typical rates differ
      from /loan-calculator/'s buttons in two places:** personal loan 14%
      here, 13% there; car or bike 10% here, 9.5% there. I used the numbers
      in your brief. Say if the calculator should match. (f) "Bonds and debt
      funds 7%" is a typical rate for that kind of money, never the
      return of a named fund (CLAUDE.md: no fund return newer than 30 days).
      (g) The empty message ends with "Filled in the form and still see this?
      Write to salam@purevesting.com", because a person who paid needs a way
      out. (h) After the PDF is made, a link "Not there? Open it here"
      appears, for phones (the browser inside another app) that do not
      save the file by themselves. (i) /result/ never works offline:
      `sw.js` does not save it, on purpose. (j) The page tells other
      websites only "purevesting.com", never the full address (the setting
      `strict-origin`). I did not use `no-referrer`, which tells them
      nothing at all, because Cloudflare's visit counter needs the site's
      name. (k) The saving is worked out for the same number of months
      both ways, at most 360 (30 years).
      **F. Two things to decide.**
      1. **A line in /privacy/: done (22 Dec 2026).** The card "Riba
         Check" says it in MAS's own words, and nowhere else on the site.
         **Your part, when someone asks for deletion:** in Tally, open the
         form's submissions, delete theirs, and empty the Trash. If Tally
         also emails you each submission, delete that email too.
      2. **Links for the rates.** The page's closed Sources part lists every
         rate with its date, as "typical rates, set by Purevesting". The
         small-savings rates (PPF 7.1%, Sukanya Samriddhi 8.2%, post office
         7.7%) and the EPF's 8.25% have official sources. Send the links you
         want shown (or say "reuse the PPF page's link") and the website
         chat adds them to the Sources part. EPF's 8.25% is written
         nowhere else on the site, so please check it is still the rate.
      3. **The visit counter.** Cloudflare's counter runs on this page too
         (automatic setup adds it to every page). I read its script on 8 Dec
         2026 (version 2026.10.1): it cuts the `?` part and the `#` part off
         the address before it sends anything, so it never sees the answers;
         it only counts that /result/ was opened, which may help you see how
         many people reach the page. If you would rather it skipped this
         page, Cloudflare Web Analytics has "Rules" for which pages are
         measured. I could not see your dashboard, so I cannot give the
         clicks. This is your call; nothing here needs it.

- [ ] **45b. See which spot sells the Riba Check (added 22 Dec).** Once a
      week or so, open
      `https://purevesting.com/api/export?key=YOUR-KEY&table=counts` and
      look at the rows named `rck_visit` and `rck_tap`: the `page` column
      says which spot sent them. README.md, "How the Riba Check is
      advertised", explains each word. It needs item 46 done (the helper).

- [ ] **46. Step 2.7: set up the helper, then test it (added 8 Dec,
      step 2.7).** Seven jobs only you can do, in this order (job 7 is for the map, step 3.2). Each says what
      you should see when it worked. Cloudflare and Resend sometimes rename
      their menus: if a word below is not there, look for the word in
      brackets or one that looks the same. **Until you finish them, nothing
      is broken:** every page loads, and the Ask form keeps working the old
      way (Web3Forms, no automatic reply).
      **Start by saying "go live".** It is safe before the six jobs: the
      database is switched off, the human-check key is not pasted yet (so
      the form stays on Web3Forms), and the counting quietly does nothing.
      You need it first because the jobs below change files on github.com,
      and github.com shows the live version (`main`): until "go live", the
      new lines are not there to find. **The two example questions in People
      asked go live too** and visitors can see them on /asked/, in the Learn
      tile and in the search box until you delete them (part D). If you do
      not want that, say **"go live, delete the examples"** and the chat
      removes them first.
      **Once on your own computer:** install the page maker's one extra,
      because the checker needs it now (Windows: `py -m pip install -r
      requirements.txt`; Mac or Linux: `python3 -m pip install -r
      requirements.txt`). Without it your checker shows an ERROR that begins
      "Jinja2 is not installed".
      **1. Make the database (D1).**
      1. Open dash.cloudflare.com and sign in. In the left menu, open
         **Storage & databases** (some accounts say "Workers & Pages" →
         "D1"), then **D1 SQL database**, then **Create database**.
      2. Name it exactly **purevesting-helper**. Leave the location on
         automatic. Press **Create**. *You see the new database's page,
         with a "Database ID": a long code of letters, numbers and dashes.*
      3. Copy the ID (the copy button next to it).
      4. Open the **Console** tab. On github.com open the folder `worker`,
         the file `schema.sql`, press **Copy raw file** (the two squares).
         Paste it into the Console box and press **Execute**. *You see
         "Executed 3 queries" (or three green ticks). Under the **Tables**
         tab you see `questions`, `counts` and `ask_limits`.* It is safe to
         run twice.
      5. Switch the database on in the site's settings file. **Easiest:**
         send the ID to the website chat ("the D1 database ID is …"), and
         it does this step. **By hand:** on github.com open
         `wrangler.jsonc` → the pencil → find the seven lines that start
         with `// "d1_databases"` (the block under "The helper's database")
         → take the two slashes `//` off the start of each of those seven
         lines → replace `PASTE-THE-DATABASE-ID-HERE` with your ID, keeping
         the quote marks → **Commit changes**. **Do not** also add the
         database by hand in the Cloudflare dashboard (Bindings): the file
         does it, and a dashboard-only binding is removed at the next
         publish. A wrong ID makes Cloudflare refuse to publish, and the
         site keeps its last version: tell the chat.
      **2. Make the Turnstile widget (the free human-check).**
      1. In the Cloudflare left menu open **Turnstile** (it may be under
         "Application security"). Press **Add widget** (or "Add site").
      2. Name: **Purevesting Ask form**. Hostname: add **purevesting.com**.
         Widget mode: **Managed**. Press **Create**. *You see two keys: a
         "Site key" (public) and a "Secret key" (private).*
      3. Copy both keys somewhere safe. **Do not paste the Site key into
         the page yet:** that is the very last switch, at the end of job 4.
         Until then the form quietly stays on Web3Forms.
      4. The **Secret key** is for job 4. Never put it in a page or send it
         to the chat.
      **3. Make a Resend account and verify purevesting.com.**
      1. Open resend.com → **Sign up** (the free plan is enough: 100 emails
         a day, and one question uses two, so about 50 questions a day).
      2. Left menu → **Domains** → **Add Domain**. Type **purevesting.com**
         (the root domain, nothing in front). Pick the region nearest to
         India that is offered. Press **Add**.
      3. Resend shows a few DNS records (names like `resend._domainkey` and
         `send`). **Easiest:** press the button that signs in to Cloudflare
         ("Sign in to Cloudflare" / automatic setup), allow it, and it adds
         them for you. **By hand:** in Cloudflare open **purevesting.com**
         (not purevesting.in) → **DNS** → **Records** → **Add record**, once
         for each row Resend shows: the same Type, Name and Content; set the
         proxy to **DNS only** (grey cloud) on each. **Do not delete or
         change any record you already have** (your Zoho mail's MX and SPF
         records stay as they are: Resend's records are on its own `send`
         name and `resend._domainkey`, so they do not touch them).
      4. Back in Resend press **Verify DNS Records**. It can take a few
         minutes (up to about 15, sometimes longer). *The domain's status
         turns **Verified** (green).*
      5. Left menu → **API Keys** → **Create API Key**. Name:
         **purevesting-website**. Permission: **Sending access**. Domain:
         **purevesting.com**. Press **Add**. *You see the key once (it
         starts with `re_`).* Copy it now: it is not shown again.
      **4. Put the three secrets in Cloudflare.**
      1. Cloudflare → **Workers & Pages** → click **purevesting-website** →
         **Settings** → **Variables and Secrets** → **Add**.
      2. Type: **Secret**. Name `RESEND_API_KEY`, value: the key from job 3.
         Add. Then add `TURNSTILE_SECRET` (the Secret key from job 2), and
         `EXPORT_KEY`: make up a long password of **at least 16 letters and
         numbers** (for example four unrelated words with no spaces) and
         write it somewhere safe: it is the key to your export address.
      3. Press **Deploy** at the bottom. *The three names are listed, each
         with "Value encrypted".* Type the names exactly, with capital
         letters and underscores.
      4. **The last switch: paste the Turnstile Site key.** Send it to the
         website chat, or on github.com open `ask/index.html` → the pencil
         → press Ctrl+F and look for `PASTE-THE-TURNSTILE-SITE-KEY-HERE` →
         replace it with the Site key (job 2) → **Commit changes**. Wait a
         minute or two for the site to publish. Only now does the form move
         onto the helper. (Pasted too early, the form says "not working right
         now" and gives salam@: nothing is lost, but the visitor is
         disappointed.)
      **5. Send one test question from your phone.**
      1. On your phone open purevesting.com/ask/. Tap in the question box
         (the human check appears below the form). Write a test question,
         your first name, **your own email address**, tap a topic chip
         (for example **zakat**), wait a moment for the
         human check to finish, and tap **Send**.
      2. *You see "Sent. Look for my reply in your inbox."* Within a minute,
         *an email arrives at the address you typed: "Wa alaikum salam
         [your name]. Your question has reached me. …"* (look in spam the
         first time). *In salam@purevesting.com an email arrives with the
         topic in its subject, like "[zakat] New question from …".* Press
         **Reply** on it: the To line should be the address you typed. (Not
         tested here: Resend's "reply to" setting. If the To line is wrong,
         tell the chat.)
      3. If you see a red message instead, it says what to do and gives
         salam@. Then look in Resend (**Emails**: each send and its status)
         and in Cloudflare (**Workers & Pages** → purevesting-website →
         **Logs**), and tell the chat what you see.
      **6. Open the export address once.**
      1. On your computer open
         `https://purevesting.com/api/export?key=YOUR-EXPORT-KEY` (your key
         from job 4, in place of YOUR-EXPORT-KEY).
      2. *You see the test question as rows of text (or the browser offers
         to download `purevesting-questions.csv`): the columns id,
         asked_at_utc, topic, question, name, email, who, city, notified,
         replied.* Save it and open it in Google Sheets
         or Excel. Add `&table=counts` to the end to see the counts. *With
         a wrong key you see only "Not found".*
      **7. Switch on the map's two forms (step 3.2, added 23 Dec).** Do this
      after jobs 1 to 6 work. Until then a link to /ask/ stands in
      their place, and nothing is broken.
      1. **Three new tables.** Cloudflare → **Storage & databases** → **D1
         SQL database** → **purevesting-helper** → **Console**. On github.com
         open `worker/schema.sql`, press **Copy raw file**, paste it into the
         Console and press **Execute**. It is safe to run again: nothing is
         lost. *Under **Tables** you now also see `place_suggestions`,
         `place_reports` and `place_news`.*
      2. **One more password, `MAP_KEY`.** Make up a new long one: at least
         16 letters and numbers, not the same as `EXPORT_KEY`. In Cloudflare:
         **Workers & Pages** → **purevesting-website** → **Settings** →
         **Variables and Secrets** → **Add** → Type **Secret**, name
         `MAP_KEY`, your password → **Deploy**.
      3. **The same password on GitHub,** so the 3-month check can put its
         news in your monthly email. On github.com open
         **purevesting-website** → **Settings** → **Secrets and variables** →
         **Actions** → **New repository secret**. Name `MAP_KEY`, the same
         password → **Add secret**. (Never send it to the chat.)
      4. Tell the website chat: **"switch the map's forms on"**. The chat
         sets `MAP_FORMS_ON = True` in `scripts/build_site.py`, takes away
         the two comment marks around "The map's forms" on
         `privacy/index.html`, changes that page's two dates, runs the page
         maker and the tests, and waits for your "go live".
      5. **Test "Suggest a place".** On your phone open purevesting.com/map/,
         scroll to "Know a place we missed?", fill it in with a made-up
         place and tap **Suggest this place**. *You see "Sent. I check every
         place before it goes on the map."* In Cloudflare, **Console**, run
         `SELECT * FROM place_suggestions;` *You see your test.*
      6. **Test "Report a problem".** Open any place page, scroll to "Is
         something wrong here?", tap a reason, tap **Send report**. *You see
         "Sent. Thank you."* The place is still on the map: one report is
         not enough. Now do the same from a second internet: a friend's
         phone, or your phone on mobile data if the first was on Wi-Fi. *An
         email "[Map] Hidden: …" comes to salam@, and the place is gone from
         /map/.*
      7. **Show the place again:** README.md, "A place that is hidden".
      **A. Check these.** (a) Open any page with the internet off: pages
      still open (the helper is only for `/api/`). (b) Open /asked/: you
      see the two example questions, grouped under "Save & bank" and "Zakat
      & giving". (c) In Resend, **Emails** shows both sends as delivered.
      **B. Say what the automatic reply should say.** It is in
      `worker/auto-reply.txt` (README.md, "The helper"). The first version
      is yours, word for word, with a subject line "Your question has
      reached me" added, and `[name]` for the first name. If a person gave
      no name, it says "Wa alaikum salam." with no name.
      **C. Things to decide / words I chose — say if you want any the
      other way.** (a) **The 12 months.** You asked for "delete after 12 months" and
      /privacy/ says "up to 12 months". The clean-up runs only once a month, so
      with a 12-month cut-off a question could stay up to 13 months, and
      that would be untrue. So I set the cut-off to **11 months**
      (`KEEP_MONTHS` in `worker/index.js`): nothing is ever kept longer than
      12. Say if you want it the other way. (b) The counts export is `&table=counts` on the same address.
      (c) "Tell me when it exists" (on the NPS page) is counted as
      `want_this` only, not also as `join_tap`, though it goes to /join/.
      (d) Share is counted when the Share button is tapped, not again when
      "Share the picture" is tapped in the panel. (e) Counts and question
      dates are in UTC: India is 5 hours 30 minutes ahead. (f) CLAUDE.md,
      "Never" rule 6, lists what is allowed today (Cloudflare's visit
      counter, Beehiiv, YouTube thumbnails). **Cloudflare Turnstile is new
      on /ask/** and is not on that list. I used your brief as the OK and did
      not edit CLAUDE.md; say if you want the list changed. (g) `assets/
      site.css` was edited (section 20: the topic chips, ticks and human
      check), which was not on your file list. (h) On /ask/: "I am…" may stay empty (so the
      question can be sent without answering it); the email is now needed in the Web3Forms fallback too; the
      sentence that said how a question may be used moved to /privacy/; the
      Web3Forms fallback has no automatic reply. (i) People asked is a tile
      on /learn/ only (as you asked). It is **not** in the Learn menu; that
      is one line in `partials/header.html` if you want it. (j) A People
      asked line must have at least one link, and the question is at most
      80 letters (the one box's limit); the answer's Sources part points to
      the linked pages, where the proof is. (k) The two example rows are
      marked noindex and left out of `sitemap.xml`; a made page is never
      deleted by the page maker, so deleting a row needs its folder deleted
      too (README.md, "People asked"). (l) The one box finds a People asked
      question by its words and by "asked", and ranks it below the real page
      on the same topic. (m) `sw.js` is now `v9`: the helper's addresses are
      never kept on a phone. (n) CLAUDE.md asks for a branch named after the
      step (step-2-7). This session was given claude/quirky-wozniak-qyghc6,
      so the work is there.
      **D. Delete the two example questions** (any time after "go live";
      before, if you said "go live, delete the examples"): open
      `data/asked.csv` on github.com, delete the two lines that start
      `example-` (their question says "EXAMPLE — delete"), and ask the
      website chat to delete `asked/example-epf/` and
      `asked/example-gold-coins/` and run the page maker. (Until then they
      are hidden from Google and left out of `sitemap.xml`, but visitors
      can still see them.) To add a real answered question later:
      README.md, "People asked". Edit the CSV in Google Sheets, on
      github.com, or in Excel with **Save as → CSV UTF-8** (a plain "CSV"
      save breaks the "—" and stops the page maker).
      **E. Send the sitemap to Google again** (item 39, A). It now has
      /asked/.

- [ ] **47. Step 2.8: the trust pages. Look, check three words, fill three blanks (added 8 Dec, step 2.8).**
      (Items 45 and 46 belong to the Riba Check page and to step 2.7.)
      **A. Look.** After you say "go live":
      1. Open purevesting.com/how-we-work/. Three cards. Tap "Try it on
         Nisab today", then tap a figure with a dotted line under it: its
         source opens right there.
      2. Open /official/. The last thing on it is a tile, "How does
         Purevesting work?".
      3. Open any page and look at the footer: "How we work" is after
         "About".
      4. On the home page tap the box and type **how we work**: the page
         comes first.
      5. Open /about/. It looks the same as before. "My own road" is
         switched off until you fill it (C, below).
      **B. Check these three words are true. Say if you want any changed.**
      1. **"How we earn" is left out (your choice, 9 Dec).** I first wrote
         "nothing yet". Then I saw the ₹49 Riba Check is on main, so that
         would be false. The card is ready inside comment marks: "How we
         earn: only the Riba Check. The person who buys it pays for it. No
         ads. No paid listings. No commission from anyone we mention." I
         looked: no link on the site carries a referral code. If you earn
         from YouTube, or anything else you would count, tell me and I
         change the words. To switch it on, see C3.
      2. ~~"We give no buy or sell advice" and "We give no ruling of our
         own."~~ Both went in step 2.9 (23 Dec 2026).
      3. **"Every number has a source and a date."** A tool's own answer
         (the zakat calculator's amount, for one) is a sum of your numbers
         and has no source. The card says to tap a number "with a dotted
         line under it", which is true. Say if you want the headline
         softer.
      **C. Three blanks, switched off until they are true.** Easiest: tell
      the website chat, for example "switch on My own road: [your three
      lines], 40%, December 2026". By hand, on github.com:
      1. **"My own road" on /about/.** Open **about/index.html** → the
         pencil → press Ctrl+F and find **My own road**. (a) Write your own
         words over the three lines that start with `[..]`: why you
         started, what you could not find, what you do now. One true
         sentence each. (b) In the bar, change `--to: 0` to your number (40
         for 40%), change `[..]%` to the same number, change `[Month Year]`
         to the month (December 2026) and `YYYY-MM` to the same month as
         numbers (2026-12). (c) Delete the line that starts `<!-- MAS:
         remove the comment marks` and, a few lines below, the line that
         says only `-->`. (d) Near the top change `"dateModified"` to
         today's date. → **Commit changes**. Then open **sitemap.xml**, find
         the /about/ line and change its date the same way. No rupee
         amount, unless you decide to add one.
      2. **Card 4, "Who checks us".** Only when a scholar has really
         reviewed the zakat method. Open **how-we-work/index.html** →
         pencil → Ctrl+F **WHO CHECKS US**. Under it: replace `[DATE]` with
         the date (like 12 January 2027), delete the line that starts
         `<!-- MAS: remove the comment marks only when a scholar` and the
         line `-->` just under the card. Never name the scholar. Change
         `"dateModified"` and the sitemap date. Until then it stays off,
         and that is right.
      3. **Card 3, "How we earn".** When you have checked its words are
         true. Open **how-we-work/index.html** → Ctrl+F **HOW WE EARN**.
         Delete the line that starts `<!-- MAS: remove the comment marks
         when you have checked` and the line `-->` under the card. Change
         `"dateModified"` and the sitemap date.
      **D. What I decided. Say if you want any the other way.** (a) **Phase 2 is
      finished (23 Dec 2026):** step 2.6 (the check-up page) was dropped by you, and step 2.7
      is live. (b) The page ends with the
      "Is it really us?" tile and the Ask line, and no Join line, because it
      is not an article. (c) "My own road" is a blue band under the first
      part, so the page keeps its rhythm (cream, blue, cream, blue, cream).
      Its three lines are blanks: I do not know why you started, and I did
      not guess. (d) /about/'s date did not move, because nothing a visitor
      sees changed yet. /official/'s date is 8 Dec 2026. (e) I did not add
      "How we work" to the menu or to /learn/ (you asked for the footer
      only). Say if you want it in the Learn list. (f) `sw.js` stays v8.
      (g) The link picture's small label says "Trust".
      **E. Merge warning.** The step 2.6 branch
      (claude/tender-archimedes-t2yoc9) also changes README.md, TODO.md,
      sitemap.xml, the footer, /about/ and /official/. Whichever goes live
      second will meet conflicts in those files. Ask the website chat to
      merge them: do not do it by hand.
      **F. Send the sitemap to Google again** (item 39, A). It now has
      /how-we-work/.
- [ ] **48. The install popup and notifications: set up, test on your own
      phone, decide (added 9 Dec 2026).** Built and tested; waits for your
      "go live". **Until job 2 is done nothing changes for visitors except
      the words on /app/ and /privacy/:** no card shows and the
      Notifications box on /app/ stays hidden, because the helper says
      "not set up" and the site then offers nothing. (The install card
      does not need the helper: it starts working the moment the site is
      live.) Notifications need only the database of item 46, job 1. They do
      **not** need Resend or Turnstile (item 46, jobs 2 and 3).
      **1. Say "go live"** (after item 46, job 1, if you want notifications
      the same day). The two example questions in People asked go live too,
      as item 46 says.
      **2. Make the two keys and put them in Cloudflare** (10 minutes, once).
      1. **Make the keys.** On your computer, open a terminal in the
         purevesting-website folder (the one you use for `node --test
         tests/`) and type  `node scripts/make-push-keys.js`  and press
         Enter. *You see two names with a long line of letters under each:
         VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.* **No Node?** Open any web
         page in Chrome, press F12, open **Console**, paste the one line
         that is in the top comment of `scripts/make-push-keys.js` and press
         Enter (Chrome may ask you to type "allow pasting" first). It prints
         the same two lines. Keep that window open for the next step.
         **The private key is a secret: never put it in a page, in GitHub or
         in the chat.**
      2. Cloudflare → **Workers & Pages** → **purevesting-website** →
         **Settings** → **Variables and Secrets** → **Add**. Type:
         **Secret**. Name `VAPID_PUBLIC_KEY`, value: the first line. **Add.**
         Again: Type **Secret**, name `VAPID_PRIVATE_KEY`, value: the second
         line. Type the names exactly, with capital letters and underscores.
      3. Press **Deploy** at the bottom. *The two names are listed, each
         with "Value encrypted".* Then close the terminal or the Console.
         **Do not run the key maker a second time** while notifications work:
         a new pair would end everyone's notifications and each person would
         have to turn them on again.
      4. **Add the two new tables to the database** (only if you made the
         database before 9 Dec; if you made it after, `schema.sql` already
         has them). Cloudflare → **Storage & databases** → **D1 SQL
         database** → **purevesting-helper** → **Console**. On github.com
         open the folder `worker`, the file `schema.sql`, press **Copy raw
         file**, paste it all into the Console and press **Execute**. It is
         safe to run again. *Under **Tables** you now also see
         `push_subscriptions` and `push_sends`.*
      **3. Test on your own phone** (about 10 minutes). Do the Android part,
      the iPhone part, or both, whichever phones you have.
      *Android (Chrome):*
      1. Open purevesting.com. Open two or three pages and read the third
         one down to the end (a page you have not opened before). **Nothing
         should appear when a page opens.** After about 12 seconds of
         reading and scrolling, a white card slides up: "Install the
         Purevesting app", with **Install** and **Not now**.
      2. Tap **Install**. Chrome asks "Install app?": tap Install. The icon
         is on your home screen.
      3. Open the app from the home screen. Read a few pages. After a
         while a second card: "Get a short note when there's something to
         read". Tap **Turn on**. Your phone asks "Allow Purevesting to send
         you notifications?": tap **Allow**. *Within seconds a notification
         arrives: "You're in".* Tap it: the app opens on /app/
         at "Notifications", which says **On**.
      4. On /app/ tap **Turn off notifications**. It says **Off**. (Do this
         once to see it work, then turn them on again for job 4.)
      *iPhone (iOS 16.4 or newer; iPad too):*
      1. Open purevesting.com in **Safari**. After the same few pages and a
         bit of scrolling, a card appears: "Add Purevesting to your Home
         Screen", with three steps. (The card says nothing about
         notifications here: Apple allows them only inside the Home Screen
         app.) Follow the steps: Share → Add to Home Screen → Add.
      2. Open **Purevesting from your Home Screen** (not from Safari). Open
         /app/ and scroll to **Notifications**: it shows **Off** and a
         **Turn on notifications** button. Tap it. iPhone asks "Allow
         notifications?": tap **Allow**. *"You're in" arrives
         within seconds.* (A card offering it may also appear after a few
         pages; either works.)
      3. If nothing arrives: in the iPhone's **Settings** → **Notifications**
         → **Purevesting**, check that notifications are Allowed and the
         Focus mode is not hiding them.
      *Then, on either phone, send yourself a real scheduled note:*
      1. On github.com open `worker/notifications.txt`, press the pencil,
         go to the bottom and add (with the time **10 minutes from now**,
         in India time, between 08:00 and 22:00, and not Friday 12:00 to
         14:30):
         `When:  2026-12-10 14:20` / `Title: Test note` / `Text:  Testing
         my first scheduled note.` / `Open:  /zakat/nisab-today/`
         (each on its own line; use today's date and your own time, not
         the example's). **Commit changes.**
      2. Wait for the site to publish (a minute or two). *At the time you
         wrote, within a minute, the note arrives. Tap it: the app opens on
         Nisab today.*
      3. Delete those four lines afterwards (Commit again), so the test
         note is not in the file for ever. (It is sent only once, whatever
         you do.)
      **4. Check it was counted.** Open
      `https://purevesting.com/api/export?key=YOUR-EXPORT-KEY&table=push`.
      *The first line says 1 phone (or 2, if you tried both phones) on the
      list; the next line is your test note, 1 sent, 0 gone, 0 failed.* Add
      `&table=counts`: you see `install_shown`, `notify_shown`,
      `notify_on` and `notify_open`.
      **5. Decide, then write the first month.** README.md, "Install popup
      and notifications", gives my suggestion: **at most one a day; start
      with three a week at 9:30 pm India time; move to five a week only if
      few people turn off.** Say if you want it another way. Then add the
      first month of notes to `worker/notifications.txt` (the file explains
      itself at the top), run `python3 scripts/check_site.py` if you can
      (it stops times, words and pages that are not allowed), and Commit.
      **6. Read the new words once.** /privacy/ has a new card ("Notifications,
      if you turn them on") and a sentence under "Counting what is used" and
      "Pages saved on your phone". /app/ has a Notifications section, and
      the card that said "It asks for nothing … not … notifications" now says
      "It asks for very little … Notifications only if you turn them on".
      Tell the chat if any word is not yours.
      **Things I decided for you, and why** (say if you want any the other
      way): (a) The cards promise "no more than one a day", and the checker
      refuses two on one day; you asked for 1 to 2 a day and I recommend 1.
      (b) The notification card comes only after the install card has had
      its turn, and never inside Instagram, YouTube or other apps' own
      browsers, which can do neither. (c) The notification card is shown on
      computers too, in the bottom right corner. (d) A welcome note goes out
      the moment someone turns notifications on; it proves it works. Its
      words are `WELCOME` in `worker/index.js`. (e) I did not add a
      "Notifications" link to the menu or the footer: the way to turn them
      off is /app/ (linked from the welcome note and /privacy/). Say if you
      want a menu line. (f) CLAUDE.md, "Never" rule 6, lists what is
      allowed today. Notifications go through the push services of Google,
      Apple and Mozilla: no code from them loads on any page, but the phone
      makers do deliver the notes. I did not edit CLAUDE.md; say if you want
      the list changed. (g) The 12-second and 60%-scroll "good moment", the
      14 and 45 day waits and the 3-day gap are my choices: they are
      `SETTINGS` at the top of `assets/app-prompts.js`. (h) **Not tested
      here:** a real delivery through Google's, Apple's or Mozilla's push
      service, and the real install on a real phone. That is job 3.
- [ ] **49. Try the new map on your phone (step 3.6, 24 Dec 2026).** It is
      live since 24 Dec, but hidden.
      1. Open purevesting.com/map/. Tap each building, type a city, and open
         one place.
      2. When everybody may see it, say "show the map" (section 0a).
- [ ] **50. The missing list: three things to know (added 22 Dec).** None of
      the six missing things was confirmed to exist.
      (a) One life insurer's ULIP uses a Shariah-certified fund, but its own
      note says the insurance part is ordinary insurance. So it is not
      takaful, and the page still says there is none.
      (b) An old pension fund was called Shariah-certified around 2009. I
      found no certificate for today. So the pension card speaks only
      about NPS.
      (c) Two cards (the home loan and the credit card) rest on guides
      written by others and on my own search, because no official list
      exists. That is why they say "We searched and found…".

- [ ] **51. Step 3.4: test three links on your phone (added 22 Dec, step
      3.4).**
      1. On /is-it-registered/, tap these three and see that each opens
         (they did not answer the website chat's computer): **National
         Cooperative Database** (cooperatives.gov.in), **RBI's Sachet
         website** (sachet.rbi.org.in) and **Open the website**
         (cybercrime.gov.in). Tell the chat if one does not.
      2. Tap **Call 1930 now**: your phone should show 1930, ready to
         dial. Do not press call.

- [ ] **52. Step 3.2: look at the map's two new links, and run the check once
      (added 23 Dec).**
      1. On your phone open purevesting.com/map/ and scroll to "Know a place
         we missed?". Tap **Tell me about it**: /ask/ opens.
      2. Open one place, scroll to "Is something wrong here?" and tap **Tell
         me what is wrong**: /ask/ opens.
      3. Run the 3-month check once by hand, because it has never run on
         GitHub: github.com → **purevesting-website** → **Actions** → **The
         halal map's 3-month check** → **Run workflow** → **Run workflow**.
         *After about 3 minutes you see a green tick. If a list did not
         open, an issue (and so an email) names the places it could not look
         up.* A red cross: tell the website chat.
      4. The two forms wait for item 46, job 7.

- [x] ~~**53. The new look: say yes or no (added 23 Dec).**~~ DONE by MAS,
      23 Dec 2026: he said "publish". The new home page and the shared
      fixes for all 63 pages are live.

      Good to know: (a) the pictures people see when a link is shared
      (`assets/og/`) still have the old cream and dark green look; they
      can be made again in a later step. (b) In the full plan's PDF, the
      green box in the loan table touches the date beside it. It was so
      before the new look too.

- [x] ~~**54. The seven zakat pages in the new look: say yes or no (added
      23 Dec).**~~ DONE by MAS, 23 Dec 2026: he said "yes, publish". They
      are live, and ticked in REDESIGN.md.

- [x] ~~**55. The Riba Check and sign-up pages in the new look: say yes or no
      (added 23 Dec).**~~ DONE by MAS, 23 Dec 2026: he said "publish". The
      five pages are live, and ticked in REDESIGN.md.

- [x] ~~**56. The six calculator pages in the new look: say yes or no (added
      23 Dec).**~~ DONE by MAS, 23 Dec 2026: he said "yes, publish". The
      six pages are live, and ticked in REDESIGN.md.

- [x] ~~**57. The five stock and fund pages in the new look: say yes or no
      (added 23 Dec).**~~ DONE by MAS, 23 Dec 2026: he said "yes, publish".
      The five pages are live, and ticked in REDESIGN.md.

- [x] ~~**58. The seven savings pages in the new look: say yes or no (added
      23 Dec).**~~ DONE by MAS, 23 Dec 2026: he said "yes, publish". The
      seven pages are live, and ticked in REDESIGN.md.

- [x] ~~**59. The five loans and banking pages in the new look: say yes or
      no (added 23 Dec).**~~ DONE by MAS, 23 Dec 2026: he said "yes,
      publish". The five pages are live, and ticked in REDESIGN.md.

- [x] ~~**60. The last 27 pages in the new look: say yes or no (added 23
      Dec).**~~ DONE by MAS, 23 Dec 2026: he said "Yes publish". The 27
      pages are live, and ticked in REDESIGN.md. All 63 pages now have the
      new look.

---

- [ ] **54. Step 2.9: bare minimum caution (added 23 Dec 2026).**
      1. ~~Say what should come back.~~ DONE 23 Dec 2026. MAS brought back
         three lines: "I never ask for money by email" in the automatic
         reply, "Will you ask for my bank details?" on /riba-check/, and
         "estimates", once, on /result/. Everything else stays out.
      2. **Old questions.** People who asked before this step could say no to
         being shown on the site. If the email or the export of an old
         question does not say yes to that, answer it only by email.
      3. **The law on personal data.** India's DPDP Act has its main duties
         from about May 2027, as far as I know. Ask the chat to check in
         March 2027 whether the Ask form needs one line for it.

## 0a. Show the map — how to switch it on

Hidden by MAS on 23 Dec 2026. (On the night of 23 Dec another chat switched it on
and put it live. On 24 Dec, step 3.6, MAS asked to keep it hidden until he
says "show the map", so that change was undone.) The pages are live, but only
somebody who types the address finds them. When MAS says **"show the map"**, do all of
these steps, in this order, then hand over and wait for "go live".

**1. The switch.** In `scripts/build_site.py`, change
`SHOW_THE_MAP = False` to `SHOW_THE_MAP = True`. This takes off noindex and
puts every map page in `sitemap.xml` and in the search box, with the six
answers of the missing list.

**2. The menu.** In `partials/header.html`, add two lines.
Under `<a href="/instruments/">All of them, checked</a>`:

```html
          <a href="/map/">The halal map: places near you</a>
```

Under `<a href="/debt-planner/">Debt planner</a>` in the **Tools** list
(just above "Install the app"):

```html
          <a href="/map/">The halal map</a>
```

**3. The two tiles.** The same tile goes on two pages. On
`save/index.html`: the last tile, right after "How does an interest-free
cooperative work?". On
`tools/index.html`: right before the tile "Purevesting on my phone".
(Since 23 Dec 2026 the tiles on `save/index.html` have small drawings: there,
copy the tile above it and change its address, its words and its drawing.)

```html
        <a class="tile" href="/map/">
          <span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>
          <span class="tile-question">Is there a halal place near me?</span>
          <span class="tile-name">The halal map: save, borrow, give</span>
          <svg class="tile-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </a>
```

**4. Google's list on the same two pages** (the block near the top with
`"@type": "ListItem"`). Add this item. On `save/index.html` it is the last
one, position 10. On `tools/index.html` it is position 9, before "Install the
app", which becomes 10. Put a comma between two items.

```json
          {
            "@type": "ListItem",
            "position": 10,
            "name": "The halal map of India",
            "url": "https://purevesting.com/map/"
          }
```

**5. The app, so the map opens in flight mode.** In `sw.js`: raise VERSION by
one (v11 becomes v12). Under the line that starts `var DEBT_URL`, add
`var MAP_URL = '/map/';`. Add `MAP_URL,` after `DEBT_URL,` in **both** lists
(PRECACHE and PRECACHE_PAGES). In PRECACHE, above
`'/assets/tools/answer-box.js',`, add:

```js
  '/assets/calc/map.js',
  '/assets/tools/map-page.js',
```

In the last test of `tests/sw-push.test.js`, change `v11` to the new number
(two places).

**6. The three safety pages (step 3.4).** Their links to the map are kept
here, not in the pages. Add all three:

(a) `halal-bank-india/index.html`, "What exists instead": on the card
"Interest-free cooperatives", change the address
`/save/how-a-cooperative-works/` to `/map/`.

(b) The same page: right under the comment "WHAT IS STILL MISSING", add:

```html
      <a class="tile next-tool" href="/map/missing/">
        <span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" stroke-dasharray="3 3"/><path d="M12 8v4.5M12 16h.01"/></svg></span>
        <span class="tile-text">
          <span class="tile-question">What is still missing in India?</span>
          <span class="tile-name">The halal options that do not exist yet</span>
        </span>
        <svg class="tile-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </a>
```

(c) `save/how-a-cooperative-works/index.html`, near the end: right above the
tile "Is it real? Check in three minutes", add:

```html
      <a class="tile next-tool" href="/map/">
        <span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg></span>
        <span class="tile-text">
          <span class="tile-question">Find one near you</span>
          <span class="tile-name">The halal map: save, borrow, give</span>
        </span>
        <svg class="tile-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </a>
```

**7. Finish.** Run `python3 scripts/build_site.py`, then
`node --test tests/`, then `python3 scripts/check_site.py`. The tests know
the switch: no other test needs a change. Then take "Hidden for now" out of
README.md (two places; the `sw.js` row there also gets the new version
number), and tick this section off.

---

## 0b. Monthly to-do — and the other jobs that repeat

Jobs that never finish, because the data or the videos keep changing.
Each one says what to send or change, and where.

### By itself — nothing to do

- [ ] **The halal map's 3-month check: automatic (since step 3.2).** GitHub
      runs `.github/workflows/check-places.yml` on 5 January, April, July
      and October. It looks every place up again and hides a place that has
      left its official list. If something changed, or a list did not open,
      it opens an issue on GitHub, and you get an email. It never adds a
      place and never shows a hidden one again. **Only if** the issue "The
      map's 3-month check did not run" appears: ask the website chat to fix
      it. By hand: "run the places check".

- [ ] **Ramadan: banner on about two weeks before, rates daily, banner off
      after Eid — automatic (since step 1.4; MAS: "I don't want to come
      again").** GitHub runs `.github/workflows/season-switch.yml` every
      morning at 9:37 in India. It runs `scripts/season_switch.py`,
      which switches the season banner (home page, /tools/, /learn/) and
      the home page's zakat tile ON about two weeks before Ramadan and
      OFF two days after the expected Eid: for Ramadan 2027, on 25
      January 2027 and off 12 March 2027; the dates up to 2031 are at the
      top of the script. **Rates daily:** the gold and silver rates
      already update by themselves (the next item). The exact lines it
      changes: in `index.html`, `tools/index.html` and
      `learn/index.html`, the line `<!--` just under
      `<!-- SEASON BANNER START -->` and the line `-->` just above
      `<!-- SEASON BANNER END -->` (removed = on, put back = off); in
      `index.html` the same two lines around the SEASON TILE block. It
      then runs the checker and the tests and publishes. **Only if** an
      issue "The Ramadan switch did not run" appears on GitHub (you get an
      email): ask the website chat to fix it. **Before the end of 2031:**
      ask the website chat to add the next years' dates. **The /join/
      line** "Join and get the zakat checklist." is not switched yet: it
      needs the checklist link in the Beehiiv welcome email first
      (section 0, item 38); then ask the website chat to add it to the
      switch (one `#` in the script).

- [ ] **The gold and silver rate: automatic, every morning after a
      working day (since 21 Nov 2026, step 1.1; MAS: "I don't want to run
      anything").** GitHub runs `.github/workflows/update-prices.yml`
      Tuesday to Saturday at 8:47 in India: it reads IBJA's newest PM
      rates (gold 999, 916, 750, 585; silver 999), rewrites
      `assets/data/prices.json` and every nisab figure (on
      /zakat/nisab-today/ and, since step 1.2, /zakat-calculator/), runs
      the checker and the tests, and publishes if anything changed. That
      also covers
      Ramadan (no separate daily job needed). **Only if** an issue "The
      gold and silver rate did not update" appears on GitHub (you get an
      email): ask the website chat to fix it; the page keeps the last
      rates and their date meanwhile. How it works, and the by-hand
      command for the website chat: README.md, "The gold and silver rate
      updates itself". First run: see section 0, item 32.

### Every month

- [ ] **The halal map: look into the suggestions and the reports (since step
      3.2; starts when the forms are on).** The email "[Map] Last month on
      the halal map" comes on the 1st. If it has a new suggestion or a
      hidden place: in Cloudflare → **D1** → **purevesting-helper** →
      **Console**, run
      `SELECT id, name, city, contact, reg_no FROM place_suggestions WHERE done = 0;`
      Send the rows to the website chat: "research these places". The chat
      checks each one, puts the good ones on a branch, and waits for your
      "go live". Then mark them as done:
      `UPDATE place_suggestions SET done = 1 WHERE id IN (1, 2);` with the
      ids you sent. A hidden place: README.md, "A place that is hidden".
      Once the autopilot exists (step 1.6), it does this job.

- [ ] **Write next month's notifications (since 9 Dec 2026).** MAS does
      not write them: ask the chat ("write next month's notifications") and
      it adds them to `worker/notifications.txt` (four lines each: When,
      Title, Text, Open; the file explains itself at the top). The first 12
      (12 Dec 2026 to 6 Jan 2027) are written; ask again around 1 January. My suggestion: three a week at 21:30, never more
      than one a day. Run `python3 scripts/check_site.py` first if you can.
      Then look at `https://purevesting.com/api/export?key=YOUR-EXPORT-KEY&table=push`:
      how many phones are on the list and how many each message reached; and
      `&table=counts`: `notify_off` going up on the days you sent more is
      the sign to send fewer.
- [ ] **Look at the questions and the counts (since step 2.7).** Open
      `https://purevesting.com/api/export?key=YOUR-EXPORT-KEY` (and add
      `&table=counts`), paste both into your own sheet. Check the column
      `notified`: a "NO" means an email to you did not go, so look in
      Resend (**Emails**) for why. A "NO" in `replied` means the person got
      no automatic reply: write to them yourself. The monthly clean-up
      deletes questions older than 11 months by itself on the 1st.
- [ ] **Answer every question within 48 hours (since step 2.7).** It is the
      promise in the automatic reply. Add the good ones, rewritten with no
      names, to `data/asked.csv` (README.md, "People asked").
- [ ] **First week of the month: update the bar on /about/ (since step
      2.8, 8 Dec 2026).** The bar "My loans: [..]% paid" under "My own
      road". Only after you have switched that part on (section 0, item
      47, C1); until then there is nothing to update. Open
      **about/index.html** → pencil → Ctrl+F **My loans**. Change three
      things: the number in `--to: 40`, the same number in the words ("40%
      paid"), and the month in the "Updated" line (the words and the
      `datetime`, like 2026-12). Because a number changed, also change
      `"dateModified"` near the top and the /about/ date in `sitemap.xml`
      to the same day (README.md, "How to change a number", step 4). No
      rupee amounts, unless you decide to add them. Easiest: tell the
      website chat "update my loan bar to 45%". (README.md, "How
      /how-we-work/ and "My own road" are kept true".)

- [ ] **New video? One line in `videos/list.js` (since 24 Oct).** Every
      time a video goes up, add a line at the TOP of that file: the link,
      a `|`, the title, a `|`, then its room: riba, save, invest or zakat
      (the top of the file shows an example). The
      home page shows the newest three, and /videos/ shows every one —
      nothing else to change. To feature an older video on the home page,
      move its line to the top. The list was filled on 24 Oct with the 15
      newest uploads from the channel's feed plus two older ones; videos
      older than that can be added at the bottom. DONE up to 17 Nov 2026
      (step 0.4): seven Shorts added, the newest from 17 Nov ("Pakistan
      khatam ho gya…"). The channel's public feed lists its 15 newest
      uploads: youtube.com/feeds/videos.xml?channel_id=UCY_rjMlDGOAXyhC-aC_aQCA.
      **Next due:** the first video after 17 Nov. If a new
      video fits a page's topic, ask the website chat to put it near the
      top of that page too (as on NPS and digital gold). **Since 17 Nov
      (step 0.3):** put purevesting.com/join in its pinned comment and in
      the first line of its description (section 0, item 23).
- [ ] **NSE factsheet figures.** NSE replaces its factsheets at the same web
      address at the start of each month. DONE for 30 October 2026 (17 Nov
      2026, step 0.4): 204 of the 501 companies pass, the same count as on
      30 September, but six companies left the Shariah index and six
      joined, and the weights changed. **Next due:** the November
      factsheets (dated the last trading day of November 2026), once NSE
      puts them up in early December. Each month,
      from the two factsheets (Nifty500 Shariah at
      niftyindices.com/Factsheet/Factsheet_Nifty500_Shariah.pdf, and Nifty
      500 at niftyindices.com/Factsheet/ind_nifty_500.pdf), update (changed
      6 Nov, part 2):
      - home page: the og:description (it quotes the count), and the date
        in the Sources part at the bottom.
        The big 204, the 501, the squares and the date in the search box
        are rewritten by the screener update (last item);
      - /halal-stocks/ (the "by market value" switch lives here since
        6 Nov): the date in the blue answer box and the sentence in its
        `data-share-text` ("Download as image" writes it), the two big
        figures in the same box (40.7% = count ÷ companies; 31.1% = Infosys's weight in the Nifty 500 ÷ its weight in
        the Shariah index), VALUE_SQUARES in the script at the bottom of the
        page (31.1% × number of squares, rounded: 156 for 30 Oct 2026) and
        the comment above it, the financial services figures
        (two streets: change each number and the `--to` in its style), every
        "as of" date (the Sources part at the bottom has them), the meta and
        og:title, and the page's "Last updated" date and dateModified;
      - methodology page: the "204" mentions and the month beside them
        ("at the end of October 2026"), the sector chart (each
        bar: its figure, and `--to` = its share ÷ the biggest share × 100,
        as the comment above the chart says; the five biggest sectors stay
        biggest first, and "the other eleven sectors combined" is the other
        eleven added up), the three folded lines under the chart (financial
        services, power, and the four IT companies in the index's top ten
        added up: 15.84% for 30 Oct 2026), and in the Sources part, the
        date and what the printed weights add up to (100.02% for 30 Oct
        2026), then the page's "Last updated" date and dateModified (since
        17 Nov 2026, step 0.4: the cards and the total were missing from
        this list);
      - the preview images don't show the count, so they never need
        remaking for this.
      - **the screener**: in the website chat, say "run the screener
        update". It runs `python3 scripts/update_screener.py`, which
        downloads NSE's three lists and rewrites /screener/ and the home
        page's search box with the new date (including the date in the
        screener's Sources part) and, since 6 Nov, redraws the squares —
        one per company, A to Z — on the home page and /halal-stocks/,
        with their two counts. Since part 3 the screener's list has two
        columns (the company and the answer; the NSE symbol rides on each
        row for the search), and the script also writes the "not on the
        list" count — "not halal". Since 17 Nov 2026 the "✗ Not halal"
        chips are red (class chip-not-halal), and the date it rewrites
        on the home page sits in the search box's line
        "Source: NSE's Nifty500 Shariah index, [date]". Then set the
        screener page's dateModified
        to the day of the update. The counts it prints must match the
        factsheets (204 of 501 for 30 Oct 2026). Since 19 Nov 2026 it
        also writes `screener/outside-nifty500.js`, every other company on
        NSE, for the search: check its line ("Outside list: 2135 other
        NSE companies…") and push it with the pages. **If NSE's site
        blocks the script** (since 17 Nov 2026, step 0.4): open the three
        web addresses at the top of the script in a browser (phone or
        computer), then on github.com open `data/nse/`, tap "Add file" →
        "Upload files" and upload all three into a new folder named after
        the month-end date (type `2026-11-28/` in front of the file name).
        Then run
        `python3 scripts/update_screener.py --from-folder data/nse/2026-11-28/`.
        It prints the three files it needs and their web addresses.
        If NSE renames a company
        (as Zomato became Eternal, and ICICI Prudential Life Insurance
        became ICICI Life Insurance, found on 17 Nov 2026), add the old
        name to the `ALSO` list in
        the script at the bottom of screener/index.html so people searching
        the old name still find it, and to `OLD_NAMES` just below it so the
        answer says "(Zomato is now Eternal)". To spot a rename, compare
        the old list with the new one: the same ISIN under a new name or
        symbol is a rename.
- [ ] **NSE's raw files are kept in git (since 18 Nov 2026).** Every
      screener update saves a copy of NSE's three files in
      `data/nse/<date of the data>/` (the first: `data/nse/2026-10-30/`;
      the third file, EQUITY_L.csv, since 19 Nov 2026). Commit that
      folder with the pages. Nothing lives only on your computer. Not
      published: `data/` is in .assetsignore.
- [ ] **The history file grows by itself (since 17 Nov 2026, step 0.4).**
      Every screener update also writes `data/shariah-history.csv`: one
      row per Nifty 500 company for the month of NSE's data, with five
      columns — month (YYYY-MM), date_of_data, symbol, company, on_list
      (1 = in the Shariah index, 0 = not). A new month adds about 500
      rows; running the update twice for the same month replaces that
      month's rows instead of adding them again. Nothing to type by hand:
      check the line the script prints ("History: … 501 rows for
      2026-10 …") and commit the file with the pages. It starts with
      October 2026 (section 0, item 26). It is not published: `data/` is
      in .assetsignore.

### Every quarter

- [ ] **The missing list** (since step 3.3). Look again for the six things in
      `data/missing.csv`: open each source, search the web once, and change
      `checked_on`. If one now exists, delete its line and tell people on
      the email list. Next: end of March 2027.

- [ ] **The compare page's returns — one list of six funds since 23 Dec.** After
      each quarter-end, redo them the same way: one end date for every
      fund, the same date one, three and five years before, Direct plan
      Growth. In each line change the figure and its bar: the bar's
      `--from` and `--to` are 50 ± (return ÷ 15 × 50), so a loss goes left
      of the middle (the comment above the list says the same). If any
      return goes beyond ±15%, widen the scale for every fund, never one.
      A fund with no 1-year return yet says "Too new". Update fund sizes
      (in the list) and expense ratios (in the folded line "What does each
      fund cost?", and its "0.50% to 0.90%") at the same time, re-check the
      order (largest fund
      first), and change the "Returns to …" line above the list and the
      dates in the page's Sources part. (The "nearly nine times" sentence
      went with "How to read this table" on 6 Nov.)
- [ ] **When the compare page's index figures change, change the SIP
      calculator's too (added 12 Oct).** The two quick-pick buttons on
      /sip-calculator/ use the compare page's index chart (#index-returns,
      a chart since part 3: each bar's `--from` and `--to` are
      50 ± (return ÷ 10 × 50)): Nifty500 Shariah 5.52% and Nifty 500
      9.04% a year over the last 5 years, as of 30 Sep 2026. Whenever
      those change, change these too, in `sip-calculator/index.html`: both
      buttons, the starting value of the "Return a year" box and its
      slider, the answer written out for the starting numbers (the value,
      its chart's ten columns and the year-by-year table under "Read
      more"), and the index line in the Sources part at the bottom (the
      comment above the buttons lists them). Ask the website chat to
      recompute the written-out answer.
- [ ] **Small savings rates.** Around 31 Mar, 30 Jun, 30 Sep and 31 Dec the
      Ministry of Finance announces the next quarter's rates. Open the
      Department of Economic Affairs link (in the PPF page's Sources part),
      then update the rate in the third drawing of "How PPF works" and of
      "How Sukanya Samriddhi works" (since 23 Dec), the
      quarter in the Sources part, and the "Last updated" date and
      dateModified on the PPF and Sukanya pages (and their dates in
      `sitemap.xml`).

- [ ] **The Riba Check's small-savings rates (since 8 Dec 2026).** When you
      do the small savings rates above, say to the website chat "update the
      Riba Check rates: PPF …, Sukanya …, post office …" with the new
      numbers. It changes `ppf`, `sukanyaSamriddhi` and `postOffice` and
      `ratesAsOf` in `assets/calc/riba-settings.js`, works out the test
      link's figures again (README.md, "The test link", and
      `tests/riba-check.test.js`), and runs the tests.

### Every few months

- [ ] **The three safety pages (since step 3.4).** Search for anything new
      from RBI, Parliament or the government on interest-free or Islamic
      banking. If there is, /halal-bank-india/ changes the same day; if
      not, only its "as of" date changes. Then open every link on
      /is-it-registered/ and in the Sources of all three pages, and check
      that the helpline is still 1930. Tell the website chat what changed.
- [ ] **The Riba Check's other typical rates (since 8 Dec 2026).** Once or
      twice a year, look at the rest of the list in
      `assets/calc/riba-settings.js`: the loan rates (home, personal, car or
      bike, education, business), the loan app and credit card rates, pay
      later, savings account, fixed and recurring deposits and debt funds.
      Do they still look typical? The EPF rate changes once a year, when
      EPFO announces it (usually February or March): say "update the Riba
      Check's EPF rate" then. Always change `ratesAsOf` with a rate: the page
      and the PDF show that date. Tell the website chat; it does the
      rest.
- [ ] **/your-rights/ against RBI's own pages (since step 2.5).** Open
      each link in the Sources part of /your-rights/. If one no longer
      opens, or RBI has published a newer direction on how lenders
      recover loans, tell the website chat: a rule goes on the page only
      if it can be read on RBI's own pages, and each card keeps its RBI
      date. **On or after 1 January 2027** (when RBI's amendment
      directions of 6 August 2026 start) say "rewrite /your-rights/ in
      the present tense": it drops the "In force now" and "Starts 1 Jan
      2027" markers, says "from 1 January 2027" only where it still
      helps, and changes the "Last updated" date, `dateModified` and the
      sitemap date together.
- [ ] **The zakat pages' rulings still open (since step 1.3).** Open each
      link in the Sources part of /zakat/gold/, /zakat/shares-mutual-funds/,
      /zakat/pf-ppf-nps/ and /interest-to-give-away/. If one no longer
      opens, or has moved, tell the website chat: the quote must stay
      word for word, so a moved ruling gets its new link, and a lost one
      is taken off the page.
- [ ] **The four room pages (since step 2.2).** Open /riba/, /save/,
      /invest/ and /zakat/. Do its tiles together show
      every page of the room? Are the "Start with" tiles still the
      questions people ask most? A page added or taken away is changed on
      its room page the same day (README.md, "How to add a page"); this is
      the check that nothing was forgotten.
- [ ] **Digital gold storage terms.** Providers change these without
      notice. Re-open the three terms pages linked in the gold page's
      Sources part and check the free periods (2 / 5 / 5 years) and the
      10-year delivery rule (both under "Read more: storage, delivery and
      who regulates it", since 8 Nov).
- [ ] **The "Stop the genocide" list.** Check
      github.com/TechForPalestine/boycott-israeli-consumer-goods-dataset for
      new changes (last changed 19 Feb 2024 when copied on 6 Oct 2026;
      checked again 12 Oct 2026, unchanged). If it changed, say "run the
      boycott update" in the website chat: it runs
      `python3 scripts/update_boycott.py` and updates the page's counts, the
      "copied on" date and the "Last updated" date. Since 12 Oct the script
      writes only names, reason tags and source links — never the dataset's
      paragraphs (the top of the script says why).
- [ ] **Typical loan rates on the loan calculator.** The five quick-pick
      buttons (home 8.5%, car 9.5%, education 10.5%, personal 13%, credit
      card 42% a year) are rough typical rates, labelled as such, not quotes.
      Once or twice a year, check they still look typical; change them in
      the `TYPICAL` list in the script at the bottom of
      loan-calculator/index.html, and in the closed "Read more: the typical
      rates, and what is left out" under the answer (the comment above the
      calculator says the same).
- [ ] **"No halal option exists yet" (since step 2.4).** The NPS page's
      first card says no Shariah-screened NPS scheme was found, with "Tell
      me when it exists" leading to /join/. Every few months, look
      whether one exists now. If it does, tell the website chat: the
      NPS page's answer and its cards change. Say so in HalalEdge too,
      because the card tells people they will hear.

### Whenever you change a shared part (since step 2.1)

- [ ] **A new company name, or a new word people type (since step 2.3).**
      Add a line to `data/stock-names.csv` (old name, new symbol) or
      `data/search-words.csv` (the word, what it means), then run
      `python3 scripts/build_site.py`: it rewrites
      `assets/data/answers.json`. Test it in the box on /search/.

- [ ] **Run the page maker** after you change `partials/header.html`,
      `partials/footer.html`, `partials/bottom-bar.html`, a file in
      `templates/` or a data file for made pages, and after you add or
      remove a page. In VS Code:
      **Terminal** → **New Terminal**, then type
      `python3 scripts/build_site.py` and press Enter. It copies the
      header, the footer and the bottom bar into every page, writes
      `sitemap.xml` and runs the checker. If you forget, the checker says
      ERROR "You forgot to run the page maker" and names each page it
      would change.
      `update_screener.py` and `update_prices.py` run it by themselves.
      (README.md, "The page maker".)

---

## 0c. MAS's ideas — decided 6 Oct

### Built 6 Oct (steps 1 to 6, each pushed to main as its own commit)

- [x] ~~**Menus in the header, by topic.**~~ DONE (step 1). On a computer,
      hovering (or tabbing to) Instruments, Compare, Methodology or
      Newsletter opens a short menu; a new **Tools** menu and a highlighted
      **Stop the genocide** link show on computers only. Phones and tablets
      keep exactly the old header: a tap goes to the topic's page. Nothing
      was removed. All the menu links are plain links in the HTML of every
      page, so Google sees them and they work without JavaScript.
      REPLACED 12 Oct by one menu for every screen size (below).
- [x] ~~**Topic panels on the home page — only what exists.**~~ DONE
      (step 2). "Start here" right under the opening: **Invest**, **Save and
      retire**, **Tools**, **Learn and ask**. Add a panel (Loans, Zakat…)
      only once its pages exist. **REPLACED 6 Nov (part 2)** by six
      question tiles with icons; the link lists and the "soon" items are
      gone (MAS).
- [x] ~~**SIP calculator**~~ DONE (step 3): /sip-calculator/, monthly SIP or
      one-time lump sum, starts at ₹5,000 a month, 12% a year, 10 years;
      brand greens; year-by-year table; says plainly it's an illustration.
      Since 12 Oct it starts on a sourced past return, 5.52% (below).
- [x] ~~**Loan calculator**~~ DONE (step 4): /loan-calculator/, with quick
      picks for home, car, education, personal and credit-card loans
      (typical rates, labelled as rough), an **interest meter** that fills
      as interest grows against the loan, and the interest drawn in warning
      red. The red is used only on this page.
- [x] ~~**Screener, version 1**~~ DONE (step 5): /screener/ plus a search
      box at the top of the home page. All 501 Nifty 500 companies: 204 are
      in NSE's Nifty500 Shariah index, 297 aren't; anything outside the
      Nifty 500 shows "not screened yet — coming soon". Data as of NSE's
      30 Sep 2026 list. Monthly refresh: section 0b.
- [x] ~~**"Stop the genocide" page**~~ DONE (step 6): /stop-the-genocide/,
      426 entries from Tech for Palestine's dataset, searchable, each with
      the dataset's reason and sources; highlighted link in the computer
      menu, a card on the home page, a footer link (taken out in step 0.2
      and put back the same day by MAS). Open points for MAS:
      items 11 to 13 in section 0. Since 12 Oct each entry shows names,
      reason tags and source links only (below).
- Colour note: the brief's rule — never colour a real fund's returns —
  still holds for every table of real data. The calculators only colour
  the reader's own made-up numbers, which is not a verdict on any product.

### Built 12 Oct — phase 1 closed (steps 1 to 7, each pushed to main as its own commit)

- [x] ~~**Privacy, disclaimer and "page not found" (step 1).**~~ DONE.
      /privacy/ says in plain words what can leave a reader's phone and
      why: the /ask/ forms (Web3Forms), the newsletter box (Beehiiv), the
      three YouTube pictures on the home page, Cloudflare (hosting, and
      visit counting without cookies), and the pages the app saves on the
      phone; that nothing is sold; and how to ask for deletion. Written
      from what the code does — if a page starts loading something from
      another website, add it there. /disclaimer/: the footer disclaimer in
      full, plus Shariah positions quoted not issued, calculators as
      illustrations, figures changing after their date, outside links not
      endorsements; nothing about MAS's own investments (his call, 12 Oct).
      (**REPLACED 6 Nov:** the footer now has one short line; /disclaimer/
      is the one page that says it all.)
      404.html answers any address that doesn't exist (wrangler.jsonc:
      "not_found_handling"); hidden from Google, kept out of the sitemap.
      One line under each form on /ask/ and /newsletter/ links to /privacy/.
- [x] ~~**/tools/ and /learn/ (step 2).**~~ DONE. /tools/: one card per
      tool, plus "Check what I already hold — soon". /learn/: three groups
      of links. The home page's Tools panel heading links to /tools/ (its
      id="tools" stays, so old links still land there).
- [x] ~~**One menu for every screen size (step 3).**~~ DONE. Screener ·
      Instruments · Compare · Tools · Learn, on phones and computers; a
      green Subscribe pill (phones: the logo row; computers: just before
      "Stop the genocide"); no drop-downs on phones. The five words fit on
      one line at 360px and 390px; on a narrower phone that row scrolls by
      itself, never the page. Footer: Tools, Learn, Privacy and Disclaimer
      added. To add a page to a menu: one line in the right list, on every
      page — the header must stay identical everywhere. **REPLACED 6 Nov
      (part 2):** the words are now Stocks · Mutual funds · EPF & more ·
      Tools · Learn (one line from 320px up), and the footer is short —
      section 0f.
- [x] ~~**The screener first (step 4).**~~ DONE. Home page: the box right
      under the heading and badge, bigger and easier to tap, no autofocus;
      the long paragraph is now the one sentence the structured data uses.
      /screener/: the search and its answer straight under the heading,
      the introduction and byline below. Both on the first screen at
      390×844. (The byline is **REPLACED 6 Nov**: tools pages carry no
      name line.)
- [x] ~~**The SIP calculator's starting rate (step 5a).**~~ DONE. Quick
      picks: "Nifty500 Shariah, last 5 years: 5.52% a year", "Nifty 500,
      last 5 years: 9.04% a year" (the compare page's index table, same
      sources and date) and "Your own guess"; starts on 5.52%, labelled "a
      past return, not a forecast". Keeping them in step: section 0b.
      (The label is **REPLACED 6 Nov**: just "A past return", or "Your own
      guess" — README rule 4.)
- [x] ~~**"Stop the genocide": names, reasons and sources only (step
      5b).**~~ DONE. Each entry: the company and brand names, then "Listed
      by Tech for Palestine for:" with the dataset's reason tags, and the
      sources it cites. (**REPLACED 6 Nov:** each entry now says "Why it's
      listed:"; the top of the page says the list comes from an open
      boycott dataset, and its Sources part names and links Tech for
      Palestine — README rules 4 and 5.) The dataset's paragraphs are gone (they told
      readers what to do, and were its unlicensed wording); the page links
      the dataset once for its full wording. scripts/update_boycott.py
      writes the same, so an update can't bring them back. Search still
      finds all 901 names.
- [x] ~~**Two missing sources (step 6).**~~ DONE. The compare page's launch
      years now have sources, and the methodology page now cites NSE's
      current methodology, whose income limit is 2.5% — corrected and
      logged. Details in section 1.
- [x] ~~**Tidy-up (step 7).**~~ DONE. The six long titles shortened and
      every description cut to 160 characters or fewer, search phrase
      first; index-old.html deleted (git keeps its history). Final check:
      no broken links inside the site; every page fits at 360px and 390px
      with nothing sliding sideways; header and footer identical on all 27
      pages; every JSON-LD block parses; the sitemap lists every page
      except /offline/ and 404.html. Links to other sites: section 0d.
- Dates: a page's "Last updated" date changed only when its own content,
  title or description changed — not for the new menu and footer, which
  changed on every page (same as the 6 Oct menu batch).

### Later (needs research, data or decisions first)

- [ ] **Full screener (MAS's own).** MAS screens companies himself with a
      Python script (AAOIFI and NSE ratios from company accounts), checks
      the results by hand against apps such as Musaffa, and keeps a dated
      record. The site's screener then grows from NSE's 500 to every company
      MAS has screened. Claude can write the Python; the open question is
      where the company accounts come from (free exports or a paid feed).
- [ ] **Halal finance near you, by city** — (started: step 3.1, the halal map,
      Hyderabad) merges with section 3's
      "loans, cooperatives, by city" item. A reader picks a city and sees
      halal options near them: Islamic cooperatives and interest-free
      credit societies, local halal products and services. **Needs deep
      research first** (a session with web access): which cooperatives
      exist, where, under which law and registration — every entry
      confirmed before it goes up.
- [ ] **Earning from it: referrals** (MAS, 6 Oct) — e.g. sending readers
      to a local mutual fund distributor, or to Zamzam Capital, for a
      referral fee. **Check before any deal**, because the rules here are
      strict: as far as known, a mutual fund distributor may not share its
      commission with someone who has no AMFI registration (ARN), and since
      2024 SEBI bars the firms it regulates from paid tie-ups with
      unregistered people who give advice or quote returns — education-only
      creators are the exception. So: confirm Zamzam Capital's SEBI
      registration and what it may pay; ask a lawyer; consider getting an
      ARN (the NISM V-A exam). Every paid link labelled as paid, on the page
      (section 6).
- [ ] **Portfolio checker** (later, MAS's idea): a reader loads the
      holdings file from their broker app (Zerodha, Groww…) and the page
      checks each holding against NSE's Shariah list (and later MAS's own
      screening and the boycott lists). Built to run entirely on the phone —
      the file is never uploaded anywhere — which is also the easiest way to
      keep it private and legal.

### Web access for this session (MAS asked, 6 Oct)

Turned on by MAS on 6 Oct: the session can now reach niftyindices.com and
other sites. nseindia.com itself still refuses scripts (NSE blocks them, not
the session), so the screener uses niftyindices.com's files instead. MAS
asked to keep web use to what's necessary, because it costs credits. If a
new session can't reach a site: in the Claude Code app, open the cloud
environment's settings → **Network access** → a broader level, or
**Custom** with the sites added. Steps:
https://code.claude.com/docs/en/cloud-environments#network-access

---

## 0d. Noticed on 12 Oct — not changed

The 12 Oct session did only what its brief listed. These turned up along
the way; each needs a decision, or a session of its own.

- [x] ~~**NSE's income limit on /halal-stocks/**~~ — DONE 6 Nov
      (section 1).
- [ ] **Five titles are still 61–63 characters.** Step 7 shortened the six
      it listed. Also over 60: EPF (63), /instruments/ (61), PPF (61),
      /newsletter/ (63) and the SIP calculator (63). Shorter versions,
      search phrase first: "Is EPF halal? What scholars say, and where
      they differ" (54); "Is it halal? Indian financial instruments, one
      by one" (53); ~~"Is PPF halal? What Deoband ruled, and why it
      differs" (52)~~ — REPLACED 6 Nov: never name a madrasa (README
      rule 1), so the PPF title no longer names one; "HalalEdge: a free weekly email on halal investing
      in India" (58); "SIP calculator with lump sum: free, year by year"
      (48). Say "shorten the other five titles" to have it done.
- [ ] **Dead source links on /stop-the-genocide/ (checked 12 Oct).** Seven
      sources the dataset cites no longer open (page not found, or a broken
      certificate on the other site), under 17 entries: Adidas, Bershka,
      Diesel Frangrances, Giorgio Armani Beauty, Indigo Books, Loreal,
      Massimo Dutti, Mugler Beauty, Oracle, Prada Beauty, Pret-a-manger,
      Pull&Bear, Ralph Lauren Frangrances, Sudocrem, Viktor & Rolf Beauty,
      YSL Beauty and Zara. They are the dataset's own links, so they stay
      as copied; if Tech for Palestine fixes them, the next "run the
      boycott update" brings the new ones. The 134 links to
      buyisraelitech.com couldn't be checked from the session at all (that
      site's security certificate fails the session's checks): open one or
      two in a browser. Checked again 8 Nov (part 4): 8 of the dataset's
      links don't open (adidasunderwear.com twice, bdsmovement.net's
      L'Oréal page, heseg.com, jnjcareers.co.il, calcalistech.com,
      foa.org.uk's Pret page, tevauk.com), and buyisraelitech.com's 134
      still fail the certificate check here.
- [ ] **Two government links couldn't be checked from the session**, for
      the same certificate reason: the Department of Economic Affairs'
      small savings page (dea.gov.in, on the PPF and Sukanya pages) and the
      Sukanya scheme rules (nsiindia.gov.in). Open each once in a browser.
      Still the same on 8 Nov; and India Code (indiacode.nic.in, the Code on
      Social Security on the EPF page) took too long to answer from here —
      open that one too.
      About 60 other outside links (Reuters, Instagram, Bloomberg, Value
      Research and others) refuse automated checks; that is normal for big
      sites and doesn't mean they're broken. Every other outside link
      opened, and every link inside the site works.
- [x] ~~**/ask/ still has its own "What happens to what you send" section**
      at the bottom, which now repeats /privacy/. It could link to
      /privacy/, or shrink to one line.~~ DONE 6 Nov: it is one line now,
      "Rather write directly? Email me at salam@purevesting.com".
- [x] ~~**Home page: the "Learn and ask" panel heading** could link to
      /learn/, the way the Tools panel heading now links to /tools/.~~
      Gone with the panels (6 Nov, part 2).
- [ ] **Disclaimer — MAS's own investments.** MAS chose on 12 Oct to leave
      this out for now. If he later wants a line (for example, that he may
      hold some of what the site covers), it goes on /disclaimer/.
- [ ] **Boycott entries that no longer say who owns a brand.** A few
      brands are entries of their own because their owner was named only
      in the dataset's paragraphs (AERIN, owned by Estee Lauder, is one).
      With the paragraphs gone, those entries don't say who owns them. The
      dataset also records owners in a structured field ("stakeholders"),
      which the script could use to add "Owned by …" without copying any
      of the dataset's wording.
- [x] ~~**A computer window between 736 and about 767 pixels wide** (with a
      mouse): the header menu drops under the logo instead of sitting
      beside it.~~ FIXED 6 Nov (part 2): a smaller gap between the menu
      words below 1024px; the menu sits beside the logo from 736px up.

---

## 0e. Part 1 of 4 — the cuts (6 Nov 2026)

MAS's brief: the site read like a research paper written for AI. Part 1
removed the unnecessary stuff from every page, following the writing
rules now at the top of README.md. No fact, figure or fatwa wording was
changed. Part 2 is the design; parts 3 and 4 are for MAS to set.

### Done (one commit per page or group of pages, pushed to main)

- [x] Writing rules at the top of README.md; the old rules here they
      replace are marked REPLACED 6 Nov.
- [x] Every page: the footer's disclaimer is one short line (the full
      text is on /disclaimer/ only); the footer, About page, home page and
      app description say Purevesting covers investing, saving and
      borrowing; "Share as image" only under the main answer, and the
      picture no longer carries the disclaimer; sources moved into one
      closed "Sources" part at the bottom of each page (tapping a figure
      still shows its source); no "min read", "Corrected · see the
      corrections log" lines or "Found something wrong here?" boxes.
- [x] Articles (the five instruments, mutual funds, halal stocks,
      methodology): the answer first in 2–3 short sentences; byline =
      photo, name, date; "Still have a doubt? Ask me" at the end. Tools,
      hub and legal pages have no name line (Privacy and Disclaimer keep a
      date line).
- [x] No madrasa, school of thought, mufti, Shariah board, standard-setter
      or index company is named in page text, titles, descriptions or
      link-preview images: "a fatwa from India", "a Shariah board", "the
      international Shariah standard", "a big US index company". Each
      fatwa's exact words stay in its closed box. Two quotes had a name
      replaced in square brackets ("[the standard's]", "[year-end]"), and
      one NSE quote now starts after the sentence naming its Shariah
      adviser.
- [x] Cut, as MAS listed: the mutual funds page's "What each fund is"
      table, intro, Shariah board note, Nippon note, launch-dates note and
      "How to read this table"; "What every instrument page contains";
      the screener's "What the answer means"; every "not a recommendation
      / not a ruling / question for your scholar" line outside the footer
      and /disclaimer/. Facts that sat in long notes became one short
      sentence in the text, or a closed "Read more".
- [x] Ten link-preview images remade with the new words (PPF's said
      "What Deoband ruled"; Sukanya's named Jamiat Ulama-i-Hind and TASIS).

### Noticed on 6 Nov — not changed

- [x] ~~/halal-stocks/ still gives NSE's old 3% income limit, and the
      purification calculator still cites NSE's January 2020 document~~ —
      both DONE 6 Nov, after part 1 (section 1).
- [x] ~~**Retake the three app screenshots** in `assets/img/app/`~~ DONE
      6 Nov (part 2): all four retaken from the new pages.
- [x] ~~Wide tables still scroll sideways on a phone~~ DONE 6 Nov (part
      2): they turn into small cards on a phone, or became charts and
      cards; no table slides sideways at 360px.
- [x] ~~The byline photo stays on articles~~ — MAS, 6 Nov: keep the photo
      next to the name, styled in the new look. Done (part 2).
- [x] ~~Searching "Zomato" in the screener~~ DONE 6 Nov (part 2): the
      answer adds "(Zomato is now Eternal)" — section 0f.
- [x] ~~The Sources parts' links still show the names in their web
      addresses~~ — MAS, 6 Nov: keep the source links at the bottom as
      they are.
- [ ] The rewording was not logged in /corrections/: the log's own rule
      (now written on that page) is that rewording which keeps the facts
      the same isn't logged.

---

## 0f. Part 2 of 4 — the look (6 Nov 2026)

MAS's brief: make the site look youthful, interesting and professional;
it looked flat — the same cream and green everywhere, like a research
paper. The rules are in README.md, under the writing rules ("The look").
Part 2 changed how things look and are arranged, not what they say: no
fact, figure or fatwa wording changed (checked by script — every number
in each page's old text is still on the page).

### Done (one commit per step, pushed to main)

- [x] First, the two fact items from section 1: NSE's 2.5% income limit
      on /halal-stocks/ (logged in /corrections/) and the current NSE
      document on the purification calculator.
- [x] README.md: the look rules, the colours with their names, and the
      class names that build them. (README.md is plain UTF-8 now; it was
      still UTF-16, so GitHub couldn't show its changes.)
- [x] The new look, in `assets/site.css`: sky blue (`--sky` #2A9AE0,
      `--sky-deep` #0B6FAA, `--sky-ink` #0C4766, `--sky-tint` #E4F2FB,
      `--sky-soft` #C8E6F8), checked against the green for colour-blind
      readers and for contrast; two fonts (DM Mono gone); blue bands,
      icons, tiles and bar charts; the answer as a white card with a green
      edge; the byline as a pill with MAS's photo in a blue ring; "On this
      page" as blue chips; Read more and Sources as blue info parts;
      "Still have a doubt? Ask me" as a bubble with MAS's photo. Light
      motion — cards rise, bars and squares fill, numbers count up,
      buttons give way on a tap — all off when a phone asks for less.
- [x] Menu: Stocks · Mutual funds · EPF & more · Tools · Learn, on one
      line from 320px up; the word for the page you are on is marked.
      Footer: the newsletter sign-up, 11 links (was 21), YouTube,
      Instagram and email, the line on what Purevesting is, and the one
      disclaimer line.
- [x] Home page, as MAS listed it: headline, one short line, the stock
      search ("Try Infosys · Zomato · Reliance"); six question tiles with
      icons; the 500 squares (filling in, 204 counting up) linking to
      /halal-stocks/; the videos (bigger pictures with a play button, a
      row you can swipe on a phone, Subscribe); "Got a doubt? Ask me" with
      MAS's photo; the newsletter sign-up.
- [x] The squares now follow the screener's A-to-Z list, and
      `scripts/update_screener.py` redraws them every month on the home
      page and /halal-stocks/ (between the GRID markers), with their
      counts.
- [x] Inner pages: /halal-stocks/ shows the squares with the "by
      companies / by market value" switch, financial services as two bars,
      and the screen as two steps with its limits as bars; EPF's "where the
      money goes" is a range chart; the methodology page's sectors are a
      bar chart; the purification calculator has a live bar per method;
      /instruments/ is one card per instrument; /learn/ is tiles; icons on
      /tools/ and on the "What people do", "Good to know", About,
      newsletter and app cards; blue bands for rhythm; MAS's photo on
      /ask/. Wide tables become small cards on a phone.
- [x] Screener: "(Zomato is now Eternal)" for old names (`OLD_NAMES` in
      the screener's script). Six full old names that wrongly answered
      "Don't know yet" now find their company.
- [x] The four app screenshots retaken; the home picture's label in
      `manifest.json` updated.
- [x] Checked: every page at 360px, 390px and 1280px — nothing slides
      sideways, no script errors; with less motion asked for, everything
      shows at once; every link and anchor inside the site works; every
      JSON-LD block parses; header and footer identical on all 28 files.

### Decided along the way — say if you want any of these the other way

- The "Stop the genocide" card stays on the home page, under the tiles:
  it wasn't one of the "Start here" link lists or "soon" items.
- The "by market value" switch moved from the home page to
  /halal-stocks/, because the home page now has "one short line"; its 31%
  lives there.
- "Stocks" in the menu opens the screener, which answers "Is my stock
  halal?" and lists all 501 companies; /halal-stocks/ is in its list.
- Words that are mine, not MAS's: the home page's short line ("India's
  one-stop destination for halal investing, saving and borrowing"), the
  tiles heading ("What's your question?"), the videos heading ("Halal
  money, explained simply") and "I'm Moin Ali Syed, and I run
  Purevesting" before MAS's own words from /ask/. Change any of them.
- The footer no longer lists Home, Halal stocks, Methodology, the two
  calculators, Newsletter, Corrections and Disclaimer on their own: each
  is one tap away (logo, menu, /learn/, /tools/, or the disclaimer line).
- Pages' "Last updated" dates were not changed for the new look (the same
  rule as for the menu batches): only what a page says moves its date.

### Noticed on 6 Nov (part 2) — not changed

- [x] ~~**The October NSE factsheets are out** (dated 30 Oct 2026; still
      204 companies): the monthly update in section 0b is due.~~ DONE
      17 Nov (step 0.4).
- [x] ~~/tools/ still has its "Check what I already hold — soon" card.~~
      DONE 8 Nov (part 4): gone, as MAS asked.
- [ ] The screener sends "Jio" to Jio Financial Services (JIOFIN). Someone
      typing "Jio" may mean Reliance Jio, the phone company, which belongs
      to Reliance Industries. The answer names the company it found, so it
      isn't wrong — but "jio" could point to RELIANCE instead, or to
      neither. MAS's call.
- [ ] The link-preview images (`assets/og/`) and the "Share as image"
      picture still use the old cream-and-green look, without blue. They
      work as they are; remaking them is a small job for later
      (`og-template.html` no longer uses DM Mono).
- [x] ~~The two fonts don't contain ₹ or →~~ — ₹ DONE 8 Nov (part 4): two
      tiny files (`assets/fonts/…-rupee-wght.woff2`, 1 KB each) hold the ₹
      from the same two fonts, used for ₹ alone. The → is in neither font
      at all (Google's files don't have it), so the three small "→" links
      (the home page's "See the full picture →" and "See all videos →",
      and the boycott card) still use the phone's own arrow. They could
      become small drawings if wanted.
- [x] ~~Charts that could come next: NPS's three asset classes, the gold
      formats.~~ DONE 8 Nov (part 4): the gold formats are four small cards;
      NPS's three classes sit in its "How NPS works" drawing. (Done in
      part 3: the compare page's index returns, as a chart; and its fund
      returns, as small bars on each fund's card — MAS asked for them,
      6 Nov. They stay in fund-size order, one colour, one
      scale for every card, so they don't read as a ranking.)

---

## 0g. Part 3 of 4 — fewer words, more graphics (6–7 Nov 2026)

MAS's brief (6 Nov): give these pages the new look, with fewer words and
more graphics; no table should need sideways scrolling on a phone; where
there is a video on the same topic, show it near the top. Part 3 changed
how things are shown and arranged, not what they say: no fact, figure or
fatwa wording changed (checked by script — every number in each page's
old text is still on the page, except the screener's weight column,
which MAS asked to drop).

### Done (one commit per page, pushed to main)

- [x] **Screener:** the answer first and big — a drawn mark and the word
      (✓ Halal, ✗ Not halal in grey, ? Don't know yet), the company's name
      and only a small date; "Try Infosys · Zomato · Reliance" under the
      box. All 501 companies behind one button, "See all 501 companies"
      (a `<details>`, so every name is still in the page for Google), with
      two columns, the company and the answer, and All / Halal / Not halal
      inside. A link to /screener/#list opens it (site.js, part 7 since
      8 Nov).
      `scripts/update_screener.py` writes the new rows (checked: fed the
      same data, it rewrites the page with no difference).
      **CHANGED 17 Nov:** "✗ Not halal" is now red (MAS), and one small
      source line sits under the answer, with "see why" linking to
      /methodology/#disagree.
- [x] **Privacy:** the video pictures now also show on the screener, halal
      stocks, methodology and mutual funds pages and the purification
      calculator; the page says so (its date moved to 6 Nov).
- [x] **Stop the genocide:** one short line, then the search; the answer
      under it, big — "On the boycott list" (an amber flag) with the
      matching entries open, or "Not on this list". The source line once,
      under the search. All 426 entries behind "See all 426 entries".
      `scripts/update_boycott.py` unchanged (checked).
- [x] **Mutual funds:** the page starts with the six funds as cards: Type
      (Active / Index), Shariah board (✓ Yes / ✗ No), Size, and the 1-, 3-
      and 5-year returns as small bars, one colour, one scale for every
      card, 0 in the middle. Expense ratios under "Read more: what each
      fund costs". The index comparison is a small chart (two blues). The
      app's install-sheet picture of the page retaken.
- [x] **How many stocks are halal:** a two-line answer, then straight away
      the squares with the two big figures and the switch; the byline
      after them. "Why less of the value passes" (financial services as
      two bars). Other screens' limits under "Read more"; "Where to see
      the companies" is four links.
- [x] **How a stock is checked:** a two-step drawing — a company goes in;
      step 1 (what it does: NSE's list as short words) and step 2 (how it
      borrows and keeps its cash: NSE's three limits as bars) each have a
      way out ("✗ Out"); what gets through ends on NSE's Shariah list. The
      old paragraphs are word for word under three closed "Read more"s.
      "Try it" is two bars against their limits; "Three things stand out"
      three cards; "Why halal stock lists disagree" five cards.
- [x] **SIP, loan and purification calculators:** the boxes and the answer
      on the first screen of a 390×844 phone, the answer drawn — the SIP
      as one column per year (put in, and growth), the loan as the
      interest meter with the four amounts, purification as three bars.
      The year-by-year tables and the three purification methods are
      under "Read more". On a computer the boxes and the answer sit side
      by side.
- [x] **Videos near the top:** the screener and the methodology page show
      "Same Stock, Opposite Answer for Halal Stocks"; /halal-stocks/
      "Only 13 Nifty 50 stocks are halal?"; the mutual funds page "Is
      Sensex halal or not?"; the purification calculator "Invested in
      haram stocks? Do this!". Each is a small card linking to YouTube
      (no player loads). No video fits the SIP or loan calculator or the
      boycott list, so they have none.
- [x] Checked: every page at 360px, 390px and 1280px — nothing slides
      sideways, and no table needs sideways scrolling, with every "Read
      more" and list opened; no script errors; every link and anchor
      inside the site works; every JSON-LD block parses; header and footer
      identical on all 27 pages.

### Decided along the way — say if you want any of these the other way

- **Mutual funds:** the Sensex Short sits right after the six cards, not
  at the top, because the page starts with the funds — and the video is
  about a close topic (a Sensex index fund) rather than the six funds.
- **Purification calculator:** its answer box became the opening line, as
  the template has it for tools pages (and as on the SIP and loan
  calculators); that made the room for the boxes and the bars. So it has
  no "Share as image" button any more.
- **SIP calculator:** no opening line, so it all fits; the heading says
  what it is.
- **Screener:** the weight in the Shariah index (and the symbol and
  industry) no longer show anywhere, as two columns were asked for. The
  weight could come back as one small line in the answer ("5.83% of the
  Shariah index") if wanted.
- **"On this page" chips** are gone from the methodology page and the
  purification calculator: the drawing and the "Read more"s replace them.
- **Words:** the screener says "In NSE's Shariah list, as of …" / "Not in
  NSE's Shariah list, as of …" under the big answer; the boycott search
  says "On the boycott list" / "Not on this list"; the fund cards say
  "Too new: no 1-year return yet."; the drawing's steps are "What the
  company does" and "How it borrows and keeps its cash", ending "On NSE's
  Shariah list". Change any of them.
- **Dates:** pages' "Last updated" dates were not moved for part 3 (it
  changed how things are shown, not what they say), except the privacy
  page, whose content changed.

### Noticed on 6–7 Nov (part 3) — not changed

- [x] ~~`videos/list.js` calls the long video "Same Stock, Opposite Answer
      for Halal Stocks"~~ — DONE 8 Nov (part 4): "One Number Can Make a
      Halal Stock Haram" in the list and on /screener/ and /methodology/.
- [x] ~~On a small 360×800 phone, the last line of the SIP and
      purification answers sits just under the first screen~~ — DONE
      8 Nov (part 4): all three answers end on the first screen (section
      0h).
- [ ] Still open from part 2: "Jio" in the screener (the October NSE
      factsheets: done 17 Nov, step 0.4). (The "soon" card, the preview
      images' old look and ₹: see section 0f — the "soon" card and ₹ are
      done; the preview images are still open.)

---

## 0h. Part 4 of 4 — the instrument pages, shorter pages, clear code (8 Nov 2026)

MAS's brief (8 Nov): the five instrument pages start with the answer as a
simple graphic, show how each works as a small drawing, the fatwas as
short cards and what people do as icon cards, with a matching video near
the top; /instruments/ as one card per instrument; the hub, people and
legal pages in the new look and much shorter; an automatic reply on
/ask/; clear code and a README guide; and four items from the "Noticed"
lists. Part 4 changed how things are shown and arranged, and the code's
names and comments — no fact, figure or fatwa wording changed (checked by
script: every number and every quote in each old page is still on the
page; the corrections log's entries and the legal pages' paragraphs are
word for word under "Read more").

### Done (one commit per step, pushed to main)

- [x] **₹ in our fonts.** Two 1 KB files hold the ₹ from each font
      (`assets/fonts/…-rupee-wght.woff2`), used for ₹ alone and fetched
      only on a page that shows one.
- [x] **The long video's new title**, "One Number Can Make a Halal Stock
      Haram", in `videos/list.js` and on /screener/ and /methodology/.
- [x] **Calculators on a small phone:** the whole answer now ends on the
      first screen of a 360×800 phone — SIP at 770px, loan at 781px,
      purification at 781px (they were 853, 970 and 881). The loan's dial
      sits beside its sentence on a phone; its colour squares moved onto
      "You borrow" and "Interest you pay".
- [x] **EPF, PPF, NPS, Sukanya Samriddhi, digital gold:** the answer drawn
      (the parts side by side, each with a sign — ✓ ✗ ⚖ ? ! — and the
      answer in a word or two); "How … works" as a drawing, your money →
      where it goes → what you get (EPF's ranges as bars inside it); "What
      scholars say" as one short card per fatwa ("a fatwa from India", no
      names), its exact words under "What the fatwa says"; "What people
      do" as shorter icon cards; long details under "Read more"; Sources
      closed. NPS has my Short "Kya Muslim NPS me invest kar sakte hai? Is
      it halal?" near the top, digital gold "Dhanteras pe gold lene se
      pehle ye dekh lo!". On a 360px phone: EPF 9,332 → 6,183 pixels, PPF
      7,981 → 5,799, NPS 11,320 → 5,851, Sukanya 7,892 → 5,810, gold
      11,098 → 7,588. The gold page's five-column table became four cards.
- [x] **/instruments/:** one card per instrument — its name, its answer as
      the same small signs, and one line.
- [x] **Shorter pages:** Tools (the "soon" card gone; question tiles),
      Learn, Videos (half as long on a phone), Newsletter, Ask (feedback
      behind "Send feedback instead"), About, App (each phone's steps
      behind a toggle, the reader's own opened), Corrections (one line per
      fix, 8,678 → 4,015 pixels), Disclaimer, Privacy and the 404 page.
- [x] **The automatic reply on /ask/:** the steps are section 0, item 14
      (it needs MAS's Web3Forms login and its paid plan).
- [x] **Clear code:** plain names everywhere (sc-… → search-…, bc-… →
      boycott-…, calc-… → calculator-…, the calculators' p, r, y → amount,
      yearlyReturn, years…), a "Shows on:" comment on every part of
      site.css and site.js, and README.md as a guide (what each file does,
      how to add a page, change a colour, change a number, the building
      blocks). Checked: every page's screenshot the same pixel for pixel
      before and after, the tools' answers the same (31 checks), and both
      monthly scripts rewrite their pages exactly as they are.
- [x] **Final check:** every page at 360, 390 and 1280px with everything
      opened — nothing slides sideways or sticks out, no script errors;
      every link inside the site works; structured data parses; one
      header and one footer on all 28 files; dates and `sitemap.xml`
      updated (8 Nov for the 21 pages whose words changed).

### Decided along the way — say if you want any of these the other way

- **The answers' short words are mine:** EPF "Compulsory EPF — Scholars
  differ" and "VPF, by choice — Most say riba"; PPF "The interest — Riba"
  and "The account — You may keep it"; NPS "You may take them", "Give it
  to the poor", "No fatwa found"; Sukanya "Against Shariah" and "Interest
  keeps coming"; gold "The question is possession, not interest", then
  "Gold on the spot" and "Raise concerns". On gold, the ✓ marks what the
  standard accepts, not any app. The line under each is the old answer's
  own words, and "Share as image" still shows the old answer word for
  word (it is kept in the card's `data-share-text`: change both together).
- **The signs:** ✓ green = you may; ✗ grey = riba (never red); scales =
  scholars differ; dashed ? = no fatwa found; blue ! = good to know; – =
  not asked.
- **EPF:** the "where they agree" table became the two small signs on
  each fatwa card; "Which part did you choose?" became the list in "Your
  money"; "India's EPF has no Shariah option" stays on show.
- **Videos:** for gold, the Dhanteras Short (about buying on the spot, and
  digital gold apps) rather than "Can Muslims Invest in Gold?" (22
  seconds, general). The channel has no EPF, PPF or Sukanya video, so
  those pages have none.
- **Cut from the hub and people pages** (all still one tap away): the
  "Who decides you hold it" lines and the "Start with EPF / Then PPF"
  cards on /instruments/; the YouTube and Instagram tiles on /learn/ (in
  every footer); "On this site" on /about/; "New here? Start with these"
  on /newsletter/.
- **Words that are mine:** the tool tiles' questions ("What could my SIP
  grow to?"…), the nine one-line titles in the corrections log, the
  one-line summaries on the disclaimer and privacy cards (the full
  paragraphs are word for word under "Read more"; "The first sentence
  sits at the foot of every page" went, as it only explained the page).
- **Calculators:** purification's "Three common ways to work it out can
  differ a lot" moved from the opening line to the note under the bars,
  and "to start" went from the line above the boxes. The fit was checked
  the way parts 2 and 3 measured it (the whole 360×800 screen). On a real
  phone the browser's own bars take about 60–80 pixels, so on the smallest
  phones the last line may still sit just under the address bar; fitting
  under that too would need a shorter header on the calculator pages.
- **On a phone, an icon card puts its icon beside its title** (every page).
  /videos/ cards are white now: the dark green is for the footer and the
  home page's videos band only.
- **Dates:** 8 Nov on every page whose words changed (the screener and
  methodology pages too, for the video's new title; the home page in the
  sitemap). The SIP, halal stocks, mutual funds and boycott pages kept
  theirs.
- **Names:** the service worker's `pv-…` storage names were left as they
  are: renaming them would strand phones' saved copies.

### Noticed on 8 Nov (part 4) — not changed

- [x] ~~**Four Shorts are newer than `videos/list.js`.**~~ DONE 17 Nov
      (step 0.4): the four, and three newer ones (10, 13 and 17 Nov), at
      the top of the list, newest first. Which three the home page shows:
      section 0, item 25.
- [ ] **No video yet for EPF, PPF or Sukanya Samriddhi** — three topics for
      Shorts. Once one is up, a card goes near the top of its page.
- [ ] **→ isn't in either font** (section 0f): three small links still use
      the phone's own arrow.
- [ ] **India Code** (the EPF page's Code on Social Security link) didn't
      answer from here; open it once (section 0d, with dea.gov.in and
      nsiindia.gov.in).
- [ ] Still open from earlier parts (the October NSE factsheets: done
      17 Nov, step 0.4): "Jio" in the screener, the link pictures' old
      look, the five titles over 60 characters (section 0d).

---

## 1. Missing data and missing sources

Every figure on the site is supposed to carry a source link and an "as of"
date. These are the places that don't yet.

- [x] ~~**Do next: /halal-stocks/ still gives NSE's old 3% income limit
      (found 12 Oct).**~~ DONE 6 Nov. Checked against NSE's Methodology
      Document for Equity Indices, September 2026, section 34
      (niftyindices.com/Methodology/Method_NIFTY_Equity_Indices.pdf):
      interest income plus returns from interest-based investments up to
      2.5% of total income, with no assumed 7.5% return; debt (25%) and
      cash (90%) unchanged; the purification sentence word for word the
      same. /halal-stocks/ now says 2.5%, and its Sources line cites that
      document for the screen and purification, plus the Nifty500 Shariah
      factsheet for the monthly review (the new document says "monthly"
      only in its Nifty Shariah 25 list; the factsheet says "Monthly
      shariah compliance screening" for the Nifty500 Shariah). Logged in
      the corrections log. /purification-calculator/'s NSE line now points
      to the same document; its wording didn't change, so that one is a
      routine source update and not logged.

- [ ] **UTI — asked whether the fund has its own Shariah adviser; waiting
      for the reply.** (Added 17 Nov 2026, step 0.2.) UTI's card says
      "Shariah board ✓ Yes" (MAS, 17 Nov). When UTI replies, send their
      answer to the website chat.

- [ ] **Compare page — ShariahCap Advisors for Taurus and Quantum (6 Oct).**
      Restored as MAS set it on 17 Sep (the 2 Oct "None named" change was
      undone; logged on /corrections/). It now rests on ShariahCap's own site
      (a Taurus CEO quote about the fund's launch) and Shariah Securities'
      list (8 Apr 2025). A stronger source would be a Taurus or Quantum
      document, or a ShariahCap certificate, naming the board — if MAS has
      one, send the link and it replaces these.

- [x] ~~**Home page — the 205 of 500 figure.**~~ FIXED 24 Sep. The source
      link now goes to NSE's Nifty500 Shariah factsheet, which lists 205
      constituents as of 31 August 2026.
- [x] ~~**Home page and compare page — "behind the Nifty 500" has no
      source.**~~ FIXED 1 Oct. The Nifty 500 factsheet is at
      niftyindices.com/Factsheet/ind_nifty_500.pdf. Both factsheets for
      30 September 2026 confirm the Shariah index is behind over 1 and 5 years
      (total return −3.87% vs −2.03%, and 5.52% vs 9.04% a year) and that
      financial services are 30.58% of the Nifty 500 and 0.18% of the Shariah
      index. The claim that this is the *main reason* had no source, so it is
      gone; both pages now state only the facts, and the compare page shows
      the two indices in a small table. Logged in the corrections log.
- [x] ~~**Compare page — the returns table is empty.**~~ FILLED 1 Oct.
      Returns are worked out from each fund's NAV as reported to AMFI
      (Direct plan, Growth; the Nippon ETF has one plan), 30 Sep 2026 against
      30 Sep 2025, 2023 and 2021, annualised for 3 and 5 years. Checked
      against Value Research and Groww where they show the same figure (Tata
      Ethical 3 years 3.8%, 5 years about 5.5%). Fund size and expense ratio
      from Value Research's fund pages. Rows were re-ordered by fund size —
      the UTI fund was out of place — and that is logged. The NAVs used are
      in a comment under the table.
- The quarterly redo of the returns table moved to section 0b (5 Oct).
- [x] ~~**Compare page — TASIS source link.**~~ DONE 1 Oct: TASIS's home page
      says Tata Ethical and UTI Nifty 500 Shariah Index Fund are the only
      mutual funds it certifies, and that Taurus Ethical Fund is not certified
      by TASIS.
- [x] ~~**Compare page — Nippon document link.**~~ DONE 1 Oct: Nippon's own
      product note (February 2026) says the scheme "is not a Shariah compliant
      scheme", has not appointed a Shariah board and does not follow any
      dividend purification process. Because of this, the page no longer
      calls all six funds Shariah-compliant or says all six have a board —
      logged in the corrections log.
- [ ] **Nippon: dig into the contradiction properly.** The fund is literally
      called "Nifty 50 Shariah BeES" and tracks the Nifty 50 Shariah index,
      yet its own scheme objective says the scheme is not Shariah compliant.
      Find out why before writing about it at length. Things to check: whether
      the disclaimer is about the *fund wrapper* rather than the underlying
      index (cash holdings, securities lending, dividend income sitting in a
      bank account); whether it is a legal shield so the AMC is not held to a
      compliance claim it has no Shariah board to defend; whether it changed
      at some point in the fund's history; and whether any Shariah board has
      ever reviewed it. This is a genuinely strong video and a genuinely
      strong page — a fund sold under a Shariah name that disclaims being
      Shariah compliant — but only if the reason is established first rather
      than implied. Do not build a "gotcha" on a disclaimer that turns out to
      be routine legal boilerplate. UPDATE 1 Oct: the product note gives
      the fund house's own reason — no Shariah board and no purification at
      the fund level; the index itself is screened by TASIS for NSE. Still
      open: whether it ever had a board, and whether it changed over time.
- [ ] **Compare page — The Wealth Company Ethical Fund's board.** Launch
      year confirmed 1 Oct: launched 14 October 2025, first NAV 17 October
      2025. Its own fund page says it follows "select Shariah principles",
      uses the Nifty 500 Shariah TRI as its benchmark, and names no board, so
      the page says "None named" (2 Oct). Still worth checking its scheme
      information document for a Shariah board; if one is named, change the
      answer box and the line in the page's Sources part (since 6 Nov the
      board table and its chips are gone, and boards are never named).
- [x] ~~**Compare page — Taurus and Quantum: ShariahCap has no source
      link.**~~ CORRECTED 2 Oct. Neither fund's own documents name
      ShariahCap or any other Shariah board: Taurus's scheme information
      document (28 Nov 2025) says it "may also seek guidance from identified
      ethical advisors", and Quantum describes its own screening. So the
      ShariahCap claim is gone, the board column reads TASIS / None named /
      Its own screening / TASIS / No board / None named, and the page says
      two of the six are certified by a Shariah board, both by TASIS. Logged
      in the corrections log.

- [x] ~~**EPF page — four source links point at `#`.**~~ DONE 1 Oct. Who
      notifies the pattern and which ETFs EPFO buys: the Labour Ministry's own
      statement (PIB, 2 Dec 2024). It says the pattern is notified by the
      Department of Financial Services, not the Labour Ministry as the page
      said — corrected and logged. Contributions: Code on Social Security,
      2020, section 16(1)(a) (the labour codes replaced the EPF Act on
      21 Nov 2025). Malaysia: KWSP's Simpanan Shariah page.
- [x] ~~**Compare page — the "Launched" column has no source link (found
      5 Oct).**~~ DONE 12 Oct. All six years were right. Tata Ethical Fund:
      its own scheme information document (28 Nov 2025) says the new fund
      offer opened 9 April 1996. The other five: AMFI's scheme data file,
      which lists each scheme's launch date (Taurus 19 Feb 2009, Nippon ETF
      4 Feb 2009, Quantum 2 Dec 2024, The Wealth Company 24 Sep 2025, UTI
      5 Feb 2026) — AMFI gives Tata only as 2013, when today's plans began.
      The column heading now points at the new note (`data-src="src-launched"`),
      so the years are tappable like the rest.
- [ ] **PPF page — open the scheme rules link once (added 5 Oct).** The
      deposit limits and the lock-in now cite the Public Provident Fund
      Scheme, 2019, as published by India Post. The 5 Oct session found it
      by web search, which quoted the scheme's own wording (₹500 minimum,
      ₹1,50,000 maximum a year, 15 years, then 5-year blocks), but it could
      not open the PDF itself. Open it once and check it loads.
- [ ] **EPF page — the bands rest on Business Standard (20 Jul 2026).** The
      primary source is the Department of Financial Services' pattern for
      provident funds (notification of 2 March 2015, No. 11/14/2013-PR, as
      amended in 2016 when the government-securities limit went to 65%).
      India Code and the department's site didn't open from here. Link the
      notification itself when you can open it.
- [ ] **EPF page — confirm the latest declared interest rate.** EPFO declared
      8.25% for FY 2024–25. Sources disagreed on whether FY 2025–26 was also
      8.25% or not yet declared, so the page deliberately does not state a rate
      at all. Add one only once you have the EPFO announcement itself.
- [x] ~~**EPF page — confirm the Deoband fatwa reference.**~~ CHECKED 1 Oct:
      Fatwa 1084/915/B=1432 is live at the linked address and the quote
      matches word for word. The ACJU and Dr Khalid Zaheer quotes on the same
      page also match (the ACJU's own spellings "admit" and "quiet" are shown
      corrected in square brackets, as before).
- [x] ~~**EPF page — Darul Ifta Birmingham's VPF quote not yet checked.**~~
      CHECKED 2 Oct against the page text MAS copied from the ruling: both
      sentences match. The page now names the ruling in full: Fatwa ID
      05248, answered by Mufti Eunus Ali, 17 April 2021.
- [ ] **EPF page — consider adding an Indian ruling on VPF specifically.**
      The two rulings quoted on VPF are from Sri Lanka and the UK. An Indian
      darul ifta ruling on VPF would be a stronger fit for the audience.

- [x] ~~**PPF page — two source links point at `#`.**~~ DONE 1 Oct: the
      Department of Economic Affairs' small savings page (it lists every
      quarter's office memorandum) and the Indian Economic Service's
      Arthapedia page on the National Small Savings Fund.
- [x] ~~**PPF page — confirm the rate for the CURRENT quarter.**~~ DONE 1 Oct:
      the office memorandum of 30 Sep 2026 kept every rate unchanged for
      October–December 2026 — PPF 7.1%, Sukanya 8.2%. Both pages updated.
- The quarterly small savings rates check moved to section 0b (5 Oct).
- [x] ~~**PPF page — confirm both Deoband fatwa references.**~~ CHECKED
      1 Oct: both numbers and both quotes match. One wording fix: the page
      said the second questioner wanted "the Section 80C deduction"; the
      question itself says he wanted to save income tax through a PPF
      account, so the page now says that.
- [ ] **PPF page — look harder for a competing ruling.** The page states
      plainly that no ruling holding PPF interest is not riba was found, and
      says that is not a claim of consensus. Worth one more pass through Indian
      darul iftas before this page gets traffic.

- [x] ~~**NPS page — three source links point at `#`.**~~ DONE 1 Oct, and
      checking them showed the page was out of date: asset class A was merged
      into C and E in December 2025 (three classes now, not four); the equity
      class buys large-company shares directly rather than tracking indices;
      since October 2025 non-government subscribers can pick pension fund
      schemes with up to 100% equity; and central government staff can choose
      75% equity while young. All corrected and logged. PFRDA's own site
      blocks automated reading, so the circulars are linked from the
      record-keeping agency's copies (npscra.proteantech.in).
- [x] ~~**NPS page — the exit table has a deliberate hole.**~~ FILLED 1 Oct
      from the Ministry of Finance's summary of PFRDA's amended exit
      regulations (PIB, 19 Dec 2025): the ₹8–12 lakh band, government
      subscribers and leaving before 60 are all on the page now.
- [ ] **NPS page — the Unified Pension Scheme isn't covered.** Since April 2025
      central government staff in NPS can opt for UPS, which pays an assured
      pension. That is a different structure with its own Shariah question.
      Worth a section (or its own page) later.
- [ ] **NPS page — the annuity question has NO ruling attached.** This is the
      biggest genuine gap on the site. The page says plainly that no ruling on
      the NPS annuity requirement was found, and does not substitute a general
      insurance ruling for one. Worth asking a mufti directly — it would be
      original, citable material nobody else has, and it is the part of NPS
      that is forced rather than chosen.
- [x] ~~**NPS page — confirm the IslamWeb fatwa.**~~ CHECKED 1 Oct: number,
      date and wording all match; the questioner is a Karnataka government
      employee for whom NPS is compulsory, as the page says.

- [x] ~~**Digital gold page — upgrade three sources to primary ones.**~~
      DONE 1 Oct: SEBI's own press release (No. 70/2025); RBI's SGB FAQ plus
      the Government's July 2025 Rajya Sabha reply on the pause; and the
      providers' own pages for the structure table. The providers' pages
      showed one error — MMTC-PAMP keeps the gold in its own vaults, not a
      third party's — corrected and logged.
- [x] ~~**Digital gold page — two rows still rest on OroPocket.**~~ DONE
      2 Oct; OroPocket is no longer cited anywhere. GST: 3% from Business
      Standard (the GST Council kept it in September 2025); not refunded when
      you sell, from Aditya Birla Capital's guide. Storage, from each
      provider's own terms: free for 2 years at SafeGold (from the terms text
      MAS copied, since SafeGold's site refuses automated reading) and 5 at
      MMTC-PAMP and Augmont; after that it is charged for, the charge can come
      out of your gold, and MMTC-PAMP can buy the gold back. Augmont also
      requires delivery within 10 years. The old row ("then a small annual
      fee") was logged in the corrections log.
- The storage-terms check moved to section 0b (5 Oct).
- [x] ~~**Digital gold page — confirm the Islamonweb quotes word for
      word.**~~ CHECKED 1 Oct: both quotes, the author, title and both dates
      match.
- [ ] **Digital gold page — ask the providers the two AAOIFI questions.**
      Is a customer's gold tied to a specific, serial-numbered bar? Is a
      certificate issued on the day of purchase? The page says public
      information does not show either. A written answer from MMTC-PAMP,
      SafeGold or Augmont would be original, citable material — same idea as
      asking a mufti about the NPS annuity.

- [x] ~~**Sukanya page — replace the Wikipedia source.**~~ DONE 1 Oct with
      something better than India Post's page: the scheme rules themselves
      (Sukanya Samriddhi Account Scheme, 2019, as amended in 2020), published
      by the Finance Ministry's National Savings Institute. They settle the
      two open questions: the guardian runs the account until the girl turns
      18; and an account in default that is never revived still earns the
      scheme's rate until it is closed (now on the page). Small wording fix:
      the girl must be "under 10" at opening, not "up to 10".
- [x] ~~**Sukanya page — confirm the two quotes.**~~ CHECKED 1 Oct: the PTI
      quote matches (its typo "aiding" is still shown corrected as
      "[adding]"), and so does the TASIS answer, which is dated 17 September
      2022 (now on the page). One name fixed to match PTI: "Maulana", not
      "Mufti", Habiburrahman Khairabadi — he is described as the mufti of
      Darul Uloom Deoband.

- [ ] **Methodology page — cite AAOIFI Standard 21 directly.** AAOIFI's own
      web page for the standard currently shows unrelated content, so the
      30% / 30% / 5% limits are quoted from an academic paper that cites the
      standard (Qadi, Sharma and Medda, arXiv, 2025). Get the standard's own
      text — AAOIFI publishes its Shari'ah Standards as a book — and cite it
      with clause numbers. File: `methodology/index.html`, search for
      `FILL IN`.
- [x] ~~**Methodology page — confirm NSE's methodology is the latest.**~~
      DONE 12 Oct. It wasn't: niftyindices.com now points all three Shariah
      indices to its "Methodology Document for Equity Indices", September
      2026, section 34. One limit changed — interest income plus returns
      from interest-based investments is now up to 2.5% of total income (it
      was 3%, with an assumed 7.5% return). Debt (25% of total assets) and
      cash (90%) are unchanged, so the worked example and its script's 25%
      stand. Step 2, its source note and its quote were updated, every NSE
      link on the page now points to the current document, and the change
      is in the corrections log. /halal-stocks/ and the purification
      calculator followed on 6 Nov (the first item in this section).
- [ ] **Methodology page — find Dow Jones's announcement of its September
      2026 change.** The page says the Dow Jones Islamic Market indices went
      from a 33% debt limit to two limits under 30% on 18 September 2026. That
      comes from the September 2026 edition of Dow Jones's methodology
      document and its record of changes. If S&P Dow Jones Indices published
      an announcement of the change, link it next to the methodology as a
      second source. (S&P's separate Shariah index family shows 30% as well.)

- The monthly NSE factsheet update moved to section 0b (5 Oct).

## 2. Automating the data instead of typing it

Right now every number is typed into the HTML by hand. That doesn't scale
past a few pages, and hand-typed numbers go stale silently.

- [ ] Find a data source for fund AUM, NAV and returns that can be pulled
      automatically rather than retyped. Options worth checking: the AMFI
      daily NAV file (free, official, plain text), an AMC's own factsheet
      feed, or a paid market-data API.
- [ ] Decide where the numbers live. Likely answer: one JSON file per topic
      in `assets/data/`, which the page reads. Then updating a figure means
      editing one line in one data file, not hunting through HTML.
- [ ] Whatever the source, the rule stays: one figure per cell, same plan
      type, same date, one source.

## 3. Features still to build

In the order they matter, from the original plan.

- [x] ~~**Screen grid switch — by companies / by market value.**~~ BUILT
      1 Oct. Two buttons above the home page grid. "By market value" shows
      that the companies that pass are about 31% of the Nifty 500's value
      (against 41% by count). Worked out from the two NSE factsheets: Infosys
      is 1.83% of the Nifty 500 and 5.83% of the Shariah index, and both
      indices weight companies by free-float market value (the Shariah
      index's only caps are 33% per stock and 62% for the top three, far
      above Infosys), so 1.83 ÷ 5.83 is the Shariah index's share of the
      whole. This takes the place of the market-cap treemap. **Moved 6 Nov
      (part 2)** to /halal-stocks/, above its two figures; the home page
      keeps the squares with one short line.
- The per-rule switches for the screen grid were dropped (MAS, 5 Oct) —
  see section 9.
- [ ] **Quarterly movement in the screen grid.** Show companies entering and
      leaving compliance quarter by quarter, with a year marker. Needs NSE
      index constituent lists at each rebalance date.
- [x] ~~**Market-cap treemap.**~~ REPLACED 1 Oct by the "by market value"
      switch above, which makes the same point — 41% of companies pass, but
      only about 31% of the market's value — from NSE's own factsheets. A
      company-by-company treemap would need every company's market value,
      which NSE does not publish in a form the site can use.
- [x] ~~**Share-card button**~~ — built 30 Sep. A "Share as image" button
      sits under every answer box and every table (the code is
      `assets/share-card.js`, loaded on every page). It draws a 1080-pixel-wide
      picture — logo, heading, the answer or table, its source line, the page
      address and "not investment advice" — and opens the phone's share
      sheet; on a computer it downloads instead. Long tables show as many
      rows as fit and end with "…and N more rows on the page". Tables with
      more than five columns (the compare page's returns table has six) get
      no button. When a source note is too long for the picture, it keeps
      the part from "Source" onwards.
      **REPLACED 6 Nov (MAS):** the button now sits only under the main
      answer of a page (the first answer box), never under a table, and the
      picture no longer says "not investment advice". The table-drawing
      code is still in the file, unused, in case it is wanted again.
- [x] ~~**Installable site — the "app" (MAS, 6 Oct)**~~ — DONE 6 Oct, free.
      People install it from the browser: Chrome on Android shows an
      Install button on /app/ (or in its own menu); an iPhone uses Safari's
      Share → Add to Home Screen. It opens full-screen from the home screen,
      pages a reader has opened work offline (with a "You're offline" note,
      because a saved copy can be older than the live page), and it is
      always the live site when online. The pieces:
      - `manifest.json` — the app's name, icon, colours, the page it opens
        on, four long-press shortcuts on Android, and screenshots for
        Android's install sheet (`assets/img/app/`);
      - `sw.js` — the service worker that saves pages and answers offline
        (its comments explain the rules); `/offline/` is the page it shows
        for a page that was never saved (hidden from Google);
      - `/app/` — the install page, to share as purevesting.com/app;
      - `assets/img/icon-maskable-*.png` — the icon Android crops into its
        own shapes; every page's head has four "THE APP" lines, and the
        footer an "Install the app" button.
      **Day to day there is nothing to do:** new pages are saved
      automatically as people open them. Only if the PRECACHE list in
      `sw.js` changes, raise its VERSION by one.
      **If the app ever misbehaves** (say, people keep seeing an old page),
      replace everything in `sw.js` with the lines below and push. Every
      phone deletes its saved copies and goes back to being a plain
      website; the old `sw.js` can be put back once the problem is found.
      ```
      self.addEventListener('install', function () { self.skipWaiting(); });
      self.addEventListener('activate', function (e) {
        e.waitUntil(caches.keys().then(function (names) {
          return Promise.all(names.map(function (n) { return caches.delete(n); }));
        }).then(function () { return self.registration.unregister(); }));
      });
      ```
- [ ] **The app, later (only if wanted):** listing it in the **Microsoft
      Store** for laptops (free, packaged with PWABuilder); in the **Google
      Play Store** ($25 once; a personal account needs a government ID
      check and a 14-day test with 12 testers first); and **notifications**
      ("new video", "monthly update") — they need a small sender running
      somewhere, which Cloudflare's free tier can do. Not the Apple App
      Store: it usually rejects apps that are just a website.
- [x] ~~**Share cards for the compare page's two big tables**~~ — DONE
      5 Oct. Cards now take tables up to 6 columns. A column can be left
      off a card with `data-share="skip"` on its heading (the first table
      drops "Fund house", which repeats the fund's name), a cell can say
      something shorter on the card with `data-share-text`, and a table
      with several source notes under it gets every source on the card.
      The card always uses the page's own row order (fund size).
      **REPLACED 6 Nov:** tables get no share button any more (see the item
      above), and the "What each fund is" table is gone from the page.
- [x] ~~**Tap a number to see its source and date**~~ — DONE 5 Oct, on every
      page, by `assets/site.js` (part 3 of that file explains it, since
      8 Nov; it was section 2). Each
      figure takes the source note nearest to it; `data-src` points a
      figure, a column or a table at a specific note instead, and
      `data-src="none"` marks something that isn't a sourced figure (the
      calculators' answers). Without JavaScript the figures are plain text
      and nothing changes.
      **Changed 6 Nov:** the source notes moved into one closed "Sources"
      part at the bottom of each page (README rule 5). Each line in it has
      an id, and the figures point at it with `data-src` — on the figure,
      its table, or now also the paragraph or section around it.
- [x] ~~**Count-up**~~ — DONE 5 Oct: the home page's 204 counts up once, but
      only if it starts below the screen's edge; a number already on screen
      never animates. Mark any other whole number with `data-count`.
      Since 6 Nov (part 2) decimals count up too ("40.7%" on
      /halal-stocks/), and bars and squares fill in the same way.
- Not built, on purpose (5 Oct): **table sorting** — six rows fit on one
  screen, and sorting by return is the one view the compliance rules
  warn against (a shared screenshot of it reads as a ranking); and the
  **ticker strip** — it would add movement without adding information.
  Both were allowed by the brief, not required.
- [x] ~~**Source chips**~~ — built and in use on the EPF page: tap a scholar's
      position to read the exact wording it was issued in. Note the constraint:
      `<details>` cannot go inside a `<p>`, so a source chip sits between
      paragraphs, not mid-sentence.
      **REPLACED 6 Nov in part:** the chips ("What the fatwa says") stay,
      but no longer say who issued the fatwa (README rule 1); the link to
      each fatwa is in the page's closed Sources part. The same `<details>`
      also makes the closed "Read more" and "Sources" parts.
- [x] ~~**Corrections log**~~ — built 30 Sep at `/corrections/`, linked in
      the footer of every page and from the "Found something wrong here?"
      line on every instrument page and the methodology page. First entries
      logged 1 Oct (EPF, NPS, digital gold, and the compare and home pages)
      and 2 Oct (compare: ShariahCap; digital gold: storage), each with a
      "Corrected" line under the page's "Last updated" date. For the next:
      (1) fix the page; (2) add a card at the top of the log (the page has
      a ready-made example block to copy); ~~(3) put a "Corrected on [date]"
      line next to the corrected page's "Last updated" date, linking to
      the log.~~
      **REPLACED 6 Nov (MAS):** pages no longer carry a "Corrected · see the
      corrections log" line or a "Found something wrong here?" box. Steps 1
      and 2 stay; the log is linked from the Learn menu, /learn/ and
      /about/ (since 6 Nov, part 2, no longer from the shorter footer).
- [x] ~~**Purification calculator**~~ — built 30 Sep as its own page,
      `/purification-calculator/`, rather than inside the instrument pages:
      people search for it by name, and a page of its own can be shared.
      Linked from the methodology page's purification section and from the
      home page's "By goal" list. It shows the three common methods side by
      side (dividend-based, AAOIFI, and TASIS's modified AAOIFI), with the
      formulas as TASIS sets them out.
- [x] ~~**Feedback form and "Ask a question" form (MAS, 30 Sep)**~~ —
      built 30 Sep at `/ask/`, linked from the footer of every page, the home
      page's "By question" list and the corrections page. Both forms go
      through Web3Forms (free up to 250 messages a month), which emails each
      one to the address that owns the access key. A hidden trap box catches
      simple spam robots. The question form says plainly that personal "should
      I buy this" questions can't be answered, and that questions may be
      answered publicly without the asker's name.
      **REPLACED 6 Nov in part:** the "can't be answered… not registered to
      give it" note is gone (README rule 4); the line saying questions may
      be answered publicly, without a name, stays.
- [x] ~~**Connect the two forms to Web3Forms.**~~ DONE 2 Oct: MAS made the
      Web3Forms account with salam@purevesting.com, and its access key is in
      both forms in `ask/index.html`. The key is meant to be public — it only
      lets people send messages to that inbox. Still to do after the push:
      the test in section 0, and the shorter retention setting.
- [ ] **Halal finance near you: loans, cooperatives, by city (MAS, 30 Sep).**
      (Started: step 3.1, the halal map, Hyderabad.)
      The site so far covers investing. This adds borrowing and saving
      without interest:
      - **Loans and credit without interest** — Islamic cooperative credit
        societies, interest-free loan (qard hasan) groups, halal wallets,
        and whatever else actually exists and can be checked.
      - **By city** — a visitor picks their city and sees the options near
        them, as a map or a list.
      - **Every Islamic cooperative in India, mapped** — name, city, what it
        offers, its registration number and the law it is registered under.
      Before building it:
      - The data is the whole job. There is no official list of Islamic
        cooperatives. Places to start: each state's Registrar of Cooperative
        Societies, the Central Registrar's list of multi-state cooperative
        societies, and known networks of Islamic cooperatives — then confirm
        every entry directly before it goes up.
      - List only what can be checked, and describe rather than recommend,
        like the rest of the site. To many visitors a listing reads as an
        endorsement. Schemes sold to Muslims as halal have collapsed before
        and taken people's savings — IMA in Bengaluru, 2019, is the
        best-known — so each listing shows its registration and regulator.
      - Explain what protects a member's money. A credit cooperative society
        is not a bank, and deposit insurance (DICGC) covers banks, not these
        societies. Confirm this and say it plainly on the page.
      - Never take a fee from a listed cooperative without disclosing it on
        the page (see section 6).

## 3b. Visual polish

Things MAS flagged while reviewing pages. Both done.

- [x] ~~**Too much empty space between sections.**~~ FIXED 18 Sep. Three
      spacings were stacking before every heading: the first section's bottom
      padding, the next section's top padding, and the heading's own
      margin-top — 72+72+40 = 184px on desktop. Now one clean 72px break
      (48px phone). Fixed globally in `site.css`, applies to every page.
      Original note kept below for reference:
      ~~**Too much empty space between sections on the compare page.**~~
      Specifically: a big gap between the contents-list and "What each fund
      is", and again before "Size and returns". Worth checking whether this
      is `--section` spacing stacking up around the `.toc` nav, or something
      more specific to that page's structure. The EPF page's answer box was
      already tightened once for a similar reason — check whether the same
      fix applies here, or whether the empty table (all dashes, section 1
      above) is what's making the "Size and returns" section look
      disproportionately tall and empty.
- [x] ~~**Bring back the green dot**~~ — DONE 2 Oct. The logo icon now
      sits where the dot used to be, so the dot moved to the end of the
      wordmark, on the baseline like a full stop: "Purevesting." with a green
      dot. It is one rule in `site.css` (`.site-logo::after`), so the header
      HTML is unchanged, and the social preview image has it too. If MAS
      remembers it somewhere else, it's a one-line change.

## 4. Pages not built yet

- [x] ~~`/methodology/`~~ — built 24 Sep. The two screening steps, the
      AAOIFI and NSE limits with sources, a worked example you can change,
      purification, what the screen does to the real market, and why halal
      stock lists disagree. Linked from the home page's "By goal" list. Its
      header link is still switched off — see the nav item below.
- [x] ~~`/instruments/epf/`~~ — built. Source links filled 1 Oct.
- [x] ~~`/instruments/ppf/`~~ — built. Source links filled 1 Oct.
- [x] ~~`/instruments/nps/`~~ — built 18 Sep. Source links filled and
      page brought up to date 1 Oct; the annuity question is genuinely open.
- [x] ~~`/instruments/digital-gold/`~~ — built 23 Sep. Covers physical gold,
      gold ETFs and SGBs in one comparison table as well.
- [ ] `/instruments/sovereign-gold-bonds/` — the planning pipeline lists the
      SGB "trap" (2.5% interest on top of the gold price) as its own priority
      video. The gold page covers it in one row and one paragraph; a full page
      can follow the video.
- [x] ~~`/instruments/sukanya-samriddhi/`~~ — built 23 Sep. Every row on
      the `/instruments/` index is now a live link.
- [ ] **Instruments for the first website draft: DONE at five pages** — EPF,
      PPF, NPS, digital gold, Sukanya Samriddhi (MAS's call, 23 Sep). This is
      not the final list. More instruments get added after the first draft,
      taken from the planning chat's pipeline doc (smallcases, foreign Islamic
      ETFs, REITs, savings accounts, insurance, crypto and the rest). The SGB
      page above is the natural first one.
- [x] ~~`/instruments/`~~ — built 18 Sep, and the "Instruments" link is now
      LIVE in the header and footer of every page. It is not just a list: it
      carries a summary table of where the rulings land, and the
      compulsory-vs-voluntary through-line that runs across instruments.
- [x] ~~`/newsletter/`~~ — built 24 Sep. What an issue contains, the
      sign-up form, and links to the methodology, instruments and compare
      pages. Once issues exist, add a link to the Beehiiv archive of past
      issues.
- [x] ~~`/about/`~~ — built 5 Oct. What Purevesting is (the one-line
      description Google should use), what it covers, how every page is
      made, who runs it, and where else Purevesting lives. Linked from every
      byline and from the footer.
- [x] ~~`/halal-stocks/`~~ — built 5 Oct: "How many Indian stocks are
      halal?" as its own page, so that search lands on a page made for it
      instead of the home page. Built only from figures the site already
      sources (NSE's factsheets and methodology). Linked from the home
      page, the methodology page and the footer.
- [ ] **Pages worth adding next** — each needs a session that can open
      websites (the 5 Oct one couldn't), because every Shariah position
      has to be quoted from the ruling itself:
      1. **Zakat on shares and mutual funds** — the channel already covers
         Zakat, and people search for it by name, especially before
         Ramadan;
      2. **Is a mutual fund SIP halal?** (it was a "soon" line on the
         home page until 6 Nov);
      3. **The full list of the 204 companies** on /halal-stocks/, from
         NSE's monthly constituent file (adds a monthly job) — note that
         /screener/'s "See all 501 companies" already lists them, with a
         "Halal" filter, so this may not be needed: MAS's call;
      4. **Interest in loans and EMIs** — on the channel, not on the site;
      5. **Purevesting GPT** — once MAS sends the link (section 0).
- [ ] When each page goes live: follow "How to add a page" in README.md
      (since 8 Nov) — a card on its hub page (`/instruments/`, `/tools/`
      or `/learn/`), one line in the right menu list on every page,
      `sitemap.xml`, and its link picture. (There are no "soon" lines or
      table rows any more.)
- [x] ~~**Header nav.**~~ DONE 24 Sep. Every page now shows Instruments |
      Compare | Methodology | Newsletter in the header, and the same four in
      the footer. The compare page and `_template.html` got the missing
      "Shariah positions are quoted…" sentence in the same batch, so the
      header and footer are now identical on every page. Menu REPLACED
      12 Oct — section 0c. Footer disclaimer **REPLACED 6 Nov (MAS)** by one
      short line; the full wording lives on /disclaimer/ only.
- [x] ~~`/privacy/`, `/disclaimer/`, `/tools/`, `/learn/` and the "page not
      found" page (`404.html`)~~ — built 12 Oct (section 0c).

## 5. Analytics and tracking

- [x] ~~**Cloudflare Web Analytics**~~ — DONE 30 Sep, automatic setup:
      Cloudflare adds the counting script to every page by itself. The old
      commented-out snippet at the bottom of every page was removed on
      30 Sep and replaced with a one-line note saying so. Never paste a
      Cloudflare snippet into a page — it would count every visit twice.
- [x] ~~**Google shows a blank icon instead of the logo (MAS, 30 Sep).**~~
      Site side FIXED 30 Sep (`favicon-192.png` listed first, plus
      `favicon.ico`), indexing requested by MAS 5 Oct, and the logo and site
      name added as structured data 5 Oct. What's left is waiting for
      Google — see section 0, item 9.
- [x] ~~**Google Search Console**~~ — DONE 30 Sep. Once a week, open the
      Performance report (which searches found the site) and the Sitemaps
      page (`sitemap.xml` should show status "Success"). The first search
      data takes a few days to appear.
- [x] ~~**Google Analytics (GA4).**~~ DECIDED 25 Sep: not now. Cloudflare Web
      Analytics plus Search Console cover what the site needs at this stage.
      GA4 uses cookies, so it would need a consent banner for European
      visitors, and it adds a heavy script to every page. Revisit when a
      sponsor asks for audience detail Cloudflare can't give, or when paid
      campaigns start and sign-ups need tracking to their source.
- [x] ~~**Structured data (SEO), 5 Oct.**~~ Every page now carries a
      JSON-LD block that Google reads: the home page says the site is
      called "Purevesting" (so results stop saying "purevesting.com"), gives
      the logo (`/assets/img/logo-512.png`), the one-line description, the
      founder, and links the YouTube channel, Instagram and the newsletter
      as the same organisation; every article page names its author, its
      dates and its place in the site (breadcrumbs). The one rule to
      remember: when a page's "Last updated" date changes, change
      `dateModified` in its block to the same date.
- [ ] **Bing Webmaster Tools — after Search Console has run for a week.**
      Bing's results also feed other search engines, such as DuckDuckGo and
      Yahoo. Sign in at bing.com/webmasters and use the option to import from
      Google Search Console — it copies the site and the sitemap across.
- [x] ~~**Fix www.purevesting.com**~~ — CHECKED 30 Sep: www.purevesting.com
      now opens the site instead of the Cloudflare 522 error page.
- [ ] **purevesting.in redirect is still "temporary" (302).** It works, but
      a "permanent" redirect (301) is the correct signal to Google. MAS added
      a 301 Redirect Rule in Cloudflare, but on 2 Oct the address still
      answered 302, and www.purevesting.in didn't respond at all. What to
      check is in section 0, item 4.

## 6. Sponsors and referral tracking

The plan: approach sponsors, and be paid commission on people who reach them
from the Purevesting site. That requires proving how many people came from
here, which needs building before the first sponsor conversation, not after.

- [ ] **Commission links with tracking BOTH sides can trust (MAS, 23 Sep).**
      A commission deal needs a count of referred people that you and the
      sponsor both accept — not just the sponsor's own figure, and not just
      yours. Kinds of setup to look into: a neutral third-party affiliate
      network, where both of you log into the same dashboard; the sponsor's
      own affiliate platform with read-only access for you; a unique coupon
      code per channel, so every redemption is unambiguous; and UTM tags on
      every link, so the visits appear under Purevesting's name in the
      sponsor's own analytics. Before any deal, check the sponsor against the
      SEBI RA guide in project knowledge — once you are registered, every paid
      relationship must be disclosed as a conflict, and distribution
      commissions from your own research clients are barred (section 13,
      point 10). The items below are the starting notes on this.
- [ ] **Decide how attribution is proved.** Two realistic options:
      (a) the sponsor gives a unique link or coupon code used only on this
      site, and their own system counts it — simplest, and the sponsor trusts
      their own numbers over ours;
      (b) outbound clicks are counted on our side and the two sets of numbers
      are reconciled — more work, and sponsors tend to trust their own data
      anyway. Option (a) is almost certainly the right starting point.
- [ ] **Build outbound click counting** so there is a number to negotiate
      with, even if the sponsor's own count is the one that gets paid on.
- [ ] **Decide the disclosure wording.** A paid or commissioned link must be
      labelled as one, visibly, on the page it appears on. This is both a
      legal expectation and the entire basis of the site's credibility.
- [ ] **Decide where sponsored links are allowed to appear.** A strong default:
      never inside a comparison table, and never on a page that compares the
      sponsor against competitors. Keep them in clearly marked blocks.
- [ ] Check whether taking commission on financial products changes anything
      about SEBI positioning. Getting paid to send people to a financial
      product is a different activity from publishing educational content.
      Worth a lawyer's opinion before the first deal, not after.

## 7. Assets still needed

- [x] ~~**Photo for the byline**~~ — DONE 2 Oct from MAS's photo:
      `byline-96.webp` and `byline-192.webp` in `assets/img/`, and the byline
      image switched on in every page that has a byline.
- [x] ~~**Social preview image**~~ — DONE 2 Oct: `assets/og/default.jpg`,
      1200×630, 70 KB, JPG (WhatsApp previews are unreliable with WebP). The
      logo, "Purevesting." with the green dot, "Halal finance in India, made
      better", and a small grid like the home page's. Every page already
      points to it.
- [x] ~~Per-page preview images~~ — DONE 5 Oct: every page has its own
      1200×630 JPG in `assets/og/`, named after its address (e.g.
      `instruments-epf.jpg`), all under 80 KB. They are made from
      `og-template.html` (never published): ask the website chat to make
      one for each new page. The home page keeps `default.jpg`. The four
      pages of 12 Oct have theirs too (privacy, disclaimer, tools, learn);
      the "page not found" page uses `default.jpg`.
- [x] ~~Eventually, a different preview image per page type rather than one
      default for everything.

## 8. Housekeeping

- [x] ~~**Rename `.gitignore.txt` to `.gitignore`**~~ — checked 24 Sep: the
      file in the repo is already called `.gitignore`.
- [ ] **Stop publishing files that are only meant for the repo (found
      24 Sep).** The live site publishes everything in the repo folder. That
      includes this TODO file — anyone can read it at purevesting.com/TODO.md,
      section 6 included — and the hidden `.git` folder, which holds the whole
      history of the repo. `.gitignore` can't fix this: it decides what goes
      into git, not what Cloudflare publishes. The fix is the `.assetsignore`
      file in the repo root (sent 24 Sep). After pushing it, check that
      purevesting.com/TODO.md and purevesting.com/.git/HEAD both show "page
      not found". If you ever want this TODO public, delete its line from
      `.assetsignore`. CHECKED 24 Sep after the push: TODO.md, README.md,
      index-old.html, _template.html and the .git folder all give "page not
      found" on a fresh request. (index-old.html was deleted on 12 Oct; git
      keeps its history.)
- [x] ~~Fill the Beehiiv publication address~~ — DONE 30 Sep: every sign-up
      form (the footer on every page, and the top of `/newsletter/`) now
      goes to https://halaledge.beehiiv.com/subscribe.
- [x] ~~**Sign-up form test — FAILED (MAS, 1 Oct).**~~ FIXED 1 Oct: the
      email box is gone from the footer (it now has a "Subscribe to
      HalalEdge" button that goes to /newsletter/), and /newsletter/ has a
      "Subscribe on Beehiiv" button, so the email is typed once, on Beehiiv.
- [x] ~~**Beehiiv's embedded sign-up form.**~~ DONE 2 Oct: Beehiiv's own
      sign-up box now sits on `/newsletter/`, so people sign up without
      leaving the site. It loads only on that page; the footer button on
      every other page leads there. Without JavaScript, the page shows a
      "Subscribe on Beehiiv" button instead, and the line under the box links
      to Beehiiv's own sign-up page in case a browser's blocker stops the box
      from loading. Test it — section 0, item 2.
- [x] ~~Paste three real YouTube video IDs into the home page video
      cards.~~ DONE 2 Oct with three published videos: "Halal (ethical)
      investing kya hai?", "Muslims ne banaya tha duniya ka pehla bank" and
      the Zakat basics Short. Titles taken from YouTube itself.
- Swapping in the flagship videos is now a monthly job (MAS, 5 Oct) —
  see section 0b.

## 9. Obsolete — decided against

Kept here so nobody re-plans them by accident. Each says who decided and
why.

- ~~**Screen grid — one switch per screening rule.**~~ DROPPED by MAS,
  5 Oct. Turning the business test or the debt test on and off needs, for
  each company, which rule it fails. NSE and TASIS publish only the final
  list of companies that pass, not the reasons, so it would mean buying
  TASIS's screening data (or a market-data vendor's) — not worth it. The
  grid keeps its "by companies / by market value" switch, which is built
  from NSE's free factsheets.