# Unit economics

**Evidence status:** commit-discount ranges checked against public third-party estimates (linked) and stress-tested against three real engineering interviews (`CUSTOMER_CONVERSATIONS.md`), not official provider contracts.

## What a converted customer is worth
Assume a customer commits **$5,000/month** of LLM capacity: **$60,000/year** contract value. Meterline sells at 20% below list. If it buys at a 30% wholesale discount, gross margin is **10% of list value, $6,000/year**. At 24 months average life, **LTV is about $12,000**.

**Evidence check.** Third-party guides put negotiated committed-spend discounts at roughly 10 to 30%. One reports Anthropic at 10 to 20% for $100K+ yearly commits ([source](https://bestnegotiationconsultingfirms.com/blog/anthropic-claude-enterprise-licensing)); another puts OpenAI's API commit discounts at 10 to 20% ([source](https://redresscompliance.com/openai-enterprise-negotiation-pricing-benchmarks)). So 30% wholesale is optimistic. Sensitivity:

| Wholesale discount | Margin (% of list) | Margin per customer-year | LTV (24 mo) |
|---|---|---|---|
| 30% | 10% | $6,000 | $12,000 |
| 25% | 5% | $3,000 | $6,000 |
| 20% | 0% | $0 | $0 |

If Meterline cannot buy better than 20% off, a flat 20% customer discount earns nothing. The business then needs a second revenue line. One alternative is taking a share of verified savings: a competitor's own page lists 18 to 25% of verified savings ([source](https://www.getphantm.ai/llm-gateway-comparison/)). At 40% savings on $5,000/month, 20% of savings is $400/month, or $4,800/year, comparable to the capacity margin and with no wholesale deal needed.

## Customer acquisition cost
Cash cost is near zero, so CAC is founder time at $50/hour.

| Channel | Hours/month | Customers/month | CAC |
|---|---|---|---|
| Show HN and launch posts | 20 | 0.8 | ~$1,250 |
| Forum and Discord replies | 30 | 0.6 | ~$2,500 |
| Price-change digests | 8 | 0.4 | ~$1,000 |
| Hand-reviewed reports and calls | 25 | 0.6 | ~$2,100 |

Blended CAC is about **$1,700** (83 hours × $50 ÷ 2.4 customers). Healthy ceiling: LTV/3 = $4,000 at 30% wholesale, or $2,000 at 25%. Blended CAC passes both.

## Conversion rates needed
Per 1,000 reports: **15% high-savings (150) → 20% ask for a call (30) → 25% close (7.5)**. That is 0.75% report-to-customer. 7.5 customers × $6,000 gross profit per year × 2 years = **$90,000** against about **$12,750** of founder time (7.5 × $1,700). At the pessimistic 25% wholesale case ($6,000 LTV) it is $45,000 against $12,750. Both are profitable, so the model survives if the funnel holds.

## What must be true for $1M ARR in 18 months
Define ARR as contracted capacity billings. $1M ÷ $60,000 = **about 17 customers**. At 7.5 per 1,000 reports that needs about **2,300 reports** (~130 a month). At a pessimistic third (2.5 per 1,000) it needs **6,800 reports**, about 380 a month on average.

Three things must be true: (1) 15% of reports really show over $1,000/month of savings, my largest unmeasured assumption; (2) Meterline can buy capacity at 25%+ below list; (3) buyers stay committed. Note that $1M in billings is only **$50k to $100k of gross profit** at 5 to 10% margin, so the business needs the savings-share or gateway-fee line to matter. I would test (1) and (2) first, in interviews and with a real supplier quote.
