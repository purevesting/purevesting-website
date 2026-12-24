# HOUSE RULES — for anyone, human or AI, who changes purevesting.com

Read README.md first (the writing rules, the look, the guide). Then follow these. If a task and these rules disagree, stop and tell MAS.

## Who this site is for
- Muslims in India, most of them beginners, on a phone. The first person we serve: a salaried Muslim, 22 to 40, who asks "Is my money halal, and what do I do about it?"
- MAS owns the site. He is a beginner in code and must be able to read every file.

## Never
1. Never name a madrasa, school of thought, council, mufti, Shariah board or standards body in page text. Say "a fatwa" or "scholars". The link lives only in the closed Sources part.
2. Never use advice words: buy, sell, hold, avoid, best stocks, recommend, tip, target, guaranteed, assured. We explain, calculate and compare facts.
3. Never show a price or a return of a stock or a fund that is newer than 30 days. Use the latest month-end that is at least 30 days old, and print its date.
4. Never call a cooperative a "bank". Never say insured, guaranteed or fixed profit.
5. Never ask for or store PAN, Aadhaar, account or card numbers, or statements. Tools keep a visitor's numbers on the visitor's own phone.
6. Never add trackers, ads or widgets from other websites. Allowed today: Cloudflare's visit counter, Beehiiv's sign-up box on /join/ and /newsletter/, YouTube thumbnails.
7. Never repeat "not advice" lines. One footer line and /disclaimer/ are enough.
8. Never change a fact, a number or the words of a fatwa unless the task says so. If you find a wrong fact, stop and tell MAS. Fact fixes are logged in /corrections/.
9. Never add things nobody asked for.
10. **Bare minimum caution (MAS, 23 Dec 2026).** Never add a tick, question, note or promise that is there only to be careful. No consent ticks, no data notes, no "your numbers stay on your phone", "never sold", "we never hold your money" or "ask a scholar you trust", no "not checked yet", no lists of what we did not find.
    - **What stays, and nothing more:** /privacy/ and /disclaimer/ (short and true), the one footer line, the one small line under the Ask form, and one short line where someone could really lose money (like "Not a bank. Savings here are not insured.").
    - **Three lines MAS brought back himself (23 Dec 2026); keep them:** "I never ask for money by email" in the automatic reply, the question "Will you ask for my bank details?" on /riba-check/, and the word "estimates", once, on /result/.
    - This rule wins over any older prompt that asks for ticks, consent boxes or careful notes. If the law really needs a new one, ask MAS first.
    - It is about words, not about what the site does: rules 4, 5 and 6 still hold. The checker stops these words (`CAREFUL_WORDS` in scripts/check_site.py), also in hidden parts.

## Always
1. Phone first. Check at 360px, 390px and 1280px. Nothing slides sideways. Tap areas are 44px or more.
2. The answer first. A drawing before a paragraph. Long detail under "Read more". Sources closed at the bottom. Every figure has a source and an "as of" date.
3. After every "no", a "Do this instead".
4. Colours, fonts and gaps only by their names in assets/site.css, section 2. No new colour codes inside pages.
5. Pages work without JavaScript where they can. All movement stops when the phone asks for less motion.
6. Clear code beats short code: simple names, and a plain-English comment above each part saying what it does and "Shows on: …".
7. Money maths lives in small pure functions in assets/calc/, with tests in tests/. Run the tests (node --test tests/) and show the result.
8. Run python3 scripts/check_site.py and fix every ERROR before you hand over.
9. In the same step, keep these up to date: the menu on every page, sitemap.xml, README.md (the guide), TODO.md (the steps list, what is left for MAS, the autopilot's table) and sw.js (raise VERSION by one if PRECACHE changes).
10. Simple English when you write to MAS. Short sentences. Explain a hard word the first time.
11. Keep MAS's pending list in Notion up to date (MAS, 23 Dec 2026). It is the page "Purevesting website — What I must give Claude, and in which chat". MAS has said yes to changes on this one page, so do not ask each time.
    - **Something new is waiting for MAS** (a thing to send, a decision, a job only he can do): add it under this chat's heading, as one short tick box. No heading yet? Add one, with the chat's name and link.
    - **MAS did it, sent it or decided it:** remove that line. If the heading is then empty, remove the heading too. Tick it off in TODO.md as well.
    - Look at the page before you change it. Change only what this chat knows about; leave the other lines alone. Never write a key or a password there.
    - No Notion in this chat? List the changes at the end of your reply, so MAS can paste them into a chat that has it.
12. At the start of every chat, get the latest version from GitHub (MAS, 23 Dec 2026; MAS works from a laptop and a phone). Fetch `main`, bring it into your branch, then read this file again. Never throw away work that is not saved on GitHub yet: save it first.
13. When MAS says "publish", put the changes on the branch that updates purevesting.com. That branch is `main`: Cloudflare puts it on the live site by itself. "Go live" means the same. Then check the live site.
    - **The autopilot is the one exception (MAS, 24 Dec 2026):** it may publish checked numbers, dates, lists and new videos by itself, after the tests and the checker pass. Everything else still waits for "go live": changed words, design, and anything religious.
14. PRODUCT.md, REDESIGN.md and this file stay on `main`, so every new chat can read them. Do the same with DESIGN.md once it is made. Keep all four off the live website (.assetsignore). Until the GitHub repo is private, never write MAS's future plans or money details in them: put those in Notion.
15. For any work on how a page looks, use the Impeccable skill and follow DESIGN.md. If an older prompt describes a different look, DESIGN.md wins. (MAS, 23 Dec 2026)
16. **MAS does no repeating work (MAS, 24 Dec 2026).** A new repeating job is always added to the autopilot in the same step, never to MAS's to-do list. How: README.md, "How to add a job to the autopilot". If a number looks wrong, the autopilot keeps the last good one with its old date and tells MAS; it never guesses.

## How to hand over
- Do only the step you were given. Do not stop to ask questions unless you are truly blocked; list what you assumed instead.
- If you have the repo (Claude Code): work on a branch named after the step (for example step-0-2). One commit per step. Show screenshots at 360px, 390px and 1280px. Merge to main only when MAS says "publish" or "go live" (only the autopilot saves to main by itself: rule 13).
- If you are a normal chat: give every changed or new file WHOLE, each as its own download. Never a zip. Never "the rest is unchanged".
- In both cases: show the folder tree of purevesting-website\ with "← replace" or "← NEW" beside each file. Then list what MAS must do himself, as exact clicks. Then end with:
  WHERE WE ARE — Done: … · Next: … · Still left in this phase: … · Rough progress of this phase: …%

## Decisions already made — do not undo them
- **No check-up page (MAS, 23 Dec 2026).** MAS dropped step 2.6, the "Riba Check-up" at /check-up/ (a paid 30-minute call). The **Riba Check** (/riba-check/, ₹49, a self-service report; live) took its place and is the only paid offer. Never build /check-up/, never write "check-up" or "go through it with me on a call" on the site, and never merge the old branch claude/tender-archimedes-t2yoc9. If a task needs it, stop and tell MAS.
- **"How we earn" is MAS's to word** (/how-we-work/, card 3). "Nothing yet" is false now that the Riba Check is paid. The card is switched off inside comment marks until MAS checks its words (TODO.md, item 47).
