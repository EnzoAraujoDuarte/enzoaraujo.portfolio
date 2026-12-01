# enzoaraujo.portfolio

## What this is

My personal portfolio ([enzoaraujo.site](https://enzoaraujo.site)): a bilingual site with a blog, plus EnzoIA, a chat that answers questions about my career. A monorepo with the site in `frontend/` and the chat service in `backend/`. [README.md](README.md) has the layout, the environment variables, and the deploy.

## Stack

- `frontend/`: Next.js 14 (pages router), React 18, Tailwind CSS 3, GSAP and Lenis, three.js. Deployed on Vercel.
- `backend/`: Python 3.11, FastAPI, LangGraph, Groq. Deployed on Fly.io.
- There are no automated tests yet.

## Commands

- Lint the site (must pass before a task is done): `cd frontend && npm run lint`
- Build the site (must pass before a task is done): `cd frontend && npm run build`
- Run the site: `cd frontend && npm run dev`
- Run the backend: `cd backend && python run.py`

## Conventions

- **Two languages, always.** Every visible string goes in `frontend/locales/translations.js` in both `pt-BR` and `en-US`, and every blog article needs both `<slug>.pt-BR.md` and `<slug>.en-US.md`. The locale comes from Next's i18n routing, never from client state.
- **Career facts live in more than one place.** EnzoIA answers only from `backend/src/profile.py`, while the site shows the same facts from `frontend/components/about/data.js` and the locales. Change one, check the others.
- **The backend keeps state in memory on purpose.** One machine that sleeps between conversations, so a restart resets threads and rate-limit counters. Don't add a database for it without a reason that exists today.
- **Never put secrets in the repo.** Keys go in `frontend/.env.local` and `backend/.env`, which git ignores.
- **Motion respects the visitor.** Anything animated has to honour `prefers-reduced-motion`, and the heavy effects must not stop the page from working on a phone.
- **Keep the repo tidy.** A change deletes what it makes dead: unused components, images, dependencies, and docs. The READMEs describe what exists, not what existed.

## Git

- Never commit to `main`. Each change gets its own branch named `<type>/<description>` and a pull request, with one purpose per branch.
- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`.
- Commits follow Conventional Commits in English: `<type>(<scope>): <description>`, imperative and lowercase, with no final period. Each commit builds on its own.
- The pull request title uses the same format. The description says what changes, what problem it solves, and what was actually run. Use [`.github/pull_request_template.md`](.github/pull_request_template.md).
- The full rules are in `rules/core/` of my personal coding tools. `claude-personal` turns them on for a project.
