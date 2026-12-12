# Model tiers

Tier **1 = frontier, 2 = strong, 3 = capable, 4 = light.** Lower is better. Implemented in `lib/tiers.ts` and `lib/models.ts`.

## How a model gets a tier
1. Each model has one **base tier** from the provider's own positioning (documentation below).
2. **Small** models take a one-tier penalty on `code` and `agentic` tasks, where small models fall off first.
3. The user's quality ask sets the worst tier we will recommend:

| Task | Must stay frontier | Good enough | Cheapest that works |
|---|---|---|---|
| Chat | 1 | 2 | 3 |
| Classification / extraction | 1 | 3 | 4 |
| Summarisation | 1 | 3 | 3 |
| Code generation | 1 | 2 | 3 |
| RAG / Q&A | 1 | 2 | 3 |
| Agentic / multi-step | 1 | 2 | 3 |

## Placements and sources

| Model | Base tier | Basis (provider documentation) |
|---|---|---|
| GPT-6.3 Astra | 1 | Top of OpenAI's current line and price list: https://developers.openai.com/api/docs/pricing |
| Claude Opus 5.5 | 1 | Anthropic's top generally-available model, positioned for the hardest agentic and coding work: https://platform.claude.com/docs/models/opus-5-5/overview |
| Gemini 4 Carbon | 1 | Google describes it as its most capable reasoning model: https://ai.google.dev/gemini-api/docs/pricing |
| GPT-6.2 Sol | 2 | Middle model of OpenAI's current line: https://developers.openai.com/api/docs/pricing |
| Claude Sonnet 5.5 | 2 | "High-performance model for coding and agents": https://www.claude.com/platform |
| Gemini 4 Hydrogen | 2 | Google positions it for everyday coding and agentic workflows: https://ai.google.dev/gemini-api/docs/pricing |
| GPT-6 Luna | 3 | Smallest model of OpenAI's current line: https://developers.openai.com/api/docs/pricing |
| Claude Haiku 5.5 | 3 | "Fastest, most cost-effective model", for latency-sensitive work and sub-agents: https://platform.claude.com/docs/en/models/haiku-5-5/overview |
| Gemini 3.5 Flash-Lite | 3 | Google: cost-efficient, for high-volume agentic tasks, translation and simple data processing: https://ai.google.dev/gemini-api/docs/pricing |
| Mistral Large 4 | 3 | Mistral's flagship generalist, but see judgment note: https://docs.mistral.ai/inference/pricing |
| Mistral Small 4 | 4 | Mistral's small generalist: https://docs.mistral.ai/inference/pricing |
| Ministral 3 (3B) | 4 | Mistral's edge/lightweight line: https://docs.mistral.ai/inference/pricing |
| DeepSeek V4 Pro | 3 | DeepSeek's larger model: https://api-docs.deepseek.com/quick_start/pricing |
| DeepSeek V4.1 Flash | 3 | DeepSeek's lower-cost model: https://api-docs.deepseek.com/quick_start/pricing |
| GPT-OSS 120B (Groq) | 3 | OpenAI open-weight model as served by Groq: https://console.groq.com/docs/models |
| GPT-OSS 20B (Groq) | 4 | Smaller open-weight model: https://console.groq.com/docs/models |

## Where judgment was used (read this before trusting a tier)
- **We did not run our own evaluations and we did not verify independent leaderboard scores.** Placements follow provider documentation and price positioning. That is allowed by the brief ("provider documentation link") but it is weaker than a benchmark.
- **We placed Mistral, DeepSeek and open-weight models conservatively (Tier 3 or 4).** Vendors and some press describe DeepSeek V4.1 Flash as competitive with much pricier models, but those claims are vendor-reported, so we do not use them to unlock "good enough" downgrades from a frontier model. The effect is fewer, safer recommendations.
- **Tier 2 is reserved** for mid-tier models whose provider documents them as production-grade for coding and agents.
- **Anthropic's Fable and Mythos tiers are excluded**: Mythos is limited-availability and Fable is a separate safeguarded tier, so neither is a general default.
- **DeepSeek publishes only two models** and Groq's current open-weight line is gpt-oss, so those providers have no distinct "mid" entry.
- **TODO before submission:** add one public leaderboard link per tier boundary you can defend (for example a coding or agentic leaderboard you have actually read) and note the date.
