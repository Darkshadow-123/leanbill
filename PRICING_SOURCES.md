# Pricing sources

Every price in `lib/models.ts` comes directly from the provider's official documentation. All prices are **USD per 1M tokens**.
Re-verified on **2026-12-13** by fetching every provider page listed below.
Prices change often: I bump `ENGINE_VERSION` whenever a price or tier changes so shared reports remain tied to the prices they used.

Conventions: "cache read" = input served from the prompt cache; "cache write" = storing a prefix.
Where a provider has no separate write fee, writes are billed as normal input.

## OpenAI
Sources:
- Pricing: https://developers.openai.com/api/docs/pricing (Standard & Batch, short-context ≤272K and long-context >272K) — checked 2026-12-13
- Prompt caching minimum: https://developers.openai.com/api/docs/guides/prompt-caching (automatic caching; minimum cacheable prefix: 1,024 visible input tokens for GPT-5.6 and later) — checked 2026-12-13

Rows:
- `gpt-6.3-astra`: short-context input $8.00 / output $40.00 / cache read $0.40 / 30m write $10.00; batch $4.00 / $20.00 / $0.20 / $5.00. Long-context (>272K): input $16.00 / output $60.00 / cache read $0.80 / 30m write $20.00; batch $8.00 / $30.00 / $0.40 / $10.00. `minCacheTokens`: 1,024.
- `gpt-6.2-sol`: short-context input $2.00 / output $10.00 / cache read $0.10 / 30m write $2.50; batch $1.00 / $5.00 / $0.05 / $1.25. Long-context (>272K): input $4.00 / output $15.00 / cache read $0.20 / 30m write $5.00; batch $2.00 / $7.50 / $0.10 / $2.50. `minCacheTokens`: 1,024.
- `gpt-6-luna`: short-context input $0.10 / output $0.50 / cache read $0.01 / 30m write $0.125; batch $0.05 / $0.25 / $0.005 / $0.0625. Long-context (>272K): input $0.20 / output $0.75 / cache read $0.02 / 30m write $0.25; batch $0.10 / $0.375 / $0.01 / $0.125. `minCacheTokens`: 1,024.
- Caveat: I use the default 30-minute write price (1.25x); a 12-hour write option also exists at 2.5x.

## Anthropic
Sources:
- Pricing: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-13
- Fable 5.2 overview: https://platform.claude.com/docs/en/models/fable-5-2/overview (generally available on Claude API) — checked 2026-12-13
- Prompt caching minimum: https://platform.claude.com/docs/en/build-with-claude/prompt-caching (512-token minimum for all active Claude 5.2 / 5.5 models) — checked 2026-12-13

Rows:
- `claude-fable-5-2`: input $8.00 / output $40.00; 5m write $10.00 / cache read $0.20 (0.025x); batch $4.00 / $20.00 / $0.10 / $5.00. `minCacheTokens`: 512.
- `claude-opus-5-5`: input $4.00 / output $20.00; 5m write $5.00 / cache read $0.20 (0.05x); batch $2.00 / $10.00 / $0.10 / $2.50. `minCacheTokens`: 512.
- `claude-sonnet-5-5`: input $2.00 / output $10.00; 5m write $2.50 / cache read $0.10 (0.05x); batch $1.00 / $5.00 / $0.05 / $1.25. `minCacheTokens`: 512.
- `claude-haiku-5-5`: ≤100K input $0.10 / output $0.50 / 5m write $0.125 / cache read $0.01; batch $0.05 / $0.25 / $0.005 / $0.0625. >100K: input $0.50 / output $2.50 / 5m write $0.625 / cache read $0.05; batch $0.25 / $1.25 / $0.025 / $0.3125. `minCacheTokens`: 512.
- Batch: 50% off, and Anthropic's pricing docs confirm cache multipliers stack with the Batch API discount.

## Google (Gemini API, paid tier, Standard)
Sources:
- Pricing: https://ai.google.dev/gemini-api/docs/pricing (redirects to https://aistudio.google.com/docs/pricing) — checked 2026-12-13
- Context caching: https://aistudio.google.com/docs/caching (4,096-token minimum input floor for all Gemini 3 and Gemini 4 models; Gemini 4 re-computes a trailing 2,050-token window on multi-turn/agent turns when follow-ups add fewer than 2,050 tokens) — checked 2026-12-13

Rows:
- `gemini-4-carbon`: input $4.00 / output $20.00; cache $0.20 (implicit only); batch $2.00 / $10.00, cache $0.10. `minCacheTokens`: 4,096.
- `gemini-4-hydrogen`: input $1.50 / output $7.50; cache $0.075 (implicit only); batch $0.75 / $3.75, cache $0.0375. `minCacheTokens`: 4,096.
- `gemini-3.5-flash-lite`: input $0.30 / output $2.50; cache $0.03 (+$1.00 / 1M tokens / hour storage, not modelled); batch $0.15 / $1.25, cache $0.015. `minCacheTokens`: 4,096.
- Caveat: Google announced that from 2027-01-12 cache writes on Gemini 4 models cost 1.25x base input. Not yet modelled.

## Mistral
Sources:
- Pricing: https://docs.mistral.ai/inference/pricing — checked 2026-12-13
- Batch processing: https://docs.mistral.ai/inference/batch-processing (50% discount for all models) — checked 2026-12-13
- Prompt caching: https://docs.mistral.ai/inference/conversations/advanced/prompt-caching (64-token cache blocks; prompts under 64 tokens do not hit cache) — checked 2026-12-13

Rows:
- `mistral-large-4`: input $0.70 / output $2.10; cached input $0.07; batch $0.35 / $1.05 (`stacksWithCache: false`, conservative since batch/cache stacking is not documented). `minCacheTokens`: 64.
- `mistral-small-4`: input $0.15 / output $0.60; no cached price listed; batch $0.075 / $0.30.
- `ministral-3-3b`: input $0.10 / output $0.10; no cached price listed; batch $0.05 / $0.05.
- Note: Mistral's current pricing page lists no `Mistral Medium 3.5` model (it lists reasoning `Magistral Medium` at $2/$5).

## DeepSeek
Sources:
- Pricing: https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-13
- Context caching: https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-13

DeepSeek lists only two models, with peak and off-peak rates. I use **peak** (the higher rate) to stay conservative; off-peak is half.
- `deepseek-v4-pro` (peak): cache miss $1.32 / cache hit $0.044 / output $3.96. `minCacheTokens`: 1,024 (assumed; `kv_cache` describes fixed token intervals without publishing a numeric minimum).
- `deepseek-flash`, V4.1 Flash (peak): cache miss $0.30 / cache hit $0.006 / output $1.20. `minCacheTokens`: 1,024 (assumed).
- No batch pricing is published or applied.

## Groq (open-weight models)
Sources:
- Models & pricing: https://console.groq.com/docs/models — checked 2026-12-13
- Prompt caching: https://console.groq.com/docs/prompt-caching (automatic, 50% off cached input, supported on `gpt-oss-120b` and `gpt-oss-20b`; states minimum cacheable prompt length varies by model from 128 to 1,024 tokens) — checked 2026-12-13
- Batch API: https://console.groq.com/docs/batch (50% discount off sync pricing; explicitly states batch discount does not stack with prompt caching) — checked 2026-12-13
- Deprecations & changelog: https://console.groq.com/docs/deprecations and https://console.groq.com/docs/changelog — checked 2026-12-13

Rows:
- `gpt-oss-120b`: input $0.33 / output $0.71 / cache read $0.165; batch $0.165 / $0.355 (`stacksWithCache: false`). `minCacheTokens`: 1,024 (assumed conservative upper bound of Groq's documented 128–1,024 per-model range).
- `gpt-oss-20b`: input $0.17 / output $0.36 / cache read $0.085; batch $0.085 / $0.18 (`stacksWithCache: false`). `minCacheTokens`: 1,024 (assumed conservative upper bound of Groq's documented 128–1,024 per-model range).
- Llama models: Groq deprecated `llama-3.1-8b-instant` and `llama-3.3-70b-versatile` for free/developer tiers on 2026-08-16 and now lists them as Enterprise / Contact Sales with no public per-token pricing (`https://console.groq.com/docs/models`). Preview model `qwen/qwen3.8-27b` ($0.80 / $4.00) is excluded from production recommendations.

## Intake LLM (application spend, not in the engine)
- `gemini-3.5-flash-lite`: $0.30 in / $2.50 out — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-13. Used by `lib/spend-cap.ts` to size the daily cap.
