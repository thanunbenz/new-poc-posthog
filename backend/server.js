// POC backend — PostHog server-side integration (maps to Phase 5 of the deployment plan)
// - server-side capture()
// - server-side feature flag check
// - graceful shutdown flush
// Degrades gracefully: if PostHog is unreachable the app keeps working (events are just dropped).

import express from 'express'
import { PostHog } from 'posthog-node'

const {
  POSTHOG_HOST = 'https://us.i.posthog.com',
  POSTHOG_PROJECT_API_KEY = '',
  FEATURE_FLAG_KEY = 'new-dashboard',
  PORT = '3000',
} = process.env

const posthogEnabled = Boolean(POSTHOG_PROJECT_API_KEY)

// NOTE: hobby does NOT publish web on a host port, so `localhost:8000` won't work.
// In production co-hosting, set POSTHOG_HOST to the public domain (via the central
// front proxy) or attach this container to PostHog's shared docker network.
const client = posthogEnabled
  ? new PostHog(POSTHOG_PROJECT_API_KEY, {
      host: POSTHOG_HOST,
      flushAt: 1,        // POC: flush immediately so you see events fast
      flushInterval: 0,
    })
  : null

if (!posthogEnabled) {
  console.warn('[posthog] POSTHOG_PROJECT_API_KEY not set — running in no-op mode (events dropped).')
}

const app = express()
app.use(express.json())

// Frontend fetches this to init posthog-js without baking the key into static HTML (POC convenience).
app.get('/api/config', (_req, res) => {
  res.json({ posthogHost: POSTHOG_HOST, posthogKey: POSTHOG_PROJECT_API_KEY, enabled: posthogEnabled })
})

app.get('/api/health', (_req, res) => res.json({ ok: true, posthog: posthogEnabled }))

// Server-side event + feature flag (Phase 5 pattern)
app.post('/api/checkout', async (req, res) => {
  const distinctId = req.body?.userId || 'anonymous-poc-user'
  const amount = Number(req.body?.amount ?? 990)
  const plan = req.body?.plan || 'pro'

  let flagEnabled = false
  try {
    if (client) {
      client.capture({
        distinctId,
        event: 'subscription_charged',
        properties: { amount, plan, source: 'poc-backend' },
      })
      flagEnabled = await client.isFeatureEnabled(FEATURE_FLAG_KEY, distinctId) || false
    }
  } catch (err) {
    console.error('[posthog] capture/flag error:', err.message)
  }

  res.json({
    ok: true,
    charged: amount,
    plan,
    featureFlag: { key: FEATURE_FLAG_KEY, enabled: flagEnabled },
    note: posthogEnabled ? 'event sent to PostHog' : 'PostHog disabled (no API key)',
  })
})

const server = app.listen(Number(PORT), () => {
  console.log(`[poc-backend] listening on :${PORT} — PostHog host: ${POSTHOG_HOST}`)
})

// Graceful shutdown: flush pending events before exit (Phase 5 note)
async function shutdown() {
  console.log('[poc-backend] shutting down, flushing PostHog...')
  try { if (client) await client.shutdown() } catch {}
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 3000)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
