# PostHog side (compose project B) — Phase 2 / 2.5 / 4

This folder holds the overrides to run PostHog's **hobby** stack next to the sample app.

> ⚠️ Reminder from the plan: hobby is designed for **< ~300k events/month**. At the plan's
> 1–10M target you are running 3–30× beyond supported scale — fine for a POC, but tune it and
> plan to break ClickHouse out later.

## Option A — quick local PostHog (evaluate the stack)

```bash
# 1. get the hobby compose (the deploy-hobby script does this on a server;
#    locally you can pull the repo's compose file)
git clone --depth 1 https://github.com/PostHog/posthog.git posthog-src
cd posthog-src

# 2. copy our override next to the hobby compose
cp ../docker-compose.override.yml .

# 3. bring it up with both files (applies resource limits + Caddy on :8080)
docker compose -f docker-compose.hobby.yml -f docker-compose.override.yml up -d

# 4. first boot takes 5–10 min (Kafka must elect a controller + create topics).
#    then PostHog is on http://localhost:8080  (via our override)
```

Create the first admin user at http://localhost:8080, then grab the **Project API Key**
(Project Settings → API Keys) and put it in `../.env` as `POSTHOG_PROJECT_API_KEY`.

To route it through the central proxy as `analytics.localhost` (Phase 2.5), add to your hosts file:

```text
127.0.0.1  analytics.localhost
```

…and set in `../.env`: `POSTHOG_HOST=http://analytics.localhost:8088`

## Option B — PostHog Cloud (fastest, no heavy stack)

Skip running the stack entirely: sign up at https://us.posthog.com (1M events/mo free),
copy the Project API Key into `../.env`, and set `POSTHOG_HOST=https://us.i.posthog.com`.
The sample app works identically — this is the recommended path just to see the POC flow.

## The server-side deploy (what the plan actually prescribes)

On the real AWS EC2 you would run the one-liner instead of cloning:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/PostHog/posthog/HEAD/bin/deploy-hobby)"
# prompts for: domain + release tag (no email). Then apply the override above.
```
