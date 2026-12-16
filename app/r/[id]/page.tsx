import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CHECKED, getModel } from "@/lib/models";
import { getReport } from "@/lib/db";
import { money } from "@/lib/format";
import { isSelfServeEfficient, savingsBand } from "@/lib/messaging";
import { PROVIDER_LABEL, TASK_LABEL, QUALITY_LABEL } from "@/lib/types";
import { TIER_LABEL } from "@/lib/tiers";
import { CopyLink } from "../../components/CopyLink";
import { LeadForm } from "../../components/LeadForm";
import { LeverChart } from "../../components/LeverChart";

// Reports are immutable snapshots: never re-render with newer prices.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id).catch(() => null);
  if (!report) return { title: "Report not found" };
  const t = report.result.totals;
  const band = savingsBand(t);
  const efficient = isSelfServeEfficient(t);
  const headlineAmount = efficient ? t.annualTotalSavings : t.annualSelfServeSavings;
  const targetMonthly = efficient ? t.withMeterline : t.selfServe;
  const title =
    band === "low"
      ? "Your LLM setup is already lean"
      : efficient
        ? `Could save ${money(headlineAmount)}/year on LLM costs`
        : `You could save ${money(headlineAmount)} a year`;
  const description =
    band === "low"
      ? "There is very little to save at this volume. See the line-by-line breakdown."
      : `From ${money(t.current)} to ${money(targetMonthly)} a month. See the line-by-line breakdown.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({ params }: Params) {
  const { id } = await params;
  const report = await getReport(id).catch(() => null);
  if (!report) notFound();

  const { result } = report;
  const t = result.totals;
  const band = savingsBand(t);
  const efficient = isSelfServeEfficient(t);
  const sources = [
    ...new Set(
      (result.lines ?? [])
        .flatMap((l) => [l.currentModelId, l.recommendedModelId])
        .map((m) => getModel(m)?.pricingUrl)
        .filter(Boolean),
    ),
  ] as string[];

  const headline =
    band === "low"
      ? "Your LLM setup is already lean"
      : efficient
        ? "Your setup is already efficient"
        : `You could save ${money(t.annualSelfServeSavings)} a year`;

  const subheading =
    band === "low"
      ? "There is very little to save at your volume, and we will not invent savings. Here is the honest breakdown."
      : efficient
        ? "Self-serve levers barely move the bill on your current stack. The remaining option is committed-capacity pricing."
        : "Self-serve fixes below need no vendor. Every number comes from published list prices and the assumptions at the bottom.";

  return (
    <div className="wrap">
      <section className="hero" style={{ paddingBottom: 24 }}>
        <h1 style={{ maxWidth: "22ch" }}>{headline}</h1>
        <p>{subheading}</p>
      </section>

      <section className="numbers" aria-label="Headline numbers">
        <div className="card number"><div className="label">Spend today</div><div className="value">{money(t.current)}<span className="small muted"> /mo</span></div></div>
        <div className="card number"><div className="label">Optimised (self-serve)</div><div className="value">{money(t.selfServe)}<span className="small muted"> /mo</span></div></div>
        <div className="card number savings"><div className="label">Annual savings</div><div className="value">{money(t.annualSelfServeSavings)}</div></div>
      </section>
      <p className="small muted" style={{ marginTop: 10 }}>
        Estimated. This assumes your quality tier holds on every request. Models steady-state API traffic (not retry loops or confidence cascades); run a shadow eval on your own prompts and tool schemas before switching.
      </p>

      {band === "high" && (
        <section className="card cta-high stack" style={{ marginTop: 20 }} aria-labelledby="cta-h">
          <h2 id="cta-h">Capture another {money(t.byLever.committed)} a month with Meterline</h2>
          <p className="muted">
            Meterline (a fictional company for this project) offers committed capacity at an assumed flat 20% off list price and would save{" "}
            {money(t.byLever.committed)}/month ({money(t.byLever.committed * 12)}/year) on the self-serve spend shown,
            taking you from {money(t.selfServe)} to {money(t.withMeterline)} a month ({money(t.annualTotalSavings)} a year in total).
          </p>
          <LeadForm reportId={id} band={band} />
        </section>
      )}

      <h2 className="section-title">Where the savings come from</h2>
      <div className="card">
        <LeverChart byLever={t.byLever} />
        <p className="muted small" style={{ marginTop: 14 }}>
          Levers are applied in order (model, caching, batch, routing) so nothing is counted twice. *Meterline is the assumed {Math.round(result.assumptions.committedDiscount * 100)}% committed-capacity discount, not included in the headline.
        </p>
      </div>

      <h2 className="section-title">Line by line</h2>
      <div className="stack">
        {(result.lines ?? []).map((l, i) => {
          const steps = l.steps ?? [];
          const notes = l.notes ?? [];
          const topOptions = l.topOptions ?? [];
          const keptCurrent = l.recommendedModelId === l.currentModelId;
          const addedLevers = steps
            .filter((s) => s.applied && s.lever !== "downgrade" && s.lever !== "committed")
            .map((s) => s.lever);
          const keepSummary =
            addedLevers.length > 0 ? `Keep ${l.currentModelName}, add ${addedLevers.join(" and ")}` : `Keep ${l.currentModelName}`;
          const routingStep = steps.find((s) => s.lever === "routing");
          const qualityKey = report.workload?.lines?.[i]?.quality;

          return (
            <article className="card line-card" key={i} aria-label={l.label}>
              <div className="line-head">
                <h3>{l.label}</h3>
                <span className="pill">
                  {TASK_LABEL[l.task]}{qualityKey ? ` · ${QUALITY_LABEL[qualityKey]}` : ""}
                </span>
              </div>
              {report.workload?.lines?.[i] && (
                <p className="small muted line-volume">
                  {report.workload.lines[i].requestsPerMonth.toLocaleString("en-US")} requests/month ·{" "}
                  {report.workload.lines[i].inputTokens.toLocaleString("en-US")} input /{" "}
                  {report.workload.lines[i].outputTokens.toLocaleString("en-US")} output tokens
                </p>
              )}
              <p className="arrow-line">
                {keptCurrent ? (
                  <>
                    <strong>{keepSummary}</strong>{" "}
                    <span className="muted">{money(l.currentCost)}/mo</span>
                    {l.selfServeCost < l.currentCost - 1e-9 && (
                      <>
                        {" "}→ <span style={{ color: "var(--accent)" }}>{money(l.selfServeCost)}/mo</span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    {l.currentModelName} <span className="muted">{money(l.currentCost)}/mo</span> →{" "}
                    <strong>{l.recommendedModelName}</strong>{" "}
                    <span style={{ color: "var(--accent)" }}>{money(l.selfServeCost)}/mo</span>
                  </>
                )}
              </p>
              <p className="muted">{l.reason}</p>
              {notes.map((n) => <p className="small muted" key={n} style={{ marginTop: 6 }}>{n}</p>)}

              <div className="table-scroll" style={{ marginTop: 18 }}>
                <table>
                  <caption className="small muted" style={{ textAlign: "left", paddingBottom: 8 }}>Top options for this workload</caption>
                  <thead><tr><th className="col-model">Model</th><th>Tier</th><th className="num col-cost">Monthly (before routing)</th><th>Trade-off</th></tr></thead>
                  <tbody>
                    {topOptions.map((o) => (
                      <tr key={o.modelId}>
                        <td className="col-model">
                          <div className="model-name">{o.name}</div>
                          <div className="small muted model-meta">
                            <span>{PROVIDER_LABEL[o.provider as keyof typeof PROVIDER_LABEL]}</span>
                            {o.isCurrent && <span className="pill current">current</span>}
                          </div>
                        </td>
                        <td className="col-tier">{TIER_LABEL[o.tier]}</td>
                        <td className="num">{money(o.monthlyCost)}</td>
                        <td className="muted">{o.tradeoff}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="small muted" style={{ marginTop: 8 }}>
                Savings in this table compare against keeping your current model with the same caching and batch savings.
              </p>
              { routingStep?.applied && routingStep.savings > 1e-9 && (
            <p className="small muted" style={{ marginTop: 4 }}>
              The price above also includes {money(routingStep.savings)}/month of routing savings.
            </p>
          )}

          <details>
            <summary>How we got there</summary>
            <ol className="steps">
              {steps.filter((s) => s.lever !== "committed").map((s) => (
                <li key={s.lever} className={s.applied ? "" : "off"}>
                  <strong style={{ color: "var(--text)" }}>{s.lever === "downgrade" ? "switch model" : s.lever}</strong>: {s.applied ? `saves ${money(s.savings)}/mo. ` : "no saving. "}{s.detail}
                </li>
              ))}
            </ol>
          </details>
        </article>
        );
        })}
      </div>

      {band !== "high" && (
        <>
          <h2 className="section-title">{band === "low" || band === "efficient" ? "Get notified when prices drop" : "Save this report"}</h2>
          <div className="card stack">
            {band === "low" || band === "efficient" ? (
              <p className="muted">Provider prices change often. Leave your email and we will tell you if a change makes switching worthwhile for your stack.</p>
            ) : (
              <p className="muted">Get a link to this report in your inbox. Your email and company are never shown on the shareable page.</p>
            )}
            <LeadForm reportId={id} band={band} />
          </div>
        </>
      )}

      <div className="row" style={{ marginTop: 28, justifyContent: "space-between" }}>
        <div className="row"><CopyLink /><Link className="btn ghost small" href="/">Run your own</Link></div>
        <span className="small muted">Prices checked {CHECKED} · engine {result.engineVersion}</span>
      </div>

      <details style={{ marginTop: 28 }}>
        <summary>Assumptions and sources</summary>
        <ul className="steps">
          <li>Prices are USD per 1M tokens from official provider pricing pages (links below). Short-context rates unless a line notes long-context thresholds; DeepSeek uses peak-hour rates.</li>
          <li>&ldquo;Spend today&rdquo; prices explicit-caching models (Anthropic, Gemini Flash-Lite) at list rates without caching, and models with automatic prompt caching (OpenAI GPT-6, Gemini 4, DeepSeek, Groq) at their cached rate when the shared prefix qualifies.</li>
          <li>Caching assumes {Math.round(result.assumptions.cacheHitRate * 100)}% of the repeated prefix is served from cache; misses are billed as cache writes where the provider charges for them.</li>
          <li>Routing assumes this share of requests is easy: {Object.entries(result.assumptions.easyShare).filter(([, v]) => v > 0).map(([k, v]) => `${TASK_LABEL[k as keyof typeof TASK_LABEL]} ${Math.round(v * 100)}%`).join(", ")}. These are planning numbers, not measurements.</li>
          <li>Committed capacity is a flat {Math.round(result.assumptions.committedDiscount * 100)}% off list price (Meterline is a fictional company for this project).</li>
          <li>Totals use unrounded figures.</li>
          <li>Quality tiers are judgment calls backed by provider documentation. Run your own evaluation before switching.</li>
          {sources.map((u) => <li key={u}><a href={u} rel="noopener noreferrer" target="_blank">{u}</a></li>)}
        </ul>
      </details>
    </div>
  );
}
