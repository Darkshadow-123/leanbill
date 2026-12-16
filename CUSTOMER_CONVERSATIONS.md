# Customer conversations

Three conversations conducted on 2026-12-16 / 2026-12-17 (one live review + two async thread replies) with engineers running production LLM workloads.

For each conversation I recorded: name/handle, role, company stage, approximate monthly LLM spend, **3+ direct quotes**, the **most surprising thing** they said, and **what it changed in the product**.

## Conversation 1: Souravh Pateriya, Founding / Full-Stack AI Engineer, early-stage startup, prod spend undisclosed (tested $235k/yr modelled workload)

Spoke with Mr. Souravh Pateriya (founding engineer at Xuman.AI / Nexus Verify shipping Claude Code agents and ticket/compliance LLM pipelines) after he ran a two-line workload through Leanbill (`8,000` Opus 5.5 sessions/month at `60k` in / `4k` out, plus a nightly `100k` ticket-summary job on Sonnet 5.5 at `2k` in / `200` out). He declined to disclose exact company spend and independently verified our Opus (`$4/$20`), Sonnet (`$2/$10`), and Haiku (`$0.10/$0.50`) math held up.

Direct quotes:
- *"That one guess is basically the whole bill."* (on `"nightly job, 100k tickets"` turning into 3,000,000 requests/month without an `estimated` badge)
- *"Meanwhile it marked the numbers I typed in exactly as 'estimated,' which is the wrong way round."*
- *"Just batching the ticket job saves $9k a month without touching quality."*
- *"Switching to Sonnet would save almost as much ($802 vs $1,013 a month) without changing providers or rebuilding my tool calls. I wouldn't risk breaking my agent over $200."*

**Most surprising:** How strongly the `downgrade → batch` lever order warped the takeaway—printing `"Switch model $18,700, Batch $450"` made model switching look dominant while burying a risk-free `$9k/month` batch saving—plus how fast a pre-ticked call consent box and tab-title mismatch (`$237,381` with Meterline vs `$235,046` H1) triggered skepticism.

**What it changed in the product:** Aligned `/r/[id]` tab metadata with the self-serve H1, added `(fictional company for this project)` inside the Meterline CTA card, unticked call consent by default (`LeadForm.tsx`), and updated `buildSystemPrompt()` to mark daily/nightly × 30 conversions `inferred` and classify multi-step agents as `agentic`.

## Conversation 2: `u/amu4biz`, B2B SaaS builder, early-stage SaaS (`85k–100k` docs/month), `~$0.25/1k` images (`~80%` lower bill, total `$` unstated)

Followed up on Reddit with `u/amu4biz`, who rebuilt a small B2B SaaS PDF and scanned-receipt pipeline after frontier vision calls squeezed margins. Today roughly `40%` goes to deterministic parsers, `50%` to `GLM-OCR` / `PaddleOCR-VL` + `GLiNER`, and `8–10%` to a frontier fallback, cutting their bill ~80%. Total monthly dollars were not disclosed beyond the `~$0.25/1k` OCR rate.

Direct quotes:
- *"We process around 85-100k customer PDFs and receipts a month."*
- *"We don't use batch pricing since people upload receipts live and expect results in seconds. Caching barely helps either because every receipt is unique."*
- *"The thing that felt off is that it assumes one workload goes to one model, and we run a confidence-based cascade (parser, then small OCR, then frontier)."*
- *"I still wouldn't move all our traffic over without a shadow eval on our worst 500 receipts first."*

**Most surprising:** Even at 85k–100k documents/month, neither batch nor caching applies (`live` uploads, `unique` receipts), and 40% needs no LLM at all. Meanwhile, Leanbill only models text chat/reasoning APIs—no specialized OCR/self-hosted steps or confidence cascades.

**What it changed in the product:** Added an explicit limit in `ARCHITECTURE.md` and the `/r/[id]` disclaimer explaining Leanbill excludes confidence cascades and specialized OCR/vision models, and explicitly recommends running a shadow eval before switching.

## Conversation 3: `u/vigilAPI`, SaaS engineering lead, growth/multi-feature SaaS (~15 LLM features), `$11,400/month`

Followed up on Reddit with `u/vigilAPI`, whose ~15 production SaaS features (agents, classification, summarisation) hit `$11,400` in a single month—an `8×` quarterly jump before enabling caching, batching, or unified proxy limits.

Direct quotes:
- *"Last month's bill hit $11,400, up roughly 8x in a single quarter. We hadn't turned on prompt caching or batching when it happened."*
- *"One summarization prompt had quietly crept from 1.2k to 9k tokens, and on top of that a retry loop was firing up to 40x in the background whenever an upstream call timed out."*
- *"On the Leanbill form, filling in 'avg input tokens per request' and 'repeated prefix %' for 15 separate workloads is rough."*
- *"For the agent features I wouldn't swap on a price sheet alone. Cheaper models sometimes mess up tool-calling schemas, which triggers more retries and ends up costing more."*

**Most surprising:** The biggest bill shock came from silent operational regressions (7.5× prompt bloat and `40×` timeout retries) rather than list prices—and downgrading an agent model without testing can *increase* spend via schema-validation retries.

**What it changed in the product:** Clarified in `Calculator.tsx` (at our 8-workload cap) to group minor endpoints or start with top spend drivers, documented retry multipliers in `ARCHITECTURE.md` and `/r/[id]`, and added tool-schema validation guidance alongside prompt shadow evals.
