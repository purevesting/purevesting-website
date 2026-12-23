# Product

<!-- impeccable:product-schema 1 -->

<!-- What Purevesting is, for whoever designs it (the Impeccable skill reads
     this file first). Answers given by MAS on 23 December 2026, plus facts
     already in CLAUDE.md and README.md. Never published: see .assetsignore. -->

## Platform

web

## Users

**First person we serve:** a salaried Muslim in India, 22 to 40, mostly a
beginner with money, on a phone. Many speak Hinglish; the site is in simple
English.

They come with one money doubt and want it settled:

- Is Infosys halal?
- How much riba do I pay?
- How much zakat do I owe?

What they should leave with: the answer, fast; trust in it; and the feeling
"finally someone is working on halal finance in India".

## Product Purpose

One place in India for halal investing, saving and borrowing. The site
explains, calculates and compares facts. It does not give advice.

**What success looks like.** The visitor gets the answer and trusts it. What
they do next was left to the designer by MAS ("whatever is best"). Chosen:
**they use another free tool and come back.** The Riba Check (₹49) and Join
stay easy to find, but never stand between a visitor and an answer.

## Positioning

All of a family's money the halal way, for India: loans, savings, investments
and zakat together, not only stocks. Every number shows its source and date.
Where scholars differ, both views are shown. Mistakes are fixed in public.

## Operating Context

- Used on a phone, often from a link on YouTube, Instagram, Google or WhatsApp.
- Four rooms, always in this order: Loans & riba · Save & bank · Invest ·
  Zakat & giving.
- Free tools: stock screener, zakat calculator, nisab today, loan calculator,
  debt planner, interest to give away, purification calculator, SIP
  calculator, one search box for all of it.
- One paid offer: the Riba Check, ₹49 (/riba-check/), with an optional plan
  after the result.
- Also: videos, HalalEdge (a free weekly email), and "Ask me".

## Capabilities and Constraints

**What a redesign may change (MAS, 23 Dec 2026):** the look and the layout
inside a page. New drawings, fewer words, parts may move or go.

**What stays:**

- The four rooms, the menu and the phone's bottom bar keep their places.
- Page addresses, facts, figures and the words of a fatwa.
- Every rule in CLAUDE.md. Most important for design: no advice words, no
  scholar or school named in page text, no trackers or outside widgets, a
  "Do this instead" after every "no", sources closed at the bottom.
- Plain HTML, CSS and JavaScript, no build step on the server. MAS is a
  beginner in code and must be able to read every file.
- Colours, fonts and gaps by name, from assets/site.css, section 2.
- A visitor's numbers stay on their own phone.

**Still open:**

- The real proof below: MAS still has to send it.
- "How we earn" on /how-we-work/ waits for MAS's words (TODO.md, item 47).

## Brand Commitments

- **Name:** Purevesting. **Line:** "Halal finance in India, made better".
- **Logo:** assets/img/logo.svg. It stays as it is: three leaves on a black
  circle, two green (#08935C, #2CC172) and one gold (#EEBC35).
- **Voice:** simple everyday English, short sentences, answer first. A hard
  word is explained the first time.
- **The look MAS asked for (23 Dec 2026), a fixed condition:** light,
  youthful and interesting. Never boring. Never like existing finance sites.
  Bright emerald green, sky blue and the gold from the logo. **No dark
  green.** Few words, more drawings. Very simple for customers.
  - This is newer than "The look" in README.md, so it wins where they differ.
    The dark green (`--forest`: the footer, the videos band, the Riba Check
    cards, /riba-check/, /result/ and /plan/) goes when each is redesigned.

## Evidence on Hand

**Ready to use:**

- MAS's name and face: Moin Ali Syed, founder. Photo in assets/img/
  (byline-192.webp; a bigger one is needed to show it large).
- 204 of the 501 companies in the Nifty 500 pass NSE's Shariah screen, as of
  30 October 2026.
- Real videos (videos/list.js), sources on every page, and the public
  corrections log (/corrections/).

**MAS says it exists; not sent yet. Leave it out until it arrives:**

- YouTube and Instagram numbers, each with its date.
- Words from real people, with their permission.

**Never make up:** reviews, visitor or follower counts, press, partners, or a
scholar's approval. No scholar has reviewed the site's method yet.

## Product Principles

1. **The answer comes first.** Nothing sits between the question and it.
2. **Show, don't tell.** A drawing before a paragraph.
3. **Trust is shown with facts:** a source, a date, a real person.
4. **Never leave someone at "no".** Always show a way forward.
5. **A beginner on a small phone understands it the first time.**

## Accessibility & Inclusion

- Checked at 360px, 390px and 1280px. Nothing slides sideways.
- Tap areas 44px or more.
- A meaning is never shown by colour alone: a sign or a word goes with it.
- Text stays readable against its background, also with brighter colours.
- Movement stops when the phone asks for less motion.
- Pages work without JavaScript where they can.
