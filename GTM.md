# Go-to-market

**Evidence status:** grounded in 15 verified public threads (linked below) and three real user conversations (`CUSTOMER_CONVERSATIONS.md`). Where channel targets remain estimates, I say so.

## Target user
**A founding engineer or CTO at a seed to Series A startup (5 to 40 people)** whose OpenAI or Anthropic bill has crossed $2,000+/month with no platform or FinOps team. They pick models directly and can act on a report the same day. A secondary buyer is a **head of engineering at a Series B company** explaining inference gross margin to finance.

Public posts support this timing: one founder noted LLM calls were their largest spend yet optimisation waited until after PMF ([HN, Aug 2025](https://news.ycombinator.com/item?id=44851142)), while a 15-engineer seed startup spending `$30k/month` on tokens asked directly `"But 30K a month isnt a joke"` ([r/cursor, Oct 2026](https://www.reddit.com/r/cursor/comments/1x7beuq/we_spend_30km_on_tokens_how_to_reduce_it/)).

## The moment they need this
An unexpected invoice jump triggers an audit: a team running ~15 SaaS features hit `$11,400/month` (`"inference spend had grown ~8× in a quarter"`, [r/LLMDevs, Oct 2026](https://www.reddit.com/r/LLMDevs/comments/1x2cfp7/our_ai_bill_hit_11400_last_month_and_nobody_on/)), an agent team hit `$17k/month` on flagship models ([r/AI_Agents, Aug 2026](https://www.reddit.com/r/AI_Agents/comments/1vtwl4m/how_high_is_your_ai_api_bill_right_now_this_is/)), and founders hit five-figure surprises from priority tiers (`$57,000` OpenAI bill, [X, Oct 2026](https://x.com/awilkinson/status/2115080084516471231)). Public breakdowns also show large gains once teams measure: one B2B SaaS processing `85k–100k` docs/month cut costs `~80%` using `GLM-OCR` (`~$0.25 per 1k images`) plus an `~8–10%` frontier fallback ([r/LLMDevs, Dec 2026](https://www.reddit.com/r/LLMDevs/comments/1yguusv/how_we_cut_our_ai_documentprocessing_bill_by_80/)); a 6-agent Claude setup cut spend from `$5.86/day` to `$1.21/day` with `97%` cache hits ([r/AI_Agents, Oct 2026](https://www.reddit.com/r/AI_Agents/comments/1wz0jqb/from_586_to_121_a_day_what_actually_cut_our_ai/)); and disabling thinking on `Haiku 5.5` cut an API bill `24%` ([X, Oct 2026](https://x.com/aakashgupta/status/2109372782257844256)). Teams with massive bills (`>$1M/mo`, [X, Jun 2026](https://x.com/Bencera/status/2069910088199147771)) skip straight to rented GPUs, so our sweet spot is `$1k–$30k/month`.

## What they use today
Gateways and observability tools (LiteLLM, Portkey, Helicone, OpenRouter) sit *in the request path*: you integrate first, then measure ([comparison](https://www.pointfive.co/guides/best-tools-to-reduce-llm-api-costs-2026)). Our interviews confirmed two failure modes static calculators miss: runaway prompt bloat plus `40×` retry loops (`u/vigilAPI`) and confidence-gated OCR cascades (`u/amu4biz`). Simple calculators (like this [Hugging Face Space](https://huggingface.co/spaces/sammoftah/llm-api-cost-optimizer/blob/main/app.py)) use generic rates without provider cache floors or shareable reports. Leanbill answers *"should I bother?"* before any code change, while noting you must run a shadow eval on prompts and tool schemas before switching (`Souravh Pateriya`, `u/amu4biz`, `u/vigilAPI`).

## Where they spend time
Hacker News (Show HN and pricing threads), `r/LLMDevs`, `r/AI_Agents`, `r/OpenAI`, `r/ClaudeAI`, X threads on AI infra, Latent Space Discord, Indie Hackers, and framework communities (LangChain, LlamaIndex, Vercel AI SDK).

## First 100 users in 30 days, no paid budget
1. **Show HN in week 1:** Worked example (`$12,921 → $9,921/mo`) + shareable report link. Target 40 users.
2. **Answer 15 live "my API bill is too high" threads:** Reply with concrete math first, linking a custom report. Target 25 users.
3. **Post price-change digests** whenever provider rates or cache floors change. Target 15 users.
4. **Offer 20 free hand-reviewed reports** for 10-minute calls, starting with high-spend public authors on `r/LLMDevs`, `r/AI_Agents`, and `r/cursor`. Target 20 users.
5. **Share loop:** Every `/r/[id]` report links `"Run your own"` with a savings OG card.

## A channel only Meterline could use
Meterline's routing gateway sees real traffic: it can publish anonymised per-task routing benchmarks and pre-fill reports directly from a customer's gateway logs.

## Week-1 numbers that look good (targets, not predictions)
- 400 visitors; 45% (180) complete a report.
- 12% of reports leave an email (~20 leads); 15% show >$1,000/month savings (~27 reports).
- 3 booked calls and 1 shared link bringing ≥5 visitors. If completion <20%, simplify the form; if high-savings share <5%, fix channel targeting.
