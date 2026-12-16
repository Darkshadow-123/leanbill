import { ImageResponse } from "next/og";
import { getReport } from "@/lib/db";
import { money } from "@/lib/format";
import { isSelfServeEfficient } from "@/lib/messaging";

export const runtime = "nodejs";
export const alt = "LLM cost savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Dynamic share card. It reads ONLY the report (numbers), never the leads table,
 * so no email or company can ever appear in the image.
 */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getReport(id).catch(() => null);
  const t = report?.result.totals;
  const efficient = t ? isSelfServeEfficient(t) : false;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#050505", color: "#fff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>Leanbill</div>
        {t ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 36, color: "#a3a3a3" }}>
              {efficient ? "Already efficient on self-serve levers" : "This LLM setup could save"}
            </div>
            <div style={{ display: "flex", fontSize: efficient ? 96 : 150, fontWeight: 700, color: "#22c55e", lineHeight: 1.05 }}>
              {efficient ? `${money(t.annualTotalSavings)}/yr` : `${money(t.annualSelfServeSavings)}/yr`}
            </div>
            <div style={{ display: "flex", fontSize: 36, color: "#a3a3a3", marginTop: 12 }}>
              {efficient
                ? `${money(t.selfServe)}/mo self-serve → ${money(t.withMeterline)}/mo with Meterline`
                : `${money(t.current)} → ${money(t.selfServe)} per month`}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700 }}>How cheap could your LLM bill be?</div>
        )}
        <div style={{ display: "flex", fontSize: 28, color: "#737373" }}>Free LLM cost optimizer · see yours in 2 minutes</div>
      </div>
    ),
    size,
  );
}
