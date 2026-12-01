# Backend

The EnzoIA service: a FastAPI app that runs a LangGraph agent on Groq. See the [root README](../README.md) for how it fits with the frontend and for the environment variables.

## Run it locally

Python 3.11.

```bash
pip install -r requirements.txt
echo "GROQ_API_KEY=your_key" > .env
python run.py        # http://localhost:8001, reloads on change
```

`main.py` is a terminal version of the same agent: `python main.py`.

## Endpoints

| Method and path | What it does |
| --- | --- |
| `GET /health` | Health check, also used by Fly |
| `POST /threads` | Opens a conversation and returns its id |
| `GET /threads` | Lists the 50 most recent conversations |
| `GET /threads/{thread_id}` | Returns one conversation, or 404 |
| `POST /threads/{thread_id}/runs/stream` | Sends a message and streams the answer. Refuses with 429 past the rate limits |

## Structure

```text
api.py            the FastAPI app and its routes
main.py           terminal client for the agent
src/agent.py      the LangGraph agent and its system prompt
src/profile.py    the facts the agent may answer from
src/limits.py     message length, per-visitor rate and daily budget guards
src/state.py      the agent state
```

## Things to know

- All state is in memory: conversations and rate-limit counters reset when the machine restarts. That is deliberate, because the app runs as one machine that sleeps between conversations (see the note in `src/limits.py`).
- The agent answers only from `src/profile.py`. A change to my career facts starts there.

## Deploy

`fly deploy` from this folder. [`fly.toml`](fly.toml) names the app and the [`Dockerfile`](Dockerfile).
