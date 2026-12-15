# Build log

## Day 1 — 2026-12-12
**Hours worked:** 3
**Shipped today:** Next.js/TypeScript/ESLint/Vitest scaffold, domain types, site URL helper, verified 6-provider model registry (`PRICING_SOURCES.md`), quality tiers (`MODEL_TIERS.md`), registry unit tests, dark minimal layout, and CI workflow.
**Learned:** Needed `--env-file-if-exists` for `tsx` and verified Neon DNS resolution behavior against `1.1.1.1`.
**Stuck on:** Default DNS failed to resolve `api.c-9.us-east-2.aws.neon.tech` until tested with `1.1.1.1`.
**Tomorrow:** Deterministic cost engine, savings bands, and unit tests.

## Day 2 — 2026-12-13
**Hours worked:** 4
**Shipped today:** Deterministic cost engine with ordered levers (downgrade, caching, batch, routing, committed discount), savings bands, formatting helpers and engine tests. Re-checked prices and added cache minimums and long-context rates. Fixed overstated spend on models that cache automatically, added Gemini 4's full-price trailing window, and stopped keeping a below-quality model without saying so. Removed a "what would change this" note that gave misleading advice. I used AI to write much of the code and checked results in the browser.
**Learned:** Cache rules change recommendations as much as token prices do. If a model already caches automatically, "add caching" is not a new saving, and my headline was about 3x too high in one test.
**Stuck on:** DeepSeek publishes no numeric cache minimum and Groq gives a 128–1,024 token range, so I assumed 1,024 for both and marked it as assumed.
**Tomorrow:** Workload form with persistence, landing page, and first deploy.

## Day 3 — 2026-12-14
**Hours worked:** 3
**Shipped today:** Zod input schemas and bounds (`lib/schema.ts`, `tests/schema.test.ts`), editable workload line form (`LineEditor`), calculator with `localStorage` persistence and intake/calculate UI (`Calculator`), lenient form-storage parsing and UI field-label validation errors (`lib/form-storage.ts`, `tests/form-storage.test.ts`), landing page (`app/page.tsx`) aligned with `LANDING_COPY.md`, and landing copy with placeholder quotes clearly marked as mocked.
**Learned:** Restoring saved `localStorage` needs looser number validation than form submission so half-typed edits survive a reload, while damaged JSON, over-limit arrays, or unknown model IDs still drop cleanly. Gating persistence behind a `hydrated` flag avoids overwriting saved inputs on mount and prevents hydration mismatches.
**Stuck on:** The AI helper and calculate buttons wire into `/api/intake` and `/api/report`, which are not committed yet, so end-to-end submission and deploy wait on the backend routes and database.
**Tomorrow:** Database persistence, AI intake and report API routes, shareable report page, rate limiting, and first deploy.

## Day 4 — 2026-12-15
**Hours worked:** 3
**Shipped today:** Upstash Redis fail-closed client (`lib/redis.ts`), atomic Lua daily spend cap (`lib/spend-cap.ts`), per-IP rate limiting (`lib/rate-limit.ts`), JSON body-size guard (`lib/http.ts`), Gemini intake with Zod validation and manual-form fallback (`lib/intake.ts`), `/api/intake` route (`app/api/intake/route.ts`), intake output tests (`tests/intake-validation.test.ts`), restored spend-cap bounds test (`tests/registry.test.ts`), and `PROMPTS.md` updated with rotated-key live battery results.
**Learned:** Re-running `scripts/intake-battery.ts` against `gemini-3.5-flash-lite` showed `6.8s–9.1s` latencies, one `9.1s` timeout on `08_non_english_spanish`, 9 burst API errors (`6/16` succeeded), and missing `"inferred"` flags on mapped models or word-converted tokens (`01_brief_example`, `11_daily_rate_and_words`), plus `"hello??"` hallucinating a line when not blocked by the `10`-char request minimum. Strict Zod validation, fail-closed spend reservation, and manual-form fallback protect the UX regardless of prompt slips or upstream limits.
**Stuck on:** Sequential burst calls in `scripts/intake-battery.ts` hit upstream API errors on 9/16 cases and hovered near the 9s timeout cap; still need to test single interactive requests in the browser cleanly outside a burst and follow up on customer conversations.
**Tomorrow:** Neon Postgres schema and migration, `/api/report` and `/api/lead` routes, shareable `/r/[id]` results page, Open Graph card images, and GTM/unit-economics docs.
