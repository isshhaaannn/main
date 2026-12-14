---
name: Vriksh Valley — Flora Plates
description: The nursery's catalogue as a living flora; every plant a numbered plate on bone paper.
colors:
  ink: "#14321f"
  ink-deep: "#24472f"
  leaf: "#3d6b45"
  madder: "#b9502e"
  paper: "#efebe2"
  paper-2: "#e6e1d5"
  rule: "#c9c2b2"
  ink-soft: "#4a5a4c"
  night: "#0d1a12"
typography:
  display:
    fontFamily: "Libre Caslon Display, Georgia, serif"
    fontSize: "clamp(3.4rem, 15.2vw, 17.5rem)"
    fontWeight: 400
    lineHeight: 0.84
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Libre Caslon Display, Georgia, serif"
    fontSize: "clamp(2.4rem, 5.6vw, 5.5rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Libre Caslon Display, Georgia, serif"
    fontSize: "clamp(1.05rem, 1.4vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.005em"
  lede:
    fontFamily: "Libre Caslon Text, Georgia, serif"
    fontSize: "clamp(1.05rem, 1.35vw, 1.3rem)"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "Libre Caslon Text, Georgia, serif"
    fontSize: "0.85rem"
    fontWeight: 400
    lineHeight: 1.3
  body:
    fontFamily: "Geist, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Geist, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.01em"
  price:
    fontFamily: "Geist, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    fontFeature: "tnum, lnum"
rounded:
  none: "0"
spacing:
  gutter: "clamp(1rem, 3vw, 2.5rem)"
  section: "clamp(4rem, 8vw, 7.5rem)"
  shelf-gap-row: "clamp(2rem, 3.5vw, 3rem)"
  shelf-gap-col: "clamp(1rem, 2vw, 1.75rem)"
  mat: "0.6rem"
  container: "1500px"
components:
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.35rem"
    height: "2.9rem"
  button-solid-hover:
    backgroundColor: "{colors.ink-deep}"
  button-ruled:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.35rem"
    height: "2.9rem"
  button-ruled-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.night}"
    rounded: "{rounded.none}"
    padding: "0 1.35rem"
    height: "2.9rem"
  plate-card-mat:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0.6rem 0.6rem 0.75rem"
  plate-card-window:
    backgroundColor: "{colors.paper-2}"
    rounded: "{rounded.none}"
  offer-tag:
    backgroundColor: "{colors.madder}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0.28rem 0.55rem 0.24rem"
  sold-out-stamp:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.madder}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"
    padding: "0.35rem 0.8rem"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
---

# Design System: Vriksh Valley — Flora Plates

## Overview

**Creative North Star: "The Living Flora"**

The storefront is set as a botanical flora in the Company School / Roxburgh *Flora Indica* tradition: bone laid paper, pigment-green ink, hairline plate rules, and every product a numbered plate with a Caslon italic caption beneath it. The type and the rules make the page. Colour stays almost entirely in the photographs and the 3D specimens. One warm madder mark is kept for offers and stamps.

Pages are light, with a few dark "night house" moments where a live specimen is lit by a lamp. The hero holds a real 3D specimen (Blender-built, rendered live with three.js) that you can turn. Density is that of a catalogue: generous section breaks, tight ruled grids inside them.

The world rejects the generic plant-shop look: green-gradient heroes, rounded product cards, pills, soft drop shadows.

**Key Characteristics:**
- Bone paper ground, green ink, 1px plate rules; flat, square corners throughout.
- Caslon Display for titles, Caslon Text italic for captions and Latin names, Geist for interface and prices.
- Products are plates: Roman plate number and category code at the head, caption below.
- State is shown as marks (madder tag, struck number, rotated stamp), never as coloured chips.
- Live 3D specimens with a Blender poster underneath, and callouts pinned to the model.

## Colors

A two-ink print palette on paper: green for everything, madder for the single warm mark.

### Primary
- **Pigment Green Ink** (ink): all text on paper, 1px structural rules (section heads, frames, button borders), solid button fill, active toggles.
- **Second Green** (ink-deep): hover state of solid ink fills only.

### Secondary
- **Madder** (madder): offer tags, the sold-out stamp and strike, savings notes, the cart count, the active contents numeral, link hover on paper. Nothing else.

### Tertiary
- **Leaf** (leaf): focus rings (2px, 3px offset), in-stock text, trust and care icons.

### Neutral
- **Bone Paper** (paper): the page on core storefront routes; text on dark grounds.
- **Mat** (paper-2): the window behind photographs, hover fill for ruled buttons and menu items.
- **Plate Rule** (rule): hairlines between plates, card mats, inputs, dotted spec leaders.
- **Soft Ink** (ink-soft): captions, meta, counts, secondary text (5.9:1 on bone).
- **Night House** (night): dark moments (night house band, footer colophon, offer countdown cards), modal scrims at 55%.

### Named Rules
**The One Madder Mark Rule.** Madder marks an offer, a loss or a warning. It is never used as decoration or as a button fill.

**The Dark Ground Rule.** Only the redesigned core pages (home `.flora-hero`, listings `.products-page`, product `.pdp-page`, cart `.vv-cartpage`) sit on bone, through a `:has()` rule on `html`/`body`. Every other route was drawn for cream-on-green and keeps an ink ground (`html`, `body` = ink, text = paper) until it is redesigned. A new page joins the bone ground by adding its root class to that `:has()` list. Don't flip the global default.

## Typography

**Display Font:** Libre Caslon Display 400 (Georgia fallback)
**Caption Font:** Libre Caslon Text 400/700, roman and italic (Georgia fallback)
**Interface Font:** Geist (Helvetica Neue, Arial fallback)

**Character:** Engraved, high-contrast Caslon gives the plate its voice. Geist does the shopping work and stays quiet.

### Hierarchy
- **Display** (400, clamp(3.4rem, 15.2vw, 17.5rem), 0.84): the wordmark title "Vriksh Valley" set across the full width on the home page only, nowrap, with specimen tips rising into its descenders.
- **Page title** (400, clamp(3rem, 9vw, 8.5rem), 0.88, -0.02em): listing plate headers. PDP title runs clamp(2.6rem, 5vw, 4.5rem), cart title clamp(2.6rem, 6vw, 5rem).
- **Headline** (400, clamp(2.4rem, 5.6vw, 5.5rem), 0.95): shelf part-titles over a 1px ink rule. Night house and visit titles sit near this size.
- **Title** (Caslon Display 400, 1.05–1.25rem): plate card names, contents entries, cart line names (1.3rem).
- **Lede** (Caslon Text roman, 1.05–1.3rem, 1.5–1.6): one-paragraph introductions, max 34–48ch.
- **Caption** (Caslon Text italic, 0.8–1.05rem): plate numbers, Latin names, meta lines, filter and section labels, footer column heads, "Drag to turn".
- **Body** (Geist 400, 0.9–1.05rem, 1.55): descriptions, max 46–60ch.
- **Label** (Geist 500, 0.8–0.95rem, 0.01–0.02em): buttons, nav links (450, 0.9rem).
- **Price** (Geist 500, tabular lining figures): every price, count and time. Use `.tabular` or `[data-price]`.

### Named Rules
**The Italic Caption Rule.** Small labels are set in Caslon italic in sentence case, never in tracked capitals. Filter headings, badges, section labels and footer heads all follow it.

**The Tabular Rule.** Numerals that line up (prices, counts, hours, quantities) are always tabular lining figures.

## Layout

Edges use one fluid gutter (`spacing.gutter`), and content is capped at 1500px. Sections break at `spacing.section`; dark bands and the visit block break larger, clamp(5rem, 10vw, 9rem). The home hero is a 12-column grid: the intro sits in the left third (cols 1–4) and Plate I fills cols 5–12. Below 900px it collapses to one column with the plate first. Shelves run 4 columns, then 3 at ≤1100px and 2 at ≤760px. "New this season" is a scroll-snap strip that bleeds to the gutter edges. Night house and footer use 5fr/7fr splits, and visit uses 7fr/5fr. Lists of facts (hours, specs, night-house facts) are ruled definition rows, not cards.

## Elevation & Depth

Flat. Depth comes from rules, mats and the 3D specimen itself. The only cast shadow that belongs to the world is the specimen's own contact shadow, rendered in the canvas (ink-tinted at 0.42 by day, black at 0.7 at night). Detached overlays that float over content (cart drawer, sticky PDP bar, search suggestions) carry one soft lift so they read as separate from the page (see sidecar `overlay-lift`).

### Named Rules
**The Flat Plate Rule.** Nothing sitting on the page has a shadow. Only surfaces that detach and float over content get one.

## Shapes

Square corners everywhere (`rounded.none`): buttons, cards, inputs, chips, modals, drawers, scrollbar thumb, floating buttons. Borders are 1px. Ink rules mark structure (section heads, frames, active edges) and plate-rule lines separate items. Dotted rules work as leaders (contents, specs, counts). Photographs sit inside a mat with an inner 12% ink hairline, like a tipped-in plate. The callout's leader dot is circular because it is a botanical pointer, not a corner.

## Components

### Buttons
- **Shape:** square, 1px ink border, 2.9rem tall (2.4rem small).
- **Solid:** ink fill, paper text. Hover goes to ink-deep. Used for the primary action (Shop plants, Add to cart).
- **Ruled:** transparent with an ink border. Hover fills with ink.
- **On night:** Paper (paper fill, night text, hover empties) and Light (paper text, 60% paper border).
- **Legacy mixins** `stone` / `pebble` in `_stone.scss` produce the same flat square style for older pages. Press nudges 1px down.
- **Focus:** 2px leaf outline, 3px offset.

### Plate Card
- A paper mat (1px rule border) holding a head line (italic "Pl. IV" on the left, Geist category code on the right), then a 4:5 photo window on paper-2, then a caption: Caslon name, italic meta joined by " · ", and a foot over a rule with the tabular price and a small ruled Add button.
- **Hover (pointer devices):** mat border turns ink, photo scales 1.035 over 1.1s, second photo fades in, wishlist square appears.
- **Codes:** PLT, SED, POT, CAR, DEC, ACC (VV fallback). Plate numbers are Roman, counted from 1 within each shelf.
- **Offer tag:** madder block, paper text, pinned to the mat's left edge under the head. "New" uses the ink variant.
- **Sold out:** the photo is desaturated to 75%, the plate number is struck in madder, a rotated (-8°) italic madder stamp sits on the photo, and the Add button is disabled.

### Inputs / Fields
- Paper fill, 1px rule border, square. Focus turns the border ink with no glow. The caret is madder. On night, fields are an underline only (50% paper), which turns full paper on focus.

### Navigation
- Bone header at 94% with a blur and a rule beneath it. The logo is the Devanagari wordmark image at 28px. Category links are Geist 0.9rem with a 1px ink underline that draws in from the left on hover or when active. The mobile menu is a contents page with Caslon entries. The offer strip is an ink band with a madder badge and an italic title.

### Contents Index
- A numbered front-matter list: italic Roman numeral, Caslon name, dotted leader, tabular count. Hover or focus moves the text 0.4rem (the rule stays put), turns the numeral madder, and swaps the plate's specimen.

### Specimen (signature)
- **Poster first:** the Blender render (`/plates/<name>.webp`) shows immediately and stays as the fallback.
- **Live model** (`/3d/<name>.glb`) loads only when WebGL is available and `prefers-reduced-motion` is off. It fades in over 0.9s while the poster fades out.
- **Interaction:** drag to turn with inertia and a slow drift, ArrowLeft/ArrowRight turn it, leaves sway and lean from pointer speed, and the canvas is focusable with a label that announces "Drag, or use the arrow keys, to turn it."
- **Callouts:** a paper dot, an ink leader and a ruled paper label pinned to model points. They fade when the point faces away and are hidden at ≤600px, where the caption carries the facts.
- **Frame:** a 1px ink frame. In the hero the specimen rises out of the frame into the title. Captions use the caption style: "Pl. I" and the section above, the Latin name, plain name and price below.
- **Night variant:** night ground, a 0.28 paper frame, near-zero ambient light. The only light is a spot lamp that follows the pointer, with a crosshair cursor.

### Colophon (footer)
- Night ground, Caslon title, italic column heads over 18% paper rules, underline-only newsletter field.

## Do's and Don'ts

### Do:
- **Do** set every product as a plate: Roman plate number, category code, Caslon name, italic meta, tabular price.
- **Do** show state as a mark: madder tag for offers, struck number and stamp for sold out, tick for added.
- **Do** load the poster before any 3D, and gate the live model on WebGL and motion preference.
- **Do** add a redesigned page's root class to the bone-ground `:has()` rule. Leave unredesigned pages on ink.
- **Do** use `--ease-out` (cubic-bezier(0.16, 1, 0.3, 1)) for state transitions, 0.2–0.4s for UI and about 1s for image scale.

### Don't:
- **Don't** round corners on any surface. The callout dot is the only circle.
- **Don't** use gradients: no green-gradient heroes, gradient buttons or gradient text. The `$gradient-*` variables are legacy and unused in Flora.
- **Don't** put eyebrow or kicker labels above headings. A qualifying line goes under the title in italic, as in "in Plants".
- **Don't** set tracked or uppercase labels. Use Caslon italic captions in sentence case.
- **Don't** give on-page cards, chips or buttons shadows, and don't use madder as a fill for actions.
