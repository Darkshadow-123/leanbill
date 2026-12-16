import { ImageResponse } from "next/og";
import { getReport } from "@/lib/db";
import { money } from "@/lib/format";
import { isSelfServeEfficient, savingsBand } from "@/lib/messaging";

export const runtime = "nodejs";
export const alt = "LLM cost savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LEVERS = [
  ["downgrade", "Switch model"],
  ["caching", "Caching"],
  ["batch", "Batch"],
  ["routing", "Routing"],
] as const;

/**
 * Dynamic share card. It reads ONLY the report (aggregate numbers and levers),
 * never user labels or the leads table, so no email, company, or prompt text can appear.
 */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getReport(id).catch(() => null);
  const t = report?.result.totals;
  const band = t ? savingsBand(t) : null;
  const efficient = t ? isSelfServeEfficient(t) : false;
  const isLow = band === "low";

  const pctSaved = t && t.current > 0 ? Math.round((t.selfServeSavings / t.current) * 100) : 0;
  const activeLevers = t
    ? LEVERS.filter(([k]) => t.byLever[k] > 1e-9).map(([k, label]) => `${label} ${money(t.byLever[k])}`)
    : [];

  const headlineText = t
    ? efficient
      ? `${money(t.annualTotalSavings)}/yr`
      : `${money(t.annualSelfServeSavings)}/yr`
    : "";
  const heroFontSize = headlineText.length > 13 ? 104 : headlineText.length > 10 ? 124 : 142;

  const badgeText = !t
    ? "LLM Cost Optimizer"
    : isLow
      ? "Already lean"
      : efficient
        ? "Self-serve efficient"
        : pctSaved >= 5
          ? `${pctSaved}% lower bill`
          : "Cost breakdown";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#050505",
          padding: 28,
          fontFamily: "sans-serif",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "44px 52px",
            borderRadius: 24,
            border: "1px solid #262626",
            background: "radial-gradient(circle at 88% 12%, rgba(34, 197, 94, 0.14), rgba(18, 18, 18, 0) 48%), linear-gradient(155deg, #121212 0%, #070707 100%)",
          }}
        >
          {/* Header row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  display: "flex",
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  background: "#22c55e",
                  marginRight: 14,
                }}
              />
              <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>Leanbill</div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "8px 18px",
                borderRadius: 999,
                border: isLow || !t ? "1px solid #262626" : "1px solid rgba(34, 197, 94, 0.45)",
                background: isLow || !t ? "#1c1c1c" : "rgba(34, 197, 94, 0.12)",
                color: isLow || !t ? "#a3a3a3" : "#4ade80",
                fontSize: 22,
                fontWeight: 600,
              }}
            >
              {badgeText}
            </div>
          </div>

          {/* Centerpiece */}
          {t ? (
            isLow ? (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 30, color: "#a3a3a3", marginBottom: 12 }}>
                  Honest cost check
                </div>
                <div style={{ display: "flex", fontSize: 74, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em" }}>
                  Your LLM setup is already lean
                </div>
                <div style={{ display: "flex", fontSize: 30, color: "#a3a3a3", marginTop: 18 }}>
                  {`Spend today ${money(t.current)}/mo · less than $50/mo to save at this volume`}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 30, color: "#a3a3a3", marginBottom: 4 }}>
                  {efficient ? "Committed capacity savings (already efficient self-serve)" : "Self-serve savings potential"}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: efficient ? 96 : heroFontSize,
                    fontWeight: 700,
                    color: "#22c55e",
                    lineHeight: 1.02,
                    letterSpacing: "-0.03em",
                  }}
                >
                  {headlineText}
                </div>
                <div style={{ display: "flex", alignItems: "center", marginTop: 18 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "10px 20px",
                      borderRadius: 12,
                      background: "#181818",
                      border: "1px solid #262626",
                      fontSize: 30,
                    }}
                  >
                    {efficient ? (
                      <>
                        <span style={{ color: "#a3a3a3" }}>{`${money(t.selfServe)}/mo self-serve →`}</span>
                        <span style={{ color: "#ffffff", fontWeight: 600, marginLeft: 10 }}>{`${money(t.withMeterline)}/mo with Meterline`}</span>
                      </>
                    ) : (
                      <>
                        <span style={{ color: "#a3a3a3" }}>{`${money(t.current)}/mo →`}</span>
                        <span style={{ color: "#ffffff", fontWeight: 600, marginLeft: 10 }}>{`${money(t.selfServe)}/mo optimised`}</span>
                      </>
                    )}
                  </div>
                </div>
                {!efficient && activeLevers.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
                    {activeLevers.map((chip) => (
                      <div
                        key={chip}
                        style={{
                          display: "flex",
                          marginRight: 10,
                          marginTop: 8,
                          padding: "7px 14px",
                          borderRadius: 999,
                          background: "#121212",
                          border: "1px solid #262626",
                          fontSize: 21,
                          color: "#a3a3a3",
                        }}
                      >
                        {chip}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em" }}>
                How cheap could your LLM bill be?
              </div>
              <div style={{ display: "flex", fontSize: 28, color: "#a3a3a3", marginTop: 18 }}>
                Line-by-line savings across model tiering, caching, batching, and routing.
              </div>
            </div>
          )}

          {/* Footer row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 20,
              borderTop: "1px solid #262626",
            }}
          >
            <div style={{ display: "flex", fontSize: 24, color: "#8a8a8a" }}>
              Published list prices · deterministic breakdown · no login
            </div>
            <div style={{ display: "flex", fontSize: 24, color: "#ffffff", fontWeight: 600 }}>
              See yours in 2 minutes →
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
