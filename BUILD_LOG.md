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
