# Purevesting website

The site at purevesting.com: halal finance for Muslims in India —
investing, saving and borrowing. The rules come first; the guide to how
it is built is after them.

## Writing rules — read these first

Our visitors are Muslims in India who want to invest, save or borrow the
halal way. Most are beginners, and many speak Hinglish. They come with one
question, like "Is Zomato halal?" or "Is EPF halal?", and want the answer
fast. Write for them, not for MAS and not for a research paper.

These rules were set by MAS on 6 November 2026. They replace any older rule
in TODO.md, or in a comment in the code, that says something different.

1. **Never name a madrasa, a school of thought or a mufti.** Not Darul Uloom
   Deoband, and not any other. If we name one, people who follow the others
   leave. Just say "a fatwa" or "scholars". This goes for the Sources part
   too: describe the fatwa ("a fatwa on provident fund"), don't say who
   gave it.
2. **Simple everyday English, short sentences.** Explain a hard word the
   first time you use it: riba (interest).
3. **Answer first.** Every page starts with the answer, in 2 or 3 short
   lines.
4. **If a sentence is only there to protect us or to explain the page, cut
   it.**
5. **Sources stay, but out of the way:** one "Sources" part at the bottom of
   each page, closed.
6. **Don't change any fact, number or what a fatwa says.** Only change how
   it is said.

### What that means in practice

- **No names people don't know.** TASIS, ShariahCap Advisors, AAOIFI, Dow
  Jones and the like stay out of the page text: say "a Shariah board" or
  "the international standard". Names people already know, like NSE, SEBI
  and RBI, are fine.
- **Don't explain the page.** No "How to read this table", no "What this
  page contains", no "What the answer means". People can see the page. If
  something is really needed, put it under a "Read more" that stays closed.
- **One disclaimer line, in one place.** "Not investment advice", "we never
  recommend", "not a recommendation", "not a ruling" appear only in the one
  short line in the footer and on the /disclaimer/ page. Nowhere else.
- **Bare minimum caution (MAS, 23 Dec 2026).** Caution irritates people, and
  they leave. No tick, question, note or promise that is there only to be
  careful: no consent ticks, no data notes, no "your numbers stay on your
  phone", "never sold", "we never hold your money", "ask a scholar you
  trust", "not checked yet", and no lists of what we did not find. Delete
  such a line; don't hide it under "Read more". What stays: /privacy/ and
  /disclaimer/ (short and true), the one footer line, the one small line
  under the Ask form, and one short line where someone could really lose
  money. This wins over any older prompt that asks for ticks, consent boxes
  or careful notes. The checker stops these words, also in hidden parts and
  in the tools' scripts (`CAREFUL_WORDS` in `scripts/check_site.py`).
- **No long notes in the middle of a page.** If a note has a fact the
  visitor needs, say it in one short sentence in the text.
- **Bylines.** On article pages: MAS's photo, name and the date, nothing
  else. No "min read", no "Corrected · see the corrections log" line. Tools,
  hub and legal pages have no name line. No "Found something wrong here?"
  boxes anywhere.
- **"Share as image" only under the main answer** of a page, never under
  tables.
- **End every article with one friendly line:** "Still have a doubt? Ask
  me", linking to /ask/. Under it, one more line: "Get one answer like
  this every week. Join free →", linking to /join/ (MAS, 17 Nov 2026,
  step 0.3).
- **Purevesting covers all of finance — investing, saving and borrowing —**
  not only investing. Use those words when the site talks about itself.

## The look — set by MAS on 6 November 2026, made new on 23 December 2026

The site should look light, youthful and interesting. Never boring, never
like other finance sites.

1. **A white page, with strong colour in big blocks.** Emerald green is the
   brand: buttons, links and "Halal". Sky blue is for the top of a page,
   bands, tiles, answers and icons. The logo's gold is for zakat, giving and
   the Riba Check. **No dark green** and no cream (MAS, 23 Dec 2026).
2. **Fewer words, more drawings.** Simple icons, small illustrations,
   charts and diagrams instead of paragraphs and tables. Draw them as
   simple SVG, or plain HTML and CSS, so pages stay fast: no pictures of
   text, no chart libraries.
3. **One family of drawings.** Flat shapes, no outlines, no shadows, the
   site's own colours. People have no faces. The world is an Indian
   home and its street: rooms, a gullak, an almirah, a kite, rooftops,
   milestones. The growing plants are the three leaves of the logo.
4. **Some simple animation.** Numbers count up, squares and bars fill in,
   cards rise gently into view, buttons react to a tap. Light and quick,
   and all of it switches off when a phone asks for less motion.
5. **Two fonts.** Bricolage Grotesque for headings, Plus Jakarta Sans for
   text and numbers. Nothing else.
6. **Phone first.** Check every change on a small phone (360px wide), a
   normal phone (390px) and a computer. Nothing on a page slides sideways.

### A block's colour says what it is

| Block | How it looks | It means |
|---|---|---|
| `card` | white, a thin line | read this |
| `tile` | pale blue (white on a blue band), an arrow | tap this |
| `answer` | pale blue, a sky-blue line | the answer |
| `answer-card` | pale gold, a gold line | an answer about zakat or giving (blue on the debt planner) |
| `do-card` | pale green, an arrow | what people do instead |
| gold block (`--sun`) | strong gold, dark words | the Riba Check and the full plan |

No shadow, except under things that float (a menu, a popup, a report).
No coloured stripe down one side of a box.

### The colours

All of them are in `assets/site.css`, section 2. Use the names, never the
codes.

| Name | Colour | For |
|---|---|---|
| `--white` | #FFFFFF | the page, cards, tables, the search box |
| `--mist` | #EFF6FA | a quiet box inside a white card |
| `--ink`, `--ink-2`, `--ink-3` | #12222D, #465763, #566773 | text: main, second, small notes |
| `--line` | #D5E4ED | thin lines |
| `--green` | #0BA36F | "Halal", passing squares, green drawings |
| `--green-deep` | #08805A | buttons, and links on white |
| `--green-ink` | #076A4B | links and words on a blue, green or gold tint |
| `--green-tint` | #D3F6E6 | "What people do instead", the steps on the home page |
| `--sky` | #1C96E3 | drawings, chart bars, the line round an answer |
| `--sky-deep` | #0A6CA8 | blue icons and small blue words |
| `--sky-ink` | #0B4A6F | headings and text on blue |
| `--sky-field` | #A6DDFC | the strong blue: the home page's sky, the videos band, the footer |
| `--sky-soft` | #BDE4FB | empty chart tracks, squares that do not pass |
| `--sky-tint` | #DFF2FE | blue bands, tiles and answers |
| `--gold` | #EEBC35 | the logo's gold: lines and drawings |
| `--gold-deep` | #946200 | gold icons and small gold words |
| `--gold-ink` | #6B4700 | headings and text on a gold tint |
| `--gold-tint` | #FFF3CF | zakat answers, the pale circle behind a gold icon |
| `--sun` | #FFD358 | the full gold block, always with dark words on it |

On the strong blue (`--sky-field`) use only `--ink`, `--ink-2`, `--sky-ink`
or `--green-ink` for words. `--green-deep` is too pale there, except in a
very big heading.

**Text sizes have names too** (section 2): `--text-xs` (13px) up to
`--text-4xl`, `--title` for the H1 and `--heading` for the H2. Never type a
size in a rule. Nothing is smaller than 13px.

Gold is for zakat, sadaqah and purification (MAS, step 1.1, 21 Nov
2026), and since 23 Dec 2026 for the Riba Check. Gold icons are the same line
drawings as the blue ones, in `--gold-deep` on a `--gold-tint` circle
(`class="icon icon-gold"`). Gold on its pale tint passes the contrast
test for small text (4.8 to 1).

Gaps have names too, in the same section: `--space-1` (4px) up to
`--space-8` (72px). New parts use them instead of typing sizes.
`--tap-main` (48px) is the height of a tool's main box or button; every
other tappable thing stays at least `--tap` (44px).

The blues were checked against the green with a colour-blindness test
(they stay far apart for people who can't tell red from green) and for
contrast. Red is only for four things: the cost of a loan, on the loan
calculator; the screener's "✗ Not halal" (MAS, 17 Nov 2026); on the
debt planner (step 2.5), the interest amounts and the warning "At this
payment this loan never ends." (`debt-red`); and, on the Riba Check result
page (8 Dec 2026), the riba you pay, the "Riba found" light and the heavy
end of the EMI pressure bar. That page also uses amber (the middle light:
"Scholars differ", the riba you receive, the middle of the pressure bar)
and green ("Clean", "light"). Its lights are a coloured dot with a word
beside it, never an emoji and never a colour alone. Any other "doesn't
pass" is grey. Never colour a real fund's returns.

### What that means in practice

- **Rhythm.** Sections alternate: white, then a blue band, then white.
  Never two blue bands in a row.
- **Icons** are 24-pixel line drawings: 2px lines, round ends, no fill,
  drawn in `--sky-deep` on a `--sky-tint` circle. Green only when the icon
  means "Halal" or is a button. No emoji, no photos as icons.
- **Charts** do one job each: bars no thicker than 24px with rounded
  ends, one colour per chart unless the chart compares two things, and
  the numbers written in the HTML as well, so they read without
  JavaScript, to screen readers, and still show their source when tapped.
  A big number on its own uses ordinary figures; numbers in a column use
  same-width figures (`.num`), so they line up.
- **Tables** turn into a stack of small cards on a phone. If a table has
  only a few rows, try a chart or cards instead.
- **Motion** never hides anything for long and never moves text someone is
  reading: a number already on screen when the page opens never counts up.

Added by MAS on 6 November 2026 (part 3):

- **The answer first and big; a long list behind one button.** The
  screener shows ✓ Halal (green), ✗ Not halal (red) or ? Don't know yet,
  big, with one small line under it: "Source: NSE's Nifty500 Shariah
  index, [its date]. Other lists can differ — see why", where "see why"
  links to /methodology/#disagree (the home page's 500 squares have the
  same line, and the one box adds "Companies: NSE's Nifty500 Shariah
  index, as of [its date]" under a company's answer). Its 501 companies, and the boycott list, open with one
  "See all" button. The list stays in the page, so Google reads it.
- **Three answers, three meanings (MAS, 17 November 2026).** ✓ Halal: in
  NSE's Shariah index. ✗ Not halal, in red: a Nifty 500 company that was
  screened and failed. ? Don't know yet: outside the Nifty 500, so never
  screened. The list's buttons are All · Halal · Not halal.
  `scripts/update_screener.py` writes these words every month. Since
  19 November 2026 the search also knows every other company on NSE: it
  names the company, with "? Don't know yet" and why (on NSE, but not in
  the Nifty 500, so not screened).
- **No table may need sideways scrolling on a phone.** A table becomes
  cards on a phone, or a chart, or goes under a "Read more".
- **Calculators:** the boxes and the answer, drawn as a chart, on the
  first screen of a phone; tables and long explanations under "Read
  more".
- **A video on the same topic goes near the top**, as a small card that
  links to YouTube. Only where one really fits.

Added by MAS on 8 November 2026 (part 4):

- **Instrument pages** (EPF, PPF, NPS, Sukanya Samriddhi, digital gold)
  start with the answer drawn — the parts side by side, each with a sign
  (✓ ✗ ? !) and the answer in a word or two — then how it works as a small
  drawing (your money → where it goes → what you get), what scholars say
  as short cards ("a fatwa", never who), and what people do as icon
  cards. Long details under "Read more"; Sources at the bottom, closed.
- **Hub and legal pages are short.** One card or tile per thing; long
  text under "Read more".
- **Clear code beats short code.** Simple names, and a short plain-English
  comment above each part saying what it does and where it shows.

Added by MAS for step 1.3 (30 November 2026):

- **The answer-page pattern** (the zakat answer pages, /zakat/gold/,
  /zakat/shares-mutual-funds/, /zakat/pf-ppf-nps/), top to bottom: the
  answer card first (the answer drawn, with its signs) · where the
  answer is "no" or "scholars differ", "What people do instead", as
  pale green cards (step 2.4, below) · what scholars say, as short
  cards · what people do in practice, as icon cards · one link to the
  tool · "Still have a doubt? Ask me" and the join line · Read more ·
  Sources, closed.
- **Every Shariah point is quoted from the ruling itself**, and the
  ruling is in Sources. A ruling we could not open is not used.
- **Where scholars differ, both views sit in two cards of the same size**
  (`views`, below), and nothing after them. We give no ruling of our own.

Since the new look of the zakat pages (23 December 2026):

- **The answer is a drawing.** Each part of the answer has its own small
  scene (an almirah with gold, a woman wearing jewellery), then the sign and
  one or two words. Zakat answers are pale gold (`answer-rooms`).
- **One line for each question.** "What scholars say" is a list of folds
  (`fold-list`): a small drawing, the question, the answer in a few words.
  A tap opens the rest, with the ruling's own words.
- **"What people do" has no boxes** (`do-steps`): an icon, a few words.

Since the new look of the Riba Check and sign-up pages (23 December 2026):

- **EMIs are a sack someone carries.** On /result/ it is small, medium or
  big, like the light. On /plan/ it is put down on the ground when the plan
  closes the loans. The loan-free month is a page of a wall calendar.
- **The number first, its parts under it, the reasons folded** ("What is
  counted", "How you save it"). When the words are the answer (no saving,
  no money left), they stay open.
- **An example is marked as an example** (the report on /riba-check/, the
  email on /newsletter/), and its figures and words are the site's own.

Since the new look of the calculators (23 December 2026):

- **The boxes first, the answer drawn beside or under them.** The answer is
  a flat pale-blue card (pale gold for money to give away). Tables, rates
  and "How it is worked out" are folds under it (`fold-list`).
- **The drawing follows the numbers.** A loan is one blue house (or car,
  cap, bag or card) for what you borrow, and red ones for the interest. A
  SIP is a row of plants: the clay part is what you put in, the green part
  is the growth.
- **Before anything is typed, show an example**, marked "Example" (the debt
  planner), or the answer in words ("All of it", the interest tool).

Since the new look of the loans and banking guides (23 December 2026):

- **Help first, rules after.** Someone who comes scared sees three buttons
  beside the answer ("An agent broke a rule"), then what to do, then the
  rules. On /is-it-registered/ the check comes before the warning signs.
- **People, not arrows.** A cooperative is drawn as members round one
  gullak (a clay money box).
- **Easy boxes before hard ones**, and a "Where do I find these?" link
  beside the hard ones (the purification calculator).
- The maths did not change. It still sits in `assets/calc/` and `assets/tools/`,
  or in the page.

Since the new look of the last 27 pages (23 December 2026):

- **A short top with one drawing** (`door-short`), so the first useful thing
  is on the first screen of a phone.
- **The legal pages are short** (step 2.9, 23 December 2026). /privacy/ is
  one short card for each thing, /disclaimer/ is five lines. Change their
  words only if MAS says so, or when what the site does changes.
- **A place page shows only what we found.** The phone, email and website
  come first. An empty cell of its line shows nothing.
- **"Not a bank" is dark gold**, on the society's page and on its card
  (step 3.6: it was a dark blue box before).
- **No cheerful drawing on /stop-the-genocide/.** The search comes first.

Added by MAS for step 2.2 (6 December 2026) — the four rooms, the menu and
the bottom bar:

- **Four rooms.** Purevesting covers all of a family's money, in four
  rooms, always in this order: **Loans & riba** (`/riba/`, riba means
  interest) · **Save & bank** (`/save/`) · **Invest** (`/invest/`) ·
  **Zakat & giving** (`/zakat/`). Each page about money belongs to a room;
  a page that fits two (the interest tool, the purification calculator) is
  listed in both rooms, and its blue room link goes to the first one.
- **A room page** is short: at most three phone screens. The H1 is the
  room's name with one simple line under it, and a drawing (`room-door`).
  Then "Start with these 3" — the questions most people come with. Then
  "Also in this room" — the room's other pages. No link comes twice. Then
  the Ask line and the Join line. All four rooms have this shape since
  23 Dec 2026.
- **The small blue line above a heading** (the "eyebrow") on a room's pages
  is a link to that room, so a visitor can always step back up to it.
- **The menu on a computer** (736px wide and more): six words on one line —
  Loans & riba · Save & bank · Invest · Zakat · Tools · Learn — then the
  green Join button. Each word opens its list when the pointer rests on it.
  The amber "Stop the genocide" button stays at the far end from 1024px.
- **The menu on a phone** (under 736px): the header is the logo and the
  Join button, nothing else. The words live in the bottom bar and the
  footer instead.
- **The bottom bar, on a phone only**: five plain links — Home · Search ·
  Tools · Me · Ask (Me took Learn's place in step 5.1, 25 December 2026;
  Learn is on the home page and in the footer). Each is a 24px line icon over one small word, the
  bar is 56px tall (plus the phone's own safe area), white, with one thin
  line on top. The tab of the page you are on is green: only Home, Search
  (the search page), Tools, Me and Ask light up, so a room page, a
  calculator or an answer page shows no green tab. The bar steps aside
  while a text box has the keyboard open, and comes back after. Every page
  keeps room at the bottom, so nothing hides behind it. Search leads to
  /search/, the page of the one box (since step 2.3).
- **Every room is two taps from any page**: on a computer, one tap on the
  menu; on a phone, Tools in the bottom bar, then one of the four room
  chips under the tools (Learn has the same chips at its top). The footer of every page lists the
  four rooms too.

Added by MAS for step 2.4 (6 December 2026):

- **After every "no", a way forward.** An answer page whose answer is
  "no" or "scholars differ" has, right under the answer card, a block
  titled "What people do instead" (`do-instead`, below): one to three
  small cards, each an icon, three to five words and one link, on pale
  green. It goes in the answer-page pattern straight after the
  answer card, before what scholars say.
- **A card says what exists and where to look.** It never says "you
  should", never names one fund, one company or one product as the
  choice, never promises a return, and links only to our own pages and
  tools. It uses only facts already on our pages; a card that needs a
  new fact waits until MAS has said yes to the fact.
- **It is not a second "what people do in practice" part.** It moves
  the best one to three items of that part up under the answer, as
  cards. The longer part stays where it is.
- **Where no halal option exists in India, a card says so:** "No halal
  option exists yet", with the link "Tell me when it exists" → /join/.
- **Where it is today:** EPF, PPF, NPS, Sukanya Samriddhi, digital gold,
  the Shariah fund comparison, the loan calculator, and the screener
  (only for "✗ Not halal"). The three zakat answer pages were not part
  of step 2.4, so they do not have the block yet.

## The guide — how the site is built

Plain files, no build step on the server: what is in this folder is what
goes live. Cloudflare publishes it on every push to `main` (it reads
`wrangler.jsonc`). One helper runs on your computer before you push: the
page maker (see "The page maker", below). It only rewrites files in this
folder.

### What each file and folder does

**The pages** — each folder is one address: `ask/index.html` is
purevesting.com/ask/.

| File or folder | What it is |
|---|---|
| `index.html` | The home page (new look 23 Dec 2026), in this order: the headline, its line and **the one box** · **the house**: an Indian home cut open, whose four rooms are the four rooms of Purevesting, each one a link (under the box on a phone, beside it on a computer) · "New here? Start with 3 steps", three milestones on a road · the Riba Check card, in gold · the 500 squares · "Ask me", with two short promises · my videos · the newsletter · Sources. In Ramadan, the season banner and (above the 3 steps) the season tile (see "The Ramadan switch", below). On a phone the headline, the box and all four rooms fill the first screen. The house is drawn in the page itself, one small SVG for each room; its colours are the `fill-…` and `line-…` classes in site.css, section 41. |
| `search/` | The Search page (step 2.3): the one box, and every answer for the words in the address (`/search/?q=zakat`), grouped by room. Without JavaScript the box is a plain form and the four rooms are links. Marked noindex, so Google does not list it. The bottom bar's Search tab opens it. |
| `start/` | The page for MAS's Instagram bio (step 2.3): the logo, one line, big buttons (the three first steps, Ask me, Join), then his newest video. Nothing else. It looks like `/links/`. |
| `screener/` | "Is my stock halal?" — the search and all 501 Nifty 500 companies. Rewritten every month by `scripts/update_screener.py`. Inside it, `outside-nifty500.js`: every other company on NSE (2,135), also written by the script. The search loads it only when a search has no exact Nifty 500 match, and then names the company with "? Don't know yet". Since 19 Nov 2026. Since 6 Dec 2026 (step 2.4) a "What people do instead" block shows under the answer, only when the answer is "✗ Not halal" (the page's own script shows and hides it). It sits outside the `SCREENER ROWS` marks, so the monthly script never touches it. New look since 23 Dec 2026: each answer is a shop (open: halal; shutter down: not halal; curtain closed: don't know yet). Three shops show under the box before anyone types; the page's script reads their answers from the list, so the monthly update keeps them right. |
| `halal-stocks/` | How many Indian stocks are halal: the big number, the squares (by companies or by market value), and two streets that show how much of each index is banks, insurers and lenders. The rest is folded. New look since 23 Dec 2026. |
| `methodology/` | How a stock is checked: the two questions as two drawings, then the two steps (eight small drawings of what is out, three tanks for the three limits), "Try it", and the long parts folded. New look since 23 Dec 2026. |
| `purification-calculator/` | How much to give away from share income. Three small drawings say why; "Your shares" (2 boxes), then "The company's year" (4 boxes, with "Where do I find these?"); one bar for each of the three methods. New look since 23 Dec 2026. |
| `compare/shariah-mutual-funds/` | The funds with a Shariah or ethical name: six drawn plants for the answer (four halal, two not halal), then the funds in those two groups. Its numbers are written by `scripts/update_funds.py` (step 4.2; see "How the fund numbers are made"). On a phone three buttons pick the return over 1, 3 or 5 years; a computer shows all three. New look since 23 Dec 2026. |
| `sip-calculator/`, `loan-calculator/` | The two calculators. The loan: five drawn buttons with typical rates; "What do you want to find?" (EMI, interest, amount or years; since 24 Dec 2026): the visitor fills in the three numbers they know and gets the fourth, big, on top of the answer; and the interest as red houses beside the blue one you borrow. Its sums are in `assets/calc/loan.js`. The SIP: the amount and the years, three returns to tap, and a row of plants, one per year. Tables and rates are folded. New look since 23 Dec 2026. |
| `instruments/` | EPF & more: a drawn cupboard with one shelf per instrument. Inside it, one folder per instrument: `epf/`, `ppf/`, `nps/`, `sukanya-samriddhi/`, `digital-gold/`. |
| `tools/`, `learn/`, `videos/` | The hub pages. `tools/` and `learn/` carry the season banner in Ramadan, and (since step 2.2) four small chips, one for each room. Since 23 Dec 2026 `tools/` opens with a street stall drawing and lists the tools in three groups (Loans and interest, Shares and SIPs, Zakat); the app tile and the chips are under them. |
| `join/` | "Join": the one place to join the email list. The heading, one line, Beehiiv's sign-up box and two small grey lines; on a 360px phone the heading and the box show without scrolling. Under them (since 23 Dec 2026): an envelope with the free guide coming out and MAS's photo as its stamp, two short points, and a link to the example email on /newsletter/. The Join pill at the top of every page, "Join free" in the footer, the home page's newsletter part and the line under "Still have a doubt? Ask me" all lead here. A WhatsApp Channel button waits inside comment marks for MAS's link. Since 17 Nov 2026 (step 0.3). A second line for Ramadan, "Join and get the zakat checklist.", waits inside comment marks too (step 1.4; see "The Ramadan switch"). |
| `newsletter/`, `ask/`, `about/`, `app/` | HalalEdge sign-up, with an example email coming out of its envelope (made from the answer on /instruments/epf/: if that answer changes, change it here too; since 23 Dec 2026); the question form (since step 2.7 it posts to the helper, `/api/ask`, and falls back to Web3Forms when JavaScript is off); about Purevesting; installing the app. Since step 2.8, /about/ also holds "My own road" under its first part: MAS's three lines and one bar, "My loans: [..]% paid". It is built but switched off inside comment marks until MAS writes his words and gives his number: see "How /how-we-work/ and \"My own road\" are kept true", below. |
| `map/` | **The halal map** (step 3.1): `/map/`, one page for each city (`map/<state>/<city>/`) one for each place (`map/place/<name>/`), and `map/all-india/` when a place works everywhere (step 3.5). **Made by the page maker from `data/places.csv`; never edit these pages by hand.** Since step 3.6 all three have MAS's own design: a "Your city" box, four buildings to tap (Save, Borrow, Get help, Give) and a white card for each place. Shown since 24 Dec 2026. |
| `asked/` | **People asked** (step 2.7): the questions I answered, grouped by room, newest first (`/asked/`), and one answer page for each (`asked/<slug>/`), in the answer-page pattern: the answer, then the words around it, "Where to look next" (after a "no", "What people do instead"), ask and join, and the closed Sources. **Made by the page maker from `data/asked.csv`; never edit these pages by hand.** A tile on /learn/. See "People asked". |
| `corrections/`, `disclaimer/`, `privacy/` | The corrections log and the two legal pages. Both are short since step 2.9 (23 Dec 2026): `privacy/` has one card for each thing the site keeps or counts, and who handles it; `disclaimer/` has five lines. |
| `stop-the-genocide/` | The boycott list. Rewritten by `scripts/update_boycott.py` when its dataset changes. Linked from the menu (on a computer), the home page and the footer. |
| `official/` | "Is it really Purevesting?" — our only official places, and what to do about a fake. Linked from the footer of every page ("Official channels"). Since 17 Nov 2026 (step 0.2). Since step 2.8 it ends with one wide tile, "How does Purevesting work?", to /how-we-work/. |
| `how-we-work/` | "How Purevesting works" (step 2.8, 8 Dec 2026): the answer in three short lines, then cards on a blue band, each an icon, a line of five to eight words and two short lines: every number has a source and a date (with "Try it on Nisab today", where a dotted figure sits on the first screen) · where scholars differ, we show both views · how we earn (left out for now: see below) · mistakes are fixed in public (with a link to /corrections/). A fifth card, "Who checks us", and a second version of "How we earn" wait inside comment marks until they are true, so three cards show today. Then a wide tile, "Is it really us?", to /official/, and the Ask line (no Join line: it is not an article). No byline. In the footer of every page (after About) and linked from /official/; not in the menu. About two phone screens: 2.3 of a 360 × 800 phone without the footer, as step 2.2 counted. Its link picture is `assets/og/how-we-work.png`. How it is kept true: "How /how-we-work/ and \"My own road\" are kept true", below. |
| `links/` | "Purevesting links": every link in one place, for the Instagram bio, YouTube, WhatsApp and the QR code on the visiting card. The logo, the name, one line, then one big button each: Website (solid green, first), YouTube, Instagram, Newsletter (to /join/), Email. All on the first screen of a phone; no JavaScript. To add a link, copy one `<li>` block and change its address, name and short line (the page's comments say how). Three more wait inside comment marks: the zakat calculator (live, ready to switch on), the riba audit and the course (each needs its link). Not in the menu: it is for people coming from outside. Its look: a soft sky-blue glow at the top, the logo in a white circle, the buttons rising in one after another; site.css, section 35. Since 26 Nov 2026. |
| `zakat/nisab-today/` | "What is the nisab today?" — the nisab in rupees by silver (big) and by gold, with the date of the rates; each on a shelf with its bars (7 silver bars, 1 gold bar: 612.36 g is 7 times 87.48 g); how it is worked out, as two one-line sums; "Silver or gold?"; a box for your own jeweller's rate. Its figures sit between `<!-- NISAB START -->` and `<!-- NISAB END -->` and are rewritten by itself after every working day (`scripts/update_prices.py`, run by GitHub). Linked from /tools/, /zakat/ and from the zakat calculator (not from the menu yet); its last tile leads to the calculator. `sw.js` keeps it for flight mode after one visit to any page (since step 1.5). Since 21 Nov 2026 (step 1.1). |
| `zakat-calculator/` | "How much zakat do I owe?" — the zakat calculator, for one person at a time. The first screen of a phone holds the quick calculator (cash and bank, gold, what you must pay now) and the answer; "Add more" opens six groups, one at a time on a phone. Where scholars differ it asks, and "Not sure" shows the lowest and the highest number. Its nisab figures sit between NISAB markers, rewritten by themselves with the rates. How it works: "How the zakat calculator works", below. In the Tools menu. Since 21 Nov 2026 (step 1.2). |
| `riba/`, `save/`, `invest/` | The three new room pages (since step 2.2): "Loans & riba", "Save & bank", "Invest". Each has the room's name, one simple line and a drawing; "Start with these 3"; "Also in this room" (the room's other pages, no link twice); the Ask line and the Join line. The drawing on /riba/: a family holds a long loan paper, blue for what they borrowed, red for the interest, and the daughter cuts between the two (since 23 Dec 2026). Under three phone screens. In the menu, the footer, /tools/ and /learn/. How to build one: "A room page", under Building blocks. |
| `zakat/` | "Zakat & giving": the fourth room, its top is a drawing: a neighbour at the door is handed a pouch (since 23 Dec 2026). "Start with these 3" (the zakat calculator, Nisab today, Interest to give away), then "Is there zakat on…" (the three answer pages) and "Also in this room" (the checklist, the purification calculator); no link comes twice. Then, closed, "Where should I give?": three steps to check that a trust is registered. It names no place. Under three phone screens. First made on 30 Nov 2026 (step 1.3). |
| `zakat/gold/`, `zakat/shares-mutual-funds/`, `zakat/pf-ppf-nps/` | The three zakat answer pages: "Is there zakat on my gold and jewellery?", "… on my shares and SIP?", "… on PF, PPF and NPS?". Each follows the answer-page pattern (above), with its own drawings: the gold you keep and the gold you wear, 24K to 9K as rings; PF in a locked cage, and the years as squares; plants for shares. Linked from /zakat/, /learn/ and the zakat calculator's "Read more". Since 30 Nov 2026 (step 1.3). |
| `zakat/checklist/` | "Zakat checklist": one printable sheet for one person — what to gather (bank balances, gold in grams, fund values, PF and VPF, LIC premiums, loans), the nine questions where scholars differ (the calculator's own choices) and the three steps (list, take off, 2.5%). On screen each thing to gather is a line you tap (it turns green), and the nine questions are closed until you tap them; on paper everything is open, on one A4 page with lines to write on (site.css, sections 37 and 49). Nothing you tick is saved. A tile on /zakat/. Since 30 Nov 2026 (step 1.4). |
| `interest-to-give-away/` | "How much bank interest should I give away?": one row per "interest credited" line of a bank statement, and the total; a statement drawn, with its interest lines marked (folded, "How do I find these lines?"); where this money goes (drawn, with the two views as folds); Save · Share · What next. How it works: "How the interest tool works", below. In the Tools menu. Since 30 Nov 2026 (step 1.3). |
| `debt-planner/` | "When will I be debt-free?" — the debt planner. One row per loan or card (a name from a short list, what is still owed, the yearly rate, the monthly payment) and one box, "Extra I can pay each month" (0 is fine). The answer: "Debt-free in [month year]" and how much less interest than paying only the monthly payments; "Close them in this order" (highest rate first, with the month each loan closes); a row of squares, one per month; Save · Share · What next; "Print my plan". Before anything is typed it shows the page's own example, drawn (since 23 Dec 2026). It only does arithmetic and never says to stop paying a loan. How it works: "How the debt planner works", below. In the Tools and Loans & riba lists of the menu, on /riba/ (one of the three "start" tiles), on /tools/ and on /loan-calculator/ ("Do this instead"). Since 6 Dec 2026 (step 2.5). |
| `check-a-stock/` | "Check a company yourself". First the business (the list of /methodology/), then nine boxes, each with a drawing of where the number is in an annual report, then two cards, "NSE" and "International standard", with three bars each: "✓ Within" or "✗ Over". It only compares numbers with limits and never calls a company halal or haram. How it works: "How the company check works", below. In the Invest and Tools lists of the menu, on /invest/ and /tools/, and under "Try it" on /methodology/. Since 25 Dec 2026 (step 4.3). |
| `me/` | "My Purevesting" (step 5.1, 25 Dec 2026): what a visitor saved, in one place. What changed on NSE's list first, then My companies, My zakat with the zakat date, My debt plan with a ring, My interest to give away. At the bottom: Download my data, Bring my data to this phone, Clear everything. "Me" in the bottom bar and in the menu leads here. See "How saving works". |
| `check-my-stocks/` | "Check my stocks". A box for company names or symbols, and a button for a holdings file (CSV). The answer: "4 of your 10 companies are on NSE's Shariah list", one square per company, then the list with the screener's own words, each opening the screener's answer. How it works: "How check my stocks works", below. In the Invest and Tools lists of the menu, and on /invest/ and /tools/. Since 25 Dec 2026 (step 4.4). |
| `your-rights/` | "What may a loan recovery agent do?" — the answer first, as two drawings (what an agent may and may not do), with three buttons beside it ("What do you need now?"). Then "If a rule is broken" (write it down, the lender's complaint desk, then RBI's complaint system), what an agent may not do, what an agent may do (with the day as 24 squares), loan apps, and "Nobody can waive your loan for a fee". Each rule is one line you tap: it opens the rest, with RBI's source and date. "In force now" or "Starts 1 Jan 2027" is written on the line. Which lenders are covered is said once above each list. A rule that could not be confirmed on RBI's own pages is left out. How it is kept right: "How /your-rights/ is kept right", below. In the Loans & riba list of the menu, on /riba/ (under "Also in this room"), and linked from the debt planner's What next. Since 6 Dec 2026 (step 2.5). |
| `halal-bank-india/` | "Is there a halal bank in India?" — "No. Not yet." first, drawn, with "What exists instead" beside it: a current account (explained lower on the page), interest-free cooperatives, Shariah-screened funds. Then "Why not yet?" in three drawings (RBI's rule on interest, the law, RBI's 2017 decision). Its cooperatives card opens /map/, and a tile opens /map/missing/. Since 22 Dec 2026 (step 3.4). |
| `save/how-a-cooperative-works/` | "How does an interest-free cooperative work?" — what it is and is not, side by side; the story in three drawings (members pay in, one shared pool, a member borrows); five questions to ask before joining, one line each to tap; the two views on the service charge, each with the ruling's own words. A tile opens /map/. Since 22 Dec 2026 (step 3.4). |
| `is-it-registered/` | "Is this "halal" scheme real?" — three steps to check, four lines to tap with the official search pages (SEBI, RBI, the registrars of cooperatives), seven warning signs, and "If you already paid" (1930 and cybercrime.gov.in). No real case is told on it. How the three are kept right: "How the three safety pages are kept right", below. All three are in the Save & bank menu list, on /save/ and in the search box. Since 22 Dec 2026 (step 3.4). |
| `map/missing/` | "What does not exist in India yet" (step 3.3, 22 Dec 2026): one card each for an Islamic bank, a halal home loan, takaful, a Shariah pension, a Shariah debt fund and a halal credit card. Each says what is true today, with its source and the day it was checked, what people do meanwhile, and has a "Tell me when it exists" button to /join/. Made by the page maker from `data/missing.csv`. See "The missing list". |
| `riba-check/` | **The Riba Check, ₹49** (20 Dec 2026; new look 22 Dec 2026): a product page, so it looks different from the articles on purpose. A gold top with the question, the green button and an example report, with a family looking at it and the five areas as drawings; four lines you tap for the rest of the report; how it works, with a picture of the PDF; four questions you tap; a last box. (Made shorter on 23 Dec 2026.) The example is the made-up person of "The test link", worked out on 22 Dec 2026: if the report's look, words or rates change, change the example in the page and the PDF picture (`assets/img/riba-check-report.webp`) too. The button is there three times (top, last box, and a bar on phones), always to the same address as `checkLink` in `assets/calc/riba-settings.js`: change them all together. Works without JavaScript (only the phone bar needs it: `assets/site.js`, part 12). In the Loans & riba menu list, a tile on /riba/, and one small line under the search box on the home page. Its look: `assets/riba-check-page.css`. |
| `result/` | **The Riba Check result page** (8 Dec 2026): where people land after they pay ₹49 and fill in the Tally form. Tally puts their answers in the link; the page reads them, works out their riba on the phone, shows a short "analysing" screen and then the result: the total and its two parts, EMI pressure, five areas with a light each (a tap shows why), "Where scholars differ", one big saving number, three steps, a one-page PDF, and the full plan with its two prices. Nothing is saved or sent anywhere. **Not in the menu, not in `sitemap.xml`, marked noindex.** How it works: "How the Riba Check result page works", below. |
| `404.html` | "This page doesn't exist", for any wrong address. |
| `offline/` | What the app shows for a page never opened before, with no internet: a tile for each tool that works offline (since step 6.1), then the other pages saved on this phone. |

**The shared files** — every page uses these.

| File or folder | What it is |
|---|---|
| `assets/site.min.css` | The stylesheet the pages load (step 6.1): `site.css` without its comments, half the size to download. The page maker writes it. **Never edit it: edit `site.css`, then run the page maker.** |
| `assets/site.css` | The whole look: colours, fonts, cards, charts… in 58 numbered sections, listed at the top of the file. Section 34, "Tools: shared blocks", holds the boxes, questions and answer card later calculators reuse (since step 1.2). Section 36: the zakat answer pages and the interest tool (two views the same size, "Where should I give?", the interest rows, a bank statement drawn; since step 1.3). Section 37: the Ramadan switch (the season banner and tile, the share picture's panel, the checklist; since step 1.4). Section 38: the four rooms (the room pages, the small blue room link, the four chips; since step 2.2). Section 39: the bottom bar and the things that sit above it (since step 2.2). Section 40: the one box (the round bar and the answers under it). Section 41: the home page (the house, its colours and what moves in it, the road with 3 milestones, the three promises; new on 23 Dec 2026). Section 42: the search page. Section 43: the start page (all since step 2.3). Section 44: "What people do instead", the small pale green cards right under an answer (since step 2.4). Section 45: the debt planner (its rows, the blue answer, the order cards, the month squares, the printed plan) and the cards of /your-rights/ (since step 2.5). Each section says where it shows on the site. Since 9 Dec 2026, section 46: the install and notification cards, and the Notifications box on /app/. Section 49: the zakat pages, drawn (since 23 Dec 2026). Section 50: the two sign-up pages, drawn (the envelope, the example email; since 23 Dec 2026). Section 51: the calculators and the tools list, drawn (since 23 Dec 2026). Section 52: the stock and fund pages, drawn (the street of shops, the count, the two streets, the three tanks, the list of funds; since 23 Dec 2026). Section 53: the Save & bank room and the savings pages, drawn (the money's walk, the years as squares, the cupboard; since 23 Dec 2026). Section 54: the Loans & riba room and the loans and banking guides, drawn (the story in drawings, the day as 24 squares; since 23 Dec 2026). Section 56: the company check (the nine boxes, a page of a report drawn, the two cards; since 25 Dec 2026). Section 57: check my stocks. Section 58: the star, "Me" in the menu, and /me/ (both since 25 Dec 2026). |
| `assets/site.js` | The polish: the menu word for the page you are on, rising cards, filling charts, tap a figure to see its source, numbers counting up, the app, the offline note, and the bottom bar (the green tab, and stepping aside while the keyboard is open; since step 2.2). Since step 2.7 (part 10) it also adds one to a plain counter when a tool shows a result, Share or Join is tapped, the one box finds nothing, or "Tell me when it exists" is tapped (see "The helper"). The site works without it. Since 9 Dec 2026 (part 11) it catches the browser's install offer early and loads `assets/app-prompts.js`. |
| `assets/app-prompts.js` | **The Riba Check popup** (25 Dec 2026; see "How the Riba Check is advertised"), and **the install popup and the notification card** (9 Dec 2026): the small card that slides up at a good moment (Install on Android, three steps on iPhone, an offer of notifications), and the "Notifications" box on /app/. All its numbers are in `SETTINGS` at the top. Loaded by `site.js` part 11. See "Install popup and notifications". |
| `assets/riba-check.css` | The look of /result/ only (the Riba Check result page), linked after `site.css`. Every colour, font and gap comes from site.css section 2 by its name; no colour code in it. All its classes start with `rc-`. Since 8 Dec 2026. |
| `assets/data/answers.json` | **What the one box looks in** (step 2.3): every page's short answer, every Nifty 500 company from the newest month, old company names and extra search words. Written by the page maker; never edit it by hand. See "How the one box works". Since step 5.1 also `changes`: each company whose place on NSE's list changed, and the month, for /me/. |
| `assets/data/prices.json` | **The gold and silver rates**: IBJA's gold 999 (24K) and silver 999 rates for 1 gram, and their date. One small file any page can read. Rewritten by itself every morning after a working day (see "The gold and silver rate updates itself", below). Since step 1.1. |
| `assets/calc/` | The money maths, as small functions that only work out an answer (CLAUDE.md, "Always" rule 7), each with its tests in `tests/`. `nisab.js`: the nisab from a silver or gold rate, tola to grams, the value of 24K, 22K, 18K or 14K gold, and how figures are written (₹1,11,366). Since step 1.1. `zakat.js`: the zakat for one person, from the boxes and the answers to the questions where scholars differ, with the lowest and the highest number for "Not sure". Since step 1.2. `interest.js`: adds up the interest lines and writes the total (₹1,696). Since step 1.3. `debt.js`: the debt planner's sum, month by month (the interest, the payments, the extra going to the loan with the highest rate), the closing order and months, and the same loans on their own payments only. Since step 2.5. `loan.js`: the loan calculator's sums: any three of the amount, the EMI, the interest and the time give the fourth, then the loan year by year. Since 24 Dec 2026. `screen.js`: the company check: the six limits, a number as a percentage of another, within or over, and the line above the cards. /methodology/ uses it too, for "Try it". Since 25 Dec 2026. `riba-settings.js`: **the one file of the Riba Check's rates and limits**, the plan link and the coupon: the file you edit. `riba-check.js`: the Riba Check's sums (reads the link, works out the riba paid and received, EMI pressure, the five areas, the saving and the steps). Both since the Riba Check (8 Dec 2026). `map.js`: the map's rules, no money in it (the words of the heading, how many places fit each building, which cities match what is typed). Since step 3.3, new in step 3.6. |
| `assets/tools/` | `answer-box.js` is the one box (step 2.3): see "How the one box works". The rest is the screen code of a tool page: it reads the boxes, calls the maths in `assets/calc/` and draws the answer, and works nothing out itself. **`my-store.js`: the one script that saves and reads for every tool** and `me-page.js`: the screen code of /me/ (both since step 5.1; see "How saving works"). `account.js` and `account-settings.js`: the login and its switch (step 5.3; see "How the login works"); no page loads them while it is closed. `zakat-page.js`: the zakat calculator's (since step 1.2). `interest-page.js`: the interest tool's (since step 1.3). `debt-page.js`: the debt planner's (since step 2.5). `screen-page.js`: the company check's (since step 4.3). `my-stocks-page.js`: that of /check-my-stocks/ (since step 4.4). `riba-words.js`: the Riba Check's sentences, made from its numbers. `riba-check-page.js`: its screen code (reads the link, the analysing screen, fills the page). `riba-check-pdf.js`: draws its one-page PDF (all three since the Riba Check, 8 Dec 2026). `map-page.js`: the buildings, the city box and the soft movement of the cards, on /map/ and the city pages (step 3.6). `map-forms.js` (the map's two forms) and `map-hidden.js` (takes a reported place off the map): on the pages only while the forms are on (step 3.2). |
| `assets/share-card.js` | The "Share as image" button under an article's answer (an answer with `data-no-share` gets no button), and (since step 1.4) the zakat calculator's share picture: "I worked out my zakat. Have you?", the logo, a few squares and purevesting.com/zakat, in 1200 × 630, 1080 × 1080 and 1080 × 1920. No amount unless the visitor turns on "Show my amount". Since step 2.5 it also draws the debt planner's picture: "I made my plan to be debt-free.", the logo, a row of squares and purevesting.com/debt-planner, in the same three sizes, with no amount in it ever. Since step 4.3 it also draws the company check's picture: the six bars and their limits, with no company name. Since step 4.4 also the picture of /check-my-stocks/: the line with the two numbers and the squares, never a company's name. The words are in section 0, tested by `tests/share-card.test.js`, `tests/debt.test.js`, `tests/screen.test.js` and `tests/match.test.js`. |
| `assets/videos.js` | Turns `videos/list.js` into video cards (home page, /start/ and /videos/). On /videos/ it shows the newest three, then all of them grouped by room. |
| `videos/list.js` | **The list of videos — the one file to edit for a new video.** One line each: the link, the title, and the room it belongs to (`riba`, `save`, `invest` or `zakat`). No room word? Then it shows under "More videos". |
| `assets/fonts/` | The two fonts, plus two tiny files with just the ₹ sign. |
| `assets/img/` | The logo, MAS's photo, the app's icons and screenshots. `rooftops.svg` (23 Dec 2026) is the street of rooftops on top of every footer, and, in a paler blue, behind the house on the home page. |
| `assets/og/` | The picture WhatsApp and others show for each page's link (1200 × 630). |
| `favicon…`, `apple-touch-icon.png` | The little icons in a browser tab and on a phone. |
| `manifest.json`, `sw.js` | The app: its name, icons and pictures, and the part that keeps pages for reading offline. **Since step 6.1 every tool works in flight mode after one visit to any page**; see "How to make a new tool work offline". `sw.js` saves the home page, the offline page, the zakat calculator, the interest tool, Nisab today and the debt planner (with their scripts, the rates and the fonts) on the first visit to any page, (step 1.5; the debt planner since step 2.5), and since step 6.1 the loan, SIP and purification calculators, the screener and /tools/. Since step 2.2 it also saves the four room pages, since 24 Dec 2026 /map/ with its scripts, and since 25 Dec 2026 /check-a-stock/ and /check-my-stocks/ with their two each, and /me/ with `my-store.js` and `me-page.js`. Since step 2.3 it also saves /search/, /start/, the one box's script and its answers (`answers.json`, fetched fresh while online, the last copy offline). It never saves or answers for `/result/` (the Riba Check result page), because that link holds a visitor's own answers. Raise VERSION by one whenever its PRECACHE list changes: it is now `v16`. A long press on the app's icon offers four shortcuts: Stock screener · Zakat calculator · Loan calculator · SIP calculator; around Ramadan they change by themselves (see "The Ramadan switch"). |
| `sitemap.xml`, `robots.txt` | The list of pages for Google. `sitemap.xml` is written by the page maker (see "The page maker"); don't add lines to it by hand. |

**Not published** (`.assetsignore` keeps them off the site):

| File or folder | What it is |
|---|---|
| `README.md` | This file. |
| `CLAUDE.md` | The house rules for anyone, human or AI, who changes the site: who it is for, what never to do, what always to do, and how to hand over a step. Read it after this file. |
| `PRODUCT.md` | What Purevesting is, for whoever designs it: who comes, what they need, what a redesign may change, the look MAS asked for (23 Dec 2026), and which proof is real. The Impeccable design skill reads it first. Never published. The whole site as it was before that redesign is kept on GitHub as the branch `before-impeccable`: never change or delete that branch. |
| `DESIGN.md` | The look, for whoever draws the next page (23 Dec 2026): the idea, the colours, the letters, the blocks, what to do and what never to do. Made with the Impeccable skill from the real values in site.css, section 2. If an older prompt or note describes a different look, DESIGN.md wins. Never published. |
| `.impeccable/design.json` | The same look, in a form the Impeccable skill reads. Not made by hand: run "Impeccable document" again after DESIGN.md changes. Never published. |
| `REDESIGN.md` | The redesign list (23 Dec 2026): the problems that repeat on many pages, then all 63 pages with a tick box and the main problem of each. Tick a page when its new look is live. Never published. |
| `fable-website-new-version-check.md` | A short list of everything still left to do (19 Nov 2026), pointing into TODO.md. |
| `TODO.md` | The plan's steps, what is left to do, the table of the autopilot's jobs (section 0b), and what MAS has to do himself. |
| `_template.html` | The starting point for a new page, with every building block in it and the marker lines for the header, the footer and the bottom bar. |
| `partials/header.html`, `partials/footer.html`, `partials/bottom-bar.html` | **The one copy of the header (with the menu), of the footer and of the phone's bottom bar.** Edit these, never a page. The page maker copies them into every page, between that page's marker comments. See "How to change the menu". The header and footer since step 2.1; the bottom bar (five tabs, phones only) since step 2.2. Since step 2.8 the footer has "How we work", right after About. |
| `partials/login.html` | **The login's words** (step 5.3): how a piece of /me/ and /privacy/ reads while the login is closed, and while it is open. See "How the login works". |
| `supabase/` | **The accounts' database** (step 5.3): `schema.sql` (its tables and rules) and `sign-in-email.html`. Both are pasted into Supabase by hand. See "How the login works". |
| `scripts/build_site.py` | **The page maker.** Copies the three partials into every page, makes pages from data, rewrites `sitemap.xml`, writes `assets/data/answers.json` (since step 2.3), then runs the checker. See "The page maker", below. Since step 2.1. Since step 2.7 it also makes the People asked pages from `data/asked.csv`, and since step 3.1 the halal map from `data/places.csv`. |
| `scripts/check_places.py` | **The places checker** (step 3.1): looks up each place of `data/places.csv` in the official lists it can open, and sets its badge. With `--recheck` it also hides a place that has left its list (the 3-month check, step 3.2). See "The halal map". |
| `scripts/import_places.py` | **The import** (step 3.5): copies the ready places from the private database into `data/places.csv` and `data/place-services.csv`, and shows what is new. See "The import". |
| `requirements.txt` | One line: `Jinja2`, the only extra the page maker may use, and only for pages made from data (since step 2.7: the People asked pages, so the checker needs it too, and both GitHub workflows install it). Install it once (Windows: `py -m pip install -r requirements.txt`). Since step 2.1. |
| `templates/` | The templates of pages the page maker makes from data (Jinja2). `asked.html` is one answered question and `asked-index.html` is the list at /asked/ (since step 2.7). `map.html`, `map-city.html`, `map-place.html` and `map-parts.html` make the halal map (step 3.1), and `map-all-india.html` the page "Works all over India" (step 3.5). `map-missing.html` is /map/missing/ (step 3.3). Since step 2.1. |
| `og-template.html` | Makes the link pictures in `assets/og/` (ask the website chat). |
| `scripts/make-push-keys.js` | Makes the pair of keys that prove a notification comes from purevesting.com. You run it **once**: `node scripts/make-push-keys.js`, and paste the two lines it prints into Cloudflare as secrets (TODO.md, item 48). Since 9 Dec 2026. |
| `scripts/check_site.py` | The checker: run it before anything goes live (see "Before anything goes live: run the checker", below). Its lists of banned names and advice words are at the top of the file. Since step 2.1 it also asks the page maker whether running it would change a file. Since 9 Dec 2026 it also reads `worker/notifications.txt` (see "Install popup and notifications"). |
| `scripts/update_screener.py` | The monthly screener update ("run the screener update"). It reads three NSE files: the Nifty 500 list, the Shariah index file and NSE's list of every company (EQUITY_L.csv, since 19 Nov 2026). Every run keeps all three in git, in `data/nse/<date of the data>/`. On a day NSE's site blocks it, upload the three files on github.com into `data/nse/<month-end date>/` and add `--from-folder data/nse/<month-end date>/`. It runs the page maker at its end (since step 2.1). |
| `scripts/update_funds.py` | **The fund numbers** (step 4.2): reads `data/funds.csv`, gets each fund's prices, works out the returns, rewrites the fund cards and the SIP calculator's two rates, then runs the page maker. See "How the fund numbers are made". |
| `scripts/dates.py` | The 30-day rule in one function (step 4.2): the latest month-end that is at least 30 days old. Its tests: `tests/test_dates.py`. |
| `scripts/update_boycott.py` | The boycott list update ("run the boycott update"). |
| `scripts/update_prices.py` | The gold and silver rate: reads IBJA, rewrites `assets/data/prices.json` and every nisab figure on every page. GitHub runs it by itself (see "The gold and silver rate updates itself", below). Since step 1.1. It runs the page maker at its end (since step 2.1). |
| `scripts/season_switch.py` | The Ramadan switch: turns the season banner and tile on and off, and changes the app's four shortcuts, by the dates at its top (see "The Ramadan switch"). GitHub runs it every morning. Since step 1.4. |
| `.github/workflows/season-switch.yml` | Tells GitHub to run that script every morning (9:37 in India), check the site, and publish if anything was switched. Since step 1.4. Since step 2.7 it installs Python and Jinja2 first, because the checker asks the page maker. |
| `.github/workflows/update-prices.yml` | Tells GitHub to run that script every morning after a working day, check the site, and publish the new rates. Since step 1.1. Since step 2.7 it installs Python and Jinja2 first, like the other one. |
| `.github/workflows/check-places.yml` | Tells GitHub to look up every place on the halal map again every 3 months, hide one that has left its official list, and tell MAS with an issue. Since step 3.2. |
| `.github/workflows/` (the other timers) | One small file for each job of the autopilot: `new-videos.yml`, `nse-month.yml`, `fund-returns.yml`, `fund-factsheets.yml`, `boycott-list.yml`, `watch-facts.yml`, `check-links.yml`, `next-notifications.yml` and `watchman.yml`. The steps they all share are in `.github/actions/autopilot-job/`. See "The autopilot". Since step 1.6. |
| `scripts/autopilot/` | **The autopilot** (step 1.6): `jobs.py` (the list of every repeating job), `run.py` (runs one job safely, and tells MAS when it is stuck), `common.py` (the small tools they share) and one file for each job. See "The autopilot". |
| `data/autopilot/` | What the autopilot remembers from last time, one small file for each job. Never published. |
| `data/notification-pool.txt` | Notifications that are written but have no date yet. The autopilot plans the next ones from here. See "Install popup and notifications". |
| `tests/` | The tests for the money maths in `assets/calc/` (CLAUDE.md, "Always" rule 7). Run them all with `node --test tests/` (Node 18 or newer, nothing to install). `nisab.test.js` checks the nisab maths, that the page shows the figures `prices.json` gives, that the update script works out the same figures, and that it reads IBJA's page. `zakat.test.js` checks the zakat maths: cases A to R (not K) and the seven families of MAS's zakat rules, the loan maths, "Not sure", and that the update script rewrites the calculator page too (since step 1.2). `interest.test.js` checks the interest maths: 412 + 398 + 455 + 431 = 1,696, commas, paise, empty rows, and that the page loads its two scripts in order (since step 1.3). `season-switch.test.js` checks the Ramadan switch on a copy of the pages: on from 25 Jan 2027, off after Eid, the pages byte for byte as before. `share-card.test.js` checks the zakat share picture: its words, no amount unless "Show my amount" is on, the three sizes, and that the switch is off when the page opens (since step 1.4). `build-site.test.js` checks the page maker on copies of the pages: nothing waiting, all three parts filled, a second run changes nothing, all or nothing on a broken marker, Windows line endings kept, a bad partial refused, and that the menu has the six words, the bottom bar the five tabs and the footer the four rooms first (since step 2.2). `debt.test.js` checks the debt planner: MAS's three loans (₹5,000 extra: 22 months, ₹55,857 interest, closing in months 9, 21 and 22; own payments only: 37 months, ₹1,08,638; so 15 months sooner and ₹52,781 less), a payment smaller than the interest ("this does not end"), the 600-month stop, ties, the share picture's words with no amount, and that the page loads its two scripts in order (since step 2.5). `loan.test.js` checks the loan calculator: any three numbers give back the fourth, an EMI rounded by a bank, loans with no interest, a message for each wrong number, and that the page shows what the maths gives (since 24 Dec 2026). `screen.test.js` checks the company check: MAS's four examples, zeros and empty boxes, that the limits are the same on /methodology/, in `screen.js`, on /check-a-stock/ and in the share picture, and that /methodology/ still shows 22.0% and 27.5% (since step 4.3). `match.test.js` checks /check-my-stocks/: a symbol, a full name, an old name, a name with "Ltd", an unknown name, every one of the 501 companies, eight kinds of holdings file, and that the page sends nothing (since step 4.4). `me.test.js` checks saving and /me/: one key, what people saved before is kept, saving switched off, no line in `my-store.js` that uses the internet, download then clear then bring back, a wrong file refused, the days to the zakat date, and the words when a company's answer changed (since step 5.1). `worker.test.js` checks the helper (step 2.7) on a real small database: the form's checks, the one-a-minute limit, the two emails, the failure messages, the counts, the export key, and the monthly clean-up. `build-site.test.js` also checks the People asked pages (a good line, a bad line, the list, the example rows). `import-places.test.js` proves that the import never copies anything private (since step 3.5). `index.js` only makes the command work on newer Node. Since step 1.1. `offline.test.js` (step 6.1) checks that every tool is saved on the phone with all its files and is listed on /offline/, that `site.min.css` has every rule of `site.css`, and the app's pictures. Since 9 Dec 2026: `push.test.js` (the encryption matches the standard's own example byte for byte, a phone can open a message, the signed note is valid, addresses are checked), `notifications.test.js` (the message list, turning on and off, the sender's rounds and the free limit of 50 calls, the timers, the export), `check-notifications.test.js` (the checker's rules for the message list) `app-prompts.test.js` (when a card shows, and when it never does) and `sw-push.test.js` (the app's background file always shows a note when a push arrives, and opens the right page on a tap). |
| `data/funds.csv` | **The six funds** (step 4.2), one line each: name, AMFI's number, Active or Index, Halal or Not halal (and why), size, fee, their dates and the factsheet's link. See "How the fund numbers are made". |
| `data/stock-names.csv` | Old names of companies, for the one box (step 2.3): `old_name,symbol,note`. "Zomato,ETERNAL," makes "zomato" find Eternal. A note of "is now part of" says "Mindtree is now part of LTM". Add a line when NSE renames a company. |
| `data/search-words.csv` | Extra search words for the one box (step 2.3): `word,means`. "byaj,riba" makes "byaj" find the riba pages. See "How the one box works". |
| `data/shariah-history.csv` | The history of NSE's Shariah list: one row per Nifty 500 company per month (month, date of NSE's data, symbol, company, and 1 or 0 for in or out of the Shariah index), from October 2026. The screener update adds each new month by itself. |
| `data/asked.csv` | **The questions I answered — the one file to edit for "People asked"** (step 2.7). One line for each question: `slug,question,short_answer,sign,room,full_answer,links,date,video`. See "People asked". It starts with two example rows marked "EXAMPLE — delete". |
| `data/places.csv` | **The places on the halal map — the one file to edit for the map** (step 3.1). One line for each place. See "The halal map". |
| `data/place-services.csv` | What each researched place offers, one line each (step 3.5). Written by the import; never edit it. |
| `data/india-cities.csv` | About 1,800 towns of India and where they are, for the map's location and its city box (24 Dec 2026). From GeoNames (CC BY 4.0), each compared with Wikidata (not yet Nuh, Diu and Kavaratti: Wikidata did not answer that day). |
| `data/missing.csv` | **The things India does not have yet — the one file to edit for /map/missing/** (step 3.3). One line makes one folded line on the page and one answer in the search box. See "The missing list". |
| `assets/data/map-cities.json` | The list of cities for the "Your city" box on the map (step 3.6). **Made by the page maker; never edit it.** |
| `worker/` | **The helper** (step 2.7; `account.js`, for the login, since step 5.3): `index.js` (the Cloudflare Worker), `auto-reply.txt` (the automatic reply: change the words there) and `schema.sql` (the three database tables, pasted once into D1). See "The helper". `.assetsignore` keeps the folder off the site. Since 9 Dec 2026 also the notifications: `notifications.txt` (**your messages and when they go out: the one file you edit**), `schedule.js` (reads it), `sender.js` (sends a message every minute it is due, 35 phones at a time) and `push.js` (the encryption and the signed note a phone's maker requires). `schema.sql` has two more tables (`push_subscriptions`, `push_sends`). Since step 3.2 also `places.js` (the halal map's suggestions, reports and monthly email) and its three tables (`place_suggestions`, `place_reports`, `place_news`). |
| `plan/`, `data/` | Folders for planning and data. `.assetsignore` lists them, and `partials/`, `templates/`, `tests/` and `worker/` too, so nothing put in them can go live by mistake. It lists `data/` as `/data/`, the top folder only, so `assets/data/` (the rates the pages read) still goes live (since step 1.1). |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare's settings: what is published, the 404 page, and (since step 2.7) the helper: only `/api/*` runs the Worker, the database block (switched off with comment marks until the database exists, see TODO.md) and the monthly timer. `.assetsignore` also keeps `.dev.vars`, `.wrangler/` and `node_modules/` off the site: secrets and test copies must never go live. Since 9 Dec 2026 `wrangler.jsonc` has a second timer, every minute, for the notification sender. |

### Before anything goes live: run the checker

Open a terminal in the purevesting-website folder (in VS Code: **Terminal**
→ **New Terminal**) and type:

    python3 scripts/check_site.py

(On Windows, if it says Python isn't found, type `python` or `py` instead
of `python3`.) It reads every page that goes live — it skips what
`.assetsignore` lists — and prints one line per problem, then a count:

    WARN   instruments/epf/index.html:12  The page title is 63 letters long; Google shows about 60: "…"
    Checked 27 pages and sitemap.xml: 0 ERROR, 4 WARN.

`instruments/epf/index.html:12` is the file and the line: in VS Code, hold
Ctrl and click it to jump there.

- **ERROR — fix it before anything goes live.** A banned name in the page
  text (a madrasa, a board, a standards body); a second "not investment
  advice" line; a link to one of our pages, or an image, that doesn't
  exist; a header or footer that isn't the same as in `index.html`; a file
  the page maker would change ("You forgot to run the page maker": run it;
  since step 2.1); a page
  missing from `sitemap.xml`, or a sitemap line with no page; a figure
  whose `data-src` source isn't on the page; broken structured data
  (JSON-LD).
- **WARN — look, then decide.** Advice words ("guaranteed", "target
  price"…); "bank" close to "cooperative" or "society"; a title over 60
  letters or a description over 160; a missing canonical link or
  og:image; a colour code typed into a page; an image without width,
  height or alt.

The checker only reads: it never changes a file. To add a name or a word
it looks for, open `scripts/check_site.py` and add a line to the list at
the top.

### The page maker

Since step 2.1 (6 Dec 2026). One script keeps the pages the same:
`scripts/build_site.py`. Open a terminal in the purevesting-website folder
and type:

    python3 scripts/build_site.py

(On Windows, if it says Python isn't found, type `python` or `py` instead
of `python3`.) What it does, in eight lines:

1. Copies `partials/header.html`, `partials/footer.html` and (since step
   2.2) `partials/bottom-bar.html` into every page, between that page's
   marker comments.
2. Makes pages from data: one template + one data file make many pages.
3. Rewrites `sitemap.xml` from the pages that exist (not noindex pages,
   `404.html` or `offline/`); a page keeps its date unless its own words
   changed.
4. Writes `assets/data/answers.json`, what the one search box looks in
   (since step 2.3; see "How the one box works"). A page with no short
   answer (no `pv-answer` block) stops it.
5. Opens and closes the login (since step 5.3; see "How to open the login").
6. Writes `assets/site.min.css`, the light copy of `site.css` that the
   pages load (since step 6.1).
7. Changes only what needs changing: a second run changes nothing.
8. Ends by running the checker.

A new page gets today's date in `sitemap.xml`. So does a page made from
data when its own words change. Every other page keeps the date it has,
and a date you change by hand is kept. A new header or footer moves no
date, because those dates say when a page's own words changed. The same
holds for a new bottom bar. The page maker never deletes a file.

**Run it every time** you change `assets/site.css`, a partial, a template or
a data file, or add or remove a page. `scripts/update_screener.py` and
`scripts/update_prices.py` run it by themselves at their end.
`python3 scripts/build_site.py --check` changes nothing and only lists
the files it would change (the checker uses it).

**The marker comments.** Every page has three pairs of comment lines, each
on a line of its own, around its header, its footer and its bottom bar:

    <!-- HEADER START -->
    <header class="site-header"> … </header>
    <!-- HEADER END -->

    <!-- FOOTER START -->
    <footer class="site-footer"> … </footer>
    <!-- FOOTER END -->

    <!-- BOTTOM BAR START -->
    <nav class="bottom-bar"> … </nav>
    <!-- BOTTOM BAR END -->

Whatever sits between a pair is written over by the partial each time the
page maker runs, so a change made inside a page's header, footer or bottom
bar is lost. The bottom bar's pair sits last, just before `</body>`. If a
page has more or fewer than one line of each kind, the page maker stops
and says which page, and changes nothing. A new page gets the six lines
when you copy `_template.html`.

**Pages made from data.** Open the top of `scripts/build_site.py`: a line
in the list `PAGES_FROM_DATA` says "this template + this data file →
these pages". The template (in `templates/`) is a page with holes in it
for Jinja2; the data file is a JSON list with one item for each page;
the address of each page is made from the item (`company/{slug}/index.html`).
Every page it makes starts with the comment "MADE BY
scripts/build_site.py — change the data or the template, not this file".
It never writes over a page that was written by hand. If an item leaves
the data, its page stays and the page maker says so: delete the file to
take it off the site. Install Jinja2 once, only when you add the first such
page (Windows: `py -m pip install -r requirements.txt`). **When the first
page is made from data, also add a step `pip install -r requirements.txt`
to `.github/workflows/update-prices.yml` and `season-switch.yml`**, before
the step that runs `scripts/update_prices.py`, `scripts/season_switch.py`
or the checker, because GitHub's computer does not have Jinja2 yet.

### How to add a page

1. Copy `_template.html` into a new folder, as `index.html`: for
   example `instruments/zakat/index.html` becomes
   purevesting.com/instruments/zakat/. Delete the template's
   `<meta name="robots" content="noindex">` line. Leave the header, the
   footer and the bottom bar, and the comment lines around them, as they
   are.
2. Fill in the per-page block at the top (the title, the description, the
   address three times), the link picture (`og:image`), and the
   structured data under it (the headline, the dates, the last
   breadcrumb). Also fill in the page's short answer for the search box,
   the `pv-answer` line just before `</head>` (see "How the one box
   works"): without it the page maker stops.
3. Write the page with the rules above: the answer first, the byline (on
   an article), the sections, "Still have a doubt? Ask me" with the join
   line under it, then Sources, closed. Copy any building block you need
   from `_template.html` or from a page that already has it (the list
   below says which).
4. Add a tile for it under "Also in this room" on its room's page
   (`/riba/`, `/save/`, `/invest/` or `/zakat/`), and make the small blue
   line above its H1 the room link (`room-link`, under Building blocks).
   Add a card for it on its hub page (`/instruments/`, `/tools/` or
   `/learn/`). A new menu line is a change to the header: see "How to
   change the menu".
5. Run the page maker: `python3 scripts/build_site.py`. It puts the
   current header, footer and bottom bar in, adds the page to
   `sitemap.xml` with today's date, and runs the checker. Fix every
   ERROR it shows.
6. Ask the website chat to make its link picture for `assets/og/`.
7. Check it on a small phone (360 pixels wide), a normal phone (390) and a
   computer: nothing should slide sideways.

### How to change the menu

The menu is part of the header, and the header has one copy:
`partials/header.html`.

1. Open `partials/header.html`. Add, change or remove a line in the
   right list (the comment above the menu says which list): the four
   rooms, Tools and Learn each have one. Change it once, here. Never
   change the menu inside a page. A page you add to a room also needs
   its tile on the room's page ("How to add a page").
2. Run the page maker: `python3 scripts/build_site.py`. It copies the new
   header into every page.
3. Look at one page on a phone, a normal phone and a computer.

The footer and the bottom bar work the same way: change
`partials/footer.html` or `partials/bottom-bar.html`, then run the page
maker. One word changed there is on every page after the run. (The bottom
bar's Search tab opens /search/ since step 2.3.) (A new header,
footer or bottom bar moves no date in `sitemap.xml`: those dates say when
a page's own words changed.)

### How to change a colour

Every colour has a name, set once in `assets/site.css`, section 2
("TOKENS"), and used everywhere else by that name. Change the code next
to the name — for example `--sky: #1C96E3;` — and every place that uses
it changes. Then run the page maker (`python3 scripts/build_site.py`): the
pages load its light copy, `site.min.css`. Never type a colour code anywhere
else (the table under "The colours" above says what each name is for).

### How to make a new tool work offline

Since step 6.1 every tool works with no internet. For a new one, three
places; `tests/offline.test.js` fails until all three are done:

1. `sw.js`: its page in `PRECACHE` and in `PRECACHE_PAGES`, its scripts in
   `PRECACHE`. Raise `VERSION` by one.
2. `offline/index.html`: copy its tile from /tools/.
3. `tests/offline.test.js`: its address in `TOOLS`.

The halal map is not on the list: it gets each city's places from the
internet.

### The app's pictures

In `assets/img/app/`, taken on 27 Dec 2026 (step 6.1). When the look changes,
ask the website chat: "Take the app's pictures again". What it needs to know:

- **The install sheet on Android** (`manifest.json`, "screenshots"):
  `screen-home.jpg`, `screen-screener.jpg`, `screen-zakat.jpg` and
  `screen-loan.jpg`, a 390 × 844 phone at double size (780 × 1688), and
  `screen-wide.jpg`, 1280 × 800.
- **/app/, "What it looks like":** the same four phone pictures, smaller
  (468 × 1013): `shot-….webp`.
- The screener shows the answer for Infosys, the zakat calculator ₹5,00,000 in
  the bank, the loan calculator its own example. Never a picture with a
  fund's return in it (CLAUDE.md, "Never" rule 3: it would grow old).

### Speed: the marks every page should meet

Set by MAS in step 6.1, on a slow phone (slow 4G, a slow processor): the
first load under about 250 KB, scripts under about 60 KB, the main thing on
the screen in under 2.5 seconds, and nothing jumps. A script that is needed
only after a tap is fetched at that tap (the zakat calculator does this with
`share-card.js`). What a script adds later has its space kept free from the
start (the screener's three shops, the Share button under an answer).

### How to change a number

Every figure is typed into the page itself, and has a line in the page's
Sources part at the bottom, with its date.

1. Find the number on the page (search the file for it, e.g. `7.1%`).
2. Change it. If it sits in a chart, change its bar too: a bar's length is
   in its style, `style="--to: 65"` for 65% of the track (`--from` too, for
   a range). The comment above each chart says how its bars are worked
   out.
3. Change its line in Sources: the date ("as of …") and the link, if the
   source changed.
4. Change the page's "Last updated" date (on an article) and
   `dateModified` in its structured data, to the same day, and the
   page's date in `sitemap.xml` (the page maker keeps a date you change
   there by hand).

The numbers that change on a timetable (NSE's figures, fund returns, the
gold rate) are changed by the autopilot: don't type them by hand, the next
run would write over them. See "The autopilot". A calculator's starting numbers are written out
in full (the answer, its chart and the year-by-year table), so ask the
website chat to work them out again. The Riba Check's rates are the one
exception: they all live in one small file, `assets/calc/riba-settings.js`
(see "How the Riba Check result page works", below).

### The autopilot

Since step 1.6 (24 Dec 2026). MAS does no repeating work. Every job that
repeats runs by itself, on GitHub's free timers ("GitHub Actions"). The list,
with the last day each one worked, is in `TODO.md`, section 0b.

**What it costs.** Nothing. If the repo becomes private, GitHub gives 2,000
free minutes a month; all the jobs together use about 300.

**Two kinds of jobs**

| Kind | What it does | Examples |
| --- | --- | --- |
| It changes numbers, dates, lists, videos | Reads the official page, checks the number, changes the site, and puts it live | The gold rate, NSE's list, fund returns, new videos |
| It only watches | Opens the official pages. Nothing changed: silence. Something changed: a message to MAS with a prompt to paste. It never changes a rule, a rate in a sentence or anything religious | PPF and EPF rates, RBI's rules, NSE's rule book, broken links, a quote that changed |

**What happens on each run** (`scripts/autopilot/run.py`)

1. The job runs. The website is down? Nothing changes, and it tries again
   the next time.
2. Something looks wrong (a rate that jumped, a page with a new shape)? The
   site keeps the last good number with its old date, and MAS gets a message.
3. Something changed? Only the files named in the job's `saves` may change.
   Then the checker and all the tests run. One ERROR: nothing is saved, and
   MAS gets a message.
4. All good: it saves to `main`, which puts it live. An old message about
   this job closes by itself.

**A message** is an issue on GitHub (github.com → **purevesting-website** →
**Issues**), and GitHub sends it to MAS as an email. It says what happened,
what the site shows now, and holds a prompt to paste into a new chat. The same
message is never opened twice.

**Who notices when a job stops?** The watchman (`watchman.py`) looks every day
at when each job last really worked, and at how old the numbers on the site
are: more than 7 days for the gold rate, 45 for NSE's list, 80 for the fund
returns. GitHub also
switches timers off when nothing is saved for 60 days; the watchman's own
daily save prevents that. And if GitHub stops altogether, Cloudflare's helper
sees that the gold rate is old and emails MAS (`worker/watch.js`). The two
watch each other: the watchman tells MAS when the helper does not answer, and
the helper tells him when a planned notification did not go out. The helper's
emails need the Resend key (TODO.md, item 46).

**What counts as "normal"**

| Number | Held back when |
| --- | --- |
| Gold and silver | It moved more than 15% since the last one, until a second closing rate in a row agrees |
| NSE's list | The number that pass moved by more than 12% in a month, more than 60 companies changed, or it does not match NSE's own factsheet |
| Fund returns | A price is missing, a return is gone, or it moved by more than 30 points in a month |
| Fund sizes and fees | A size moved by more than half, a fee by more than 0.4 points, or the factsheet can't be read. Only that fund waits; the others go on |
| Videos | The title breaks a house rule (CLAUDE.md, "Never"): the video waits, and MAS is told |

**Run one now:** github.com → **purevesting-website** → **Actions** → the job's
name → **Run workflow**. On a computer, run the job's own file, like
`python3 scripts/autopilot/videos.py`: it changes the files but saves nothing.

**How to add a job to the autopilot**

1. Write `scripts/autopilot/<job>.py`. End with `run(main)`. Raise `NotToday`
   when a website does not open, `LooksWrong` when something looks wrong, and
   use `add_news(title, words)` to tell MAS something.
2. Add it to `JOBS` in `jobs.py`: its name, how often, what it may save, and
   after how many quiet days MAS is told.
3. Copy a file in `.github/workflows/`, and change its name, its time and the
   job. Keep its last step, "It worked": the watchman looks for it. Pick a minute that is not 0.
4. Add a test to `tests/autopilot.test.js`. The table in `TODO.md` gets its
   line by itself.

**The dates known in advance** are in `DATES` in `watch_facts.py`: on that day
MAS gets a message with a prompt (the first: 1 January 2027, when RBI's new
rules start and /your-rights/ needs the present tense).

### The gold and silver rate updates itself

Nobody has to do anything (MAS, 21 Nov 2026). Every morning after a
working day (Tuesday to Saturday, 8:47 in India), GitHub runs
`.github/workflows/update-prices.yml`, which:

1. reads IBJA's newest closing (PM) rates from **ibjarates.com** (the
   India Bullion and Jewellers Association): gold 999 (24K), 916 (22K),
   750 (18K), 585 (14K) and silver 999, and turns them into rates for 1
   gram (gold ÷ 10, silver ÷ 1,000);
2. rewrites `assets/data/prices.json` and every nisab figure on every page
   (`python3 scripts/update_prices.py --from-ibja`);
3. runs the checker and the tests;
4. if the rates changed and everything passed, saves them to `main`, so
   Cloudflare puts them live. On Saturdays, Sundays and holidays IBJA
   publishes nothing, so nothing changes.

**If it goes wrong**, nothing is saved: the page keeps the last rates,
with their date. GitHub opens an issue, "The gold and silver rate did not
update" (you get an email), with a prompt to paste. The script stops by
itself, changing nothing, if IBJA's page has changed shape, or if a rate
moved more than 15% since the last one. A real jump goes live as soon as
IBJA's next closing rate agrees with it.

**To see it work**: on github.com, open the repo → **Actions** → "Gold and
silver rate". Each run is listed, green or red. "Run workflow" there runs
it once by hand. The commits it makes are by "github-actions[bot]",
named "Gold and silver rate: IBJA's closing rates of 2026-11-27".

**By hand**, only if the automatic run is broken (the website chat can do
it): `python3 scripts/update_prices.py --gold 12389.3 --silver 152.528
--date 2026-11-20` — IBJA's PM gold 999 ÷ 10, silver 999 ÷ 1,000 (all
three decimals), and that row's date. Typed by hand, prices.json gets
only the 24K and silver rates; 22K, 18K and 14K are worked out as parts
of 24 until the next automatic run.

What the script changes, so nothing else needs touching:
`assets/data/prices.json`; on every page (today /zakat/nisab-today/ and
/zakat-calculator/), each figure between
`<!-- NISAB START -->` and `<!-- NISAB END -->` that is marked
`data-nisab="…"` (the nisab by silver and by gold, the two rates, the
date); and, on each page it changed, `dateModified` and its date in
`sitemap.xml`. The page's own script also reads `prices.json`, so a copy
of the page saved on a phone shows the newest rates it has.

**22K, 18K and 14K** (decided 21 Nov 2026): the calculator uses IBJA's
own rates for 916, 750 and 585 from `prices.json` (so 14K is 58.5% gold,
its hallmark). Only if they are missing does it use 22, 18 or 14 parts of
24 (`Nisab.goldRateFromPrices` in `assets/calc/nisab.js`).

To put a nisab figure on another page: copy it from
`zakat/nisab-today/` with its `data-nisab="…"`, and put
`<!-- NISAB START -->` and `<!-- NISAB END -->` around it. A rupee
figure between the markers without `data-nisab`, or a `data-nisab`
figure outside them, makes the script stop and say where.

### How the fund numbers are made

Since step 4.2 (25 Dec 2026). They are on /compare/shariah-mutual-funds/ and,
for the two index returns, on /sip-calculator/. Nobody types them.

| Number | Where it comes from | How often |
| --- | --- | --- |
| Returns over 1, 3 and 5 years | Each fund's price (NAV) from AMFI, through mfapi.in | Once a month |
| The two NSE indices | NSE's factsheets, kept in `data/nse/<date>/index-facts.json` | Once a month |
| Size | The fund house's own factsheet | Every 3 months |
| Yearly fee | AMFI's list, the base fee | Every 3 months |

**The end date.** `scripts/dates.py` gives the latest month-end that is at
least 30 days old. Every fund and both indices end on that same day. The date
is printed above the list. No script can show a newer one.

**The method.** The price on the end date, divided by the price on the start
date, as a yearly rate: (end ÷ start) ^ (365 ÷ days between) − 1, Direct plan,
Growth. A Saturday or a holiday uses the last working day before it. The fund
houses count the same way, so the figures match theirs. A fund younger than a
period shows "—".

**The sheet, `data/funds.csv`.** The one place to change a fund's name, kind,
size or fee. `checked` is `Halal` (green tick) or `Not halal` (red cross), and
`why` is the short reason under a fund that is not halal. There are two fees, because
some factsheets print only the base fee and others the total with taxes and
trading costs. `yearly_fee` is the base fee for all six, so they can be
compared: the page shows this one. `factsheet_fee` is what the factsheet
prints, and `factsheet_fee_counts` says which kind that is.

**Which fund is halal (MAS, 25 Dec 2026).** Halal: the fund's own papers say it
follows a Shariah screen, and its list of shares has no banks or lenders. One
of the two missing, or a paper that says "not Shariah compliant": Not halal,
with the reason. The page shows the two groups apart, Halal first. Read from
the papers and lists of 30 November 2026; no script changes it.

**The page.** `scripts/update_funds.py` writes everything between the lines
`FUND CARDS START` and `FUND CARDS END`; never edit there. It also changes the
fees, the index chart with its sentence, and the dates in Sources. All bars
have one colour: a return is never green or red.

**By hand:** `python3 scripts/update_funds.py`. It prints a table, so you can
compare one fund with its fund house's page, and it ends with the page maker
and the checker.

**The two jobs** (see "The autopilot"): `funds` runs that script, and
`factsheets` runs `scripts/autopilot/fund_factsheets.py`, which opens each
fund house's newest factsheet. If one can't be read, that fund keeps its last
good size and fee with their old date, and MAS gets a message.

**A new fund?** Add a line to `data/funds.csv` and its factsheet to `HOUSES` in
`fund_factsheets.py`. Then change the answer at the top of the page by hand.

### How the zakat calculator works

/zakat-calculator/ (step 1.2, 21 Nov 2026). It follows the method in
MAS's zakat rules (Part 3 of the private rules page), with every
"start with" as the rules give it.

**The files.** `zakat-calculator/index.html` (the page: the boxes, the
questions, the answer card, six questions and answers, "Read more",
Sources) · `assets/calc/zakat.js` (the maths, small pure functions,
using `assets/calc/nisab.js`) · `assets/tools/zakat-page.js` (the
screen code: it reads the boxes, calls zakat.js and draws the answer)
· `tests/zakat.test.js` (the tests) · section 34 of `assets/site.css`
(the blocks).

**The screen.** On a phone the first screen is the quick calculator:
three boxes (cash and bank, gold, what you must pay now) and the
answer under them, down to its big line, even on a 360px phone with
the browser's address bar showing. Before anything is typed, the big line
is "2.5%, one part in every 40" with a drawing of 40 tins, one of them
given away, not "₹0"; zakat-page.js puts `is-empty` on the card for that
(since 23 Dec 2026). A phone has a slightly smaller heading and less air
(site.css, section 33, part 7; since step 1.5). "Add more" opens the full calculator in six groups:
Money · Gold and silver · Investments · Property · Business (after the
tick "I run a business or a shop") · What you owe. A phone shows one
group at a time, with Back and Next; a computer shows them all, with
the answer beside them. The three quick boxes are the first boxes of
groups 1, 2 and 6, so nothing is typed twice. While the groups are
filled, a thin bar at the bottom says "Your zakat so far".

**The maths, in short.** Add up what is counted → take off what you
owe → compare with the nisab: only gold counted → its weight against
87.48 g; only silver → its weight against 612.36 g; anything else →
its value against the silver nisab, or the gold one if chosen (then a
metal that reaches its own weight still owes zakat) → 2.5% of all of
it, rounded to the rupee. Long loans: from the loan left, the rate and
the EMI, the loan part of the next 12 months; the interest is never
taken off.

**The nine questions**, where scholars differ: which nisab · women's
jewellery worn regularly · long loans · long-term shares · compulsory
PF and NPS · LIC and ULIP · gold kept for a gold loan · why the plot
was bought · a flat booked to resell. A question shows only once its
box has a number. "Not sure" works the zakat out every way and shows
the lowest and the highest, never an average. Their words are the
visitor words of the rules: change them only with MAS.

**The rates.** IBJA's: from the page itself (between NISAB markers,
rewritten after every working day) and from `prices.json` (with IBJA's
own 22K, 18K and 14K rates). A rate typed over them is used instead,
and its karats are then 22, 18 or 14 parts of 24.

**Saved, and offline.** Save keeps the numbers on the phone only
("How saving works", below), with the result and its date; nothing is sent
anywhere. "Clear my numbers" deletes them. `sw.js` keeps the page, its
two scripts and the rates, so it works with no internet after one
visit.

**To change something.** A word: in `zakat-calculator/index.html`
(each of the six questions and answers is there twice: on the page and
in the structured data at the top). A rule: in `assets/calc/zakat.js`,
with a test in `tests/zakat.test.js`, then `node --test tests/`.
"What next" leads to the interest tool and Nisab today; "Read more" ends
with links to the three answer pages (since step 1.3).

### How the interest tool works

/interest-to-give-away/ (step 1.3, 30 Nov 2026).

**The files.** `interest-to-give-away/index.html` (the page: the rows,
the total, the statement drawn, where the money goes, "Read more",
Sources) · `assets/calc/interest.js` (the maths: `addUp`, `amountIn`,
`formatRupees`) · `assets/tools/interest-page.js` (the screen code) ·
`tests/interest.test.js` (the tests) · section 34 of `assets/site.css`
(the shared tool blocks) and section 36 (its own layout).

**The screen.** Three rows to start ("Line 1" to "Line 3"); "Add another
line" adds one (up to 60). The total shows under them, on the first
screen of a 360px phone, with one line: this is not zakat and not
sadaqah. Then Save · Share · What next (What next leads to the zakat
calculator and /zakat/). Without JavaScript the rows hide and one plain
line says how to add the lines up by hand.

**Saved, and offline.** Save keeps the rows on the phone only
("How saving works", below); "Clear my numbers" deletes them and goes
back to three empty rows. `sw.js` keeps the page and its two scripts, so
it works with no internet after one visit.

**The words** on where the money goes are the rulings' own (Sources).
Change them only with MAS.

### How the one box works

Since step 2.3 (6 Dec 2026). The one box is the round white search bar on
the home page and on /search/. In six lines:

1. Every page keeps its own short answer in a `pv-answer` block in its
   `<head>`: the question (`q`), the answer in 2 to 5 words copied from
   the page's own answer card (`a`), a sign (`sign`: yes, no, differ,
   open, note or none), a room (`room`: riba, save, invest, zakat or
   help) and other words people type (`words`).
2. The page maker (`python3 scripts/build_site.py`) reads those blocks
   and writes `assets/data/answers.json`. It adds every company of the
   newest month in `data/shariah-history.csv`, the old names in
   `data/stock-names.csv` and the extra words in `data/search-words.csv`.
   Run it after changing any of them; the monthly screener update runs it
   by itself, so a new month's companies are in the box at once.
3. `assets/tools/answer-box.js` loads that file the first time the box is
   tapped, matches what is typed on the phone (nothing typed leaves it),
   and drops up to six answers under the box. A word it cannot find
   offers "We don't have this yet. Ask me →", which opens /ask/ with the
   typed words in the question box.
4. A company's answer is "Halal — on NSE's Shariah list" or "Not on NSE's
   Shariah list" and opens the screener; a page's answer is the one the
   page wrote itself. Without JavaScript the form sends the words to
   /search/, which lists the four rooms as links.
5. How a word is matched: capitals, accents and a plural "s" don't
   matter; "is", "my", "kya", "hai" are left out; a word can mean
   another (`search-words.csv`); one letter wrong still finds it
   ("infosis"); exact beats "starts with".
6. The tests (`tests/answer-box.test.js`, and the answers-file ones in
   `tests/build-site.test.js`) type zomato, infosys, pf, byaj, zakaat,
   home loan and nisab, and a word with no answer.

**How to add search words.** Open `data/search-words.csv` (it opens in
Excel). Each line is a word people type and what it means: `byaj,riba`
makes "byaj" find the riba pages, because those pages list "riba". What
it means must be a word the right page already lists in its `words` or
its question. For a word only one page needs, add it to that page's
`pv-answer` `words` instead, in small letters. Old company names go in
`data/stock-names.csv`: `old_name,symbol,note`. Then run the page maker.
Never put a school of thought, a council or a board in these words (rule
1), and none of the advice words (rule 2). The page maker refuses them in
a page's `pv-answer`; in the two CSV files you must watch for them
yourself.

**Fixing an answer.** A page's answer in the box is copied from the page's
own answer card. If the card changes, change the `pv-answer` line in the
same step, then run the page maker. A wrong answer is a wrong fact: tell
MAS, and it goes in /corrections/.

### The helper (step 2.7)

The site's first helper is a small Cloudflare Worker, `worker/index.js`. In
ten lines:

1. Only addresses that start with `/api/` run it. Every page stays a plain
   file, so if the helper is switched off or broken, every page still loads
   (`wrangler.jsonc`: `run_worker_first` is `["/api/*"]`).
2. **`POST /api/ask`** is the Ask form. It checks Cloudflare Turnstile (the
   free human-check) and that the same internet address waits a minute
   between questions.
3. It saves the question in a Cloudflare D1 database, in the table
   `questions`, with the date and the topic (one of eight).
4. It sends two emails through Resend: the question to salam@purevesting.com
   (the topic is in the subject), and the automatic reply to the person.
5. If anything fails, the visitor sees a plain message with salam@, never a
   code. Success is shown only when the email to salam@ really went.
6. **`POST /api/count`** adds one to a counter, by day. It takes only a name
   from a fixed list (`tool_result`, `share_tap`, `join_tap`, `search_miss`,
   `want_this`, `ask_sent`; the cards' six; and since 22 Dec 2026 the Riba
   Check's three, `rck_visit`, `rck_tap`, `rck_pop`) and the page's
   address. No person, no cookie.
   `assets/site.js` part 10 sends five of the names; the helper counts
   `ask_sent` itself when a question arrives.
7. **`GET /api/export?key=…`** gives the questions as CSV, to paste into your
   own sheet; add `&table=counts` for the counts. The key is the secret
   `EXPORT_KEY`; a wrong key answers "Not found".
8. Once a month (a Cron Trigger, on the 1st at 03:17 UTC) it deletes
   questions older than 11 months, so a question is never kept longer than
   the 12 months /privacy/ says ("up to 12 months"): the monthly rhythm
   can add up to a month. (`KEEP_MONTHS` at the top of `worker/index.js`.)
   The same clean-up wipes the scrambled address codes of the one-a-minute
   limit, and does nothing, without a crash, until the database is switched
   on.
9. The three secrets (`RESEND_API_KEY`, `TURNSTILE_SECRET`, `EXPORT_KEY`) live
   only in the Cloudflare dashboard, never in a file. The database is
   switched on in `wrangler.jsonc` (the block of comment marks near the end:
   TODO.md, "What's left for MAS", item 46 says exactly how).
10. With JavaScript off, the Ask form still works the old way, through
    Web3Forms: it emails salam@, with no automatic reply and no database
    row. The feedback form never used the helper.
11. Since 9 Dec 2026 the helper also runs the notifications
    (`/api/push/…`, and a timer that wakes it every minute), and `/api/count`
    takes six more names (`install_shown`, `install_yes`, `notify_shown`,
    `notify_on`, `notify_off`, `notify_open`). They have their own section:
    "Install popup and notifications", below.

**How to change the automatic reply.** Open `worker/auto-reply.txt` (on
github.com: the folder `worker`, the file, the pencil). A first line that
starts `Subject:` is the email's subject. Everything after it is the body.
Write `[name]` where the person's first name goes: it becomes the name they
typed, or nothing if they typed none. Save ("Commit changes"). The new
words go live with the next deploy, a minute or two later. Nothing else
needs changing.

**Two things to know.** The Resend free plan sends 100 emails a day, and one
question uses two (check Resend's page for today's limit). And the helper
needs the Turnstile site key in `ask/index.html`
(`data-turnstile-key="PASTE-THE-TURNSTILE-SITE-KEY-HERE"`). Until it is
pasted, the Ask form keeps working the old way, through Web3Forms (no
automatic reply), so nothing breaks while you set the rest up. **Paste it
last**, after the database and the three secrets are in place: it is the
switch that moves the form onto the helper. (If it is pasted before they
exist, the form says "not working right now" and gives salam@.)

**Testing it without Cloudflare.** `tests/worker.test.js` runs the helper
against a real small SQLite database, with Resend and Turnstile pretended.
`node --test tests/` runs it with all the others.


### Suggestions, reports and hidden places (step 3.2)

Visitors help keep the halal map right with two forms. "Suggest a place" is on
/map/ and the city pages. "Report a problem" is on every place page.

**The forms are off for now.** They need the helper's setup (TODO.md, item 46,
job 7). Until then a link to /ask/ stands in their place. The switch is
`MAP_FORMS_ON` near the top of `scripts/build_site.py`. The page maker
refuses to switch them on while the human-check key is missing on /ask/, or
while the card "The map's forms" on /privacy/ is still inside comment marks.

**Two ways to hide a place**

| How | What happens |
| --- | --- |
| 2 different people report it | The helper puts it on a list. The map's pages ask for that list each time they open (`assets/tools/map-hidden.js`) and leave the place out at once. You get an email. Works only while the forms are on. |
| Words in its `hidden` cell in `data/places.csv` | The page maker leaves it off the map, the city page and the search box. Its own page only says that we are checking it. The 3-month check fills this cell in when a place leaves its official list. |

**A place that is hidden: how to show it again**

1. Check it again (ask the website chat).
2. If the `hidden` cell has words: empty it, run `python3 scripts/build_site.py`,
   and go live.
3. If people reported it: in Cloudflare → D1 → purevesting-helper → Console,
   run this, with the last part of the place's address in place of
   `the-place`. It closes the reports and wipes the codes of who sent them:
   `UPDATE place_reports SET open = 0, who = '' WHERE place = 'the-place' AND open = 1;`

**The 3-month check** is `.github/workflows/check-places.yml`. On 5 January,
April, July and October, GitHub runs `scripts/check_places.py --recheck`, the
page maker, the checker and the tests, and saves the result to main. If a
place was hidden or a badge changed, it opens an issue, which reaches MAS as
an email. A list that did not open changes nothing: it tries again until the
9th, and tells MAS only if the list stayed shut on all five days.

**The helper's half** is `worker/places.js`:

| Address | What it does |
| --- | --- |
| `POST /api/place/suggest` | "Suggest a place". Saves name, city, phone or website, and registration number. Nothing goes on the map from here. |
| `POST /api/place/report` | "Report a problem". Saves which place and one of four reasons: closed, wrong, money, other. |
| `GET /api/place/hidden` | The places hidden by reports. The map's pages read it. |
| `/api/place/work` | Needs the secret `MAP_KEY`. The 3-month check sends its news here; it can also list what waits to be checked, for a later step. |

**The rule of 2.** The same person twice counts once. The number is
`REPORTS_TO_HIDE` at the top of `worker/places.js`.

**The monthly email** goes to salam@ on the 1st, only when there is something
to say: the suggestions nobody has looked at yet, reports, places hidden,
places that changed badge. It starts with a prompt to paste into a new chat.
A suggestion comes in one email only.

**Privacy.** The forms ask for no name and no email. A report keeps a one-way
code, never the internet address, and the code is wiped when the report is
closed. Finished suggestions and closed reports are deleted after 11 months.

**Tests:** `tests/places.test.js` (the helper), `tests/check-places.test.js`
(the check) and `tests/build-site.test.js`, part 12 (hidden places, the forms).

### Install popup and notifications (9 Dec 2026)

MAS asked for two things, using only free tools: a popup that helps people
install the app, and notifications he can write and schedule himself. Both
are built, tested, and wait for "go live" (the setup jobs are TODO.md,
item 48).

**In ten lines**

1. A small card slides up at the bottom of the screen at a *good moment*,
   never when a page opens. **The install card** (since step 6.1) comes only
   after the visitor's **second tool result**, counted over all visits.
   **The notification card** comes after three pages, 12 seconds on this one
   and 60% of it scrolled. Never on a form or a legal page, never while
   typing, never two in one visit (the Riba Check popup counts too), never
   within 3 days of the last one.
2. **On Android** (and computers) the card has a real **Install** button. It
   uses the browser's own install offer, which `site.js` caught early.
3. **On iPhone** Safari has no install button, so the card shows the three
   taps as three small drawings (Share → Add to Home Screen → Add) with a
   link to /app/.
4. **Notifications.** A second card (in the installed app, or in a browser
   that cannot install) offers "a short note when there is something to
   read, no more than one a day". It is *our* card first, then the phone's
   own permission box only after a tap on **Turn on**. Why: if someone says
   "Block" to the phone's own box, we can never ask again; if they say "Not
   now" to our card, we only wait.
5. "Not now" or the cross: the install card stays away for 30 days, each
   time. The notification card waits 14 days; the second time 45; the third time
   never. Turning notifications off from /app/ means the site never offers
   them again by itself.
6. **iPhone:** Apple lets a website send notifications only from the
   installed app (iOS 16.4 or newer), and only after a tap. So on an iPhone
   the notification card shows only inside the Home Screen app, and the
   box on /app/ says "install first" in Safari.
7. **You write the messages** in one file, `worker/notifications.txt`, with
   the day and time of each. Every minute a Cloudflare timer looks in that
   file; when a message is due it sends it to everyone who turned
   notifications on.
8. **Turning off:** the box on /app/ ("Notifications", also linked from the
   welcome note and the privacy page). The phone's own settings work too.
9. **Free:** the push services of Google, Apple and Mozilla, Cloudflare
   Workers' free plan and the free D1 database. No new account except the
   two keys you make yourself.
10. **Private:** the helper keeps only each phone's private push address and
    two numbers that lock the message. No name, no email, no pages read.
    /privacy/ says so.

**How a notification travels**

```
your file  →  the sender (every minute)  →  Google / Apple / Mozilla's push
notifications.txt   worker/sender.js         service (free, they run it)
                                                      │
                                                      ▼
                    the phone wakes sw.js, which shows the note
                    and opens the page when it is tapped
```

The note is locked ("encrypted") so only the phone can read it, and signed
with your private key so the push service knows it is from purevesting.com
(`worker/push.js`). Both are standard rules of the web (called RFC 8291 and
VAPID), done with the computer's own built-in tools and nothing from another
website. `tests/push.test.js` checks the locking against the example printed
in the standard itself, byte for byte.

**How to write and schedule a message** (about two minutes, no code)

1. On github.com open the folder `worker`, the file `notifications.txt`, and
   press the pencil.
2. Go to the very bottom. Add four lines, with one empty line between
   messages:

   ```
   When:  2026-12-12 21:30
   Title: Is EPF halal?
   Text:  The short answer, what scholars say, and what you can do about it.
   Open:  /instruments/epf/
   ```

   `When` is the day and time in **India time**, on the 24-hour clock. `Title`
   is at most 50 letters and `Text` at most 120. `Open` is the page the
   note opens: a page of this site, starting with `/`.
3. Press **Commit changes**. The site publishes by itself in a minute or
   two, and the message goes out at its time. You can write a whole month in
   one sitting. To cancel a message that has not gone out, put a `#` at the
   start of its four lines, or delete them.
4. **Before you commit, if you can**, run `python3 scripts/check_site.py`.
   It reads this file and says ERROR for: a line it cannot read, a title or
   text that is too long, a time before 08:00 or after 22:00, a Friday
   between 12:00 and 14:30 (Jumu'ah), two notes on one day, a page that does
   not exist, a madrasa or school of thought named, an advice word ("buy",
   "sell", "hold", "avoid", "best stocks", "recommend", "tip", "target",
   "guaranteed", "assured") or a "not advice" line. It says WARN for more
   than 5 notes in a week, a `%` or rupee figure (a price or return of a
   stock or fund must be older than 30 days), or "bank" next to
   "cooperative". The same file explains itself at the top.
5. If the sender was off for more than 3 hours (Cloudflare was down) the
   message is skipped, never sent late.

**Best number and best times — my suggestion.** This is a judgement from how
phones are used, not a measurement of your readers; the numbers below let
you check it.

- **Who plans them:** the autopilot (`next_notifications.py`). When fewer than
  ten days are planned, it takes the next twelve from
  `data/notification-pool.txt` and gives them a day: Monday, Wednesday and
  Saturday at 21:30. When all of them have gone out, it starts again with the
  oldest. A new page? Add a note about it to that file.
- **How many: at most one a day. Start with three a week**, for example
  Tuesday, Thursday and Sunday. Two a day is the quickest way to make people
  switch notifications off (and once off, they are gone for good, because
  the phone makes them ask again from scratch). HalalEdge already goes out
  once a week, so a note should never repeat it. After a month, if few
  people turned off (see "How to see what happened") and the notes are
  opened, move to five a week. The card promises "no more than one a day",
  and the checker keeps that promise (an ERROR for two on one day).
- **When: 9:30 pm India time, as the main slot.** A salaried reader is home,
  has eaten and has prayed Isha (Isha starts between about 7:15 pm in winter
  and about 9:00 pm in a Delhi or Mumbai summer, so 9:30 pm is after it
  nearly everywhere), and is scrolling on the sofa: the one time they can
  read a money answer properly. A phone is silent in the masjid, so a note
  that arrives during Isha is only read later. **An
  alternative to test against it: 1:30 pm Monday to Thursday**, the lunch
  break after Zuhr.
- **Avoid:** before 8 am (Fajr, sleep, and the checker refuses it); Friday
  12:00 to 2:30 pm (Jumu'ah, and the checker refuses it); after 10 pm.
- **Good days:** the first week of the month (salary has just come in, so
  people think about SIPs, EMIs and zakat), and Sunday evening. **Ramadan:**
  move the slot to the half hour before iftar (people wait with their
  phones), and write the dates of that month's notes by hand: the times
  allowed are 08:00 to 22:00.
- **Never** a note that pushes a stock or fund, or an urgent "do it now":
  the same rules as every page. A note answers one question the way a page
  does.

**How to see what happened.** Open
`https://purevesting.com/api/export?key=YOUR-EXPORT-KEY&table=push`: the first
line says how many phones are on the list now; then one line per message:
when it started, how many phones **sent** (the push service took it),
**gone** (the phone had turned notifications off and was forgotten) and
**failed** (a hiccup; the phone stays on the list), and whether it is
**done**. The same address with `&table=counts` shows the plain counters:
`install_shown`, `install_yes`, `notify_shown`, `notify_on`, `notify_off` and
`notify_open` (a tapped note, with the page it opened), by day. "How many
people who got it opened it" is `notify_open` for that page and day divided by
`sent`. Cloudflare's own **Logs** for the helper print "Notification … 35
sent, 0 gone, 0 failed" for every round.

**The one limit to know.** A free Cloudflare plan lets one wake-up make 50
outside calls, and every notification is one. So the sender sends **35 phones
a minute** (35 plus 7 database calls is 42) and carries on the next minute:
1,000 phones take about half an hour to all have a note, 5,000 about two
and a half hours. That is fine for a start. When the list is far bigger,
Cloudflare's paid plan ($5 a month) lifts the limit: then change
`PHONES_PER_ROUND` at the top of `worker/sender.js` to 500.

**Where each part lives**

| What | Where |
|---|---|
| The card, when it shows, and the /app/ box | `assets/app-prompts.js`: every number in `SETTINGS` at the top, the words in `CARDS`, the pages with no card in `BLOCKED_PAGES` |
| Catching the install offer early | `assets/site.js`, part 11 |
| Saying "a tool showed a result" | `pvToolResult()` in `assets/site.js`, part 10. A new tool that is not in its list calls it once, when its answer shows |
| Receiving, showing and opening a notification | `sw.js`, section 5 |
| Turning on and off at the helper | `worker/index.js`, Part 5: `/api/push/key`, `/api/push/subscribe`, `/api/push/unsubscribe` |
| Sending, in rounds | `worker/sender.js` |
| Reading your message file | `worker/schedule.js` (its limits: 50 and 120 letters) |
| The locking and the signed note | `worker/push.js` |
| The two tables | `worker/schema.sql` (`push_subscriptions`, `push_sends`) |
| The timer | `wrangler.jsonc`, "crons": `* * * * *` (every minute) |
| The look | `assets/site.css`, section 46 |

**If you change a promise.** The card says "No more than one a day". If you
ever decide to send two a day, change three things together: the words in
`CARDS` and `startNotifyBox` in `assets/app-prompts.js` (search "one a day"),
the sentence on /app/ ("no more than one a day"), and `NOTIFY_PER_DAY_MAX`
in `scripts/check_site.py`.

**Things you may want to change.** All in `SETTINGS` at the top of
`assets/app-prompts.js`: how many tool results before the install card
(`resultsBeforeInstall`) and how long it stays away (`daysToWaitInstall`);
how many pages before the notification card (`pagesBeforeNotify`), the
seconds on the page and the part scrolled (`secondsOnPage`, `scrollPart`) and
its "Not now" waits (`daysToWait`); the gap between cards
(`daysBetweenCards`). The welcome note's words are
`WELCOME` in `worker/index.js`.

**What cannot be tested here.** The real push services (Google, Apple,
Mozilla) are not reachable from where the code was written, so a note was
never really delivered to a phone. What was tested: the encryption against
the standard's own example, the whole helper on a real small database, and
the cards and the box in a real browser with the phone's own steps pretended.
The first real test is yours: TODO.md, item 48, job 6.


### People asked (step 2.7)

`/asked/` lists the questions I answered; each has its own page. They are
made by the page maker from one file, `data/asked.csv`. Open it in Google
Sheets, or on github.com, or in Excel (in Excel save with **Save as → CSV
UTF-8**: a plain "CSV" save breaks the "—" and other letters, and the page
maker then stops with an error), add a line, save, then run
`python3 scripts/build_site.py`. One line for each question, in these
columns:

| Column | What goes in it |
|---|---|
| `slug` | The page's address: small letters, numbers and `-`, like `epf-interest`. It makes `/asked/epf-interest/`. |
| `question` | The question, rewritten by you: **no names, no personal detail**. At most 80 letters. This is also what the one box shows. |
| `short_answer` | The answer in 2 to 5 words, like "Scholars differ". |
| `sign` | `yes`, `no`, `differ`, `open`, `note` or `none` (see "Signs"). |
| `room` | `riba`, `save`, `invest`, `zakat` or `help`. |
| `full_answer` | Up to 120 words, simple English, **no ruling of our own**. Where scholars differ, give both views. A `|` starts a new paragraph. |
| `links` | Our own pages the answer comes from, with a space between: `/instruments/epf/ /zakat-calculator/`. At least one. Their Sources hold the proof, and each shows as a card. After a `no` they are "What people do instead". |
| `date` | The day you answered, like `2026-12-08`. |
| `video` | A YouTube link. Optional. It shows as a picture that links to YouTube. |

A line with a mistake (a long question, a school's name, an advice word, a
link to a page that does not exist, a date that is not a date …) stops the
page maker, changes nothing, and names the line. Every line also goes into
`assets/data/answers.json`, so the one box finds it: by its question, and by
the word "asked". It gets no other search words on purpose, so a question
about EPF never ranks above the EPF page itself.

**The two example rows.** The file starts with two rows whose question begins
"EXAMPLE — delete". They are marked noindex and are left out of
`sitemap.xml`. Before the site goes live: delete those two lines, **and**
delete the folders `asked/example-epf/` and `asked/example-gold-coins/`
(the page maker never deletes a page; it only tells you in a note that a page
is no longer made), then run the page maker.

**Why not a Worker or a database for this?** The answers are plain pages, so
Google reads them, they load with no JavaScript and they work with the helper
switched off. The database only keeps what people send.


### The halal map (step 3.1)

`/map/` is the map, `/map/telangana/hyderabad/` is a city, and
`/map/place/safa-baitul-maal/` is one place. The page maker makes all of
them from one file, `data/places.csv`: one line for each place. Never edit
a page inside `map/` by hand.

**The map is shown** (MAS, 24 Dec 2026): in the Save & bank and Tools menu
lists, a tile on /save/ and on /tools/, the search box, `sitemap.xml`, and
the pages the app saves. `SHOW_THE_MAP` near the top of
`scripts/build_site.py` is the switch for noindex, the sitemap and the search
box. To hide the map again, ask the website chat: the menu, the tiles, the
links on the safety pages and `sw.js` must change back too.

**How the researched places come in (step 3.5).** The research is in a second,
private repo. `scripts/import_places.py` brings the ready part here. See "The
import", below. A place that you add by hand still works:

**How to add a place by hand**

1. Open `data/places.csv` in Google Sheets, on github.com, or in Excel (in
   Excel save with **Save as → CSV UTF-8**).
2. Add a line and fill in the columns below. Not sure of a fact? Leave it
   empty: the page then shows nothing for it.
3. In `badge` write `Listed`. The page then shows only one small line,
   "Found online" and the day in `found_on`.
4. Run `python3 scripts/check_places.py`. It looks in the official lists
   and sets the badge and its date.
5. Run `python3 scripts/build_site.py`. A mistake stops it, changes
   nothing, and names the line. A new state or city gets its page by itself.

| Column | What goes in it |
|---|---|
| `slug` | The page's address: small letters, numbers and `-`, like `safa-baitul-maal`. |
| `name` | The name people use. |
| `official_name` | The full name on its papers. The checker looks for this one. |
| `type` | `cooperative`, `network` (of local groups), `trust`, `charity`, `company`, `government` or `other`. A cooperative gets the line "Not a bank. Savings here are not insured." by itself. |
| `can_do` | `save`, `borrow`, `give`, `get help`, with `;` between. A place that works all over India may also have `invest`. |
| `about` | What it offers, in short sentences. A `\|` starts a new paragraph (in the next text columns too). |
| `card_save`, `card_borrow`, `card_get_help`, `card_give`, `card_invest` | The one short line on its card, one for each building the place fits: 110 letters at most, only what `about` or `how_to_join` already says. Empty: the card shows the first words of `about`. |
| `state`, `city`, `area`, `address` | Where it is. A state that is spelled wrong stops the page maker. |
| `works_in` | Empty, or `all India`: then the place is on /map/all-india/ and on no city's page. |
| `latitude`, `longitude` | Only if a source gives them. Both, or neither. Kept for a map with pins later. |
| `phone`, `email`, `website` | More than one phone: put `;` between. |
| `registration_law`, `registration_number` | As the place prints them. |
| `timings`, `other_offices` | Opening hours, and its other offices in the same city (`\|` between two). |
| `how_to_join` | How to become a member, get help or give. For numbered steps: `1) Go to the office.\|2) Fill in the form.` |
| `cost_in_their_words` | Their own words, in quote marks. |
| `shariah_check_as_they_say` | How they describe it. No names of boards or councils. |
| `badge`, `checked_on`, `checked_how` | Set by the checker. You touch these only for a visit. |
| `found_on` | The day you found these facts. The Sources part shows it. |
| `database_id` | Filled in by the import. Leave it empty on a line written by hand. |
| `sources` | Words, a space, the link, and if you like the day it was seen (`2026-12-24`). `\|` between two: `Its branches https://… \| News report, 18 July 2017 https://…` |
| `hidden` | Empty for a place on the map. Any words here hide it. See "Suggestions, reports and hidden places". |

This repo is public on GitHub, so anyone can read this sheet there. Write
nothing private in it.

To take a place off: delete its line **and** its folder in `map/place/`,
then run the page maker. (It never deletes a page by itself.)

**How to give a place the Visited badge**

Only you do this, after you have been there. In the place's line:

1. `badge`: write exactly `Visited by Moin`
2. `checked_on`: the day you went, like `2026-12-28`
3. `checked_how`: a few words, like `I visited the Tolichowki branch.`

Then run `python3 scripts/build_site.py`. The checker never sets this badge
and never changes a line that has it.

**What the checker can really read** (tested 22 Dec 2026)

| Official list | Can the script read it? |
|---|---|
| The company register (through data.gov.in) | **Yes.** Companies only: no trust, no cooperative. |
| The National Cooperative Database | It tries on every run. It never opened in our tests. It may open from a computer in India. |
| NGO Darpan; the Reserve Bank's finance companies | No: they ask a person to type letters from a picture. |
| Income Tax 12A and 80G; mca.gov.in | No: they refuse programs. |
| FCRA; the Central Registrar; Telangana's own registration websites | No: they did not answer, or did not open safely. |

So a trust or a cooperative stays "Listed" for now. The
script gives "Registered · checked online" only when the name **and** the
number match (with no number in the sheet: the name and the city). When a
list does not open, a badge that is already there stays. A government office
and a badge that came with the research are left as they are.

### The import (step 3.5)

`python3 scripts/import_places.py` copies the ready places from the private
repo purevesting-database, which must lie beside this folder. `--check` only
shows what is new. Then run the page maker. Nothing goes live by itself.

**To do it again:** paste the same prompt into the website chat. It runs the
script, shows what is new, and waits for "go live". There is no timer: MAS
asked for none (24 Dec 2026).

- **It copies** only batches marked "researched" or "checked", and from them
  only places with high or medium confidence that may be published and are
  not called "may be closed". A place for all India also waits for the
  national list. So do the three places in `FOUND_BY_NATIONAL` (at the top of
  the script): only the national list found them, for example Al-Khair, Patna.
- **What MAS took off a page stays off:** `NO_ADDRESS` and `NO_PDF_SOURCES`, at
  the top of the script.
- **What waits for MAS:** `WAITS_FOR_MAS`, at the top of the script. A place
  named there is not copied. He says yes? Take the name out and run it again.
- **A name the house rules do not allow** ("Never" rule 1) keeps the place off
  the map: its page could not say its own name. The script lists it.
- **Closed forms:** a scheme that takes nobody now is not copied. The script
  looks for "CLOSED" in the service's name, steps and note, and in the
  organisation's note when it offers only one thing.
- **Written for a visitor:** every fee that begins "not published" becomes "Not
  published, ask them." A text with "OPEN until" a date gets no step numbers.
- **"No Shariah claim"** in the research means the page shows no Shariah box.
- **It never copies** the private contacts (it cannot even open that file),
  notes, trouble findings or low-confidence entries. This repo is public.
  `tests/import-places.test.js` proves it with a made-up database in which
  everything private holds the word SECRET.
- **It writes two files.** `data/places.csv` has one line for each place in a
  city. `data/place-services.csv` has one line for each thing a place offers:
  who can join, the fee, the papers and the steps. Do not edit a line that has
  a `database_id`: the next run writes it again. Correct it in the database.
- **It cuts sentences** that the house rules do not allow, and prints each one.
- **It keeps** the badge "Visited by Moin", the words in `hidden`, a page's
  address, and lines written by hand. A place that the database no longer
  allows gets words in `hidden`. It is never deleted.
- **The badge:** "Registered" only when an official record in the research has
  the same name and the same number. Every other place is "Listed".
- **On the page:** a link says "See it on their website" only when it is their
  own site or a government one; else "Read more about it". A government scheme
  with no office gets no Google Maps link.

**/map/all-india/** and the big tile at the top of /map/ are made when the
first place with `works_in` = `all India` comes in. Until then there is no
page and no tile, and "See what works all over India" leads to the part
"Works from any city" on the same page.

### The look of the map (step 3.6)

MAS's own design, 24 Dec 2026. The same on /map/, on a city and on a place.

- **/map/ picks no city by itself** (MAS, 24 Dec 2026). It asks the phone for
  its location and opens the visitor's own city. A city with places within
  30 km counts as theirs (Noida opens New Delhi). A town with nothing keeps
  its own name and says "Nothing found here yet", with a button to the
  nearest city that has places. If the phone says no, the page asks "Which
  city are you in?". The location is worked out on the phone and sent
  nowhere. City pages and shared addresses never ask.
- **"Your city"** is one box. A tap shows "Use my location" and the six
  cities with the most places. Typing finds about 1,800 towns of India,
  cities with places first; old names work too ("Bangalore"), and so do a
  small spelling mistake ("Hydrabad") and a state after the name ("Patna, Bihar").
  `assets/data/map-cities.json` is its list.
- **A new city on the map needs its position**: one line in
  `data/india-cities.csv` (name, state, other name, latitude, longitude). The
  page maker tells you when one is missing, and a test fails.
- **The four buildings** are the four needs. The one that is on has gold
  windows and a dark plate. Each plate shows how many places the city has.
  When there are none it shows no number: **the site never says "0 places"**.
  On a phone they stand small in one row, so the places show on the first
  screen (MAS, 24 Dec 2026).
- **The cards**: two letters, the name, the area, one short line for the
  need that is on, one green button and a call button. After 12 cards comes
  "Show all 55 places".
- **A city with nothing** gets no page. Typing it says "Nothing found here
  yet. See what works all over India, or suggest a place." (step 3.5).
- **Many cities**: /map/ holds no cards. It fetches the page of the city
  that is chosen and takes its cards. So /map/
  stays small. It was tested with 500 make-believe places in 100 cities.
- **Movement**: the tapped building wakes up, its windows light one by one,
  and the cards glide to their new spot. All of it stops when the phone asks
  for less motion.
- **The address keeps your choice** (`/map/#telangana/hyderabad/give`), so
  "back" from a place opens the same cards.
- **Without JavaScript** the buildings still work, and the cities are links.

**The files:** `templates/map.html`, `map-city.html`, `map-place.html`, `map-all-india.html` and
`map-parts.html` (the buildings, the cards, the lines); site.css section 47;
`assets/calc/map.js` (the small rules; add an old city name at its top) with
`tests/map.test.js`; and `assets/tools/map-page.js` (the screen code). The
words of the buildings and the headings are in `PLACE_NEEDS` in
`scripts/build_site.py`, and once more in `map.js`; a test compares the two.

### The missing list (step 3.3)

`data/missing.csv` makes /map/missing/ and one answer
in the search box for each line. To change a line on the page, change it there, then run
`python3 scripts/build_site.py`.

| Column | What goes in it |
|---|---|
| `slug` | The card's address: `takaful` makes `/map/missing/#takaful`. |
| `name`, `means` | What it is, and what that means in simple words. |
| `question`, `short_answer`, `room`, `search_words` | What the search box shows and finds. Put `;` between the words. |
| `true_today` | What is true today, in one or two short sentences. |
| `meanwhile`, `meanwhile_link` | What people do meanwhile: the words, and one of our own pages. |
| `checked_on` | The day somebody looked, like `2026-12-22`. |
| `source_1`, `source_1_link`, `source_2`, `source_2_link` | Where it is written. The second may stay empty. |

**When one starts to exist:** delete its line and run the page maker. The
card and the search answer both go. The autopilot looks every day whether one
exists now (`watch_facts.py`), and moves `checked_on` every three months.

### How the debt planner works

/debt-planner/ (step 2.5, 6 Dec 2026).

**The files.** `debt-planner/index.html` (the page: the rows, the answer,
"Read more", Sources) · `assets/calc/debt.js` (the maths: `plan`,
`neverEndsAlone`, `readRows`, `monthName`, `formatRupees`…) ·
`assets/tools/debt-page.js` (the screen code) · `tests/debt.test.js` (the
tests) · section 34 of `assets/site.css` (the shared tool blocks) and
section 45 (its own layout) · `assets/share-card.js` (the share picture).

**The sum, in plain words.** Every month, for every loan that still has
money owed: the month's interest is added (owed × yearly rate ÷ 12); the
loan's own payment is paid, never more than is owed; then the extra, the
payments of loans already closed and any unused part of a payment go to
the open loan with the highest rate. It repeats until nothing is owed.
Nothing is rounded along the way, only what is shown. After 600 months
(50 years) the plan "does not end". The same loans are worked out again
with their own payments only (no extra, nothing passed on), so the page
can say how much sooner and how much less interest the plan gives. Month
1 is the next month.

**The screen.** One row to start; "Add another loan" adds more (up to
20). Each row: a name from a short list (credit card, personal loan, loan
app, gold loan, bike or car loan, home loan, other), what is still owed,
the yearly rate in % and the monthly payment. Under the rows, "Extra I can
pay each month". On a 360px phone the first row, the extra box and the
answer show on the first screen. The answer: "Debt-free in [month
year]", how much less interest than paying only the monthly payments,
"Close them in this order" (one numbered card per loan, highest rate
first, with the month it closes and this month's interest), and a row of
small squares, one per month (one per year after 10 years). Then Save ·
Share · What next (to /your-rights/ and /interest-to-give-away/) and
"Print my plan": the order, the months and one tick box per month, up to
30 years. If a loan's interest is more than its payment, the card says
"At this payment this loan never ends." in red.

**Red** is only for the interest amounts and that warning (CLAUDE.md and
the colours above).

**Where it is linked.** The "Loans & riba" and Tools lists of the menu
(`partials/header.html`), /riba/ (one of the three "start" tiles), /tools/,
and /loan-calculator/ (the second card of "What people do instead"). The
page's short answer for the search box is its `pv-answer` line in the
head ("Your debt-free month"); its words are debt words only, so "loan" and
"home loan" still find the loan calculator first.

**The words.** The planner is arithmetic, not advice. It never tells
anyone to stop paying a loan; the page says "Keep paying every loan on
time."

**Saved, and offline.** Save keeps the rows on the phone only
("How saving works", below), and the most ever owed, so /me/ can show how
much is paid. A loan with 0 still owed counts as paid; when all are 0 the
answer says "All paid". "Clear my numbers" deletes everything. Nothing typed
ever leaves the phone. The share picture says "I made my plan to be
debt-free." and never shows an amount. `sw.js` (v8) keeps the page and its
two scripts, so it works in flight mode after one visit. Without
JavaScript the rows hide and a note says so.

### How the company check works
/check-a-stock/ (step 4.3, 25 Dec 2026).

**The files.** `check-a-stock/index.html` (the page) ·
`assets/calc/screen.js` (the maths, also used by "Try it" on
/methodology/) · `assets/tools/screen-page.js` (the screen code) ·
`tests/screen.test.js` (the tests) · `assets/site.css`, section 56 ·
`assets/share-card.js`, section 9 (the share picture).

**The sum.** Each check is one number as a percentage of another, next to a
limit. "Up to 25%": exactly 25% is within. "Under 5%": exactly 5% is over.

| Check | Sum | Limit |
|---|---|---|
| NSE, debt | debt ÷ total assets | up to 25% |
| NSE, income | interest income ÷ total income | up to 2.5% |
| NSE, cash | (receivables + cash and bank) ÷ total assets | up to 90% |
| International, debt | debt ÷ market value | up to 30% |
| International, deposits | deposits and investments ÷ market value | up to 30% |
| International, income | (interest income + income not allowed) ÷ total income | under 5% |

**When a limit changes.** The table on /methodology/ comes first. Then
change `CHECKS` in `screen.js`, the small words by the bar on
/check-a-stock/ (and the place of its line, `--at`), and `screenWords()` in
`share-card.js`. `node --test tests/` fails until all four agree. When NSE
changes its rule book, the autopilot tells MAS and names these files.

**Before anything is typed** the page shows the made-up company of "Try it".
It is written in the HTML, so it works without JavaScript too. The first
number typed takes it away.

**An empty box is not 0.** Its bar shows "—" and says what it needs. The
line above says "4 of 6 worked out" until all six are.

**Saved, and offline.** Save keeps the boxes on the phone only
("How saving works", below). `sw.js` keeps the page and its two scripts.

### How check my stocks works
/check-my-stocks/ (step 4.4, 25 Dec 2026).

**The files.** `check-my-stocks/index.html` (the page) ·
`assets/calc/match.js` (finds each name in the list) ·
`assets/tools/my-stocks-page.js` (the screen code) · `tests/match.test.js`
(the tests) · `assets/site.css`, section 57 · `assets/share-card.js`,
section 10 (the share picture).

**When a name gets an answer.** Only when it is surely that company:

1. its symbol: INFY, NSE:INFY, INFY-EQ
2. its whole name or an old name, with or without "Ltd"
3. two or more words cut short that fit one company only: "Tata Consultancy
   Serv"

Everything else is "? Don't know yet". One word is never enough: "PTC" is
PTC India, not PTC Industries. The page then asks "Is it one of these?" and
the visitor taps the right one. Checked on 25 Dec 2026 with all 2,135 NSE
companies outside our list: not one got a wrong answer.

**The holdings file.** Brokers call the column by different names
(`HEADINGS` in `match.js`), and some use codes of their own. So every likely
column is tried, and the one with the most companies we know wins. Not sure:
the visitor picks the column. Only that column is kept. Excel files and PDFs
are not read; the page says how to save a CSV.

**It sends nothing.** The page fetches the list once, when it opens. After
that, checking names or choosing a file makes no request. That is why this
page is NOT in `RESULT_PLACES` in `assets/site.js` (part 10): the "a tool
showed a result" count would send one. The weekly numbers show its visits,
not how often it was used.

**Saved, and offline.** Save keeps the names on the phone only
("How saving works", below). `sw.js` keeps the page and its two scripts.

**To change the list later** (our own screener in place of NSE's), three
places:
1. `match.js`, part 1: write a function beside `nseList()` that gives back
   the same kind of list.
2. `my-stocks-page.js`, part 2: `LIST_ADDRESS` and `makeList`.
3. The words "NSE's Shariah list" on the page, in its link picture and in
   `stocksWords()` in `share-card.js`.

When every company has a page of its own (step 4.1), change only `address`
in `nseList()`.

**Every month** the autopilot's screener job puts the new date on the page
(`DATE_PAGES` in `scripts/update_screener.py`).

### How saving works
Step 5.1, 25 Dec 2026. Every Save button, and the star on the screener's
answer, uses one small script: `assets/tools/my-store.js`. /me/ ("My
Purevesting") shows what is there.

**Where it is kept.** In the browser's own storage on the visitor's phone,
under one name, `purevesting-my-store`. The script has
no line that uses the internet (the login has its own: "How the login works"), and `tests/me.test.js` fails if one is added.
The top of `my-store.js` shows what the saved text looks like.

**The times.** Next to the saved things, `times` says when each one was saved.
Nothing shows it. The login needs it, to know which of two copies is newer.

**The version number.** The saved text says `"version": 1`. Raise it only if
its shape changes, and then add a step to `readAll()` that moves the old
shape over.

**What people saved before.** Until step 5.1 each tool had its own name in
the storage (`OLD_KEYS`). The first page that reads moves it all into the
one place, and deletes the old copy only after the new one is written.

**If saving is off** (some private windows): the Save button and the star say
"Saving is off in this browser". Everything else works.

**The star.** `screener/index.html` saves the company's symbol, name, answer
and the date of the list. When /me/ opens, it fetches the whole list
(`assets/data/answers.json`, the same file for everyone, so nobody learns
which company was looked up) and compares. A different answer goes first:
"Changed: Infosys left NSE's Shariah list in November 2026." It stays for
that day. The month comes from the `changes` line of `answers.json`, which
the page maker works out from `data/shariah-history.csv`.

**The ring.** The debt planner saves the most that was ever owed. When
someone comes back, types what they owe now and taps Save, the ring shows
the part that is paid (`percentPaid` in `assets/calc/debt.js`).

**Download, bring, clear.** "Download my data" makes one file,
`purevesting-my-data.json`, inside the browser. "Bring my data to this phone"
reads that file and puts it in place of what is there; it asks first when
something is there. "Clear everything" asks once. The Riba Check's own copy
of its answers is not part of this: its page needs it for the paid plan.

**To let a new tool save:** load `my-store.js` before the tool's own script,
add its name to `TOOLS` at the top, then use `MyStore.checkButton(button)`
when the page opens, `MyStore.save('name', { … })` on a tap and
`MyStore.read('name')` to show it again. Then give it a place on /me/.

### How the login works

Step 5.3, 26 Dec 2026. **It is built and switched off.** Nobody needs it: a
visitor who never signs in uses the site exactly as before. Someone who signs
in on /me/ finds the things they saved on every phone and computer they sign
in on.

**The files**

| File | What it does |
|---|---|
| `assets/tools/account-settings.js` | **The one switch** (`openSince`) and the two public values from Supabase. |
| `partials/login.html` | **Every word a visitor sees**: the sign-in card, the consent, the three cards on /privacy/. Change them here, then run the page maker. |
| `assets/tools/account.js` | Signs in and out, and keeps the phone and the account the same. |
| `assets/tools/me-page.js`, part 9 | Shows the right part of the card. |
| `worker/account.js` | "Delete my account", and a small daily visit so that Supabase does not put the free database to sleep. |
| `supabase/schema.sql` | The two tables and the rules of the database. |
| `supabase/sign-in-email.html` | The sign-in email. Change it here, then paste it into Supabase. |

**What the database holds.** `profiles`: the email, the day the person joined,
the day they agreed, and `member_until` (empty). `saved`: one line for each
saved thing. Both are in Mumbai.

**The rules of the database, in plain English.** The database itself checks
them, so a mistake in a page can't break them. `tests/account-rules.test.js`
tries to break each one.

1. Someone who is not signed in can read nothing and change nothing.
2. You can read your own profile. You can't change it, not even your dates.
3. You can read, add, change and delete your own saved things. Other people's
   look to you as if they do not exist.
4. Nothing is saved before you agreed. The date is kept once.
5. An older copy never writes over a newer one.
6. When a sign-in is deleted, everything that belongs to it goes with it.
7. From Google we keep the email. The name and picture are thrown away.
8. Only the secret key, which is in Cloudflare, can go past rules 1 to 4.
9. No diary of sign-ins is kept: no internet address, no browser name.

A PAN, or a long number in the pasted list of stocks, is stopped twice: on the
phone, and in the database.

**How two phones stay the same.** When a page with a Save button opens, and
after each save, the phone compares its things with the account. Of two copies
the newer wins. A thing taken off on one phone goes from the other. At the
first sign-in nothing is ever taken off: both sides are put together, and if a
newer copy takes the place of an older one, the older one is kept for
"Download my data". No internet? The next page tries again.

**Three times it asks first.** A link that is opened in a browser that did not
ask for it needs one tap. If things of another person are saved on the phone,
it asks before adding them. Signing out asks if the saved things stay on this
phone (your own) or go (a shared computer).

### How to open the login

Say **"open login"** in a Claude Code chat. The chat does this:

1. In `assets/tools/account-settings.js`: puts in the two public values, and
   today's date in `openSince`, like `'2027-01-15'`.
2. Runs `python3 scripts/build_site.py`. It puts the card on /me/, the new
   words on /privacy/ (with that date), and the login's scripts on every page
   with a Save button.
3. Runs the tests, publishes, and checks the live site.

To close it again: `openSince: ''`, and run the page maker. The page maker
stops if a value is missing, or if a secret key is in that file.

### If data leaks

1. **At once:** write down the time you noticed. Open a chat, say "data leak", and make a new secret key in Supabase (Settings → API Keys), so the old one stops working.
2. **Within 6 hours:** tell CERT-In, the government's cyber team: incident@cert-in.org.in, or phone 1800-11-4949. Say what happened, when, and what you did.
3. **The same day:** email every person it touches: what happened and when, what it can mean for them, what I did, what they can do, and salam@purevesting.com for questions.
4. **At once, then in full within 72 hours:** tell the Data Protection Board of India, on its website. (The law asks this from about 13 May 2027. Do it earlier too, if the Board takes reports.)
5. **For one year:** keep the notes: what leaked, whose, why, and what is changed so that it can't happen again.

### How the Riba Check result page works

/result/ (8 Dec 2026). People pay ₹49 for the Riba Check, fill in a Tally
form, and Tally sends each person to this page with their answers in the
link. The page reads the answers, does the sums on the phone, shows a short
"analysing" screen (about 7 seconds; a phone that asks for less motion skips
it) and then the result. Not in the menu, not in `sitemap.xml`, marked
noindex.

**The files.** `result/index.html` (the page: the analysing screen, the
result, the "no answers" message and the "no JavaScript" message) ·
`assets/riba-check.css` (its look, classes `rc-…`) ·
`assets/calc/riba-settings.js` (**the one file you edit**: every rate, the
limits, the plan link, the prices, the plan code, the coupon) · `assets/calc/riba-check.js` (the sums) ·
`assets/tools/riba-words.js` (every sentence; the page and the PDF both read
what it makes) · `assets/tools/riba-check-page.js` (the screen code) ·
`assets/tools/riba-check-pdf.js` (the PDF) · `tests/riba-check.test.js`,
`tests/riba-check-page.test.js` and `tests/riba-test-link.js` (the tests and
the test links).

**The link.** Tally adds each answer to the end of the address. Two forms
work the same way:

- `https://purevesting.com/result/#name=Asha&sal=60000…` (the **`#` form**).
  Use this one if Tally lets you. What comes after the `#` is never sent to
  any server, not even ours: it stays in the phone.
- `https://purevesting.com/result/?name=Asha&sal=60000…` (the `?` form). The
  address of the page, with the answers, goes to Cloudflare like any other
  address does.

Any answer can be missing or empty: it counts as "does not have it" (0). A
question the person did not tick comes through empty. A money box that says
"None", "Nil", "No" or "N/A" also counts as 0, with no complaint (a credit
card question answered "None" means no card). Spaces, commas and a ₹ sign
inside a number are fine. An answer that cannot be read (letters where a
number should be, a minus sign, more than ₹1,00,000 crore, a year over 3000)
counts as 0 and the page says so under the five areas. With no answer in the
link at all, the page shows a friendly message and a button to
purevesting.com. The name is the person's full name; the page greets with the
first word only, cut at 30 letters and shown as plain text only.

**The 57 names in the link** (the form changed on 10 Dec 2026: the loans are
now told in four numbers). All amounts are in rupees. "A month" or "a year"
says how often. People type only what they remember; the page works out the
rest.

| Name in the link | What it holds |
|---|---|
| `name` | Their full name (the page greets with the first word) |
| `sal`, `exp` | Take-home salary a month · household expenses a month (not counting EMIs) |
| `home_amt`, `home_emi`, `home_yrs`, `home_start` | Home loan: amount taken · EMI a month · years in all · year it started (2023) |
| `pl_amt`, `pl_emi`, `pl_yrs`, `pl_start` | Personal loan: the same four |
| `car_amt`, `car_emi`, `car_yrs`, `car_start` | Car or bike loan: the same four |
| `edu_amt`, `edu_emi`, `edu_yrs`, `edu_start` | Education loan: the same four (the EMI can be 0 if it has not started) |
| `app_amt`, `app_emi`, `app_yrs`, `app_start` | Loan app: the same four |
| `biz_amt`, `biz_emi`, `biz_yrs`, `biz_start` | Business loan: the same four |
| `gold_amt`, `gold_int` | Gold loan: amount · interest paid a month |
| `pvt_amt`, `pvt_int` | Private lender: amount · interest paid a month |
| `cc_amt`, `cc_pay` | Credit card: amount not paid (empty when the bill is paid in full) · how it is paid: exactly "Full bill every month", "Only the minimum due", "Part of the bill" or "It changes every month" |
| `bnpl_emi`, `bnpl_m` | Pay later (BNPL): paid a month · months left |
| `fam_amt` | Amount borrowed from family or friends (no interest) |
| `sav`, `sav_int` | Savings account: balance · interest paid in the last 12 months (optional) |
| `fd`, `rd`, `ppf`, `ssy`, `po`, `sgb`, `debt` | Balance in: fixed deposits · recurring deposits · PPF · Sukanya Samriddhi · post office schemes · sovereign gold bonds · debt funds and bonds |
| `mf`, `mf_sh` | Mutual funds and shares: value · "Are they all halal-screened?": exactly "Yes All Halal", "Some", "No" or "Not Sure" |
| `chit`, `lent` | Chit fund a month · money lent out on interest |
| `epf`, `nps` | Balance in each |
| `lic`, `ulip`, `term`, `health`, `child`, `unk` | Insurance premium a year: LIC or endowment · ULIP · term · health · child plan · a policy they are not sure about |

The old names `home_m`, `home_r`, `pl_m`, `pl_r`, `car_m`, `car_r`, `biz_m`,
`biz_r` and `edu_r` are gone: the page no longer reads them.

**What to paste in Tally.** In the form's settings, "Redirect on completion":
paste one of the two links below. Then, right after every `=`, type `@` and
pick the answer to that question (the table above says what each name holds).
Leave a name's `=` empty if the form has no such question. Do the `#` form
first, and try it with a test submission; if Tally does not land on the page
with the answers, use the `?` form.

The `#` form:

```
https://purevesting.com/result/#name=&sal=&exp=&home_amt=&home_emi=&home_yrs=&home_start=&pl_amt=&pl_emi=&pl_yrs=&pl_start=&car_amt=&car_emi=&car_yrs=&car_start=&edu_amt=&edu_emi=&edu_yrs=&edu_start=&app_amt=&app_emi=&app_yrs=&app_start=&biz_amt=&biz_emi=&biz_yrs=&biz_start=&gold_amt=&gold_int=&pvt_amt=&pvt_int=&cc_amt=&cc_pay=&bnpl_emi=&bnpl_m=&fam_amt=&sav=&sav_int=&fd=&rd=&ppf=&ssy=&po=&sgb=&debt=&mf=&mf_sh=&chit=&lent=&epf=&nps=&lic=&ulip=&term=&health=&child=&unk=
```

The `?` form:

```
https://purevesting.com/result/?name=&sal=&exp=&home_amt=&home_emi=&home_yrs=&home_start=&pl_amt=&pl_emi=&pl_yrs=&pl_start=&car_amt=&car_emi=&car_yrs=&car_start=&edu_amt=&edu_emi=&edu_yrs=&edu_start=&app_amt=&app_emi=&app_yrs=&app_start=&biz_amt=&biz_emi=&biz_yrs=&biz_start=&gold_amt=&gold_int=&pvt_amt=&pvt_int=&cc_amt=&cc_pay=&bnpl_emi=&bnpl_m=&fam_amt=&sav=&sav_int=&fd=&rd=&ppf=&ssy=&po=&sgb=&debt=&mf=&mf_sh=&chit=&lent=&epf=&nps=&lic=&ulip=&term=&health=&child=&unk=
```

**The test link.** The made-up person "Asha Khan". Open it on a phone, once the
page is live:

```
https://purevesting.com/result/#name=Asha%20Khan&sal=60000&exp=25000&home_amt=1400000&home_emi=12000&home_yrs=20&home_start=2021&pl_amt=200000&pl_emi=5000&pl_yrs=5&pl_start=2024&gold_amt=100000&gold_int=1500&cc_amt=40000&cc_pay=Only%20the%20minimum%20due&bnpl_emi=1000&bnpl_m=4&fam_amt=50000&sav=150000&sav_int=&fd=200000&ppf=120000&mf=80000&mf_sh=Some&chit=2000&epf=450000&lic=24000&term=12000&health=18000
```

You should see: "Asha, here is your Riba Check", riba you pay ₹1,52,177 a
year, riba you receive ₹26,645, her riba in a year ₹1,78,822 (24.8% of her
yearly salary), EMI pressure 33% (medium), "Riba found in 3 of 5 areas"
(Loans, Savings, Investments; Insurance and Salary say "Scholars differ"),
"Where scholars differ" with the EPF, three policies and the chit fund, and
"Interest you could save ₹10,20,425". These are the figures for 8 December
2026. **They move a little every month**, because the page counts the EMIs
paid up to today from the start year: the tests pretend it is 8 December
2026, the page uses the real day. A test checks that this link and this file
match. To try the page on your own computer before it is live, open a
terminal in this folder, type `py -m http.server 8000` (on a Mac, `python3`
in place of `py`), and open `http://localhost:8000/result/#` followed by the
same answers.

Two more to try. Only savings (₹1,00,000 in a savings account; no loans):
`name=Sana&sal=50000&exp=20000&sav=100000` shows ₹2,750 received and "Riba
found in 1 of 5 areas". Nothing at all (no loans, no savings, the card paid in
full): `name=Sana%20Fatima&sal=50000&exp=20000&cc_pay=Full%20bill%20every%20month`
shows ₹0 and "Riba found in 0 of 5 areas". Put either after
`https://purevesting.com/result/#`.

**The sums, in plain words.** Every figure is an estimate. People type only
what they remember, and the page works out the rest. Where a number is missing
or does not fit the others, a usual rate from the settings file is used, and
the page says "typical rate".

- *Riba you pay in a year* is the interest of the next 12 months.
  **Home, personal, car or bike, education, loan app and business loans** are
  told in four numbers: the amount taken, the EMI, the years in all and the
  year it started.
  1. *The rate* is worked out from the amount, the EMI and the years: the rate
     at which that EMI, paid for that long, repays that amount. If it is not
     a believable rate (settings: `rateBands`, for example 5% to 20% for a
     home loan), the usual rate for that kind of loan is used: home 8.5%,
     personal 14%, car or bike 10%, education 10.5%, business 14%, loan app
     33%.
  2. *What is left today*: the start year gives how many EMIs are paid (the
     loan is taken to have started in June of that year); what is left is
     worked back from the EMI, the EMIs still to pay and the rate. It is never
     more than the amount taken.
  3. *The riba* is the interest on that over the next 12 months.

  When the numbers do not fit, the page does this (and says so, in words, in
  Sources): an amount under ₹1,000 is read as lakhs (25 → ₹25,00,000, not for
  a loan app) · an amount smaller than one EMI is ignored · an EMI too small
  for the amount gets the usual rate · no start year, a start year in the
  future, or a loan the dates say ended long ago is taken as half way through
  · a loan the dates say ended less than 6 months ago still has its last EMI
  (the form gives only the year) · years typed over 40 are taken as months
  (240 → 20 years) · no years: worked out from the amount and the EMI · no EMI:
  a usual EMI is worked out from the amount and the years · an amount only:
  the whole amount at the usual rate · an education loan with no EMI yet: the
  yearly rate on the amount · only an EMI, with nothing else: its interest
  cannot be worked out, so it is listed as missing (the EMI still counts for
  EMI pressure).

  A gold loan or a private lender: the interest paid each month × 12. A credit
  card: if it is paid in full every month, it has no interest and is shown as
  clean; otherwise 42% of the amount not paid (no amount, no card interest).
  Pay later: 15% on what is left. A loan from family: no interest, so it is
  clean and not counted.
- *Riba you receive in a year:* a savings account (the interest typed, or the
  balance × 2.75%), fixed deposits 7%, recurring deposits 6.7%, PPF 7.1%,
  Sukanya Samriddhi 8.2%, post office schemes 7.7%, sovereign gold bonds
  2.5%, debt funds and bonds 7%, money lent out 12%.
- *Your riba in a year* is the two added up (each first made a whole number
  of rupees), and what part of the yearly salary (the monthly salary × 12)
  it is, to one decimal.
- *Where scholars differ* (never in the total, shown on its own): the EPF
  (its balance and its interest, 8.25% a year), NPS, insurance premiums
  (LIC or endowment, ULIP, term, health, child plan, a policy they are not
  sure about) and a chit fund.
- *EMI pressure* is all the monthly loan payments ÷ the monthly salary.
  Under 20% is light (green), 20% to 40% medium (amber), over 40% heavy
  (red). The light follows the whole number the page shows: 40.4% is shown
  as 40% and is medium.
- *The five areas.* **Loans** is red if there is any loan. **Savings** is red
  if there is riba received on savings, deposits or small-savings money, amber
  if only a chit fund. **Investments** is red if there is riba received on
  bonds, debt funds, gold bonds or lent money, or if funds and shares are not
  all halal-screened. **Insurance** is amber if there are premiums. **Salary**
  is amber if there is EPF or NPS. Anything else is green, "Clean".
- *The big number.* Free money = salary − expenses − all monthly loan payments.
  Half of it (settings: `freeMoneyShare`) goes every month to the loan with
  the highest rate (the smaller amount first when two rates are equal), and
  every other EMI is paid as usual; when a loan closes, its payment moves to
  the next one. That is compared with paying only each loan's own payment,
  month by month, and the difference in interest is the saving. With no loans
  it shows instead the riba received this year that needs purification. With
  loans but no free money, it says so and gives a way forward.
- *The three steps* are picked from the answers, most useful first: stop adding
  to the card, put the money on the costliest loan, give away the interest
  received, check the funds, find
  real rates, ask me. Never a product, never buy or sell advice.

The sums are in `assets/calc/riba-check.js`; the loans are run month by
month the same way as in the debt planner (`assets/calc/debt.js`), and a test
checks the two agree.

**Top to bottom, the page shows:** the analysing screen with five ticking
steps · "[Name], here is your Riba Check" · the total with its share of the
salary and its two parts (riba you pay, riba you receive; "What is counted"
is folded), and the EMI pressure card with a man carrying a sack and the bar ·
"Riba found in N of 5 areas", one line for each area (a tap shows why) ·
"Where scholars differ", folded · the one big saving number ("How you save
it" is folded) · **the full plan** (a gold section with a wall calendar: a
headline from the person's own numbers, what is inside, a blurred peek
(folded), the two prices, "Your ₹49 is adjusted — use code
RIBA49 within 7 days.") · "3 steps you can take today" · "Download my report
(PDF)" · Sources, closed, with every rate and its date. Nothing on this
page fades in on scroll (a fade that waits can stay invisible on some phones
and leave a big empty gap). A small **teaser** sits right under the total, and on a phone a
**"Get my full plan →" bar** appears above the tabs once the visitor has
scrolled past the top (it hides while the plan section is on the
screen, and it is not shown on a bigger screen at all).

**The full-plan pitch (10 Dec 2026).** Everything about it is in two places:
the **prices and links** in `assets/calc/riba-settings.js` (`planPrice` 149,
`planLink`, `callPrice` 499, `callMinutes` 30, `callLink`; both links are
`/ask/` until the Topmate links are given) and the **words** in
`assets/tools/riba-words.js` (section 9, "the full-plan pitch"). The pitch fits
the person:

| Who | Teaser and headline |
|---|---|
| Has loans and a plan that closes them all (the usual case) | "You could be loan-free by ●●●●●●● 20●●" and the interest it could save; the headline "Your ₹X a year of riba can have an end date." |
| Has loans and a saving, but no loan-free date inside 30 years | The interest that could be saved |
| Has loans but no free money, or missing details | The riba a year, and which loan to close first |
| No loans, but riba received | The amount to purify, and zakat |
| No loans, nothing to purify | "Your money looks clean today", zakat and clean options for savings |

Someone with no loans never sees a "loan-free" line (a test checks it). **The
loan-free date itself is never written on the page**: only dots are shown
where the month goes, so nothing is hidden behind a blur that could be peeled
off. The peek shows the person's real loan names with the numbers as dots.
The price is written as "Founding price"; the page does not invent an older,
higher price. The gold block is `--sun` with dark words, from site.css
section 2 (gold since 23 Dec 2026, dark green before).

**The PDF's full-plan box.** The PDF ends with a gold box: the same
personal line, the plan's price, the RIBA49 line and a green button with the
plan's full web address that can be tapped (the PDF has a real link over it).
If the report and the box both fit on page 1 at a good size they share it;
otherwise page 1 stays as it was and the box has page 2 to itself.

**The PDF.** The page draws the report on a hidden canvas (the A4 page, in the
site's own fonts and colours, from site.css section 2), turns it into a picture
and wraps the picture in a small PDF file that the phone saves. If the report
is long, it is drawn smaller, step by step, until it fits on one page. The
words in it cannot be selected, which is fine for one page. After it is made,
the page also shows "Not there? Open it here", for phones (the browser inside
another app) that do not save the file by themselves. The file is called
`riba-check-[name].pdf`.

**Words.** Simple English with a light touch of Hinglish ("Chalo, let's see
it together", "Bas thodi der"). Proper words for money things: loan, interest,
purification, estimate. No advice words. After every "no", a "Do this
instead". No "not advice" line: the footer has the only one. To change a
sentence, change it in `assets/tools/riba-words.js` (not in the page).

**Privacy: what is true.**
- The page never sends the answers. Its five scripts use no network call and
  no cookie, and a test checks that. Since 20 Dec 2026 it keeps one copy of
  the answers in the visitor's own browser (`assets/tools/riba-memory.js`), so
  /plan/ can open without the result link. The answers are put
  on the page as plain text, never as markup.
- `sw.js` never saves `/result/`, so the answers are not kept in the app's
  saved pages either (a test runs `sw.js` to check).
- With the `#` form, the answers never leave the phone: a browser does not
  send what comes after the `#` to any server. With the `?` form, the address
  with the answers reaches Cloudflare when the page is asked for, like any
  address does.
- Cloudflare's visit counter adds its own script to every page by itself (it
  is switched on in the Cloudflare dashboard). I read that script on 8 Dec 2026
  (version 2026.10.1): before it sends the page's address, it cuts off the `?`
  part and the `#` part, and Cloudflare's own FAQ says it does not log query
  strings. So the counter learns only that someone opened /result/. The
  script is Cloudflare's, not ours, so it could change. If you would rather
  the counter skipped this page, Cloudflare Web Analytics has "Rules" for
  which pages are measured (I could not see your dashboard, so I cannot give
  the clicks).
- When a visitor taps a link to another website, that website is told only
  "purevesting.com", never the full address (`strict-origin`); the plan button
  tells it nothing at all (`noreferrer`).
- What this page cannot do: Tally keeps the answers in the form's own results
  (every form does), the phone's browser history keeps the link, and anyone
  who is given the link can read the answers in it. /privacy/ has one
  short card, "Riba Check", in MAS's own words (22 Dec 2026).

**What to change, and where.**

| To change | Change it here |
|---|---|
| A rate (home loan 8.5%, FD 7%…), a limit, the believable-rate limits for a loan (`rateBands`), the date of the rates | `assets/calc/riba-settings.js`, then run the tests (`node --test tests/`): they say which expected figure moves |
| **The full-plan and plan + call links, and both prices** | `planLink`, `callLink`, `planPrice`, `callPrice`, `callMinutes` in `assets/calc/riba-settings.js`: put the address between the quote marks. Until you do, the buttons open /ask/. The page shows `planPrice` struck through, less `paidRupees`, and "You pay" the difference (149 − 49 = 100) |
| **Show or hide the Plan + Call box** | `showCallOption` in `assets/calc/riba-settings.js`: `false` hides it (today), `true` shows it again |
| **The plan code** | `planCodes` in `assets/calc/riba-settings.js` (see "How the full plan works") |
| **The Topmate links** | `planLink` (the ₹149 plan, with the RIBA49 code already in it) and `checkLink` (the ₹49 Riba Check; the button on /riba-check/ has the same address typed in: change both) in `assets/calc/riba-settings.js` |
| **The help email and WhatsApp** | `helpEmail` and `helpWhatsApp` in `assets/calc/riba-settings.js` (used by the code messages and both PDFs). The same two are also typed in `result/index.html` and `plan/index.html` (for phones without JavaScript): change those too |
| **The words of the pitch** (teaser, headline, what is inside, the peek) | `assets/tools/riba-words.js`, section 9 |
| The code RIBA49, the ₹49, the 7 days | `couponCode`, `paidRupees`, `couponDays` in `assets/calc/riba-settings.js`; the words of the line are in `assets/tools/riba-words.js` |
| How long the analysing screen shows | `analysingSeconds` in `assets/calc/riba-settings.js` |
| Any sentence | `assets/tools/riba-words.js` |
| A colour, a gap | `assets/site.css`, section 2 (never a colour code in the page) |

The rates are typical rates, not the visitor's own. The autopilot watches the
official ones (small savings, EPF, RBI's repo rate, SBI's deposit rate) and
tells MAS when one moves. After you change a rate, change
`ratesAsOf` to that day: the page and the PDF show it.


### How the Riba Check is advertised

Since 22 Dec 2026. Only the ₹49 Riba Check is advertised on the site; the
plan is offered on the result page, and the call stays hidden. Every link goes
to /riba-check/ (never straight to Topmate) with its own `?from=` word:

| Spot | `?from=` | Where to change it |
|---|---|---|
| Line under the home search box | `home-top` | `index.html` |
| Card on the home page | `home-card` | `index.html`, "THE RIBA CHECK CARD" |
| Popup, a few seconds after a visit begins | `popup` | `assets/app-prompts.js`, part 7 |
| Gold box on a tool, on /tools/, /save/ and /halal-bank-india/, or at the end of an article | the page's name, like `loan-calculator`, `tools`, `epf` | "THE RIBA CHECK BOX" in that page |
| Tile on /riba/ | `riba-tile` | `riba/index.html` |
| Footer line | `footer` | `partials/footer.html`, then run the page maker |
| Menu on a computer | `menu` | `partials/header.html`, then run the page maker |

**The popup** (MAS, 25 Dec 2026; it took the place of the slide-in). A gold
card at the bottom of the screen. The page behind it stays in use.

- It comes 8 seconds after a page opens, on the first visit. Then again after
  4 days, so never more than twice in a week.
- After the cross, "Not now", or a look at /riba-check/: again after 7 days.
- Never to someone whose Riba Check result is on that phone: they have paid.
- Never on forms, legal pages, /corrections/, /app/, the halal map,
  /stop-the-genocide/, or the Riba Check's own pages. Never while someone
  types, or while a gold Riba Check block is on the screen.
- One thing a visit: the popup, or an install or notification card.

To change the times: `ribaSeconds`, `ribaDaysBetween` and `ribaDaysAfterClose`
in `assets/app-prompts.js`, part 1. To switch it off: delete the line
`startRibaPopup();` near the end of that file. To see it again on your own
phone: open the site in a private window.

**To see which spot brings people:** open
`/api/export?key=YOUR-KEY&table=counts`. The `page` column holds the spot, as
`/from/home-card`. `rck_visit` = opened /riba-check/ from there; `rck_tap` =
then tapped the Topmate button; `rck_pop` = the popup was shown
(`rck_slide` and `slide-…` are the old slide-in, until 25 Dec 2026).
`/from/direct` = came without a `?from=` word (Google, a shared link, the
search box). A tap is not a payment: Topmate shows those.

**A new article:** copy the box from `instruments/epf/index.html`, and change
the word after `?from=` (small letters, digits and "-").

### How the full plan works

/plan/ (11 Dec 2026): the **Loan & Riba Free Plan**, ₹149 (₹100 after the
₹49 already paid for the Riba Check). Like /result/, it is worked out on the
visitor's phone from the **same answers in the link**. Nothing is sent or
kept. Not in the menu, not in `sitemap.xml`, marked noindex, never saved by
`sw.js`.

**The way people reach it.**
1. On their result page they see the price: ~~₹149~~ − ₹49 already paid =
   **you pay ₹100**, and the line "On Topmate, use code RIBA49 within 7 days".
2. "Copy my result link" keeps their own result link (the phone's share
   sheet, or a copy). Their result PDF also has "Open my result again" at
   the bottom of each page, a link that can be tapped.
3. "Get my full plan" opens Topmate in a **new tab**, so the result page
   stays open behind it.
4. After paying, Topmate shows the **plan code**. They go back to the result
   page, type it in "Already paid? Open your plan", and the plan opens at
   `/plan/#…their answers…&code=…`. Small letters and spaces do not matter.
   Opening /plan/ without the code shows a door with a lock and the code
   box; without answers, a box to paste the result link.

**Straight from Topmate to /plan/ (added 20 Dec 2026).** The result page
keeps the person's answers in their **own browser** (localStorage, on their
phone; `assets/tools/riba-memory.js`). Nothing is sent to any server, and the
plan code is never kept. So Topmate can send people straight to
`https://purevesting.com/plan/`, and they only type the code. On another
phone, another browser or a private window the answers are not there: /plan/
then says so, shows a box to paste their result link, and gives
salam@purevesting.com. A pasted link is read on the phone and kept there too.
The newest result opened on a phone is the one kept.

**What the plan shows.** The loan-free month as a page of a wall calendar,
beside a drawing · the salary as one note cut in parts · the order to close
the loans (costliest first), one line each with the month it closes; a tap
shows what is left on it and what happens with EMIs only · a timeline chart (what is still owed, year by year, also as a table
under "Read more") · total interest saved · what ₹1,000 more a month would
do (when money is tight) · purification (the interest received in a year,
item by item) · a zakat estimate for this year (savings, deposits,
investments and gold bonds, less what is owed in the next 12 months, against
the silver nisab of the day from `assets/data/prices.json`) · keeping
savings clean (with links) · the next 3 steps with dates · a PDF of 2 to 3
pages with the person's name. Someone with no loans gets no loan-free lines:
only purification, zakat and clean savings. Someone with no money left is
told so kindly, and still gets a path: when one loan closes, its EMI moves on
to the next.

**The files.** `plan/index.html` · `assets/riba-plan.css` (classes `rp-…`)
· `assets/calc/riba-plan.js` (the sums: it uses the result page's own loan
engine in `riba-check.js` and the zakat calculator's `zakat.js`, so the
figures always agree) · `assets/tools/riba-plan-words.js` (every sentence)
· `assets/tools/riba-plan-page.js` (the screen and the chart) ·
`assets/tools/riba-plan-pdf.js` (the PDF; it borrows the PDF parts of
`riba-check-pdf.js`) · `tests/riba-plan.test.js`.

**The plan code.** In `assets/calc/riba-settings.js`:
`planCodes: ['NOOR1211'],`. Since 20 Dec 2026 the code stays fixed (no weekly
change). If you ever add a new one, put it **first** and keep the old ones
after it, so people who paid earlier can still open their plan:
`planCodes: ['SABR1812', 'NOOR1211'],`. Delete a code only when you no
longer want it to work. Use letters and numbers only.

**Honest limits.** The code sits in a file anyone can read in the website's
code, and someone who has paid could share their plan link (it holds the
code). It is an honour lock, not a safe. A real lock needs a server that
checks payments, which this site does not have.

**What the zakat estimate leaves out.** Jewellery, cash at home and money
owed to the person (the form does not ask); EPF (no zakat until received)
and NPS (no fatwa found yet). PPF is counted at its balance. The plan says
all of this under "Read more", and links to the zakat calculator.

### How /your-rights/ is kept right

/your-rights/ (step 2.5, 6 Dec 2026). It was built from RBI's own pages
and nothing else: the rulebooks of 28 November 2025 (the rules in force
now) and the amendment directions of 6 August 2026 (in force from 1
January 2027), for banks of every kind, finance companies and housing
finance companies, plus RBI's rules on digital lending, its public
cautions and its complaint pages. Which lenders are covered is said once
above each list, and in full under "Who is covered, and what changes".
Every rule has RBI's date; the Sources part (closed) has the links.

**The rule for new lines.** A rule goes on the page only if it can be read
on RBI's own pages. If it cannot, leave it out. Write what RBI says, not
what it means; do not add a name that is not RBI's. RBI calls two kinds of
lender "co-operative banks"; the site never calls a co-operative a bank
(CLAUDE.md), so the page says "co-operative lenders that RBI regulates".

**After 1 January 2027** the new rules are in force. Then: rewrite the
page in the present tense, take off the "In force now" and "Starts 1 Jan
2027" markers, and read RBI's pages again for changes. The autopilot sends MAS
a message with the prompt for this on that day, and one whenever RBI
publishes something new about recovery. Change the "Last updated" date, `dateModified` and the
date in `sitemap.xml` together.

**Where it is linked.** The "Loans & riba" list of the menu, /riba/ (under
"Also in this room") and the debt planner's "What next". Its
`pv-answer` line says "Contact you, politely", the first words of its
answer card. If the answer card changes, change that line and run the page
maker.

**Complaints.** The page links RBI's complaint system and its toll-free
number and explains that the lender comes first. Which lenders RBI's
complaint system covers is written the way RBI's own explanation says it
(the folded line "Does RBI's complaint system cover my lender?").

### How the three safety pages are kept right

/halal-bank-india/, /save/how-a-cooperative-works/ and /is-it-registered/
(step 3.4, 22 Dec 2026). They make the map safe to use.

- **"No. Not yet." has one job: to be true today.** If RBI, Parliament or
  the government says anything new, change the answer, the "Why not yet?"
  part, its "as of" date and the `pv-answer` line together.
- **Never write that a cooperative is safe, or that registered means
  safe.** Registered means an office knows who they are. Savings there are
  not insured. Never call a cooperative a "bank".
- **The two views on the service charge** come from one ruling, and its
  words in quotes stay word for word. We do not pick a side.
- **Real cases:** only in the agency's or the court's own words, with the
  link. If you cannot open the agency's own page, leave the case out.
- **No names of fake schemes, no blame, no politics.**
- **Every place page** gets the "Before you join" block (two lines to tap, to
  /save/how-a-cooperative-works/ and /is-it-registered/). It is written once,
  in `templates/map-place.html`, so every new place has it by itself.
- **They lead to the map** (since 24 Dec 2026): /halal-bank-india/ to /map/
  and /map/missing/, and /save/how-a-cooperative-works/ to /map/.

### How /how-we-work/ and "My own road" are kept true

/how-we-work/ and the new part of /about/ (step 2.8, 8 Dec 2026). They are
trust pages, so they follow one rule: **every line is true on the day the
page is live.** A line that is not true yet stays inside comment marks
until it is. Before you add or change a card, ask: can the site keep this
promise, today, on every page?

**What each card rests on** (so the next person can check it again):

1. *Every number has a source and a date.* Figures with a source open
   it when tapped (`assets/site.js`, part 3). A tool's own answer is a
   sum of the visitor's numbers, so it carries `data-src="none"` and is not
   tappable. The card says "tap a number with a dotted line under it",
   which is true only of the sourced ones; "Try it on Nisab today" leads
   to a page where one sits on the first screen of a phone.
2. *Both views where scholars differ.* The answer-page pattern (above): two
   cards the same size, each quoted from a fatwa, and no ruling of our own.
3. *How we earn.* **Left out for now (MAS, 9 Dec 2026).** "Nothing yet"
   stopped being true when the Riba Check (₹49) was built. The card is on
   the page inside comment marks, worded "How we earn: only the Riba
   Check. The person who buys it pays for it. No ads. No paid listings. No
   commission from anyone we mention." MAS checks the words, then switches
   it on. "No ads": the only things loaded from other places are
   Cloudflare's visit counter, Beehiiv's sign-up box and YouTube
   thumbnails (CLAUDE.md, Never rule 6). "No commission": checked on 8 Dec
   2026, no link on the site carries an affiliate or referral code (the
   only `utm_` tags are two LinkedIn share links on /stop-the-genocide/).
   **If a sponsor or commission link is ever added (TODO.md, section 6),
   change this card first, in the same step.**
4. *Who checks us.* Left out until a scholar has really reviewed the zakat
   method. When one has: write the date, switch the card on. Never name the
   scholar or the body (Never rule 1), and never write "recently".
5. *Mistakes are fixed in public.* Every fix to a fact goes in
   /corrections/ (CLAUDE.md, Always rule 8). The card says "a fact", not
   "everything", because a fixed typo or a changed colour is not logged.

**The three blanks, and how they are switched on.** Each is one comment
that begins `<!-- MAS: remove the comment marks only when …` on a line of
its own, with the part under it and a line that says only `-->`. To switch
one on, delete those two lines. The exact clicks for MAS are in TODO.md,
section 0, item 47. The three: card 4 (when you have checked its words), card 5 (when a scholar has reviewed), and "My own road" on
/about/ (when MAS has written his words and given his number).

**"My own road"** (`about/index.html`, under the first part, a blue band):
MAS's three lines, and one bar, `My loans · [..]% paid · Updated [Month
Year]`. The bar is the `bars` block with one `bar-row`; `--to` is the
percentage (0 to 100) and must equal the number in the words. It carries
`data-src="none"`: it is MAS's own figure, so tapping it opens nothing. **No
rupee amount, ever, unless MAS adds one.** Nothing in it was made up: the
lines are blanks until MAS writes them.

**When MAS says so:** three things change in `about/index.html`: the number in `--to`, the same number in the
words, and the month (in the "Updated" line and in its `datetime`, like
`2026-12`). Because the number changed, README's "How to change a number"
(step 4) also applies: change `dateModified` and the page's date in
`sitemap.xml` to the same day. The website chat can do all five: tell it
"update my loan bar to 40%".

**Size.** /how-we-work/ stays at three phone screens or fewer. Counted as
step 2.2 counted (360 × 800, without the footer): 2.0 screens with four
cards, about 2.6 with all six.

### The Ramadan switch

Small changes, switched on before Ramadan and off after Eid each year
(step 1.4, 30 Nov 2026). **Nobody has to do it** (MAS, 30 Nov 2026):
every morning GitHub runs `.github/workflows/season-switch.yml`, which
runs `scripts/season_switch.py`. It switches the banner and the tile ON
about two weeks before Ramadan and OFF two days after the expected Eid,
by the dates at the top of the script (Ramadan 2027 to 2031; the first:
on 25 January 2027, off 12 March 2027), then runs the checker and the
tests and publishes. If it goes wrong, nothing is saved and GitHub opens
an issue, "The Ramadan switch did not run". In October 2030 the autopilot
asks for the next years' dates. To switch by hand:
`python3 scripts/season_switch.py --on` (or `--off`), then push; the next
morning's run puts it back to what the dates say.

**The parts.** The season banner — "Ramadan: work out your zakat →", a
thin gold strip under the header — on the home page, /tools/ and /learn/,
between `<!-- SEASON BANNER START -->` and `<!-- SEASON BANNER END -->`.
The season tile — "How much zakat do I owe?", shown above the 3 steps
on the home page (since 23 Dec 2026, under the house) — between `<!-- SEASON TILE START -->` and
`<!-- SEASON TILE END -->`. The line "Join and get the zakat checklist."
on /join/, between `<!-- SEASON JOIN LINE START -->` and
`<!-- SEASON JOIN LINE END -->`. All three are **off** until about two
weeks before Ramadan. The /join/ line is not in the automatic switch
yet: it joins once the Beehiiv welcome email links the checklist (take
the `#` off its line in the script's `BLOCKS` list).

**Off** means the block is inside comment marks: a line `<!--` just
under the START line and a line `-->` just above the END line:

    <!-- SEASON BANNER START -->
    <!--
    <div class="season-banner" id="season-banner">
    …
    -->
    <!-- SEASON BANNER END -->

**On**: delete those two lines (`<!--` and `-->`), on all three pages for
the banner. Then run the checker. (The script does exactly this, and
nothing else.)

**After Eid, taking the season tile off the home page** by hand, only if the
automatic switch is broken (three lines):
1. In `index.html`, find `<!-- SEASON TILE START -->`.
2. Under it, add a line `<!--`; above `<!-- SEASON TILE END -->`, add a line `-->`.
3. Run `python3 scripts/check_site.py`, then push: the season tile is gone.

The ✕ on the banner: a visitor who closes it doesn't see it again on
that phone for 180 days (the phone remembers; nothing is sent anywhere),
so next Ramadan it shows again by itself. While the banner shows, the
gaps at the top of the home page are a little smaller on a phone, so the
banner and the house both start on the first screen of a 360px phone. Without JavaScript the banner shows, without its ✕.

**The app's four shortcuts** (a long press on the icon; since step 6.1) change
with the same switch. In the season: Zakat calculator · Nisab today ·
Interest to give away · Stock screener. The rest of the year: Stock screener ·
Zakat calculator · Loan calculator · SIP calculator. Both lists are
`SHORTCUTS` at the top of the script, which writes them into `manifest.json`.
A phone that already has the app takes the new list from its browser within
a day or so.

What stays all year: the zakat share picture and /zakat/checklist/.

### The launch check (step 1.5)

Before a big launch, run these nine checks again. Each was ✓ on 30 Nov
2026.

1. `node --test tests/`: all pass. `python3 scripts/check_site.py`: 0
   ERROR.
2. Flight mode: open any page once with internet, turn on flight mode,
   open the zakat calculator, Interest to give away and Nisab today.
   All three work (`sw.js` saves them on the first visit).
3. On a 360px phone the first screen of the zakat calculator shows the
   three boxes and the answer's big line ("2.5%" before you type, your
   zakat after).
4. With "reduce motion" on in the phone's settings, nothing moves or
   fades in: everything is simply there (site.css, section 14).
5. Every figure has its source and "as of" date (Sources, closed, at the
   bottom; the figure points at it with `data-src`).
   `assets/data/prices.json` is no more than 7 days old (its `as_of`).
6. The zakat pages' titles are under 60 letters and descriptions under
   160 (the checker warns past that).
7. Each zakat page has its own link picture (`og:image`, 1200 × 630,
   under 300 KB, which WhatsApp needs).
8. Each page is in `sitemap.xml`, with the date it last changed.
9. No published file, not even a code comment or a script, names a
   madrasa, a school of thought, a council, a mufti or a standards
   body. Their web addresses may appear only as links in the closed
   Sources part. (The checker looks only at page text; for comments and
   scripts, search the files by hand.)

### Building blocks, and their names in the HTML

Copy from the page named in brackets.

- **The answer**: `<div class="answer"><p>…</p></div>`, straight under the
  H1 (`_template.html`). "Share as image" appears under the first one.
- **The answer drawn** (`instruments/epf/`): `<div class="answer
  answer-parts" data-share-text="…">` with one `<div class="part">` per
  part — `part-what` (what it is), `part-word` (a sign and the answer in a
  word or two), `part-why` (one line). Add `three-parts` for three.
  `data-share-text` holds the same answer in sentences, for the picture.
- **The one box** (`index.html`, `search/index.html`): `<form class="one-box"
  id="one-box" action="/search/" method="get" role="search" data-one-box>` with
  a `one-box-field` (the input and the button) and an empty `<ul
  class="one-box-list" hidden>`. `assets/tools/answer-box.js` does the rest.
  The four room tiles, on /search/: `<a class="tile room-tile">` in a `<div
  class="tiles room-tiles">`. The home page has the house instead. The three
  promises: `<ul class="honest-strip">`. The start
  page's buttons are the links page's (`links/`).
- **Signs**: `<span class="sign sign-yes">` ✓ green, "you may";
  `sign-no` ✗ grey, riba; `sign-differ` scales, scholars differ;
  `sign-open` ? no fatwa found; `sign-note` ! good to know; `sign-none` –
  not asked. The words beside a sign always say the answer too. In an
  icon card a sign can take the icon's place: `<span class="icon sign
  sign-no">` (`official/`).
- **How it works, in cards** (`_template.html`): `<ol
  class="money-path">` with three `<li class="step">`, each with a
  `step-head` (an icon and a heading). The savings pages draw it instead:
  "Your money's walk", below.
- **A fatwa card** (`_template.html`): `<div class="card fatwa">` — a
  heading saying where it is from (never who), its answers as a
  `<ul class="fatwa-answers">` of signs, one line, and its exact words in
  a `<details class="source">` "What the fatwa says".
- **The byline** (articles only): MAS's photo, name and
  `Last updated <time datetime="…">…</time>` (`_template.html`).
- **Read more**: `<details class="source"><summary>Read more</summary>
  <div class="source-body">…</div></details>` — closed until tapped.
- **Sources**: one `<details class="source sources" id="sources">` at the
  very end of `<main>`. Give each line an id (`<li id="src-epf-bands">`)
  and point its figures at it with `data-src="src-epf-bands"` — on the
  figure, its table, or anything around it. Tapping the figure then
  shows its source.
- **A figure**: `<span class="num">7.1%</span>` (same-width digits, so
  figures line up); `big-number` for one big number on its own. Put
  `data-count` on a number to make it count up.
- **The friendly line**: `<p class="ask-line">Still have a doubt?
  <a href="/ask/">Ask me</a></p>`, at the end of an article.
- **The join line**, right under the friendly line: `<p
  class="join-line">Get one answer like this every week. <a
  href="/join/">Join free &rarr;</a></p>` (`_template.html`).
- **A blue band**: `<section class="section band">`. Never two in a row.
- **Rising cards**: put `reveal` on a section; its cards rise in turn.
- **An icon**: `<span class="icon" aria-hidden="true"><svg viewBox="0 0
  24 24">…</svg></span>`, drawn with `stroke="currentColor"`. On a phone
  an icon card (`card card-icon`) puts its icon beside the title.
- **A question tile** (`index.html`, `tools/`): `<a class="tile">` with an
  icon, `tile-question` and `tile-arrow`; `tile-name` for a small grey
  line under the question.
- **Bars** (`instruments/epf/`): `<div class="bars">`, one
  `<div class="bar-row" style="--to: 65">` per bar, holding `bar-label`,
  `bar-value` and `bar-track`. Bars that can go below zero:
  `bars bars-zero` (`compare/shariah-mutual-funds/`).
- **A few facts in a card** (`instruments/digital-gold/`):
  `<dl class="fact-list">`, one `<div>` with `<dt>` and `<dd>` per fact;
  `class="wide"` for a long one.
- **A table that becomes cards on a phone**: `<div class="table-scroll
  table-stack">`, and `data-label="…"` on each cell with its column's
  name.
- **A long list behind one button** (`screener/`): `<details
  class="list-toggle"><summary><span>See all …</span></summary><div
  class="list-body">…</div></details>`. A link to an id inside it opens it.
- **A video near the top** (`instruments/nps/`): `<a class="video-pick">`
  with the video's picture, its length and its title.
- **A calculator** (`sip-calculator/`): `<section class="section
  calculator-page">`, then `calculator-layout` holding the boxes
  (`calculator-boxes`, with a `calculator-pair` per two boxes,
  or `loan-boxes` for three) and the answer (`calculator-answer`).
- **A gold icon** (`zakat/nisab-today/`): `<span class="icon icon-gold"
  aria-hidden="true">`, for zakat, sadaqah and purification.
- **A nisab figure** (`zakat/nisab-today/`): `<span class="num"
  data-nisab="silver-nisab">₹93,402</span>` between `<!-- NISAB START -->`
  and `<!-- NISAB END -->`. The names: `silver-nisab`, `gold-nisab`,
  `silver-rate`, `gold-rate`, and `as-of` on a `<time>` for the date.
  `scripts/update_prices.py` rewrites them after every working day, by itself.
- **A small sum, drawn** (`zakat/nisab-today/`): `<ol
  class="nisab-sum-lines">`, one `<li>` per line with `sum-sign` (× or
  =), `sum-value` and `sum-what`; the last line `sum-answer`.
- **A green or red word in a heading**: `word-green` (only in an H1 or
  H2); `word-red` only for the cost of a loan. On the debt planner the
  interest amounts take `debt-red` (site.css, section 45, part 3).
- **Buttons**: `button` (solid green), `button-quiet` (outlined),
  `button-light` (white, on a dark band).
- **A step field** (`zakat-calculator/`, since step 1.2): `<div
  class="step-field">` with a `step-label`, a `unit-box` holding a
  `unit-chip` (₹ before the number; g, kg, tola or % after it) and the
  `step-input`, then a `step-help` line. A unit the visitor can change:
  `<span class="unit-pick">` with two buttons, the chosen one
  `aria-pressed="true"`. Two fields side by side: `step-pair`. A
  warning line the script fills in: `step-hint`.
- **Picks** (`zakat-calculator/`): answers as round buttons, with radio
  buttons underneath: `<div class="pick-group"><label class="pick"><input
  type="radio" …><span>22K</span></label>…</div>`. (A `chip` is the
  ✓ / ✗ label: a different thing.)
- **A question where scholars differ** (`zakat-calculator/`):
  `<fieldset class="choice-block">`, its question in `<legend
  class="choice-legend">` with a `sign sign-differ`, its answers as
  picks. A plain question of fact: add `choice-plain`.
- **A calculator in groups** (`zakat-calculator/`): `<form
  class="tool-form is-quick">` shows only the boxes marked
  `data-quick`; with `is-full`, a phone shows one `<fieldset
  class="step-group">` at a time (the `is-current` one, with the
  `step-nav` bar: Back · 1 of 6 · Next) and a computer shows every
  group. `add-row` adds a row of boxes; `tick` is a tick box.
- **The answer card** (`zakat-calculator/`): `<div class="answer-card">`,
  white with a gold edge: `answer-label`, `answer-amount` (the big
  figure) and `answer-line`s. Two numbers: `range-answer`, with two
  `range-end`s, the scales between them and `range-ask`. The parts:
  `parts`, with a `parts-bar` (one `part-…` piece per part) and the same
  figures in `parts-key`.
- **Save · Share · What next** (`zakat-calculator/`): `<div
  class="tool-actions">`, three `tool-action` buttons in that order,
  then the `tool-note` line, `tool-clear` and the `what-next` list.
- **The running total** (`zakat-calculator/`): `<a
  class="running-total">`, a thin bar fixed at the bottom of the
  screen, shown by the page's script. On a phone it sits just above the
  bottom bar, and drops to the very bottom while the keyboard is open
  (since step 2.2).
- **Questions and answers** (`zakat-calculator/`): `<div
  class="faq-list">`, each a `<details class="source faq-item">`.
- **Print** (`zakat-calculator/`): a page with an `answer-card` prints
  only that card; `print-only` shows only on paper.
- **Two views, the same size** (`zakat/gold/`, since step 1.3): `<div
  class="views">` holding two `<div class="card fatwa view">`, each
  starting with `<p class="view-word">` (a `sign sign-differ` and the
  view in two or three words), one line, and its quote under "What the
  fatwa says". Side by side on a computer, one above the other on a
  phone, always the same size.
- **A line under the answer's parts** (`zakat/gold/`): `<p
  class="parts-foot">` inside `answer-parts`, after the parts.
- **One card on its own** (`zakat/shares-mutual-funds/`): add
  `narrow-card`, so it is no wider than a line of text.
- **Numbered steps in a card** (`zakat/`): `<ol class="give-steps">`; the
  numbers sit in gold circles.
- **A bank statement, drawn** (`interest-to-give-away/`): `<div
  class="statement">` with one `<p>` per line (date, details, credit);
  `is-interest` marks a line in gold; `statement-sum` is the total.
- **The season banner** (`index.html`, `tools/`, `learn/`; since step
  1.4): `<div class="season-banner" id="season-banner">` holding a
  `wrap` with one `season-link` and the `season-close` button (✕), and
  the small script under it that hides it for a visitor who closed it.
  Between `<!-- SEASON BANNER START -->` and `<!-- SEASON BANNER END -->`;
  never put a comment inside it (the switch is a comment). On and off:
  "The Ramadan switch", above. Gold tint, one line, 44px tall.
- **The season tile** (`index.html`): `<a class="tile tile-season">`, a
  gold tile the whole row wide, its icon beside the question. Between
  `<!-- SEASON TILE START -->` and `<!-- SEASON TILE END -->`.
- **The share picture's panel** (`zakat-calculator/`): `<div
  class="share-panel">` with the `share-preview` (the picture itself,
  shrunk), the sizes as picks in a `share-sizes` fieldset, the switch,
  and the Share button. `assets/tools/zakat-page.js` fills it, using
  `window.PurevestingShare` from `assets/share-card.js`.
- **A switch** (`zakat-calculator/`): `<label class="switch"><input
  type="checkbox" role="switch"><span class="switch-track"
  aria-hidden="true"></span><span>Show my amount</span></label>`: an on/off
  for one thing; off unless the page turns it on.
- **A printable checklist** (`zakat/checklist/`): `<div
  class="checklist">` holding `checklist-part`s (`checklist-part-wide`
  for one that spans both columns), each a heading and a list of
  `<label class="check-line">` tick boxes with `check-what`, `check-help`
  and a `write-line` (shown only on paper). `checklist-steps` numbers
  its lines in gold circles. On paper it is one A4 page, with nothing
  else from the site.

Added in step 2.2 (6 December 2026) — the four rooms, the menu and the
bottom bar:

- **A room page** (`riba/`, `save/`, `invest/`, `zakat/`): first a
  `<section class="room-door">` holding the H1 (the room's name, one word
  in `word-green`), `<p class="standfirst">` (the one simple line) and the
  drawing; then `<section class="section room-page">` with an H2, "Start
  with these 3", over `<ul class="room-start">`; then `<section class="section band reveal
  room-all">` holding an H2, "Also in this room", its tiles, and the ask
  line and join line. Its tiles sit in a `room-asks`. At most three phone screens, and no
  link comes twice. To put a page in a room, add its tile under "Also in
  this room", add it to the list in the page's structured data, and add one
  line to the room's list in `partials/header.html`.
- **The room link** (`screener/`, `instruments/epf/`, every page of a
  room): the small blue line above the H1 is `<p class="eyebrow
  room-link"><a href="/invest/">Invest</a></p>`. It is block-shaped, and
  its tap area is 44px tall though the line is small. A page that fits two
  rooms links the first in this order: Loans & riba, Save & bank, Invest,
  Zakat & giving. It is hidden on paper.
- **The four room chips** (`tools/`, `learn/`): `<nav class="room-chips"
  aria-label="The four rooms">` with four `<a class="room-chip">`, small
  44px-tall pills, one per room, in the same order. Hidden on paper.
- **A closed part in a white box** (`zakat/`): `<details class="source
  give-details" id="where-to-give">`. A "Read more" that looks like a card,
  with its title in the summary, for something that must stay on the page
  but should not use up the phone's first screens.
- **The bottom bar** (`partials/bottom-bar.html`): `<nav
  class="bottom-bar" aria-label="Quick links">` with five `<a
  class="bottom-tab">`, each an inline icon (Lucide, free under the ISC
  licence) over one `<span>` word. `site.js` (part 8) adds `is-current`
  to the tab of the page you are on, which turns it green. It shows on
  phones only, never on paper, and steps aside while a text box has the
  keyboard open (`keyboard-open` on the page, and a style rule that needs
  no script). Anything else fixed to the bottom of a phone must sit above
  it: `bottom: calc(var(--bottom-bar) + env(safe-area-inset-bottom, 0px))`,
  as `running-total` and `offline-note` do.

Added in step 2.4 (6 December 2026) — after every "no", a way forward:

- **What people do instead** (`instruments/epf/`, since step 2.4): `<div
  class="do-instead" id="do-instead">` holding `<h2
  class="do-instead-title">` and a `<ul class="do-instead-list">`, one
  `<li>` per card (one to three). A card is `<a class="do-card"
  href="…">`: an `icon`, `do-card-words` (three to five words) and a
  `do-card-arrow`; the whole card is the link. Wrap "Shariah-screened"
  in `<span class="nowrap">` so it never breaks at the hyphen. Where no
  halal option exists, the card is a `<div class="do-card
  do-card-none">` with `do-card-text` holding the words and one
  `do-card-link` ("Tell me when it exists" → /join/; `instruments/nps/`).
  Put it straight after the answer card, never inside it ("Share as
  image" sits between the two). On a phone the cards stack, each at
  least 44px tall; on a computer they sit side by side. Hidden until a
  script needs it: add `hidden`, and `do-instead-search` for the gap
  above (`screener/`, which shows it only for "✗ Not halal"). A link to
  the long list with `data-open-halal` opens the list with the Halal
  filter on (`screener/`).

Added in step 2.5 (6 December 2026) — the debt planner and "Your rights":

- **A loan row** (`debt-planner/`, since step 2.5): `<div class="loan-row
  debt-row">` in `<div class="row-list debt-rows">`: a `debt-row-head`
  with the name ("Loan 1") and a `debt-kind` list, then `debt-fields`
  holding three `step-field`s (owed, yearly rate, monthly payment), then a
  `debt-hint` line the script fills in. "Add another loan" is `add-row`.
- **The debt answer** (`debt-planner/`): `<div class="answer-card
  debt-answer">` — the answer card of section 34 with a blue edge. (The
  page's short answer for the search box is the `pv-answer` line in its
  head, like every page's; the card itself has no such name.) Inside:
  `debt-headline` (the big month), `debt-order`
  (a numbered card per loan), `debt-squares` (one `<i>` per month),
  `debt-warning` (the red "never ends" line).
- **A box with a drawing** (`check-a-stock/`, since step 4.3): `<div
  class="number-field">`: a `step-label`, a `unit-box`, a `find-button`
  ("Where do I find this?") and a `find-panel` holding a `report`, a drawn
  page of an annual report. The line to copy has `is-found`.
- **The two cards** (`check-a-stock/`): `check-cards` holding two
  `limit-card`s. The bars, chips and legend are the ones of /methodology/.
- **One square per company** (`check-my-stocks/`, since step 4.4):
  `mine-squares` holding `mine-square`s, each `is-on` (green, a tick),
  `is-off` (grey, a cross) or `is-unknown` (an outline, a question mark).
  Under them the `legend`. From 40 squares on, `is-many` makes them smaller.
- **The list of companies** (`check-my-stocks/`): `mine-list`; each line is
  a `mine-row` with the name, the screener's chip and an arrow.
- **Buttons to pick one from** (`check-my-stocks/`): `<ul
  class="pick-list">`, one button per line ("Is it one of these?", "Which
  column has the companies?").
- **The star** (`screener/`, since step 5.1): a `save-line` holding the
  `save-star` button, with both its words ("Save", "Saved") inside;
  `is-saved` on the line shows the second one and the link to /me/.
- **The cards of /me/**: `me-card`, with `me-gold` (zakat and giving) or
  `me-blue` (the plan); `me-ring` is the ring, a circle whose line is 100
  long, so 40 of it is 40%. `me-news` holds what changed.
- **"Do this instead" after a rule** (`your-rights/`): `<p
  class="rule-instead">`, pale green, inside a folded line;
  `rule-instead-wide` when it stands on its own.

Added in step 3.4 (22 December 2026) — the three safety pages:

- **"Before you join"** (`templates/map-place.html`): two
  `tile next-tool` tiles, on every place page.

Added in step 2.8 (8 December 2026) — the trust page and "My own road":

- **A trust card** (`how-we-work/`): the icon card of /about/, `<div
  class="card card-icon">` with an `icon`, an `<h3>` of five to eight words
  and a `<p>` of two short sentences; where the card leads somewhere, a
  `<ul class="route-list">` with one link under the text (a full 44px tall).
  Cards sit in `<div class="grid grid-3">` on a blue band. No new CSS.
- **A part that waits for MAS** (`how-we-work/`, `about/`): an explaining
  comment that is closed, then one line `<!-- MAS: remove the comment marks
  only when … (TODO.md …)`, the part, and a line `-->`. The explaining
  comment is separate, so switching the part on shows no stray words. Never
  put a comment inside the part.
- **A loan bar** (`about/`): `<div class="bars" data-src="none">` with one
  `<div class="bar-row" style="--to: 40">`: `bar-label` ("My loans", with a
  `<small>` "Updated" line holding a `<time datetime="2026-12">`),
  `bar-value` ("40% paid") and `bar-track`. The words and `--to` carry the
  same number.
- **The wide tile to the next page** (`how-we-work/`, `official/`): `<a
  class="tile next-tool">` with an icon, a `tile-text` holding
  `tile-question` and `tile-name`, and the `tile-arrow`.

Added on 23 December 2026 — the stock and fund pages in the new look
(site.css, section 52). Put `stocks-page` on the page's first section; the
sections after it then sit closer together:

- **The answer in blue** (`methodology/`, `compare/shariah-mutual-funds/`):
  the drawn answer of the zakat pages with one more name, `<div
  class="answer answer-parts answer-rooms answer-blue">`. The full sentence
  sits in `data-share-text`: "Download as image" writes that.
- **A street of shops** (`screener/`): the three shops are drawn once, in
  the hidden `<div id="shops">`. A company to tap is `<button
  data-try="Zomato" data-sym="ETERNAL">` with an empty `<span
  class="shop-place">`: `data-sym` is its NSE symbol, and the script puts
  in the right shop and answer. Change a company there, nowhere else.
- **Two streets** (`halal-stocks/`): `<div class="street-line" style="--to:
  30.55">` with a `street-bank` and a `street-shops`. `--to` is the bank's
  share in percent, the same number as the words above it.
- **A tank** (`methodology/`): `<span class="tank" style="--to: 25">`, filled
  to 25%, then `tank-most` ("up to 25%"), the name and a `<small>`.
- **Short bars** (`methodology/`): `<div class="bars bars-short">`: the name,
  the bar and the figure on one line.
- **The list of funds** (`compare/shariah-mutual-funds/`): one `<li
  class="fund-line">` per fund, under a `fund-group` heading (Halal, then Not
  halal with `fund-group-not` and a `fund-why` line), with three `fund-return` parts (`years-1`,
  `years-3`, `years-5`). Three plain radio buttons pick one on a phone, so
  it works without JavaScript.

Added on 23 December 2026 — the savings pages in the new look (site.css,
section 53). These pages use `stocks-page` too:

- **The answer with "What people do instead" beside it** (`instruments/ppf/`):
  a `<div class="answer-beside">` around the two. On a phone the cards come
  under the answer.
- **Your money's walk** (`instruments/ppf/`): `<ol class="money-walk">` with
  three `<li>`: a small drawing, then a heading and a line or two. The dots
  between them come by themselves.
- **Years as squares** (`instruments/sukanya-samriddhi/`): `<div
  class="year-strip strip-21">` with an `<h3>` and an `<ol>` of 21 empty
  `<li>`. `strip-on` is blue (you pay in), `strip-interest` red (interest is
  added), `strip-more` dashed (only if you extend). The `aria-label` says the
  same in words, for blind visitors.
- **Two ways in** (`instruments/`): `<ul class="choice-pair">`, two drawings
  side by side with a heading and a line under each.
- **The cupboard** (`instruments/`): `<ul class="almirah">`, one `<a
  class="shelf">` per scheme: a small drawing, `shelf-name` and
  `shelf-signs`. The marks must say the same as that scheme's own page.
- **Thick bars** (`instruments/epf/`): `<div class="bars bars-thick">`, with a
  small drawing in each row. `is-interest` makes a bar red. `--from` and
  `--to` are the lowest and the highest share.
- **Three pots** (`instruments/nps/`): `<ul class="three-pots">`.

Added on 23 December 2026 — the loans and banking guides in the new look
(site.css, section 54). They use `stocks-page`, `answer-beside`,
`money-walk` and `fold-list` too:

- **A story in drawings** (`save/how-a-cooperative-works/`): `<ol
  class="story">`, one drawing per `<li>` with a heading and a line or two:
  words beside it on a phone, under it on a computer. `story-two`
  (`halal-bank-india/`) is for two drawings with a list under each.
- **The day as 24 squares** (`your-rights/`): `<div class="day-strip">` with
  an `<ol>` of 24 empty `<li>`, one per hour from midnight; `day-on` is
  green (an agent may call). `day-hours` under it says the same in words.
- **When a rule starts** (`your-rights/`): `<span class="fold-when">` under
  the rule's name; `is-now` makes it green. `<p class="fold-source">` inside
  the line holds RBI and the date.
- **A link inside a folded sentence**: add `class="fold-link"`, so the line
  keeps its height.
- **Help, fast** (`your-rights/`): `<div class="help-line">`, a green
  button with one line beside it.

Added on 23 December 2026 — the last 27 pages in the new look (site.css,
section 55; the map is in sections 47 and 48). They use `do-steps`,
`fold-list`, `tile` and `story` too:

- **The short top**: `<section class="room-door door-short">`. On a phone the
  title is on top, the line on the left and the drawing on the right. Add
  `door-lead` when the line is long (`privacy/`, `disclaimer/`).
- **A plain part of a page**: `<section class="section plain-page">`; add
  `band` for pale blue.
- **A list of sentences, each with a drawing**: `<ul class="do-steps
  short-list">`. A line with nothing more to read is `fold fold-open`.
- **A correction** (`corrections/`): copy the EXAMPLE in the page. The date
  is a calendar leaf (`<time class="fix-date">`).
- **A step as a phone screen** (`app/`): `<ol class="phone-steps">`, one
  small drawing and one sentence per `<li>`. Yellow is what to tap.
- **The map's pages** (`templates/map*.html`): see "The look of the map".
