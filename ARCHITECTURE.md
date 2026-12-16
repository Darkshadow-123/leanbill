# Architecture

## System diagram

```mermaid
flowchart LR
  U[Visitor browser] -->|1. plain English| I[/api/intake/]
  I --> RL{Per-IP rate limit}
  RL -->|ok| CAP{Atomic spend reserve<br/>Redis Lua}
  CAP -->|reserved| G[Gemini 3.5 Flash-Lite<br/>JSON schema output]
  G --> V[Zod validation]
  V -->|valid lines| U
  RL -->|limited| FB[Manual form fallback]
  CAP -->|cap hit / no Redis| FB
  G -->|timeout / error| FB
  V -->|invalid| FB
  U -->|2. reviewed workload| R[/api/report/]
  R --> E[Cost engine<br/>pure TypeScript]
  E --> DB[(Neon Postgres<br/>reports)]
  DB --> P[/r/id page + OG image/]
  P -->|3. email after results| L[/api/lead/]
  L --> DB2[(Neon: leads)]
  L --> M[Resend email]
```

## Data flow: plain English to report
1. The visitor types a description (max 1,200 characters, enforced in the browser and on the server).
2. `/api/intake` checks the per-IP limit, reserves worst-case spend atomically in Redis, calls Gemini with a response schema, and validates the reply with Zod line by line.
3. The browser shows the lines in the editable form. Fields the model guessed carry an "estimated" badge that disappears when the user edits them. **No cost has been computed yet.**
4. The user confirms; `/api/report` re-validates the inputs, runs the engine **on the server**, stores an immutable snapshot (inputs, results, engine version) and returns a short random id.
5. `/r/[id]` renders the snapshot. The OG image reads the same row. Email is requested only here; it goes to a separate `leads` table.

## Why this stack
- **Next.js (App Router) + TypeScript:** Deploys cleanly to Vercel and handles pages, API routes, server-rendered reports, and dynamic OG images in one codebase. Server components render `/r/[id]` and its lever chart without shipping a client chart library.
- **Plain CSS, no UI kit:** Zero CSS runtime or component-library JS overhead, keeping mobile Lighthouse scores predictable with a minimal dark interface.
- **Neon Postgres over HTTP:** Relational fit (`reports`, `leads`, unique idempotency constraint) with HTTP queries that avoid serverless connection-pool exhaustion.
- **Upstash Redis:** Enables atomic check-and-increment Lua scripts for the daily spend cap and sliding-window rate limits over REST, with no persistent TCP connections.
- **Rejected alternatives:** Background job queues (BullMQ), WebSockets, and a persistent Express server add long-running infrastructure that none of these request/response flows need.

## Keeping LLM cost and latency bounded
| Control | Value | If it trips |
|---|---|---|
| Input length | 1,200 chars (client + server) | 400, manual form |
| Output cap | `maxOutputTokens` 2,000 (also caps hidden thinking) | truncated JSON fails validation, manual form |
| Timeout | 15 s abort (`TIMEOUT_MS` in `lib/intake.ts`; `maxDuration = 25` on `/api/intake`) | manual form |
| Per-IP rate limit | 5 intake calls / 10 min (sliding window) | 429, manual form |
| **Daily spend cap** | default $2, hard-clamped at $4.50 | 429, manual form |
| Cheap model | Flash-Lite, temperature 0 | n/a |

**The spend cap** reserves the worst-case cost (max input + max output at list price, about 0.5 cents) with one atomic Lua script *before* each call, then refunds the unused part from real token usage. Two concurrent requests can never both slip under the cap. Without Redis in production it **fails closed** (AI off). At the default cap, worst-case exposure is $2/day, well under the $5 rule. The LLM key must also be a dedicated key with a provider-side budget alert as a second line of defence.

Latency: the intake call is the only slow step (typically 2 to 9 s in live Gemini tests, capped at 15 s); the engine and database are single-digit milliseconds. The home page is static.

## Cost engine (deterministic)
Fixed lever order: **model downgrade → caching → batch → routing → committed discount.** Each saving is `cost before − cost after`, so savings telescope and cannot double count. The model is picked by its cost *after* caching and batch, so caching is never credited on a model being replaced. See `lib/engine.ts` (heavily commented) and `TESTS.md`.

## Handling 10,000 reports a day
Today a report is one engine call (microseconds) and one insert, so 10k/day (~0.1 per second) fits the current design. What would change first:
1. **Abuse, not load:** add Turnstile/hCaptcha on report creation and move rate limits to a WAF; 20 reports/hour/IP is too generous at scale.
2. **Intake cost:** at 10k reports, even a small share using AI hits the $2 cap early in the day. Cache intake results by a hash of the normalised description, raise the cap deliberately, and queue overflow.
3. **Database:** add a retention policy for old reports, partition by month, and put read replicas or edge caching in front of `/r/[id]` (snapshots are immutable, so they cache perfectly).
4. **OG images:** pre-render on report creation and store in object storage instead of rendering per crawler hit.
5. **Email:** move sending to a queue with retries and a bounce/complaint webhook.
6. **Price freshness:** move prices from code to a versioned table with a scheduled check, so a price change does not need a deploy.

## Known limits
- Prices are a snapshot in code; they will go stale (see `PRICING_SOURCES.md`).
- Tiers are judgment calls (see `MODEL_TIERS.md`); routing shares are assumptions.
- The model catalogue covers text-LLM APIs and steady-state request counts: it does not price specialized OCR/vision models (`GLM-OCR`, self-hosted `GLiNER`), confidence-based fallback cascades, or retry multipliers (`40×` timeout loops).
- "Spend today" already credits automatic caching on OpenAI GPT-6, Gemini 4, DeepSeek, and Groq (when prefix length meets the minimum), assuming the shared prefix achieves 90% cache hits in production; explicit-caching providers start from list price.
- Live integrations with Gemini (`scripts/intake-battery.ts`, `/api/intake`), Neon Postgres (`npm run db:migrate`, `/api/report`, `/r/[id]`, `/api/lead`), Upstash Redis spend reservation, and Resend email delivery have been exercised with real credentials; explicit cap-exhaustion (`LLM_DAILY_CAP_USD=0.01`) and `429` burst rate-limit threshold tests remain in the manual verification checklist (`README.md`).
