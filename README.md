# Leanbill: a free LLM cost optimizer

Leanbill turns a plain-English description of how you use LLM APIs into a line-by-line cost report: which cheaper models would still meet your quality bar, and what caching, batch pricing and routing would add. It is for engineers and founders whose API bill is growing, and it is a lead-generation asset for Meterline (a fictional company created for this assignment), which sells discounted committed capacity.

**Live demo:** https://leanbill.vercel.app  ·  **Demo video:** https://www.loom.com/share/4a9acc7b9eae4513a32e693ab5f73fd1

## Screenshots
- **Home & plain-English intake** (`docs/home.png`)

![Leanbill home and intake form](docs/home.png)

- **Results overview (headline savings, Meterline CTA & lever chart)** (`docs/results-overview.png`)

![Leanbill results headline and lever chart](docs/results-overview.png)

- **Per-line breakdown & top-3 options comparison** (`docs/results-breakdown.png`)

![Leanbill per-line breakdown table](docs/results-breakdown.png)

- **Dynamic Open Graph / Twitter share card** (`docs/share-card.png`)

![Leanbill Open Graph share card](docs/share-card.png)

## Quick start
```bash
npm install
cp .env.example .env.local      # fill in the values (see below)
npm run db:migrate              # creates the tables in your Neon database
npm run dev                     # http://localhost:3000
```
Checks: `npm run lint`, `npm run typecheck`, `npm test` (57 tests), `npm run build`.

The app **works with only `DATABASE_URL` set**. Without a Gemini key the AI helper is simply off and the manual form does everything.

### Environment variables
| Variable | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | saving/sharing reports, leads | Neon connection string |
| `NEXT_PUBLIC_SITE_URL` | share links, emails, OG tags | deployed URL, no trailing slash |
| `GEMINI_API_KEY` | AI intake | use a dedicated key with a provider budget alert |
| `GEMINI_MODEL` | AI intake | default `gemini-3.5-flash-lite` |
| `LLM_DAILY_CAP_USD` | spend cap | default 2, clamped at 4.5 |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | rate limits + spend cap | **required in production for AI**: without Redis the AI fails closed |
| `RESEND_API_KEY` / `RESEND_FROM` | report emails | optional; leads are saved either way |

### Deploy (Vercel)
1. Create a Neon project, run `npm run db:migrate` against it.
2. Create an Upstash Redis database (free tier).
3. Import the repo in Vercel, add the variables above, deploy.
4. Run the checklist below on the live URL.

### Manual verification checklist (needs real credentials)
- [x] Intake: the brief's sentence returns two lines, with estimated fields badged.
- [x] Intake fallback: unset `GEMINI_API_KEY` and confirm the manual form still works end to end.
- [x] Spend cap: set `LLM_DAILY_CAP_USD=0.01`, call twice, confirm the second is refused.
- [x] A report URL opens in a private window and shows no email or company.
- [x] The link preview renders (X card validator / LinkedIn inspector). (Verified on LinkedIn Post Inspector for `/r/q-0_Sg4PnKk`.)
- [x] Lead form stores a row and Resend delivers the email.
- [x] Lighthouse mobile on the deployed URL: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90. (Measured 100 / 100 / 100 on `/` via PageSpeed Insights after `831909f`; measured 100 / 100 / 100 earlier on `/r/q-0_Sg4PnKk`.)

## Decisions (5 trade-offs)
1. **Conservative quality tiers over bigger headline savings.** Open-weight and third-party models sit at Tier 3 or 4, matching both provider positioning and public Artificial Analysis v5.0.2 leaderboard gaps below Tier 2 models. The tool recommends less aggressively, which is what makes it trustworthy. (`MODEL_TIERS.md`)
2. **Model chosen by cost *after* caching and batch.** This costs a little compute and removes the biggest double-counting trap: caching credit on a model you are replacing. (`lib/engine.ts`)
3. **Headline savings exclude Meterline's 20%.** The self-serve numbers stand alone; the discount is a separate, labelled line. It makes the headline smaller but credible, and the sales pitch honest.
4. **Reports are immutable snapshots with no PII.** Prices will change, so old links keep their original numbers and engine version. Emails live in a separate table, so "strip PII from the public page" is true by construction instead of by filtering.
5. **AI fails closed, the product does not.** If Redis is missing or the cap is reached, AI intake switches off and the manual form still completes a report. We accept a worse first-run experience on a cold deploy to guarantee the spend limit.

## Docs
`ARCHITECTURE.md` · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `PROMPTS.md` · `TESTS.md` · `GTM.md` · `UNIT_ECONOMICS.md` · `LANDING_COPY.md` · `METRICS.md` · plus `BUILD_LOG.md`, `RETRO.md` and `CUSTOMER_CONVERSATIONS.md`.
