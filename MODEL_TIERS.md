# Model tiers

Tier **1 = frontier, 2 = strong, 3 = capable, 4 = light.** Lower is better. Implemented in `lib/tiers.ts` and `lib/models.ts`.

## How a model gets a tier
1. Each model has one **base tier** from the provider's own positioning (documentation below).
2. **Small** models take a one-tier penalty on `code` and `agentic` tasks, where small models fall off first.
3. The user's quality ask sets the worst tier I will recommend:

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
| Claude Fable 5.2 | 1 | Anthropic's generally-available flagship for demanding reasoning and long-horizon agentic work: https://platform.claude.com/docs/en/models/fable-5-2/overview |
| Claude Opus 5.5 | 1 | Anthropic's top Opus model for long-running agentic coding and knowledge work: https://platform.claude.com/docs/en/models/opus-5-5/overview |
| Gemini 4 Carbon | 1 | Google describes it as its most capable reasoning model: https://ai.google.dev/gemini-api/docs/pricing |
| GPT-6.2 Sol | 2 | Middle model of OpenAI's current line: https://developers.openai.com/api/docs/pricing |
| Claude Sonnet 5.5 | 2 | "High-performance model for coding and agents": https://www.claude.com/platform |
| Gemini 4 Hydrogen | 2 | Google positions it for everyday coding and agentic workflows: https://ai.google.dev/gemini-api/docs/pricing |
| GPT-6 Luna | 3 | Smallest model of OpenAI's current line: https://developers.openai.com/api/docs/pricing |
| Claude Haiku 5.5 | 3 | "Fastest, most cost-effective model", for latency-sensitive work and sub-agents: https://platform.claude.com/docs/en/models/haiku-5-5/overview |
| Gemini 3.5 Flash-Lite | 3 | Google: cost-efficient, for high-volume agentic tasks, translation and simple data processing: https://ai.google.dev/gemini-api/docs/pricing |
| Mistral Large 4 | 3 | Mistral's flagship generalist, placed conservatively: https://docs.mistral.ai/inference/pricing |
| Mistral Small 4 | 4 | Mistral's small generalist (no Medium 3.5 listed on current page): https://docs.mistral.ai/inference/pricing |
| Ministral 3 (3B) | 4 | Mistral's edge/lightweight line: https://docs.mistral.ai/inference/pricing |
| DeepSeek V4 Pro | 3 | DeepSeek's larger model: https://api-docs.deepseek.com/quick_start/pricing |
| DeepSeek V4.1 Flash | 3 | DeepSeek's lower-cost model: https://api-docs.deepseek.com/quick_start/pricing |
| GPT-OSS 120B (Groq) | 3 | OpenAI open-weight model as served by Groq: https://console.groq.com/docs/models |
| GPT-OSS 20B (Groq) | 4 | Smaller open-weight model: https://console.groq.com/docs/models |

## Where judgment was used (read this before trusting a tier)
- **I did not run my own evaluations and I did not verify independent leaderboard scores.** Placements follow provider documentation and price positioning. That is allowed as a baseline, though weaker than a benchmark.
- **I placed Mistral, DeepSeek and open-weight models conservatively (Tier 3 or 4).** Vendors describe models such as DeepSeek V4.1 Flash as competitive with pricier models, but those claims are vendor-reported, so I do not use them to unlock "good enough" downgrades from a frontier model. The effect is fewer, safer recommendations.
- **Tier 2 is reserved** for mid-tier models whose provider documents them as production-grade for coding and agents.
- **Claude Fable 5.2 vs Mythos 5.2**: Claude Fable 5.2 is generally available on the Claude API (https://platform.claude.com/docs/en/models/fable-5-2/overview) and is included at Tier 1; Claude Mythos 5.2 is gated to verified organizations (e.g., Cyber Verification Program) and remains excluded.
- **Mid-tier gaps**: Mistral's current pricing page (https://docs.mistral.ai/inference/pricing) does not list `Mistral Medium 3.5` (only reasoning `Magistral Medium` at $2/$5). DeepSeek publishes only two models (https://api-docs.deepseek.com/quick_start/pricing), and Groq publishes only `gpt-oss-120b` and `gpt-oss-20b` as publicly priced production text models (`llama-3.1-8b-instant` and `llama-3.3-70b-versatile` are Enterprise / Contact Sales on https://console.groq.com/docs/models). None of these three providers publishes a publicly priced general mid-tier model.
- TODO(author): add one public leaderboard link per tier boundary you can defend (for example a coding or agentic leaderboard you have actually read) and note the date.
