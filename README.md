# PostHog POC

Proof-of-concept following [DEPLOYMENT_PLAN.md](../DEPLOYMENT_PLAN.md) — demonstrates both **integrating the app with PostHog (Phase 5)** and the **deployment-side artifacts (Phase 1–4)**, kept in separate folders.

## What actually runs

| Part | Runs | Description |
|---|---|---|
| Sample app (frontend + backend + proxy) | ✅ `docker compose up` | Sample app that sends events to PostHog through the real SDK |
| PostHog stack | ⚙️ Separate (Cloud free tier or hobby self-hosted) | See [posthog/README.md](posthog/README.md) |

## Quick start (see results in ~2 min)

**Prerequisites:** Docker and git only — no Node needed (the backend builds inside Docker).

The fastest path is to point at the **PostHog Cloud free tier** (no need to run the heavy stack):

```bash
git clone https://github.com/thanunbenz/new_posthog_poc.git
cd new_posthog_poc
cp .env.example .env
# Sign up at https://us.posthog.com (free 1M events/mo) → copy the Project API Key (phc_...) into .env
docker compose up --build

# Open http://localhost:8088  and click the buttons
# Check the incoming events in PostHog → Activity
```

If you don't set an API key the app still runs (PostHog stays in no-op mode — events are dropped) so you can test the flow without PostHog.

## Structure & mapping to the plan

```text
poc/
├─ docker-compose.yml         # compose project A: app (proxy + backend)
├─ .env.example
├─ frontend/index.html        # Phase 5 — posthog-js (pageview, capture, identify)
├─ backend/                   # Phase 5 — posthog-node (server-side capture + feature flag)
│  ├─ server.js
│  ├─ package.json
│  └─ Dockerfile
├─ proxy/nginx.conf           # Phase 2.5 — central front proxy, route by hostname, X-Forwarded-Proto
└─ posthog/
   ├─ docker-compose.override.yml  # Phase 4.6 (mem_limit/cpus) + Phase 2.5 (Caddy → :8080)
   └─ README.md               # Phase 2 — bring up hobby / Cloud
```

## What this POC proves (per the plan's findings)

- **Decoupled at the code level** — the app talks to PostHog only through the SDK + the `POSTHOG_HOST` env var; the host can change without touching any logic
- **Backend does not use `localhost:8000`** — it uses `POSTHOG_HOST` (domain / shared network) per the corrected finding
- **Central front proxy** routes `app.` / `analytics.`, resolving the port 80/443 clash
- **Resource limits use `mem_limit`/`cpus`** (not `deploy.resources`, which is Swarm-only)

## Stop / clean up

```bash
docker compose down
```

> ⚠️ This POC uses HTTP on :8088 for simplicity — the production setup per the plan uses 443 + certbot at the front proxy.
