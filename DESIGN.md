---
name: Vriksh Valley
description: One mossy valley, crossed by scrolling, that opens onto a ruled catalogue on light paper.
colors:
  ink: "#14321f"
  ink-deep: "#24472f"
  leaf: "#3d6b45"
  madder: "#b9502e"
  paper: "#f2f0e9"
  paper-2: "#e5e2d8"
  rule: "#c8c5b8"
  ink-soft: "#4a5a4c"
  night: "#0d1a12"
  line: "#7f8f81"
  panel: "#d9d6cb"
typography:
  display:
    fontFamily: "Libre Caslon Display, Georgia, serif"
    fontSize: "clamp(3.4rem, 15.2vw, 17.5rem)"
    fontWeight: 400
    lineHeight: 0.84
    letterSpacing: "-0.025em"
  statement:
    fontFamily: "Geist, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 5.6vw, 6rem)"
    fontWeight: 450
    lineHeight: 0.96
    letterSpacing: "-0.05em"
  headline:
    fontFamily: "Libre Caslon Display, Georgia, serif"
    fontSize: "clamp(2.1rem, 3.4vw, 3.4rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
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
  button-bracket:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.6rem"
    height: "3.25rem"
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  table-cell:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "1.5rem 1.75rem"
  offer-tag:
    backgroundColor: "{colors.madder}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    padding: "0.3rem 0.5rem"
---

# Design System: Vriksh Valley

## Overview

Three kinds of page, one world.

1. **The valley** (home). A rendered mossy scene. Scrolling moves the camera from a trunk, over it, and down into the nursery bed, where the shop's sections are listed. The page then slides over the scene as a light sheet.
2. **The table** (listings, product pages). Light paper, a name set across the whole width, and a ruled grid whose cells share their lines. Every cell carries a circled number, a small centred picture and a centred caption.
3. **The quiet pages** (story, policies, contact, help, journal, offers, plant doctor). Near-white, a large Caslon title on the left, one studio still on the right, the page's own index, and text on an offset column.

The moss, the terracotta, the paper and the greens are the same in all three.

## Colors

Green ink on paper; madder is the only warm mark.

- **Ink**: text, solid buttons, the circled numbers. **Soft ink**: secondary text.
- **Line**: the ruled table and the rules between major parts. **Rule**: lighter hairlines inside a cell or list.
- **Paper**: the ground of every page. **Panel**: behind stills and product photographs.
- **Madder**: offers, sold-out and warnings only. Never a button, never decoration.
- **Night**: the plant-care band, the footer, offer countdowns.

There is one page ground. Do not give a route its own background colour.

## Typography

- **Geist, 450, tight (-0.035 to -0.05em)**: statements and the headings of running text. It is also the lowercase wordmark "vriksh" behind the trunk.
- **Libre Caslon Display, 400**: the names of things (plants, pages, sections, prices on the product page).
- **Geist, 400/500**: everything you read or press. Prices, counts and times use tabular figures.
- No tracked capitals and no small label above a heading.

`Spread` (components/flora/Spread.jsx) sets a name across the full width, split in two. Its size is worked out from the number of characters, so long names still fit.

## Layout

- One fluid gutter (`--gutter`). Product and listing titles run the full width.
- `.ruled` is the table: `--cols` columns, two below 1000px. Show full rows only; a table never ends on a hole it could have avoided.
- Product page: the photograph takes about two thirds and the buy column one third, so price and buttons are on the first screen. Facts follow as a table, then the details, then four related plants.
- Running text: headings in the left 5/12, text in the right 7/12, one column below 800px.

## Movement

One idea everywhere: you move forward and things come out of the mist.

- **Scroll, home**: position drives `--open`, `--words` and `--bed` on `.valley` and the frame drawn by `lib/reel.js`. React does not re-render on scroll. Frames load coarse to fine, so scrubbing works after the first few.
- **Page to page**: the old page passes the camera, the new one arrives (`app/template.js`, "Pages" in `styles/flora/system.scss`). The header holds still.
- **Grid to product**: the photograph that was clicked becomes the product page's picture (`product-photo`).
- **Within a page**: `.reveal`, once, from 28px below.
- **Quiet pages**: the opening stays pinned and the page slides over it, like the valley.
- Reduced motion: a still first frame, the sections as a plain list, no page animation.

## Components

- **Bracket button** (`.bracket`, `.bracket--light`): four corners that close into a frame on hover. Links onward and secondary actions. The action that buys is solid ink.
- **Circled number** (`.ring`): counts cells in a table, starting from 01, and carries on across pages of a listing.
- **Plate card**: one table cell. The whole card opens the product; Add and the heart act in place.
- **Specimen**: a still first, then the live model on exactly the same spot when WebGL and motion allow. Drag or arrow keys turn it; at rest it rocks slowly so its best side stays in view.
- **Category title**: every category and subcategory has its own model (`lib/categoryModels.js`), standing on the rule between the two halves of the name. The type is sized from real letter widths (`lib/caslon.js`) and the model's measured width (`lib/specimens.json`), so pots and tools never cover a letter. Only leaves above the letters may reach over them. On phones a short name sits left of the model; a long one goes under it.
- **Phones**: nothing may be wider than the screen (one wide element zooms the whole page out); `.page-view` clips as a guard. The landing is 100lvh tall with its text clear of the strip the address bar can cover (`--bar`). Live models load only when near and the page is at rest, pause while it scrolls (`lib/calm.js`), and very small ones stay pictures. The header is solid, the help card is one line and a button. Anything that depends on the date uses `useNow` so saved pages match the browser.
- **QuietHero**: title, subtitle, still, and an index built from the page's own `h2`s.

## Pictures

All scenes are rendered in this repo, with no image generation.

- `3d/build_valley.py` builds the valley and the studio stills; `3d/encode_valley.py` turns the renders into `public/valley` and `public/stills`. Scans are Poly Haven, CC0.
- `3d/build_specimens.py` builds the live models (tools in `3d/kit.py`, printed labels from `3d/prints.py`). Shading between leaves and inside pots is baked into the model. Afterwards run `3d/measure.py` (widths for the titles) and `3d/posters.mjs` (the stills).

## Don't

- Don't round corners. Circles are for numbers and avatars.
- Don't put shadows on anything that sits on the page.
- Don't open products in a pop-up; the product page is the design.
- Don't add another button style, ground colour or entrance animation.

## Fitting every screen (round 5, 2026-12-17)
- `--seen` (set in `app/layout.js`) is the height really visible. On iPhones `100vh`, `svh` and `dvh` reach behind Safari's address bar, so nothing that must be fully visible may be sized with them. Use `var(--seen)`.
- The landing's text sits in `.valley__screen`, a size container of that height. Short phones and phones on their side have their own `@container` layouts; the plant card stays in all of them.
- `--nav-h` is the one header height. Category links show from 1181px; below that, the menu button.
- Info pages on upright phones: title, picture, then the page's own links.
- On touch screens the landing's list (`.valley__ground`) is part of the page and scrolls over the pinned scene. Never pin something people must read in full: if a browser bar covers it, scrolling cannot bring it back.
- `styles/flora/reach.scss`: on touch screens the cart, menu, filters, search results and dialogs scroll on past their last item, clear of any browser bar. New panels must do the same.

## Buying (phase 1, 2026-12-17)
- **Order on WhatsApp** is always an `OrderButton`: it asks for name, pincode and address (`OrderSheet`), then opens the chat with the finished message (`lib/whatsappOrder.js`). Details stay in the browser. The customer can skip the form.
- **Delivery times** live in `lib/delivery.js`, from the shipping policy. Never type them into a page.
- **Saved plants** need no account (`lib/saved.js`); signing in joins the two lists. The page is `/saved`.
- **Search by need** (`lib/needs.js`) answers from the catalogue's own light, pet, care and type fields. Add a need there and it appears in the search box and on the results page.
- **Product page on phones**: name, photo, price and both buy buttons fit the first screen of an iPhone. The bar at the bottom shows whenever those buttons are out of view.
- **No made-up discounts.** `OFFERS_LIVE` in `lib/offers.js` is off because the old offers never lowered a price. A crossed-out price may only be a real one (the product's own MRP).
- **Tracking** (`lib/track.js`) sends nothing until `NEXT_PUBLIC_GA_ID` is set. Never pass a name, phone, address or pincode to it.
