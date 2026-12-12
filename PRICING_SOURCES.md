# Pricing sources

Every price in `lib/models.ts`, with the official page it came from. All prices are **USD per 1M tokens**.
Checked on **2026-12-12** (OpenAI and Mistral page copies were retrieved 2026-12-11/12).
Prices change often: re-check before relying on a number, then bump `ENGINE_VERSION`.

Conventions: "cache read" = input served from the prompt cache; "cache write" = storing a prefix.
Where a provider has no separate write fee, writes are billed as normal input.

## OpenAI
Source for all rows: https://developers.openai.com/api/docs/pricing (short-context ≤272K, Standard tier)
- gpt-6.3-astra: input $8.00 / output $40.00 — checked 2026-12-12
- gpt-6.2-sol: input $2.00 / output $10.00 — checked 2026-12-12
- gpt-6-luna: input $0.10 / output $0.50 — checked 2026-12-12
- Prompt caching (read / 30-minute write): astra $0.40 / $10.00; sol $0.10 / $2.50; luna $0.01 / $0.125 — checked 2026-12-12
- Batch: astra $4.00 / $20.00 (cached $0.20); sol $1.00 / $5.00 (cached $0.05); luna $0.05 / $0.25 (cached $0.005) — checked 2026-12-12
- Caveat: we use the 30-minute write price. A 12-hour write price also exists at roughly 2x.

## Anthropic
- claude-opus-5-5: input $4 / output $20 per 1M — https://platform.claude.com/docs/models/opus-5-5/overview — checked 2026-12-12
- claude-sonnet-5-5: input $2 / output $10 per 1M — https://www.claude.com/platform and https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- claude-haiku-5-5: input $0.10 / output $0.50 per 1M (prompts ≤100K; $0.50 / $2.50 above) — https://anthropic.com/claude-haiku-5-5 — checked 2026-12-12
- Prompt caching: Opus 5.5 write $5 (5-min) / read $0.20; Sonnet 5.5 write $2.50 / read $0.10 (read price halved, https://claude.com/changelog/sonnet-5-5-cache-read-price-cut); Haiku 5.5 write $0.125 / read $0.01 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Batch: 50% off, and the docs state cache multipliers stack with the Batch discount — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12

## Google (Gemini API, paid tier, Standard)
Source for all rows: https://ai.google.dev/gemini-api/docs/pricing
- gemini-4-carbon: input $4.00 / output $20.00; cache $0.20 (implicit only); batch $2.00 / $10.00, cache $0.10 — checked 2026-12-12
- gemini-4-hydrogen: input $1.50 / output $7.50; cache $0.075 (implicit only); batch $0.75 / $3.75, cache $0.0375 — checked 2026-12-12
- gemini-3.5-flash-lite: input $0.30 / output $2.50; cache $0.03 (+$1.00 / 1M tokens / hour storage, not modelled); batch $0.15 / $1.25, cache $0.015 — checked 2026-12-12
- Caveat: Google announced that from 2027-01-12 cache writes on Gemini 4 models cost 1.25x base input. Not yet modelled.

## Mistral
Source for all rows: https://docs.mistral.ai/inference/pricing
- mistral-large-4: input $0.70 / output $2.10; cached input $0.07 — checked 2026-12-12
- mistral-small-4: input $0.15 / output $0.60; no cached price listed — checked 2026-12-12
- ministral-3-3b: input $0.10 / output $0.10; no cached price listed — checked 2026-12-12
- Caveat: the page has a Batch tab but we could not read the discount, so **batch is not applied to Mistral** (conservative).

## DeepSeek
Source for all rows: https://api-docs.deepseek.com/quick_start/pricing — DeepSeek lists only two models, with peak and off-peak rates. We use **peak** (the higher rate) to stay conservative; off-peak is half.
- deepseek-v4-pro (peak): cache miss $1.32 / cache hit $0.044 / output $3.96 — checked 2026-12-12
- deepseek-flash, V4.1 Flash (peak): cache miss $0.30 / cache hit $0.006 / output $1.20 — checked 2026-12-12
- No batch pricing is applied.

## Groq (open-weight models)
- gpt-oss-120b: input $0.15 / output $0.60 — https://console.groq.com/docs/models — checked 2026-12-12
- gpt-oss-20b: input $0.075 / output $0.30 — https://console.groq.com/docs/models — checked 2026-12-12
- Prompt caching: automatic, 50% off cached input, no extra fee ($0.075 and $0.0375 per 1M) — https://console.groq.com/docs/prompt-caching and https://console.groq.com/docs/changelog — checked 2026-12-12
- Batch: 50% off; the batch discount does **not** stack with caching. We read this from a secondary site quoting Groq's batch docs, so verify it against https://console.groq.com/docs/batch before submission.
- Groq retired Llama 3.1 8B / 3.3 70B (migrated to gpt-oss) and shut down Qwen3-32B and Llama 4 Scout on 2026-07-17 (https://console.groq.com/docs/changelog), so no Llama model is listed. Qwen3.8-27B ($0.80 / $4.00) is a preview model and is not included.

## Intake LLM (our own spend, not in the engine)
- gemini-3.5-flash-lite: $0.30 in / $2.50 out — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12. Used by `lib/spend-cap.ts` to size the daily cap.
