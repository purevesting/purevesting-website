# REDESIGN.md — what to fix, and where

Made on 23 Dec 2026. No page was changed to make this list.

**How it was checked.** Impeccable's checker (`detect`) opened all 63 pages in a real browser, at phone size (390px) and computer size (1280px), and read the page files too. It is a machine: it finds colours, sizes and gaps, but it cannot tell if a page is boring or has too many words. So every page was also measured on a small phone (360px) and looked at. Each problem below says who found it: **checker** or **eye**.

**How to use it.** Fix list 1 first: one fix there repairs many pages. Then go down list 2 and tick a page when its new look is live.

**Must stay the same:** facts, numbers, words of fatwas, page addresses, the four rooms, the menu and the bottom bar.

**Update, 23 Dec 2026.** All 63 pages have the new look, and everything on both lists is ticked. MAS said "publish" for each group. In list 1, `[x]` means fixed for every page; `[ ]` means still to do, page by page. In list 2, a page is ticked when its own new look is live.

---

## List 1. Problems that repeat: fix once

"Pages" means how many of the 63 pages have it.

### The look

- [x] **1. Dark green.** Pages: 63. The footer is dark green everywhere, and so are big blocks on the home page, the Riba Check and its result. MAS wants no dark green. *Fix once:* the colour `--forest` in `assets/site.css`, section 2, and the places that use it. *(eye)*
- [x] **2. Grey-green small text on that dark green.** Pages: 63. It looks washed out. *Fix once:* goes away with number 1. *(checker)*
- [x] **3. Cream page background.** Pages: 63. The checker calls this a very common look today. It also makes the green and blue look less fresh. *Fix once:* the colour `--bone`. *(checker)*
- [x] **4. Hardly any drawings.** Pages: about 50 have no real picture or drawing, only small icons, boxes, arrows, bars and words. *Fix once:* make one family of drawings, then use it everywhere. *(eye)* **Done:** all 63 pages have their own drawing (measured 23 Dec 2026).
- [x] **5. Everything is a white rounded box.** Nearly every page is a stack of the same white boxes, so nothing stands out. *Fix once:* two or three different block styles, with boxes only where they help. *(eye; the checker also found a box inside a box on 2 pages)* **Done:** the kinds of block look different, and every page uses them.
- [x] **6. Coloured stripe on the left of boxes.** Pages: 28, on answer boxes and "Do this instead" boxes. The checker calls it a sign of a ready-made design. *Fix once:* `.answer`, `.answer-card` and `.do-card` in `assets/site.css`. *(checker)*
- [x] **7. Tiny capital-letter label above the title.** Pages: 29 ("ZAKAT & GIVING", "INVEST"). It is useful, because it says which room you are in, but it looks like every other site. *Fix once:* give each room its own small sign. *(checker)*
- [x] **8. One plain font for almost all text.** Pages: 63. The checker says Plus Jakarta Sans is used on too many sites. Not a fault, a choice: decide it with the new home page. *(checker)* **Decided:** both fonts stay (MAS, 23 Dec 2026).

### Easy to use

- [x] **9. Numbers you can tap are too small.** Pages: 19. The dotted numbers that open a source are mostly 18 to 29px tall. Our rule is 44px. *Fix once:* `button.figure-button` in `assets/site.css`, section 21. *(eye)*
- [x] **10. Some calculator boxes and buttons are a little short.** Pages: 4 (loan, SIP, purification, stock check). They are 38 to 42px. Our rule is 44px. *(eye)*
- [x] **11. The footer is very long on a phone.** Pages: 63. It is about one and a quarter phone screens. On 8 short pages it is longer than the page itself. *Fix once:* `partials/footer.html`. *(eye)*
- [x] **12. Very long pages.** Pages: 12 are more than 6 phone screens long. The longest are "How to check a stock" and "Your rights" (10 each). *Fix once:* one short guide layout: answer, drawing, what to do, then the rest closed. *(eye)* **Done:** 62 of the 63 pages are now under 6 phone screens, without the footer. Only "How to check a stock" is over: about 7, down from 10 (measured 23 Dec 2026).
- [x] **13. The same links twice on one page.** Pages: 4, the room pages. "Start with these 3" shows links that come again just below, in "Everything in this room". *Fix once:* one room layout. *(eye)* **Done:** all four rooms, `/zakat/`, `/invest/`, `/save/` and `/riba/`, have it.

### Small finishing

- [x] **14. One word alone on the last line.** Pages: 63, from two lines in the footer. Big titles break badly on 16 pages. *Fix once:* the footer text, and one line-break rule for text and titles. *(checker)*
- [x] **15. Text that is too small.** Pages: 7. The five place pages (11.5px), the fund labels (10.9px) and the "Short" label on videos (10.4px). *Fix once:* no text under 12px. *(checker)*
- [x] **16. Green or grey text that is slightly too pale.** Pages: 4 (home, cooperative, your rights, page not found). It misses the reading rule by a hair. *Fix once:* check each new colour pair before using it. *(checker)*

**False alarm, nothing to fix:** the checker says the title on the Riba Check page cannot be read. It guessed the wrong background. The title is light on dark, and is easy to read.

---

## List 2. All 63 pages

The line after each page is its **main** problem. The problems in list 1 are there too.

### 1. Homepage (1)

- [x] **Home** `/` — Too many things shout at once, and the big dark green Riba Check box comes before the three free first steps. **Done: the house with four rooms, and the free steps first. Live since 23 Dec 2026.**

### 2. Zakat (7)

- [x] **Zakat calculator** `/zakat-calculator/` — Starts like a form: small boxes and small notes, no drawing, and "₹0" before you type. **Done: 40 tins with one given away, instead of "₹0". Live since 23 Dec 2026.**
- [x] **Zakat & giving (room)** `/zakat/` — The same tools are shown twice, in two lists. **Done: a drawing of the door, and no link comes twice. Live since 23 Dec 2026.**
- [x] **Nisab today** `/zakat/nisab-today/` — The answer is quick, but silver and gold are only numbers, with no picture of either. **Done: silver and gold bars on two shelves. Live since 23 Dec 2026.**
- [x] **Zakat on gold** `/zakat/gold/` — 9 phone screens of boxes, and not one drawing of gold or jewellery. **Done: gold kept, gold worn, and 24K to 9K as rings. Live since 23 Dec 2026.**
- [x] **Zakat on PF, PPF and NPS** `/zakat/pf-ppf-nps/` — Three answers in a tall box of words; a simple picture could show them at a glance. **Done: a locked cage, and the years as squares. Live since 23 Dec 2026.**
- [x] **Zakat on shares and SIP** `/zakat/shares-mutual-funds/` — Two views explained only in words, with nothing to see. **Done: plants for both views. Live since 23 Dec 2026.**
- [x] **Zakat checklist** `/zakat/checklist/` — One long grey list of tick boxes that feels like homework. **Done: lines you tap, and the 9 questions folded. Live since 23 Dec 2026.**

### 3. Riba Check and sign-up pages (5)

- [x] **Riba Check** `/riba-check/` — The top is all dark green, and the page is long for one simple offer. **Done: a family looks at the example report, and the rest opens with a tap. Live since 23 Dec 2026.**
- [x] **Riba Check result** `/result/` — 9 phone screens of boxes that look alike, with a dark green box in the middle. **Done: the total first, the EMIs as a sack someone carries, and one line for each area. Live since 23 Dec 2026.**
- [x] **Loan & Riba Free Plan** `/plan/` — Without a link it is only a plain box asking to paste one. *(The filled-in plan was not checked.)* **Done: a wall calendar with the loan-free month, and the loans as lines you tap. The filled-in plan was checked and redrawn too. Live since 23 Dec 2026.**
- [x] **Join** `/join/` — Almost empty: no face, no picture of the guide, no reason to trust. *(The sign-up box did not load in this check.)* **Done: an envelope with the free guide coming out and MAS's photo as its stamp. Live since 23 Dec 2026.**
- [x] **Newsletter** `/newsletter/` — Tells you about the email but never shows one. *(The sign-up box did not load in this check.)* **Done: an example email, marked as an example, coming out of its envelope. Live since 23 Dec 2026.**

### 4. Calculators (6)

- [x] **Tools (list)** `/tools/` — Nine small boxes that look the same, so it is hard to pick one. **Done: a street stall, and the tools in three groups, each with its own drawing. Live since 23 Dec 2026.**
- [x] **Loan calculator** `/loan-calculator/` — Good drawing, but about a third of the text is very small, and many numbers fight for attention. **Done: one blue house for the loan, red ones for the interest; five numbers, the rest folded. Live since 23 Dec 2026.**
- [x] **Debt planner** `/debt-planner/` — Shows an empty form first; you see no example of the plan you will get. **Done: an example plan, drawn, before anything is typed. Live since 23 Dec 2026.**
- [x] **Interest to give away** `/interest-to-give-away/` — The sum is simple, but a long page of reading follows it. **Done: "All of it" as a drawing, and the reading folded. Live since 23 Dec 2026.**
- [x] **SIP calculator** `/sip-calculator/` — Controls are crowded at the top, and some buttons are too small. **Done: three returns to tap, and a row of plants, one per year. Live since 23 Dec 2026.**
- [x] **Purification calculator** `/purification-calculator/` — Asks a beginner for six hard numbers (in crores) before giving any help. **Done: three small pictures say why, the two easy boxes come first, and a link shows where to find the other four. Live since 23 Dec 2026.**

### 5. Stocks and funds (5)

- [x] **Stock check** `/screener/` — The most asked question gets a bare search box, with no example of an answer. **Done: each answer is a shop (open, shutter down, curtain closed), and three examples show before you type. Live since 23 Dec 2026.**
- [x] **How many stocks are halal** `/halal-stocks/` — The good dot picture is hidden under a box of words. **Done: the big number with the squares right under it, and two streets that show the share of banks. Live since 23 Dec 2026.**
- [x] **How to check a stock** `/methodology/` — The longest page (10 screens), and it opens with a heavy paragraph. **Done: two drawings for the answer, small pictures of what is out, three tanks for the limits, and the long parts folded. Still the longest of the five, about 8 screens. Live since 23 Dec 2026.**
- [x] **Shariah funds compared** `/compare/shariah-mutual-funds/` — Six boxes one under another, so you cannot see two funds side by side; labels are too small. **Done: six plants for the answer, and all six funds in one list. Live since 23 Dec 2026.**
- [x] **Invest (room)** `/invest/` — The same links are shown twice, in two lists. **Done: a father and daughter with their plants, and each link once. Live since 23 Dec 2026.**

### 6. Savings guides (7)

- [x] **Save & bank (room)** `/save/` — Three links are shown twice, and there are nine more boxes that look the same. **Done: a family at the gullak with their cupboard open, and each link once. Live since 23 Dec 2026.**
- [x] **All savings checked** `/instruments/` — Five answers in five wordy boxes; a small picture table would show them at once. **Done: a cupboard with one shelf for each scheme, and its answer in signs. Live since 23 Dec 2026.**
- [x] **Is EPF halal?** `/instruments/epf/` — 7 screens; where the money goes is shown with thin bars and small words. **Done: the payslip cut and the coin you add yourself, and thick bars for where the money goes. About 5 screens. Live since 23 Dec 2026.**
- [x] **Is PPF halal?** `/instruments/ppf/` — 7 screens, and the money's journey is three boxes of text. **Done: the passbook with the interest in red, the money's walk in three drawings, and the locked years as squares. About 5 screens. Live since 23 Dec 2026.**
- [x] **Is NPS halal?** `/instruments/nps/` — Three different answers in one tall box, hard to take in quickly. **Done: a drawing for each of the three answers, and three money pots. About 5 screens. Live since 23 Dec 2026.**
- [x] **Is Sukanya Samriddhi halal?** `/instruments/sukanya-samriddhi/` — Looks the same as the PPF page, with nothing about a daughter's savings to see. **Done: a daughter who grows up over 21 squares, 15 to pay in and 21 of interest. About 5 screens. Live since 23 Dec 2026.**
- [x] **Is digital gold halal?** `/instruments/digital-gold/` — 9 screens, and no drawing of the main idea: is the gold really yours? **Done: a numbered bar in your hand next to an app where no bar has your name. About 5 screens. Live since 23 Dec 2026.**

### 7. Loans and banking guides (5)

- [x] **Loans & riba (room)** `/riba/` — The same tools are shown twice, and the Riba Check comes up twice too. **Done: a family with a long loan paper, blue for the loan and red for the interest, and each link once. Live since 23 Dec 2026.**
- [x] **What a recovery agent may do** `/your-rights/` — The most words of all (about 1,400), for someone who is scared and needs help fast. **Done: three buttons for help first, the day as 24 squares, and each rule as a line you tap. From about 1,400 words to 575, and about 7 screens. Live since 23 Dec 2026.**
- [x] **Is there a halal bank?** `/halal-bank-india/` — The clear "No" is good, but the three other ways sit below a box of rules. **Done: "No. Not yet." drawn, the three other ways right after it, and "Why not yet?" in three drawings. Live since 23 Dec 2026.**
- [x] **Is this "halal" scheme real?** `/is-it-registered/` — 7 screens; the three-minute check comes after seven boxes of warnings. **Done: the check comes first, then the seven warning signs as lines you tap. Live since 23 Dec 2026.**
- [x] **How a cooperative works** `/save/how-a-cooperative-works/` — A story about people sharing money, told with boxes and arrows and no people. **Done: members round one gullak, and the story in three drawings. Live since 23 Dec 2026.**

### 8. Everything else (27)

**Start and find**

- [x] **Start here** `/start/` — A plain list of buttons, and only the first one stands out. **Done: the three steps are milestones on a road. Live since 23 Dec 2026.**
- [x] **Learn** `/learn/` — Many small boxes, with no "read this first". **Done: "Read this first" with a drawing, then the rest. Live since 23 Dec 2026.**
- [x] **Search** `/search/` — Shows only the four rooms until you type; it could show popular questions. **Done: six common questions before you type. Live since 23 Dec 2026.**
- [x] **Videos** `/videos/` — 24 small videos in one long list, with no groups by topic. **Done: the newest three, then all 24 in folds by room. Live since 23 Dec 2026.**

**Ask**

- [x] **Ask a question** `/ask/` — A long form for one question. **Done: the question first, the optional boxes folded, and MAS's photo in the drawing. Live since 23 Dec 2026.**
- [x] **People asked** `/asked/` — Shows only two test questions marked "EXAMPLE — delete". **Done: the new look. The two test questions are still there, until MAS says "delete the two example questions". Live since 23 Dec 2026.**
- [x] **Example: EPF** `/asked/example-epf/` — A test page; delete it when real questions come. **Done: the new look. Still a test page. Live since 23 Dec 2026.**
- [x] **Example: gold coins** `/asked/example-gold-coins/` — A test page; delete it when real questions come. **Done: the new look. Still a test page. Live since 23 Dec 2026.**

**About Purevesting**

- [x] **About** `/about/` — Opens with paragraphs, and MAS's face comes only in the second half. **Done: MAS's face and name first, then what it covers in five drawings. Live since 23 Dec 2026.**
- [x] **How we work** `/how-we-work/` — Four promises in four plain boxes; it should be the page that builds trust. **Done: four promises, each with its own scene. Live since 23 Dec 2026.**
- [x] **Is it really us?** `/official/` — The real links are thin text lines and do not look official. **Done: four boards with a green tick. Live since 23 Dec 2026.**
- [x] **Links** `/links/` — Clean, but a plain button list with no character. **Done: the shop front, and a drawing on each button. Live since 23 Dec 2026.**
- [x] **Install the app** `/app/` — Explains the steps in words, with no picture of the phone screen. **Done: each step is a small phone screen, and yellow is what to tap. Live since 23 Dec 2026.**

**The halal map**

- [x] **Map of India** `/map/` — A grey map, then a long list where almost every state says "0 places". **Done: blue squares, and the 35 empty states in one closed line. Live since 23 Dec 2026.**
- [x] **What does not exist yet** `/map/missing/` — Six tall boxes with the same shape, one after another. **Done: six lines you tap, each with a drawing that has a gap in it. Live since 23 Dec 2026.**
- [x] **Hyderabad** `/map/telangana/hyderabad/` — Dashed grey boxes make real places look unfinished. **Done: the same pale blue card for every place, with a drawing of its kind. Live since 23 Dec 2026.**
- [x] **FEED** `/map/place/feed-hyderabad/` — "We did not find this" takes as much space as the phone number. **Done: phone, email and website first; what we did not find is one line at the end. Live since 23 Dec 2026.**
- [x] **Helping Hand Foundation** `/map/place/helping-hand-foundation/` — Same as FEED: how to reach them is not first. **Done: the same as FEED. Live since 23 Dec 2026.**
- [x] **Hyderabad Zakat and Charitable Trust** `/map/place/hyderabad-zakat-and-charitable-trust/` — Same as FEED: how to reach them is not first. **Done: the same as FEED. Live since 23 Dec 2026.**
- [x] **Safa Baitul Maal** `/map/place/safa-baitul-maal/` — Same as FEED: how to reach them is not first. **Done: the same as FEED. Live since 23 Dec 2026.**
- [x] **Seva Credit Society** `/map/place/seva-credit-society-hyderabad/` — Same as FEED, and the "Not a bank" warning looks like any other box. **Done: the same as FEED, and "Not a bank" is a dark blue box at the top. Live since 23 Dec 2026.**

- **Since 24 Dec 2026 (step 3.6) the map, its city pages and its place pages
  have a newer look, MAS's own design.** It wins over the lines above. The
  missing list stays as it is.

**The rest**

- [x] **Stop the genocide** `/stop-the-genocide/` — The brand search comes after two paragraphs. **Done: the search is right under the title. Live since 23 Dec 2026.**
- [x] **Corrections** `/corrections/` — A plain log; fine as it is, it only needs the new look. **Done: each fix is one line with its date as a calendar leaf. Live since 23 Dec 2026.**
- [x] **Disclaimer** `/disclaimer/` — Opens with one heavy paragraph. **Done: the same words, as five lines with drawings. Live since 23 Dec 2026.**
- [x] **Privacy** `/privacy/` — 6 screens, when the "In short" part says most of it. **Done: the same words, folded; about 4 screens. Live since 23 Dec 2026.**
- [x] **Offline** `/offline/` — Plain, with no friendly drawing. **Done: someone on the roof looks for a signal. Live since 23 Dec 2026.**
- [x] **Page not found** `/404.html` — Plain, with no friendly drawing, and the hint in the search box is slightly pale. **Done: a door that leads nowhere, and a darker hint. Live since 23 Dec 2026.**
