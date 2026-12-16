# Tests

Run everything: `npm test` (Vitest). CI also runs lint, type-check and build. **57 automated tests** in 6 files.

## tests/engine.test.ts: cost engine and formatting (25)
| # | Covers |
|---|---|
| 1 | Baseline cost equals a hand-computed value (Opus 5.5, 1000 requests = $14.00). |
| 2 | "Must stay frontier" only recommends tier-1 models and never routes. |
| 3 | **No double counting:** step savings telescope exactly to `current - withMeterline`, and each step's `costAfter` is the previous one minus its own saving. |
| 4 | Caching is priced on the **recommended** model, using its own cache prices, and is smaller than the naive saving on the replaced model. |
| 5 | Batch savings scale with the batchable share (0%, 50%, 100%). |
| 6 | The 20% committed discount applies once, last, on the remaining spend. |
| 7 | Provider rules: Groq batch does not stack with cache; Anthropic's does. |
| 8 | An already-cheapest setup gets no invented savings and lands in the "low" band. |
| 9 | Report totals equal the sum of the lines, and the per-lever chart sums to total savings. |
| 10 | Invariants sweep across all models × 6 tasks × 3 quality asks: steps telescope, no negative savings, spend never rises. |
| 11 | A wasteful high-volume setup lands in the "high" (Meterline) band. |
| 12 | Carbon-vs-Opus: Gemini 4 Carbon is recommended over tied-list-price Opus 5.5 when caching lowers post-lever cost. |
| 13 | Tie-breaking: current provider wins cost ties, and staying put wins when switching saves under 0.5%. |
| 14 | `topOptions` holds up to 3 rows with the recommended model first, including higher-cost qualifying options and the current model. |
| 15 | `minCacheTokens` blocks caching on short prompts (200 tokens at 0.5 share) and allows 5,000-token prefixes. |
| 16 | Long-context rate cards: Claude Haiku 5.5 applies $0.50/$2.50 strictly above 100K input tokens and base rates at/below 100K. |
| 17 | Routing prefers same-provider targets and sets `routingCrossProvider` + warning note when cross-provider routing is required. |
| 18 | Efficient high-spend setup ($18,000/mo frontier Opus 5.5) flags `isSelfServeEfficient` while keeping `"high"` band. |
| 19 | `money()` formats `$0`, `<$0.01`, `$9.50`, `$10`, `$2,552`, and negative values consistently. |
| 20 | Prefix exactly at `minCacheTokens` caches while `minCacheTokens - 1` does not (one model per provider), and assumed-minimum blocking emits a line note. |
| 21 | Gemini 4 Hydrogen eligibility and cost for `good_enough` chat at 1,800-token vs 5,000-token prefix. |
| 22 | Below-quality current model (Haiku 5.5 + frontier + agentic) avoids calling the setup efficient or prefix-cache-only, avoids repeating the below-quality note, surfaces cheapest qualifying models first, and keeps steps >= 0. |
| 23 | Gemini 4 trailing 2,050-token window reduces agentic caching vs chat while keeping `minCacheTokens` check on `rawPrefix`, emits trailing-window and opportunistic-caching notes, and starts Gemini Carbon from auto-cached spend today. |
| 24 | Options-table trade-off text compares against levered current cost, notes minimum-floor cache skips, and only says `"same monthly cost"` when displayed costs match. |
| 25 | 3-line caching control workload (`GPT-6.3 Astra`, `GPT-6 Luna`, `Claude Opus 5.5`) verifies OpenAI auto-cached `Spend today`, zero invented caching savings on auto-cached models, explicit Claude caching credit, and exact headline totals (`$12,921` → `$9,921`, `$36,000`/yr). |

## tests/intake-validation.test.ts: LLM output validation (10)
Accepts fenced JSON; rejects non-JSON; rejects invalid enum; rejects out-of-range numbers; keeps good lines and drops bad siblings with a warning; replaces an unknown model id and marks it inferred; rejects empty `lines`; strips `"label"` from `inferred`; always flags `inputTokens`, `outputTokens`, `prefixShare`, and `batchShare` in `inferred` while preserving model flags; verifies strict `batchShare` / `prefixShare` prompt wording in `buildSystemPrompt()`.

## tests/report-page.test.tsx: results page, chart, and share cards (8)
Renders headline numbers, breakdown, top options (`Monthly (before routing)`), certainty note, unrounded-totals assumption, and chart; promotes Meterline over $1,000/month without claiming gateway routing extra; shows honest "already efficient" wording for $18,000/month frontier Opus; stays honest for tiny setups; renders exactly one lead form across `high`, `medium`, `low`, and `efficient` bands; renders `"not applied"` in `LeverChart` for zero levers; keeps PII out of the report; renders valid PNG share cards (`opengraph-image`) across `high`, `efficient`, `low`, and `missing` reports.

## tests/schema.test.ts: form workload schema validation (5)
Accepts a valid workload; rejects an unknown model id; rejects shares outside 0–1; rejects zero requests or zero input tokens; rejects empty workloads and workloads above `LIMITS.maxLines`.

## tests/form-storage.test.ts: localStorage restore and form error labels (5)
Returns empty defaults for damaged or non-object JSON; drops lines with unknown model ids while keeping valid siblings; preserves half-typed lines and defaults missing `inferred`; clamps lines to `LIMITS.maxLines` and drops bad shares; formats Zod validation errors using UI field labels (`Requests per month`, `Avg input tokens / request`, `Workloads`) instead of raw property names.

## tests/registry.test.ts: registry and spend cap (4)
At least six providers, each with an official HTTPS pricing URL; sane price relationships (cache read ≤ input, batch ≤ list); every cached model has a positive `minCacheTokens` and `longContext` rates are `>=` base rates; a worst-case LLM call costs under a cent and the daily cap can never exceed $4.50.

## Not automated (verify by hand)
Neon writes, Resend delivery, and Upstash rate limiting need live production credentials. The live Gemini intake battery is run via `scripts/intake-battery.ts`.
