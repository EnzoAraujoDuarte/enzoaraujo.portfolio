# Frontend

The Next.js site. See the [root README](../README.md) for how it fits with the backend, the environment variables, and the deploy.

## Stack

- Next.js 14, pages router
- Tailwind CSS 3
- GSAP (with `@gsap/react`) and Lenis for motion and smooth scroll; framer-motion for a few interactive components
- three.js for the background effects
- Markdown blog: `gray-matter` and `marked`, read from `content/articles/`
- Vercel Analytics

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # must pass before a change is done
npm run build    # must pass before a change is done
npm start        # serve the production build
```

## Structure

```text
components/   UI by area: about, blog, chat, contact, effects, home, layout, ui
content/      blog articles, one file per language: <slug>.<locale>.md
fonts/        self-hosted Clash Display and Satoshi, loaded through lib/fonts.js
hooks/        shared React hooks
lib/          helpers: GSAP setup, motion presets, articles, backend URL, fonts, accent colour, main navigation links
locales/      the interface strings, in pt-BR and en-US
pages/        routes, the API routes under pages/api, and the sitemap
public/       static files and images
styles/       global CSS
utils/        date helpers
```

## Languages

The locale comes from Next's i18n routing (`pt-BR` is the default, `en-US` the other), and `useLanguage` reads it from the router. Every visible string lives in `locales/translations.js` in both languages, and every blog article needs one file per language.
