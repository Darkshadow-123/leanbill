# Metrics

## North Star
**Qualified reports per month: reports with at least $1,000 of potential monthly savings that leave an email.** People use a cost tool a few times a year, so activity metrics like daily actives are meaningless. This number captures the whole value chain: someone with a real, large, wasteful workload found the tool, trusted the result and raised their hand. It is also the best predictor of booked calls and revenue for Meterline.

## Three input metrics
1. **Report completion rate** = reports created ÷ unique visitors. Measures whether the intake and form are easy enough. Target 40%+.
2. **High-savings share** = reports over $1,000/month ÷ all reports. Measures whether we attract the right audience, not just curious ones. Target 15%.
3. **Email capture rate on high-savings reports** = leads ÷ high-savings reports. Measures trust in the result and the pitch. Target 15%.
A fourth, growth-loop metric to watch: **shared-link visits that start a new report** (the loop only works if shared reports pull in new users).

## What to instrument first
Five server-side events with a report id and no PII: `visit`, `intake_started` / `intake_failed` (with the reason code), `report_created` (with savings band), `lead_saved` (with kind), `shared_report_viewed`. The funnel from visit to lead is the first dashboard. Also log intake failure reasons: they show whether the AI helper is helping or hurting.

## What number would make us change direction
- **Completion under 20% after 500 visitors:** the form is too hard; make AI intake the default and cut fields.
- **High-savings share under 5%:** we are reaching small builders, not Meterline's buyers; change channels (target teams with production traffic) before changing the product.
- **Email capture under 3% on high-savings reports:** the result is not trusted; add the sources and "why" earlier, or test a call to action that does not ask for an email.
- **Intake failure over 30%:** fix the prompt or drop AI as the front door.
