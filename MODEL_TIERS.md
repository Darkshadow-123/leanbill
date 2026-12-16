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
- **I did not run my own prompt evaluations.** Placements started from provider positioning and were verified against the public Artificial Analysis Intelligence Index v5.0.2, Engineering Index, and Coding Agent Index v2.1 leaderboards checked on **2026-12-17** (tables below).
- **I placed Mistral, DeepSeek and open-weight models conservatively (Tier 3 or 4).** Vendors describe models such as DeepSeek V4.1 Flash as competitive with pricier models, but those claims are vendor-reported, so I do not use them to unlock "good enough" downgrades from a frontier model. The effect is fewer, safer recommendations.
- **Tier 2 is reserved** for mid-tier models whose provider documents them as production-grade for coding and agents.
- **Claude Fable 5.2 vs Mythos 5.2**: Claude Fable 5.2 is generally available on the Claude API (https://platform.claude.com/docs/en/models/fable-5-2/overview) and is included at Tier 1; Claude Mythos 5.2 is gated to verified organizations (e.g., Cyber Verification Program) and remains excluded.
- **Mid-tier gaps**: Mistral's current pricing page (https://docs.mistral.ai/inference/pricing) does not list `Mistral Medium 3.5` (only reasoning `Magistral Medium` at $2/$5). DeepSeek publishes only two models (https://api-docs.deepseek.com/quick_start/pricing), and Groq publishes only `gpt-oss-120b` and `gpt-oss-20b` as publicly priced production text models (`llama-3.1-8b-instant` and `llama-3.3-70b-versatile` are Enterprise / Contact Sales on https://console.groq.com/docs/models). None of these three providers publishes a publicly priced general mid-tier model.

## Tier-boundary leaderboard evidence (checked 2026-12-17)
Public scores below are from the [Artificial Analysis LLM Leaderboard (v5.0.2)](https://artificialanalysis.ai/leaderboards/models), [Engineering Index](https://artificialanalysis.ai/indexes/engineering), and [Coding Agent Index v2.1](https://artificialanalysis.ai/agents/coding-agents):

| Boundary | Model (top/bottom of tier) | Intelligence Index v5.0.2 | Engineering Index | FrontierCode-AA 2.0 | Terminal-Bench 4.1 | Model page |
|---|---|---|---|---|---|---|
| Tier 1 bottom | Claude Opus 5.5 (Max) | 59 | 65 | 46.9% | 59.1% | https://artificialanalysis.ai/models/claude-opus-5-5 |
| Tier 1 top | Claude Fable 5.2 (Max) / GPT-6.3 Astra (Max) | 65 / 64 | 73 / 68 | 48.8% / 48.4% | 61.6% / 66.2% | https://artificialanalysis.ai/models/gpt-6-3-astra |
| Tier 2 top | GPT-6.2 Sol (Max) | 57 | 61 | 44.4% | 60.1% | https://artificialanalysis.ai/models/gpt-6-2-sol |
| Tier 2 bottom | Claude Sonnet 5.5 (Max) / Gemini 4 Hydrogen (Xhigh) | 55 / 54 | 59 / 60 | 41.9% / 39.0% | 65.2% / 55.1% | https://artificialanalysis.ai/models/gemini-4-hydrogen |
| Tier 3 top | DeepSeek V4.1 Flash 1214 (Max) | 41 | 45 | 28.4% | 53.0% | https://artificialanalysis.ai/models/deepseek-v4-1-flash |
| Tier 3 mid/low | Claude Haiku 5.5 / GPT-6 Luna / Mistral Large 4 | 37 / 28 / 26 | 43 / 33 / 33 | 34.9% / 25.2% / 15.0% | 33.3% / 12.6% / 24.7% | https://artificialanalysis.ai/models/claude-haiku-5-5 |
| Tier 3 bottom | Gemini 3.5 Flash-Lite | 12 | — | 6.0% | 1.0% | https://artificialanalysis.ai/models/gemini-3-5-flash-lite |
| Tier 4 | Mistral Small 4 (Reasoning) / GPT-OSS 120B (High) | 4 / 4 | — | 0.0% / 0.0% | 0.0% / 0.0% | https://artificialanalysis.ai/models/gpt-oss-120b |

Notes on boundaries:
- **Tier 1 vs Tier 2 (`59+` vs `54–57`):** All four Tier 1 models score `59–65` on Intelligence Index v5.0.2 and `65–73` on Engineering Index (`GPT-6.3 Astra` scores `55` on Coding Agent Index v2.1; `Claude Fable 5.2` scores `58`). Tier 2 drops cleanly to `54–57` Intelligence and `59–61` Engineering.
- **Tier 2 vs Tier 3 (`54–57` vs `12–41`):** Every Tier 3 model falls `13+` points below Tier 2 on Intelligence Index (`41` max vs `54` min) and `14+` points below on Engineering Index (`45` max vs `59` min). Note that `DeepSeek V4.1 Flash` scores `49` on Coding Agent Index v2.1 (`53.0%` Terminal-Bench 4.1) ahead of some general peers, so Tier 3 still leaves a deliberate safety margin.
- **Tier 3 vs Tier 4 (`12+` vs `4` / unranked):** `Gemini 3.5 Flash-Lite` scores `12` (`25.0%` AutomationBench-AA) while Tier 4 `Mistral Small 4` and `gpt-oss-120b` drop to `4` (`0.0%` FrontierCode-AA 2.0; `gpt-oss-20b` and `Ministral 3 3B` are unranked `--` on v5.0.2).
