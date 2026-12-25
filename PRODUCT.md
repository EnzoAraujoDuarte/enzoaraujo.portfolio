# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyone who lands on the site, from recruiters and engineering leads to people who run online stores, other developers and anyone who followed a LinkedIn link. They are not applying through it: they are looking at it. The site first has to make a visitor stop and ask who made it. Those who stay are the ones who then message Enzo or ask for his services. Visitors read pt-BR or en-US; Enzo works from Brazil for a New York company, so a large share are international.

## Product Purpose

The personal portfolio of Enzo Araujo Duarte, a bilingual site with EnzoIA, a chat that answers about his career in the first person. It exists to be impressive on its own and to send attention to his LinkedIn, so people send proposals or ask for services. Success is the visitor wondering "who made this?" and then reaching out; the contact form, email and LinkedIn are the actions that count.

## Positioning

A specialist and problem-solving developer with experience across several areas of development: SAP/ABAP and data first, now Shopify, Laravel, React and Next.js in e-commerce. The site proves range by being well made itself. A neighbouring portfolio could copy the layout, but not a career that went from SAP to e-commerce, nor EnzoIA answering in his voice.

## Operating Context

- Static-feeling pages on Next.js 14 (pages router), deployed on Vercel at enzoaraujo.site. The chat service runs on Fly.io and sleeps between conversations.
- Two languages everywhere: pt-BR and en-US, chosen by Next's i18n routing.
- Heavy visual effects (three.js background, GSAP, custom cursor) must still work on a phone and honour reduced motion.
- Career facts live in `backend/src/profile.py` and in `frontend/components/about/data.js` and the locales; they must agree.
- Enzo is a contracted developer at 260 Sample Sale since April 2026, not an owner or partner.

## Capabilities and Constraints

- Pages: home, about, contact, 404, and the EnzoIA chat on the home page.
- There are no automated tests; `npm run lint` and `npm run build` must pass.
- No share images (og:image) exist yet.
- Undecided: whether the cursor, curtain and magnetic buttons stay; the baseline critique decides.

## Brand Commitments

- Name and tone: first person, direct, bilingual, with humour that never undermines the competence.
- The site stays simple: few pages, one clear path to contact. The mascot, the blog and the projects section were removed on 2026-12-02 to keep it that way; the mascot is back in one place only, the door to Career Brawl on the home page; the about page holds only the photo, work experience and education.
- The signature typographic move is one italic serif accent word inside a display headline (`*word*` through `withAccent`).
- Existing palette: ink, graphite, bone, ash and one ember accent.

## Evidence on Hand

- Real career data, a profile photo and the EnzoIA chat.
- Absent, never to be invented: client testimonials, metrics, awards and client logos beyond what `about/data.js` already states.

## Product Principles

1. Impress by craft, not by volume: the first seconds must make someone ask who made it.
2. The competence is Enzo's. Humour (the handwritten notes) sits next to serious work, never in place of it.
3. Every page has its own job and its own look; no generic portfolio pattern anywhere.
4. Motion is fluid and meaningful, interruptible, and quiet when the visitor asks for less.
5. Both languages are first-class; a string missing in one is a bug.

## Accessibility & Inclusion

Respect `prefers-reduced-motion` everywhere. Keep contrast and focus visible on the dark theme, and keep text readable on small screens. Screen readers get names for everything that is interactive.
