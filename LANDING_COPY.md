# Landing copy

**Headline (9 words):** See how much cheaper your LLM bill could be

**Subheadline (20 words):** Describe your workload in plain English. Get a line-by-line breakdown of cheaper models, caching, batching and routing from published prices.

**Primary CTA:** Calculate my savings

**Secondary CTA:** Fill the form for me

## Social proof (MOCKED: placeholder content, not real customers)
> "We cut our classification bill by more than half in an afternoon." (mocked quote, founding engineer, seed-stage startup)
> "The report was specific enough to take straight to our CFO." (mocked quote, head of engineering)
*These quotes are illustrative placeholder mock-ups created for initial layout testing, not real customers (real user feedback is in `CUSTOMER_CONVERSATIONS.md`).*

## FAQ
**Is my data stored?**
Only what you choose to save. The text you type in the description box is sent to Google's Gemini API to fill in the form and is not saved by us. When you calculate, we save the numbers in the report (models, volumes, results) so it has a link. Your email and company go in a separate table and never appear on the shared page.

**How accurate is this?**
The arithmetic uses published list prices (checked 2026-12-13) and is deterministic. The assumptions are not exact: cache hit rate, the share of easy requests for routing, and the quality tiers are estimates stated on every report. Treat it as a strong first filter, then test on your own prompts before switching.

**Why would I trust a recommendation from a company that sells capacity?**
The self-serve savings (model, caching, batch, routing) need no vendor and are shown first. Meterline's 20% is a separate, labelled line. If you are already efficient or the savings are tiny, the report says so.

**Does it work without the AI helper?**
Yes. The AI only fills the form. If it is off or unavailable, the manual form gives the same report.

**Do you cover my provider?**
OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq. If a model is missing, pick the closest one; we add models as providers change prices.
