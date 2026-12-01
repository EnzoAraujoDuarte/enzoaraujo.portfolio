---
name: enzoaraujo.portfolio
description: Dark ink-and-ember portfolio with one italic serif accent word per headline and a comic mascot.
colors:
  ink: "#0B0B0C"
  graphite: "#16161A"
  graphite-lifted: "#22222A"
  bone: "#EDEAE3"
  ash: "#8B8880"
  ember: "#FF4D1C"
  ember-bright: "#FF6A3D"
  signal-ok: "#7BC8A4"
typography:
  display:
    fontFamily: "Clash Display, Satoshi, sans-serif"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Satoshi, system-ui, sans-serif"
    fontWeight: 400
    lineHeight: 1.75
  accent:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontStyle: italic
    fontWeight: 400
    letterSpacing: "-0.01em"
  meta:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "10px"
    fontWeight: 500
    letterSpacing: "0.22em"
rounded:
  pill: "9999px"
  card: "16px"
  inline: "6px"
components:
  button-primary:
    backgroundColor: "{colors.ember}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.ember-bright}"
---

# Design System: enzoaraujo.portfolio

This file records what the code does today (2026-12-01), before the redesign in progress. Names and rules marked *proposed* are mine, not confirmed by Enzo. The baseline critique and the redesign steps update it.

## Overview

**Creative North Star (proposed): "The Workbench"** — a dark shop where serious craft happens and a small comic character keeps fixing things in the corner. The page is quiet and exact; the mascot is the only loud thing.

The surface is near-black with warm off-white text and a single orange-red ember accent. Headlines are a display grotesk with one word set in italic serif. A film grain overlay, a custom cursor, a route curtain and magnetic buttons are layered on top. The site has two motion voices, kept apart in `lib/motion.js`: `EASE` and `DURATION` for the interface (precise, decelerating, nothing overshoots; 100 to 300 ms for feedback, 400 ms for each half of the route wipe), and `PLAY` for characters only (the mascot may overshoot, wobble and snap). A non-character never bounces.

**Key Characteristics:**
- One accent colour, used sparingly.
- Italic serif word inside a display headline (`withAccent`).
- Mono micro-labels with wide tracking for indices and meta.
- Pill buttons.
- Grain, cursor, curtain, magnetic buttons: strong but common to many portfolios. Decision (2026-12-01): keep them, but the custom cursor steps aside over reading text, fields and dialogs, where the system cursor serves better, and the curtain is 0.4 s per half.

## Colors

Warm neutrals on near-black, with one hot accent.

### Primary
- **Ember** (#FF4D1C): buttons, links in articles, quote rules, inline code, the progress line. Hover goes brighter, not darker: **Ember Bright** (#FF6A3D) keeps ink text at 6.9:1 (the old darker hover was 3.8:1). Errors use ember itself, since it already means "something here needs you".
- **Signal Ok** (#7BC8A4): the only other status colour, for "done", "ongoing" and success. 10:1 on ink.

### Neutral
- **Ink** (#0B0B0C): page background.
- **Graphite** (#16161A): code blocks and raised panels.
- **Graphite Lifted** (#22222A): inline code background.
- **Bone** (#EDEAE3): text, at opacities from 100 down to 55 for secondary copy.
- **Ash** (#8B8880): meta rows and counters.

### Named Rules
**The Ash Floor Rule.** Secondary text is `ash` or `bone` at 55% or more, never `ash` at reduced opacity (ash at 60% measured 2.7:1; ash is 5.6:1, bone at 55% is 5.4:1).

**The One Ember Rule (proposed).** Ember appears only where something can be acted on or has been fixed; it never decorates.

## Typography

**Display Font:** Clash Display (500, 600), fallback Satoshi
**Body Font:** Satoshi (400, 500, 700)
**Accent Font:** Instrument Serif, italic
**Label/Mono Font:** JetBrains Mono

**Character:** a confident grotesk with one expressive serif word, which gives each headline a single point of voice.

### Hierarchy
- **Display** (600, `clamp(2.5rem, 7vw, 5.5rem)`, 1.05, tracking -0.03em): hero and 404 headlines.
- **Headline** (700, 1.875rem to 3rem, 1.05, tracking -0.03em): section headings.
- **Title** (600, 1.25rem to 1.5rem, tracking -0.02em): article subheadings.
- **Body** (400, 1.0625rem, 1.75): article text, at 70% bone.
- **Label** (mono, 10px, 0.22em, uppercase): section index and meta rows.

**Hand-made layer.** The site is polished, so a few things are deliberately drawn by hand: a wobbly ember marker line under one word and short notes in a handwriting face (Caveat, `font-hand`) with a hand-drawn arrow, like margin notes from whoever built it. Components are `MarkerUnderline` and `HandNote` in `components/ui/HandNote.js`. The lines draw themselves on once, and are static with reduced motion.

### Named Rules
**The Margin Note Rule.** The hand-made layer is the site's most loved signature (Enzo, 2026-12-01), so it appears on every page, at the moments where a person would scribble: a greeting by the portrait, a pointer to the mascot, a nudge beside the call to action, a thank-you at the end of an article. A few per page at most, one per screen, never on body text or inside forms, never a fact the page does not state elsewhere. Notes are short, a little funny, and in the language of the page. Strokes draw when they scroll into view.

**The One Serif Word Rule.** At most one accent word per headline, always through `withAccent`.

## Layout

Single container, `max-w-7xl`, with side padding 16px, 24px from 640px and 32px from 1024px. Breakpoints are `largemobile` 640, `tablet` 768, `laptop` 1024, `desktop` 1280, `wide` 1536, `ultrawide` 1920 and `4k` 2560. Sections share a heading pattern: mono index and label with a hairline, then the headline, then a lead paragraph. There is a mobile tab bar. The mascot sits bottom-left on phones and bottom-right from 768px up, over the hero background.

Vertical rhythm has three roles in `globals.css`: `page-top` (clears the fixed header on inner pages), `section` (separates stacked sections) and `section-tail` (closes a page before the footer). The hero, the pinned Practice sequence, the scroll statement and the footer set their own padding on purpose, because they are immersive or pinned.

## Elevation & Depth

Mostly flat: depth comes from tonal layers (ink, graphite, graphite lifted) and 1px bone hairlines at 6 to 10% opacity. Buttons carry soft shadows. The hero adds a three.js grid distortion and a film grain overlay.

## Shapes

Buttons are pills (`rounded-full`), cards, panels, images and code blocks are 16px (`rounded-2xl`; the closing call to action is `rounded-3xl`), inline code is 6px. The chat and the mascot bubble still use `rounded-lg` and `rounded-xl`; they are rebuilt in later steps. Hairline borders and 1px progress lines.

## Components

- **Button primary:** ember pill, ink text, 300 ms transition, scales to 1.02 on hover and 0.98 on press, wrapped in `MagneticButton` on the hero and closing call to action.
- **Section heading:** mono index, hairline, display headline, optional lead.
- **Mascot (`Fixer`):** layered 896x1200 poses, a level caption and a 1px ember progress line; talks in short lines, reacts to pokes and to the background breaking.
- **Chat (`EnzoIAChat`):** floating assistant on the home page.
- **Article prose (`prose-article`):** bone-on-ink reading style with ember links.

## Premium surfaces

Wherever something is rounded it must read as a made object, not a default box (Enzo's rule, 2026-12-01). One system in `globals.css`:
- `.surface` for cards, panels and bubbles: a vertical highlight, an inner top edge that catches the light, a dark lower edge, a 1px hairline, a deep soft shadow that seats it on the page, 8% grain, and a squircle corner (`corner-shape: squircle`, continuous curvature) where the browser supports it, with a plain radius as fallback. Radius is `--surface-radius`.
- `.surface-interactive` adds the ember heat on hover (rim, glow, 2px lift); `.surface-bubble` is the small-radius variant for speech bubbles and banners.
- `.field` for inputs: carved into the surface with an inner shadow, not drawn on top.
- `.cta` (ember button) and `.cta-ghost` (outline button): a lit top edge, a weighted bottom, press moves it 1px down. Buttons stay pills; the squircle is for surfaces.
- Never a bare `rounded-* border bg-*` box, never a pill with a dot, never rounded chips.

## Do's and Don'ts

### Do
- Keep every visible string in both languages.
- Honour `prefers-reduced-motion` with a parallel design, not just an off switch.
- Give each mascot form its own motion and gestures.

### Don't
- Don't add a second accent colour.
- Don't use gradient text, glass cards, identical card grids or purple gradients.
- Don't add eyebrow labels above headings; the current mono index pattern is a known violation to be replaced in the audit step.
- Don't copy the same cursor, curtain and magnetic pattern into new places without checking it earns its place.
