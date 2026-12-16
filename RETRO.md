# Retro

## 1. The hardest bug I hit, and how I found it
The hardest bug was a wrong number that looked plausible. I ran a test workload with `GPT-6.3 Astra` (100,000 requests, 5,000 input tokens, 500 output tokens, 90% repeated prefix, must stay frontier). The report said I spend $6,000 a month and could save $53,928 a year. I checked the arithmetic by hand and it was correct, so the engine was not miscalculating. The inputs to the baseline were wrong.

I suspected the prices first, then the lever order. Neither was the cause. OpenAI's own caching guide says caching is on by default for prompts of 1,024 tokens or more, so a real Astra user already receives most of the cache discount. My engine priced the "spend today" baseline at uncached list price and then counted caching as a saving. The honest baseline was about $3,012 a month and the honest annual saving was about $18,072, so the headline was roughly three times too high.

The fix was to mark automatic-caching models in the registry and price the baseline with their caching applied. When a switch recommendation depends on caching, the report now says "Turn prompt caching on in Claude Opus 5.5: this price depends on it." I added a three-line regression workload (Astra, Luna, Opus) whose totals I computed by hand ($12,921 spend, $9,921 optimised, $36,000 a year), plus an invariant sweep over every model, task and quality setting.

*(Secondary UI bug caught on Day 5 live testing: `Calculator` called `Date.now().toString(36)` inside initial `useState`, causing SSR/client `id`/`htmlFor` hydration mismatches until switched to a deterministic `"initial"` key.)*

## 2. A decision I reversed during the week, and what changed my mind
I built a "what would change this" note that told users how much they could save if their prompt were long enough to reach a provider's cache minimum. I removed it.

I kept it for a while because it felt like a smart, personalised insight. What changed my mind was a worked example: it promised Gemini 4 Hydrogen at about $2,174 a month. Then I read Google's caching documentation and found that Gemini 4 always charges a trailing window of about 2,050 tokens at the full input rate. With that rule modelled, the promised saving disappeared. The note was also telling users to add roughly 2,300 tokens to every request, which could raise latency or hurt answers, for a saving I could not defend.

I deleted it and modelled the Gemini rule in the engine instead (a field on the two Gemini 4 models, with tests). I also reversed an earlier plan to only add a note for models that cache automatically, because the headline itself was overstated; see question 1.

## 3. How the intake prompt evolved
I tested the intake with a 16-case battery (`scripts/intake-battery.ts`, results in `PROMPTS.md`) against `gemini-3.5-flash-lite`.

Three inputs broke early versions. `01_brief_example` mapped "GPT-4o" to `gpt-6.3-astra` and correctly turned "200k tickets a night" into 6,000,000 a month, but did not list `modelId` as inferred. `11_daily_rate_and_words` multiplied 12,000 a day by 30 and converted words to tokens, but missed the 2,000-word manual as a repeated prefix and did not mark the word-based token counts as estimated. `09_emptyish` ("hello??") made the model invent a `gpt-6.2-sol` line.

The fixes sit outside the model as well as in the prompt. A 10-character minimum stops `"hello??"` before any call, and Zod rejects bad enums and ranges. On 2026-12-16 (`379d9be`), I updated `parseIntakeOutput` so `inputTokens`, `outputTokens`, `prefixShare`, and `batchShare` are always flagged `inferred`, and tightened `buildSystemPrompt()` so `batchShare` is 1 only for explicit `nightly`/`overnight`/`offline`/`async`/`batch` text and unstated `prefixShare` defaults to 0. After that change, 15 of 16 battery cases succeeded (1.3 to 8.7 seconds); since one earlier run had timed out at the 9-second cap, commit `48f9b5a` raised `TIMEOUT_MS` to 15,000 ms and `maxDuration` to 25 s.

## 4. How I used AI coding tools
I used Antigravity IDE (running Gemini models) as the coding agent for code generation, refactoring, tests, and browser verification, alongside Claude in chat for reviewing outputs and challenging assumptions.

I used the coding agent to write most of the first draft from detailed written prompts, including the engine, the API routes and the tests. I used chat to review outputs and to challenge assumptions. I verified prices myself against official provider pages and re-checked them after Day 1, because a previous review had only confirmed some of them.

I did not trust AI with: prices and cache rules (they changed several recommendations when checked), customer conversations (these must be real people, so I am not generating them), and git history (I committed day by day and never backdated).

Two times the AI was wrong and I caught it by testing in the browser. First, the engine excluded Gemini 4 Carbon because it compared price before caching, although it was cheaper after caching on one of my workloads. Second, the "what would change this" note gave a Gemini saving that Google's documentation did not support (see question 2).

## 5. Self-rating (1 to 10) with one sentence of reasoning each
- Discipline: 8/10 — Commits and build-log entries span all six days cleanly with per-commit lint, type-check, and test gates, though live customer outreach slipped to the final day.
- Code quality: 8/10 — Deterministic engine math, strict Zod validation, fail-closed Redis spend controls, and 57 passing automated tests, with a few UI/baseline bugs caught and fixed in live browser checks.
- Design sense: 7/10 — Minimal dark layout hit 100 on Mobile Lighthouse Performance and Accessibility on both home and results pages, though mobile table wrapping required a late fix.
- Problem-solving: 8/10 — Diagnosed a 3x overstated headline back to automatic-caching baselines and modelled Gemini 4's trailing-window rule from primary provider docs instead of adding superficial notes.
- Product thinking: 8/10 — Separated self-serve savings from Meterline's 20% discount and kept honest "already lean/efficient" bands, though real user validation happened late in the week.
