# enzoaraujo.portfolio

Source of [enzoaraujo.site](https://enzoaraujo.site): a bilingual (pt-BR and en-US) portfolio with a blog and EnzoIA, a chat that answers questions about my career in the first person.

## Layout

| Folder | What it is | Runs on |
| --- | --- | --- |
| [`frontend/`](frontend/) | Next.js 14 site (pages router), Tailwind CSS, GSAP and Lenis for motion, three.js for the background effects | Vercel |
| [`backend/`](backend/) | FastAPI service that runs the EnzoIA agent (LangGraph and Groq) | Fly.io |
| [`tools/fixer-assets/`](tools/fixer-assets/) | Python script that turns a generated picture of the mascot into a pose image for the hero | local only |
| `refs/` | Reference images used to generate artwork. Git ignores it and it is not shipped | local only |

## How the pieces talk

```text
browser ── /api/threads/*  (Next API route) ──▶ backend /threads/*   ← EnzoIA chat, streamed
browser ── /api/contact    (Next API route) ──▶ Resend               ← contact form
```

The browser never calls the backend directly. The Next API routes forward the request and the visitor's IP (`x-forwarded-for`), because the backend rate-limits per visitor.

## Run it locally

Node 18.17 or later (Next.js 14) and Python 3.11.

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
```

```bash
cd backend
pip install -r requirements.txt
python run.py      # http://localhost:8001
```

## Environment variables

| Variable | Where | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_BACKEND_URL` | frontend | for the chat | Backend base URL. Defaults to `http://localhost:8001` |
| `RESEND_API_KEY` | frontend (server only) | for the contact form | Sends the contact email through Resend |
| `GROQ_API_KEY` | backend | yes | Groq API key for the chat model |
| `GROQ_MODEL` | backend | no | Model id. Defaults to `openai/gpt-oss-120b` |
| `ALLOW_ORIGINS` | backend | no | Comma-separated CORS origins. Defaults to `*` |
| `PORT` | backend | no | Port to listen on. Defaults to `8001` |

Put local values in `frontend/.env.local` and `backend/.env`. Git ignores both.

## Deploy

- **Frontend:** Vercel builds it with [`frontend/vercel.json`](frontend/vercel.json).
- **Backend:** `cd backend && fly deploy`. [`backend/fly.toml`](backend/fly.toml) names the app and the Dockerfile. The machine sleeps between conversations, so the first message after a pause is slow.

## Working on it

[`AGENTS.md`](AGENTS.md) has the commands that must pass and the conventions for this repo. Branches, commits, and pull requests follow the rules in my personal coding tools: `<type>/<description>` branches, Conventional Commits, one purpose per pull request.

## Share pictures

Each page and article has its own 1200x630 picture for when a link is shared, in both languages: `frontend/public/share/<page>.<locale>.png`. They are drawn by a script from the site's own titles, fonts and mascot, and committed, so a deploy draws nothing. After changing a title or adding an article, run `cd frontend && npm run share-images` and commit the result.
