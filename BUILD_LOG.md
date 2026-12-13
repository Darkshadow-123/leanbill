# Build log

## Day 1 — 2026-12-12
**Hours worked:** 3
**Shipped today:** Next.js/TypeScript/ESLint/Vitest scaffold, domain types, site URL helper, verified 6-provider model registry (`PRICING_SOURCES.md`), quality tiers (`MODEL_TIERS.md`), registry unit tests, dark minimal layout, and CI workflow.
**Learned:** Needed `--env-file-if-exists` for `tsx` and verified Neon DNS resolution behavior against `1.1.1.1`.
**Stuck on:** Default DNS failed to resolve `api.c-9.us-east-2.aws.neon.tech` until tested with `1.1.1.1`.
**Tomorrow:** Deterministic cost engine, savings bands, and unit tests.

## Day 2 — 2026-12-13
**Hours worked:** 4
**Shipped today:** Deterministic cost engine with ordered levers (downgrade, caching, batch, routing, committed discount), savings bands, formatting helpers, engine tests, re-verified official prices, cache minimums (`minCacheTokensSource` / `minCacheTokensAssumed`), and long-context rate cards.
**Learned:** Adding verified cache minimums silently shifted recommendations until I traced it to Google's 4,096-token floor; tightening the "what would change this" note required comparing like-for-like longer prompts with routing included and adding a materiality gate (>=5% and >=$25/month).
**Stuck on:** DeepSeek does not publish a numeric minimum token floor and Groq publishes a 128–1,024 token range; kept both at conservative 1,024 (assumed) and added an explicit line note when assumed minimums decide an outcome.
**Tomorrow:** Workload form with persistence and the landing page.
