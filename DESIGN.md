---
name: Purevesting
description: Halal finance in India, drawn as an Indian home cut open. White page, big flat blocks of emerald, sky blue and the logo's gold.
colors:
  white: "#FFFFFF"
  mist: "#EFF6FA"
  ink: "#12222D"
  ink-2: "#465763"
  ink-3: "#566773"
  line: "#D5E4ED"
  green: "#0BA36F"
  green-deep: "#08805A"
  green-tint: "#D3F6E6"
  green-ink: "#076A4B"
  sky: "#1C96E3"
  sky-deep: "#0A6CA8"
  sky-ink: "#0B4A6F"
  sky-field: "#A6DDFC"
  sky-soft: "#BDE4FB"
  sky-tint: "#DFF2FE"
  gold: "#EEBC35"
  gold-deep: "#946200"
  gold-ink: "#6B4700"
  gold-tint: "#FFF3CF"
  sun: "#FFD358"
  sun-text: "#12222D"
  sun-text-2: "#5C4500"
  amber: "#F5A524"
  amber-soft: "#FFE39B"
  leaf: "#2CC172"
  clay: "#D9803F"
  steel-light: "#C3D3DE"
  skin: "#E3A878"
  skin-2: "#B97A4E"
  hair: "#2B2A33"
  room-riba: "#FFD9D2"
  room-save: "#8AD0FA"
  room-invest: "#9FEBCB"
  room-zakat: "#FFD358"
  danger: "#C2362B"
  danger-tint: "#FCE4E1"
  danger-ink: "#8F2219"
typography:
  title:
    fontFamily: "Bricolage Grotesque, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Bricolage Grotesque, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.65rem"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  text-md:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
  text-body:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  text-base:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
  text-sm:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "0.9rem"
  text-xs:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
rounded:
  radius: "20px"
  radius-sm: "12px"
  pill: "999px"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "0.75rem"
  space-4: "1rem"
  space-5: "1.5rem"
  space-6: "2rem"
  space-7: "3rem"
  space-8: "4.5rem"
  card-pad: "1.25rem"
  section: "3rem"
components:
  button:
    backgroundColor: "{colors.green-deep}"
    textColor: "{colors.white}"
    typography: "{typography.text-base}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 1.5rem"
    height: "48px"
  button-hover:
    backgroundColor: "{colors.green-ink}"
  button-quiet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.green-deep}"
    rounded: "{rounded.pill}"
  button-light:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius}"
    padding: "{spacing.card-pad}"
  tile:
    backgroundColor: "{colors.sky-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius}"
    padding: "{spacing.space-4}"
  tile-hover:
    backgroundColor: "{colors.sky-soft}"
  answer:
    backgroundColor: "{colors.sky-tint}"
    rounded: "{rounded.radius}"
    padding: "{spacing.card-pad}"
  answer-card:
    backgroundColor: "{colors.gold-tint}"
    rounded: "{rounded.radius}"
  do-card:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius}"
    padding: "0.75rem 1rem"
  rck-card:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.sun-text}"
    rounded: "{rounded.radius}"
    padding: "{spacing.space-5}"
  unit-box:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius-sm}"
    height: "48px"
  chip-pass:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.pill}"
---

# Design System: Purevesting

The look MAS said yes to on 23 December 2026, with the new home page. For
whoever draws the next page. **If an older prompt or note describes a different
look, this file wins.**

The names above are the names in `assets/site.css`, section 2: `green-deep`
here is `var(--green-deep)` there. Pages use the names, never the codes. If you
change a value in site.css, change it here too.

## Overview

**Creative North Star: "An Indian home, cut open"**

Purevesting looks after all of a family's money, so the home page is the
family's house. Its four rooms are the four rooms of the site: loans, savings,
investing, zakat. The road outside has milestones: the first three steps. At
the foot of every page is the street the house stands in.

The look is light, youthful and interesting. The page is white, and colour
comes in big flat blocks, never as a pale wash everywhere. A drawing comes
before a paragraph, and the answer comes before both. Everything is simple
enough for a beginner on a small phone.

It must never look like other finance sites. No dark green, no cream, no
shine, no pictures of models shaking hands.

**Key Characteristics:**

- White page, with strong emerald, sky blue and gold in flat blocks.
- The colour of a box tells you what the box is.
- Flat drawings from one world: an Indian home and its street.
- Two fonts, one scale of sizes, one scale of gaps, all used by name.
- Things move once, then stay still.

### The world the drawings come from

- Rooms, roofs with a water tank and washing, a kite, a gullak (clay money
  pot), an almirah (steel cupboard), plant pots, milestones, a doorway, a
  neighbour.
- Plants grow the three leaves of the logo. Nobody else can draw that.
- Flat shapes. No outlines, no shadows, no shine. Only the site's colours.
- People have no faces.
- One drawing makes one point. The number or the answer stays in real text.
- Each page gets its own drawing from this world. Don't copy the house.
- Not our world: coins raining, piggy banks, rockets, mosque skylines,
  handshakes, 3D blobs, photos of models.

### Movement

Once, when the page opens or the part comes into view: rooms light up, a coin
drops, the kite sways. Then still. Nothing moves when the phone asks for less
motion. A drawing or a word is never hidden while it waits to move.

## Colors

Three strong colours from the logo and the sky, on white. Each has one job.

### Primary

- **Emerald** (`green-deep`): it does things. Buttons and links.
- **Bright emerald** (`green`): "Halal", squares that pass, the ground under
  the house, green drawings. Never small words on white: it is too light.
- **Pale emerald** (`green-tint`) with **green ink** (`green-ink`): what people
  do instead, "passes" chips, the road on the home page.

### Secondary

- **Strong sky** (`sky-field`): the place. The top of the home page, the footer.
- **Pale sky** (`sky-tint`): bands, tiles, answer boxes.
- **Sky** (`sky`): drawings, chart bars, the line round an answer.
- **Deep sky** (`sky-deep`): icons, small blue words, the ring that shows where
  the keyboard is.
- **Sky ink** (`sky-ink`): headings on a blue band.

### Tertiary

- **Logo gold** (`gold`): drawings, the line round a zakat answer.
- **Sun** (`sun`): a full gold block. Only the Riba Check and the full plan.
- **Pale gold** (`gold-tint`): zakat, giving and purification.
- **Red** (`danger`): only the cost of interest and "Not halal".
- **Amber** (`amber`): a highlight behind a word, and the middle light of the
  Riba Check.

### Neutral

- **White** (`white`): the page itself, cards, tables.
- **Mist** (`mist`): a small quiet box inside a white card.
- **Ink** (`ink`, `ink-2`, `ink-3`): words, second words, dates and captions.
- **Line** (`line`): thin lines and card edges.

### Only for drawings

`leaf`, `clay`, `steel-light` (silver, steel tins), `skin`, `skin-2`, `hair`,
and the four room walls: `room-riba`
(pale red), `room-save` (blue), `room-invest` (green), `room-zakat` (gold).

### Named Rules

**The No Dark Green Rule.** No block is ever dark green, and no page is cream.
Where a strong block is needed, use strong sky or sun.

**The Red Means Interest Rule.** Red is never decoration. It is never put on
investment figures or returns.

**The Sign With It Rule.** Colour never says something alone. A sign (a tick, a
cross) or a word always goes with it.

**The Dark Words Rule.** Words on strong sky are `ink`, `ink-2`, `sky-ink` or
`green-ink`. Words on sun are `sun-text` or `sun-text-2`. White words go only
on `green-deep` and other deep colours.

## Typography

**Display Font:** Bricolage Grotesque (then Plus Jakarta Sans, system-ui)
**Body Font:** Plus Jakarta Sans (then system-ui)

Headings are heavy, tight and friendly. Everything else is plain and easy to
read. The font files are on our own site.

### Hierarchy

- **Title** (`--title`, weight 800, line height 1.04): the one H1. 2.25rem on a
  phone, 3.5rem on a computer.
- **The map's title** (`--title-map`): only on /map/ and the city pages.
  2.375rem on a phone, 4.25rem on a computer.
- **Heading** (`--heading`, weight 800, line height 1.12): each H2. 1.65rem on a
  phone, 2.25rem on a computer.
- **Line under a title** (`--text-md`), no wider than 34em.
- **Body** (`--text-body`, line height 1.65): 17px on a phone, 18px on a
  computer. No wider than 38em.
- **Buttons, tiles, lists** (`--text-base`, 16px, weight 700).
- **Small print and labels** (`--text-sm`), **dates, captions, chips**
  (`--text-xs`, 13px).
- **Big figures** (`--text-lg` to `--text-4xl`, 22px to 56px): the answer of a
  tool.

### Named Rules

**The By Name Rule.** Never type a size in a rule. Pick a name from site.css,
section 2.

**The 13 Pixel Rule.** Nothing is smaller than 13px.

## Layout

Phone first. The content is never wider than 64rem (`--wrap`), with 1.25rem of
air at each side.

- **Two widths where things change:** 46em (736px) is where a phone becomes a
  computer: the bottom bar goes and the menu comes. 64em is a wide laptop.
- **Gaps** come only from the scale `--space-1` to `--space-8` (4px to 72px).
- **Between big parts:** `--section`, 3rem on a phone and 5rem on a computer.
- **Inside a card:** `--card-pad`, 1.25rem on a phone and 1.75rem on a computer.
- **Rhythm:** white, then a pale blue band, then white. Never two bands in a row.
- **Order of a page:** the answer, a drawing, a little text, the rest under
  "Read more", sources closed at the bottom.

Check every page at 360px, 390px and 1280px. Nothing slides sideways.

### Named Rules

**The Answer First Rule.** Nothing sits between a visitor and the answer. On the
home page, the free steps come before the paid Riba Check.

**The Never Clip Rule.** Never put `overflow: hidden` on the block that holds
the search box. It cuts off the answers that drop down.

## Elevation & Depth

Flat. Blocks are told apart by colour, not by shadow.

### Shadow Vocabulary

- **Floating** (`--shadow`: `0 2px 4px rgba(11, 74, 111, 0.06), 0 14px 32px
  rgba(11, 74, 111, 0.12)`): only for things that float over the page, like a
  menu, a popup or a report, and a card that is a link when you point at it.

### Named Rules

**The Flat Until It Floats Rule.** If it does not sit on top of something else,
it has no shadow. The one exception is the map: MAS's design has a soft shadow
under its city box and its cards.

## Shapes

- **Cards, tiles, answers, tables:** softly round corners (20px, `--radius`).
- **Small boxes inside them, and input boxes:** 12px (`--radius-sm`).
- **Buttons, chips, the search box:** full pills (999px).
- **Icons:** a line drawing in a circle, 44px wide, line 2 thick, round ends.
- **Milestones:** a round top and a flat foot, like the stones beside Indian
  highways.
- **Rooftops:** a flat street of roofs on the footer's top edge.

### Named Rules

**The No Side Stripe Rule.** A box never has a coloured stripe down one side.

## Components

### Blocks: the colour says what it is

| Block | How it looks | It means |
|---|---|---|
| `card` | white, a thin line | read this |
| `tile` | pale blue (white on a blue band), an arrow | tap this |
| `answer` | pale blue, a sky line | the answer |
| `answer-card` | pale gold, a gold line | an answer about zakat or giving (blue on the debt planner) |
| `do-card` | pale green, an arrow | what people do instead |
| `rck-card`, `rck-box`, `rck-pop` | strong gold, dark words, one emerald button | the Riba Check: the home card, the box inside a page, the popup |

### Buttons

Flat, round and easy to hit.

- **Main** (`button`): emerald with white words, 48px tall. One main button in
  each part of a page. Pointed at: `green-ink`. Pressed: it shrinks a little
  (0.97).
- **Second** (`button-quiet`): white with an emerald line. Never the first
  thing on offer.
- **On a blue or gold block** (`button-light`): white with dark words.
- **Keyboard:** a 3px deep sky ring, 2px away. Never remove it.

### Chips

Small pills that say one thing, always with a sign or a word.

- **Passes** (`chip-pass`): pale emerald.
- **Fails a rule** (`chip-fail`): grey, not red. Failing a rule is not "bad".
- **Not halal** (`chip-not-halal`): pale red.
- **Don't know yet** (`chip-unknown`): white with a dashed line.

### Inputs

- **Tool box** (`unit-box`): white, a thin line, 12px corners, 48px tall, with
  the unit (₹, %, years) in a grey part at the side. Typing in it: a deep sky
  edge and a soft blue ring.
- **The one box** (`one-box-field`): a white pill, 56px tall, with a round
  emerald search button. Answers drop down under it.
- Words in a box are 16px or more, so an iPhone does not zoom in.

### Navigation

- **Phone:** a header with only the logo and the Join pill, and a white bar of
  five tabs at the bottom, 56px tall. The tab you are on is green with a pale
  green pill behind its icon.
- **Computer:** the menu in one straight line. The page you are on has a short
  green bar under its word.
- **Footer:** strong sky, with the rooftops on its top edge. No dark block.

### Signature: the house (home page only)

Four rooms in a two by two grid under one roof, with white walls between them.
Each room is one link. Its name is real text and the drawing sits on the floor
of the room. On a phone the whole house shows on the first screen.

### Signature: the road (home page only)

Three milestones on a road with a dashed gold line. It runs down the left side
on a phone, and across on a computer.

### Signature: the four buildings (the map only)

A blue bank, a green shop with an awning, a white clinic and a gold donation
stall stand on the edge of a pale blue band, in one row. On a computer they are
big. On a phone they are small, with the number under the name, so the first
place shows without scrolling. Each stands on a white name plate and is one tap area. The one that is
on has gold windows and a `sky-ink` plate with white words. A tap makes it
stretch once, and its windows light one after another.

- **Works all over India** (`near-india`): a white tile above the city box,
  with a rooftop garden as its drawing. It is one tap area. The rooftop garden
  also stands for "Invest" on /map/all-india/.
- **A place's card** (`place-card`): white, 20px corners, `--shadow`, no line
  round it. Two letters on a pale green, gold or blue square, the name, the
  area, one line of text, one main button, a round call button.
- **A line to tap** (`near-row`): bold words, a small line under them, an arrow
  on the right and a thin line below. No box.

## Do's and Don'ts

### Do:

- **Do** give each page one drawing of its own, from the home and street world.
- **Do** use the colour names from site.css, section 2.
- **Do** keep every tap area at 44px or more, and main buttons at 48px.
- **Do** put a pale green "Do this instead" after every "no".
- **Do** keep the number or the answer in real text, not inside a drawing.
- **Do** stop all movement when the phone asks for less motion.

### Don't:

- **Don't** use dark green or cream anywhere.
- **Don't** put a shadow on something that does not float.
- **Don't** draw faces, piggy banks, rockets, raining coins or mosque skylines.
- **Don't** use gold blocks (`sun`) for anything but the Riba Check and the full
  plan.
- **Don't** make a wall of white cards. If all the boxes look the same, one of
  them is the wrong kind.
- **Don't** change the logo or the two fonts.
